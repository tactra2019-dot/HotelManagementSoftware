const prisma = require('../utils/db');
const { parsePositiveInteger } = require('../utils/guestResolver');
const { isAdminRole } = require('../utils/userDto');
const { createInternalNotification } = require('./notificationController');

const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'COMPLETED', 'CANCELLED'];
const PAYMENT_STATUSES = ['PAID', 'UNPAID'];
const HOUSEKEEPING_TYPES = ['HOUSEKEEPING', 'CLEANING', 'DEEP_CLEAN', 'MAINTENANCE'];

const bookingInclude = {
  Guest: true,
  Room: { include: { RoomType: true } },
  FinancialLogs: true,
};

const serviceRequestInclude = {
  Guest: true,
  Room: { include: { RoomType: true } },
};

const createHttpError = (status, message, name = 'RequestError') => {
  const error = new Error(message);
  error.status = status;
  error.name = name;
  return error;
};

const normalizeStatus = (status) => String(status || '').trim().toUpperCase().replace(/\s+/g, '_');

const parseOptionalDate = (value, endOfDay = false) => {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(400, 'Date range values must be valid dates.', 'ValidationError');
  }

  if (endOfDay) {
    date.setHours(23, 59, 59, 999);
  } else {
    date.setHours(0, 0, 0, 0);
  }

  return date;
};

