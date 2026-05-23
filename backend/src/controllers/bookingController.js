const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');
const { parsePositiveInteger, resolveGuestForRequest } = require('../utils/guestResolver');
const { isAdminRole } = require('../utils/userDto');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const parsePositiveFloat = (value) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const parseRequiredDate = (value, fieldName) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    throw createHttpError(400, `${fieldName} must be a valid date.`);
  }
  return date;
};

const normalizePaymentMethod = (method) => String(method || '').trim().toUpperCase().replace(/\s+/g, '_') || null;

const getNightCount = (checkInDate, checkOutDate) => {
  return Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
};

const roundMoney = (value) => Math.round(value * 100) / 100;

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

const bookingInclude = {
  Room: { include: { RoomType: true } },
  Guest: true,
  FinancialLogs: true,
};

const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'COMPLETED', 'CANCELLED'];

const createCheckoutHousekeepingRequest = async (client, booking) => {
  const existing = await client.serviceRequests.findFirst({
    where: {
      RoomID: booking.RoomID,
      Type: { in: ['HOUSEKEEPING', 'CLEANING', 'DEEP_CLEAN'] },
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

const ensureGuestCanAccessBooking = (req, booking) => {
  const role = String(req.user?.role || '').toUpperCase();
  if (isAdminRole(role)) {
    return;
  }

  if (!booking?.Guest?.UserID || booking.Guest.UserID !== (req.user?.userId ?? req.user?.UserID)) {
    throw createHttpError(403, 'You can only manage your own bookings.');
  }
};

exports.getAllBookings = async (req, res, next) => {
  try {
    const bookings = await prisma.bookings.findMany({
      orderBy: { BookingID: 'desc' },
      include: bookingInclude,
    });

    res.json({ success: true, data: bookings, message: 'Bookings retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const guest = await resolveGuestForRequest(req);
    if (!guest) {
      return res.json({ success: true, data: [], message: 'No guest profile found for this user' });
    }

    const bookings = await prisma.bookings.findMany({
      where: { GuestID: guest.GuestID },
      orderBy: { CheckInDate: 'desc' },
      include: bookingInclude,
    });

    res.json({ success: true, data: bookings, message: 'Guest bookings retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.createBooking = async (req, res, next) => {
  try {
    const {
      GuestID,
      guestId,
      GuestName,
      guestName,
      GuestEmail,
      guestEmail,
      GuestPhone,
      guestPhone,
      RoomID,
      roomId,
      RoomNumber,
      roomNumber: submittedRoomNumber,
      CheckInDate,
      arrivalDate,
      CheckOutDate,
      departureDate,
      TotalAmount,
      totalAmount,
      GuestCount,
      guestCount,
      PaymentMethod,
      paymentMethod,
      SpecialRequests,
      specialRequests,
      GuestSpecialRequests,
      guestSpecialRequests,
    } = req.body;

    const requestedGuestId = parsePositiveInteger(GuestID ?? guestId);
    const requestedRoomId = parsePositiveInteger(RoomID ?? roomId);
    const requestedGuestCount = parsePositiveInteger(GuestCount ?? guestCount);
    const hasGuestCountValue = GuestCount !== undefined || guestCount !== undefined;
    const bookingGuestName = String(GuestName ?? guestName ?? '').trim();
    const bookingGuestEmail = String(GuestEmail ?? guestEmail ?? '').trim() || null;
    const bookingGuestPhone = String(GuestPhone ?? guestPhone ?? '').trim() || 'N/A';
    const bookingRoomNumber = String(RoomNumber ?? submittedRoomNumber ?? '').trim();
    const bookingPaymentMethod = normalizePaymentMethod(PaymentMethod ?? paymentMethod);
    const bookingSpecialRequests = String(SpecialRequests ?? specialRequests ?? GuestSpecialRequests ?? guestSpecialRequests ?? '').trim();
    const checkInDate = parseRequiredDate(CheckInDate ?? arrivalDate, 'Check-in date');
    const checkOutDate = parseRequiredDate(CheckOutDate ?? departureDate, 'Check-out date');
    const suppliedTotalAmount = parsePositiveFloat(TotalAmount ?? totalAmount);
    const role = String(req.user?.role || '').toUpperCase();

    if (checkOutDate <= checkInDate) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Check-out date must be after check-in date.' });
    }

    if (!requestedRoomId && !bookingRoomNumber) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Missing required booking field: RoomID or RoomNumber.' });
    }

    if (hasGuestCountValue && !requestedGuestCount) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Guest count must be at least 1.' });
    }

    let bookedRoomNumber = '';

    const result = await prisma.$transaction(async (tx) => {
      const room = requestedRoomId
        ? await tx.rooms.findUnique({
            where: { RoomID: requestedRoomId },
            include: { RoomType: true },
          })
        : await tx.rooms.findUnique({
            where: { RoomNumber: bookingRoomNumber },
            include: { RoomType: true },
          });

      if (!room) {
        throw createHttpError(404, 'Room not found.');
      }

      if (room.Status !== 'AVAILABLE') {
        throw createHttpError(409, `Room ${room.RoomNumber} is not available for booking.`);
      }

      if (requestedGuestCount && room.RoomType?.MaxPersons && requestedGuestCount > room.RoomType.MaxPersons) {
        throw createHttpError(400, `Guest count must be between 1 and ${room.RoomType.MaxPersons}.`);
      }

      let resolvedGuestId = isAdminRole(role) ? requestedGuestId : null;

      if (!isAdminRole(role)) {
        const currentGuest = await resolveGuestForRequest(req, tx);
        resolvedGuestId = currentGuest?.GuestID;
      }

      if (!resolvedGuestId && bookingGuestName) {
        const guestData = {
          FullName: bookingGuestName,
          PhoneNumber: bookingGuestPhone,
        };

        if (bookingGuestEmail) {
          guestData.Email = bookingGuestEmail;
        }

        const guest = bookingGuestEmail
          ? await tx.guests.upsert({
              where: { Email: bookingGuestEmail },
              update: {
                FullName: bookingGuestName,
                PhoneNumber: bookingGuestPhone,
              },
              create: guestData,
            })
          : await tx.guests.create({ data: guestData });

        resolvedGuestId = guest.GuestID;
      }

      if (!resolvedGuestId) {
        throw createHttpError(400, 'Missing required booking field: GuestID or GuestName.');
      }

      const nights = getNightCount(checkInDate, checkOutDate);
      const roomRate = parsePositiveFloat(room.Price ?? room.RoomType?.Price);
      const calculatedSubtotal = roomRate ? roundMoney(nights * roomRate) : null;
      const calculatedTaxAndService = calculatedSubtotal ? roundMoney(calculatedSubtotal * 0.12) : null;
      const calculatedTotal = calculatedSubtotal && calculatedTaxAndService !== null
        ? roundMoney(calculatedSubtotal + calculatedTaxAndService)
        : null;
      const bookingTotal = isAdminRole(role)
        ? suppliedTotalAmount ?? calculatedTotal
        : calculatedTotal;

      if (!bookingTotal) {
        throw createHttpError(400, 'Missing required booking field: TotalAmount.');
      }

      const newBooking = await tx.bookings.create({
        data: {
          GuestID: resolvedGuestId,
          RoomID: room.RoomID,
          CheckInDate: checkInDate,
          CheckOutDate: checkOutDate,
          TotalAmount: bookingTotal,
          Status: 'CONFIRMED',
        },
        include: bookingInclude,
      });

      const updatedRoom = await tx.rooms.update({
        where: { RoomID: room.RoomID },
        data: { Status: 'RESERVED' },
      });
      bookedRoomNumber = updatedRoom.RoomNumber;

      const pointsEarned = Math.floor(bookingTotal / 10);
      await tx.guests.update({
        where: { GuestID: resolvedGuestId },
        data: {
          TotalVisits: { increment: 1 },
          LoyaltyPoints: { increment: pointsEarned },
        },
      });

      await tx.financialLogs.create({
        data: {
          BookingID: newBooking.BookingID,
          Amount: newBooking.TotalAmount,
          Date: new Date(),
          Status: 'UNPAID',
          PaymentMethod: bookingPaymentMethod,
          Description: `Room ${room.RoomNumber} booking invoice${calculatedSubtotal ? `: ${nights} night(s) at ${roomRate}/night, subtotal ${calculatedSubtotal}, tax/service ${calculatedTaxAndService}` : ''}.`,
        },
      });

      if (bookingSpecialRequests) {
        await tx.serviceRequests.create({
          data: {
            RoomID: room.RoomID,
            GuestID: resolvedGuestId,
            Type: 'SPECIAL_REQUEST',
            Message: bookingSpecialRequests,
            Status: 'PENDING',
            Amount: 0,
          },
        });
      }

      return tx.bookings.findUnique({
        where: { BookingID: newBooking.BookingID },
        include: bookingInclude,
      });
    });

    await createInternalNotification(
      'New Booking Created',
      `${result?.Guest?.FullName || 'Guest'} booked Room ${bookedRoomNumber} for $${Number(result?.TotalAmount || 0).toLocaleString()}`,
      'booking'
    );
    emitBookingChanged('created', result);

    res.status(201).json({ success: true, data: result, message: 'Booking created and all modules synchronized successfully.' });
  } catch (error) {
    next(error);
  }
};

exports.checkinBooking = async (req, res, next) => {
  try {
    const bookingId = parsePositiveInteger(req.params.id);
    if (!bookingId) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid booking ID' });
    }

    let roomNumber = '';
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.bookings.findUnique({
        where: { BookingID: bookingId },
        include: bookingInclude,
      });

      if (!existing) {
        throw createHttpError(404, 'Booking not found.');
      }

      ensureGuestCanAccessBooking(req, existing);

      if (existing.Status !== 'CONFIRMED') {
        throw createHttpError(409, 'Only confirmed bookings can be checked in.');
      }

      const updatedBooking = await tx.bookings.update({
        where: { BookingID: bookingId },
        data: { Status: 'CHECKED_IN' },
        include: bookingInclude,
      });

      await tx.rooms.update({
        where: { RoomID: updatedBooking.RoomID },
        data: { Status: 'OCCUPIED' },
      });

      roomNumber = updatedBooking.Room.RoomNumber;
      return updatedBooking;
    });

    await createInternalNotification('Check-in Completed', `Room ${roomNumber} has checked in.`, 'booking');
    emitBookingChanged('checked_in', result);

    res.json({ success: true, data: result, message: 'Booking checked in successfully.' });
  } catch (error) {
    next(error);
  }
};

exports.checkoutBooking = async (req, res, next) => {
  try {
    const bookingId = parsePositiveInteger(req.params.id);
    if (!bookingId) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid booking ID' });
    }

    let roomNumber = '';

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.bookings.findUnique({
        where: { BookingID: bookingId },
        include: bookingInclude,
      });

      if (!existing) {
        throw createHttpError(404, 'Booking not found.');
      }

      ensureGuestCanAccessBooking(req, existing);

      if (existing.Status !== 'CHECKED_IN') {
        throw createHttpError(409, 'Only checked-in bookings can be checked out.');
      }

      const updatedBooking = await tx.bookings.update({
        where: { BookingID: bookingId },
        data: { Status: 'CHECKED_OUT' },
        include: bookingInclude,
      });
      roomNumber = updatedBooking.Room.RoomNumber;

      await tx.rooms.update({
        where: { RoomID: updatedBooking.RoomID },
        data: { Status: 'CLEANING' },
      });

      const invoiceCount = await tx.financialLogs.count({
        where: { BookingID: updatedBooking.BookingID },
      });

      if (invoiceCount === 0) {
        await tx.financialLogs.create({
          data: {
            BookingID: updatedBooking.BookingID,
            Amount: updatedBooking.TotalAmount,
            Date: new Date(),
            Status: 'UNPAID',
            Description: `Room ${updatedBooking.Room.RoomNumber} checkout invoice.`,
          },
        });
      }

      await createCheckoutHousekeepingRequest(tx, updatedBooking);

      return tx.bookings.findUnique({
        where: { BookingID: bookingId },
        include: bookingInclude,
      });
    });

    await createInternalNotification(
      'Checkout Completed',
      `Room ${roomNumber} has been checked out. Housekeeping requested.`,
      'housekeeping'
    );
    emitBookingChanged('checked_out', result);

    res.json({ success: true, data: result, message: 'Booking completed. Room set to CLEANING and housekeeping notified.' });
  } catch (error) {
    next(error);
  }
};