const getNightCount = (checkInDate, checkOutDate) => {
  const start = new Date(checkInDate);
  const end = new Date(checkOutDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
};

const getPaymentStatus = (financialLogs = []) => {
  if (!financialLogs.length) {
    return 'UNPAID';
  }

  return financialLogs.every((log) => normalizeStatus(log.Status) === 'PAID') ? 'PAID' : 'UNPAID';
};

const toAdminBookingDto = (booking, relatedServiceRequests = null) => {
  const dto = {
    bookingId: booking.BookingID,
    guestId: booking.GuestID,
    guestName: booking.Guest?.FullName || 'Guest',
    guestEmail: booking.Guest?.Email || '',
    roomId: booking.RoomID,
    roomNumber: booking.Room?.RoomNumber || '',
    roomType: booking.Room?.RoomType?.TypeName || 'Room',
    checkInDate: booking.CheckInDate,
    checkOutDate: booking.CheckOutDate,
    nights: getNightCount(booking.CheckInDate, booking.CheckOutDate),
    totalAmount: booking.TotalAmount,
    bookingStatus: booking.Status,
    paymentStatus: getPaymentStatus(booking.FinancialLogs),
    roomStatus: booking.Room?.Status || '',
    createdAt: booking.CreatedAt,
  };

  if (!relatedServiceRequests) {
    return dto;
  }

  return {
    ...dto,
    guest: {
      guestId: booking.GuestID,
      fullName: booking.Guest?.FullName || 'Guest',
      email: booking.Guest?.Email || '',
      phoneNumber: booking.Guest?.PhoneNumber || '',
      identityNumber: booking.Guest?.IdentityNumber || '',
      nationality: booking.Guest?.Nationality || '',
      address: booking.Guest?.Address || '',
    },
    room: {
      roomId: booking.RoomID,
      roomNumber: booking.Room?.RoomNumber || '',
      roomType: booking.Room?.RoomType?.TypeName || 'Room',
      floor: booking.Room?.Floor || null,
      status: booking.Room?.Status || '',
      price: booking.Room?.Price ?? booking.Room?.RoomType?.Price ?? 0,
    },
    invoices: booking.FinancialLogs.map((invoice) => ({
      invoiceId: invoice.LogID,
      amount: invoice.Amount,
      status: invoice.Status,
      paymentMethod: invoice.PaymentMethod,
      description: invoice.Description,
      date: invoice.Date,
      paidAt: invoice.PaidAt,
    })),
    serviceRequests: relatedServiceRequests.map((request) => ({
      requestId: request.RequestID,
      type: request.Type,
      message: request.Message,
      status: request.Status,
      assignedTo: request.AssignedTo,
      amount: request.Amount,
      createdAt: request.CreatedAt,
      roomNumber: request.Room?.RoomNumber || '',
      guestName: request.Guest?.FullName || '',
    })),
  };
};

const ensureAdmin = (req) => {
  if (!isAdminRole(req.user?.role)) {
    throw createHttpError(403, 'Admin access is required for booking management.', 'Forbidden');
  }
};

const createCheckoutHousekeepingRequest = async (client, booking) => {
  const existing = await client.serviceRequests.findFirst({
    where: {
      RoomID: booking.RoomID,
      Type: { in: HOUSEKEEPING_TYPES },
      Status: { not: 'COMPLETED' },
    },
    select: { RequestID: true },
  });

  if (existing) {
    return;
  }

  await client.serviceRequests.create({
    data: {
      RoomID: booking.RoomID,
      GuestID: booking.GuestID,
      Type: 'HOUSEKEEPING',
      Message: 'Post-checkout cleaning',
      Status: 'PENDING',
      Amount: 0,
    },
  });
};

const emitBookingChanged = (event, booking) => {
  if (global.io) {
    global.io.emit('bookingChanged', {
      event,
      booking,
      roomId: booking?.RoomID,
      roomNumber: booking?.Room?.RoomNumber,
      revenue: booking?.TotalAmount,
    });
  }
};

const buildBookingWhere = (query) => {
  const where = {};
  const search = String(query.search || '').trim();
  const bookingStatus = normalizeStatus(query.bookingStatus);
  const startDate = parseOptionalDate(query.startDate);
  const endDate = parseOptionalDate(query.endDate, true);

  if (BOOKING_STATUSES.includes(bookingStatus)) {
    where.Status = bookingStatus;
  }

  if (startDate || endDate) {
    where.CheckInDate = {};
    if (startDate) where.CheckInDate.gte = startDate;
    if (endDate) where.CheckInDate.lte = endDate;
  }

  if (search) {
    where.OR = [
      { Guest: { is: { FullName: { contains: search } } } },
      { Guest: { is: { Email: { contains: search } } } },
      { Room: { is: { RoomNumber: { contains: search } } } },
    ];
  }

  return where;
};

const refreshBooking = (client, bookingId) => {
  return client.bookings.findUnique({
    where: { BookingID: bookingId },
    include: bookingInclude,
  });
};

const updateBookingStatusWithSync = async (bookingId, status) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.bookings.findUnique({
      where: { BookingID: bookingId },
      include: bookingInclude,
    });

    if (!existing) {
      throw createHttpError(404, 'Booking not found.', 'NotFound');
    }

    await tx.bookings.update({
      where: { BookingID: bookingId },
      data: { Status: status },
    });

    if (status === 'CONFIRMED') {
      await tx.rooms.update({
        where: { RoomID: existing.RoomID },
        data: { Status: 'RESERVED' },
      });
    }

    if (status === 'CHECKED_IN') {
      await tx.rooms.update({
        where: { RoomID: existing.RoomID },
        data: { Status: 'OCCUPIED' },
      });
    }

    if (status === 'CHECKED_OUT') {
      await tx.rooms.update({
        where: { RoomID: existing.RoomID },
        data: { Status: 'CLEANING' },
      });

      const invoiceCount = await tx.financialLogs.count({
        where: { BookingID: bookingId },
      });

      if (invoiceCount === 0) {
        await tx.financialLogs.create({
          data: {
            BookingID: bookingId,
            Amount: existing.TotalAmount,
            Date: new Date(),
            Status: 'UNPAID',
            Description: `Room ${existing.Room?.RoomNumber || existing.RoomID} checkout invoice.`,
          },
        });
      } else {
        await tx.financialLogs.updateMany({
          where: {
            BookingID: bookingId,
            Status: { not: 'PAID' },
          },
          data: { Status: 'UNPAID' },
        });
      }

      await createCheckoutHousekeepingRequest(tx, existing);
    }

    if (status === 'CANCELLED') {
      const occupiedByAnotherBooking = await tx.bookings.count({
        where: {
          RoomID: existing.RoomID,
          BookingID: { not: existing.BookingID },
          Status: 'CHECKED_IN',
        },
      });

      if (normalizeStatus(existing.Room?.Status) !== 'OCCUPIED' && occupiedByAnotherBooking === 0) {
        await tx.rooms.update({
          where: { RoomID: existing.RoomID },
          data: { Status: 'AVAILABLE' },
        });
      }
    }

    return refreshBooking(tx, bookingId);
  });
};

exports.getAdminBookings = async (req, res, next) => {
  try {
    ensureAdmin(req);

    const paymentStatus = normalizeStatus(req.query.paymentStatus);
    if (paymentStatus && !PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Payment status must be PAID or UNPAID.' });
    }

    const bookings = await prisma.bookings.findMany({
      where: buildBookingWhere(req.query),
      orderBy: { CreatedAt: 'desc' },
      include: bookingInclude,
    });

    const rows = bookings
      .map((booking) => toAdminBookingDto(booking))
      .filter((booking) => !paymentStatus || booking.paymentStatus === paymentStatus);

    res.json({ success: true, data: rows, message: 'Admin bookings retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getAdminBookingById = async (req, res, next) => {
  try {
    ensureAdmin(req);

    const bookingId = parsePositiveInteger(req.params.id);
    if (!bookingId) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid booking ID' });
    }

    const booking = await prisma.bookings.findUnique({
      where: { BookingID: bookingId },
      include: bookingInclude,
    });

    if (!booking) {
      return res.status(404).json({ success: false, error: 'NotFound', message: 'Booking not found' });
    }

    const relatedServiceRequests = await prisma.serviceRequests.findMany({
      where: {
        GuestID: booking.GuestID,
        RoomID: booking.RoomID,
      },
      orderBy: { CreatedAt: 'desc' },
      include: serviceRequestInclude,
    });

    res.json({
      success: true,
      data: toAdminBookingDto(booking, relatedServiceRequests),
      message: 'Admin booking details retrieved successfully',
    });
  } catch (error) {
    next(error);
  }
};

exports.updateAdminBookingStatus = async (req, res, next) => {
  try {
    ensureAdmin(req);

    const bookingId = parsePositiveInteger(req.params.id);
    const status = normalizeStatus(req.body.status ?? req.body.Status);

    if (!bookingId || !status) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Booking ID and status are required' });
    }

    if (!BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: `Booking status must be one of: ${BOOKING_STATUSES.join(', ')}`,
      });
    }

    const updatedBooking = await updateBookingStatusWithSync(bookingId, status);

    await createInternalNotification(
      'Booking Status Updated',
      `Booking #${updatedBooking.BookingID} is now ${updatedBooking.Status}.`,
      'booking'
    );

    emitBookingChanged('status_updated', updatedBooking);

    res.json({
      success: true,
      data: toAdminBookingDto(updatedBooking),
      message: 'Booking status updated and synchronized successfully',
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteAdminBooking = async (req, res, next) => {
  try {
    ensureAdmin(req);

    const bookingId = parsePositiveInteger(req.params.id);
    if (!bookingId) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid booking ID' });
    }

    const deletedBooking = await prisma.$transaction(async (tx) => {
      const existing = await tx.bookings.findUnique({
        where: { BookingID: bookingId },
        include: bookingInclude,
      });

      if (!existing) {
        throw createHttpError(404, 'Booking not found.', 'NotFound');
      }

      await tx.financialLogs.deleteMany({
        where: { BookingID: bookingId },
      });

      await tx.bookings.delete({
        where: { BookingID: bookingId },
      });

      if (normalizeStatus(existing.Room?.Status) !== 'OCCUPIED') {
        await tx.rooms.update({
          where: { RoomID: existing.RoomID },
          data: { Status: 'AVAILABLE' },
        });
      }

      return existing;
    });

    await createInternalNotification(
      'Booking Deleted',
      `Booking #${deletedBooking.BookingID} was deleted from admin booking management.`,
      'booking'
    );

    emitBookingChanged('deleted', deletedBooking);

    res.json({ success: true, data: toAdminBookingDto(deletedBooking), message: 'Booking deleted successfully' });
  } catch (error) {
    next(error);
  }
};