exports.updateBookingStatus = async (req, res, next) => {
  try {
    const bookingId = parsePositiveInteger(req.params.id);
    const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : '';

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

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.bookings.findUnique({
        where: { BookingID: bookingId },
        include: bookingInclude,
      });

      if (!existing) {
        throw createHttpError(404, 'Booking not found.');
      }

      ensureGuestCanAccessBooking(req, existing);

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
          where: { BookingID: existing.BookingID },
        });

        if (invoiceCount === 0) {
          await tx.financialLogs.create({
            data: {
              BookingID: existing.BookingID,
              Amount: existing.TotalAmount,
              Date: new Date(),
              Status: 'UNPAID',
              Description: `Room ${existing.Room.RoomNumber} checkout invoice.`,
            },
          });
        } else {
          await tx.financialLogs.updateMany({
            where: {
              BookingID: existing.BookingID,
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

        if (String(existing.Room?.Status || '').toUpperCase() !== 'OCCUPIED' && occupiedByAnotherBooking === 0) {
          await tx.rooms.update({
            where: { RoomID: existing.RoomID },
            data: { Status: 'AVAILABLE' },
          });
        }
      }

      return tx.bookings.findUnique({
        where: { BookingID: bookingId },
        include: bookingInclude,
      });
    });

    emitBookingChanged('status_updated', result);

    res.json({ success: true, data: result, message: 'Booking status updated successfully' });
  } catch (error) {
    next(error);
  }
};
