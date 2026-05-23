const prisma = require('../utils/db');
const { resolveGuestForRequest } = require('../utils/guestResolver');
const serviceController = require('./serviceController');
const { createInternalNotification } = require('./notificationController');

const roomInclude = { RoomType: true };
const bookingInclude = {
  Guest: true,
  Room: { include: roomInclude },
  FinancialLogs: true,
};
const invoiceInclude = {
  Booking: {
    include: {
      Guest: true,
      Room: { include: roomInclude },
    },
  },
};
const serviceRequestInclude = {
  Guest: true,
  Room: { include: roomInclude },
};
const supportTicketInclude = {
  User: {
    select: {
      UserID: true,
      Username: true,
      FullName: true,
      Role: true,
      Avatar: true,
    },
  },
};

const ACTIVE_STAY_STATUSES = ['PENDING', 'CONFIRMED', 'CHECKED_IN'];
const PAYMENT_METHODS = ['ONLINE_PAYMENT', 'CARD', 'CASH'];

const getAuthUserId = (req) => Number(req.user?.userId ?? req.user?.UserID) || null;

const createHttpError = (status, message, name = 'RequestError') => {
  const error = new Error(message);
  error.status = status;
  error.name = name;
  return error;
};

const resolveCurrentGuestProfile = async (req) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    return null;
  }

  return prisma.guests.findFirst({
    where: { UserID: userId },
  });
};

const sendGuestError = (res, label, error) => {
  const status = error?.status || error?.statusCode || 500;
  if (status >= 500) {
    console.error(`${label}:`, error);
  } else {
    console.warn(`${label}: ${error?.message || 'Request failed'}`);
  }
  return res.status(status).json({
    success: false,
    error: status >= 500 ? label : error?.name || 'RequestError',
    message: status >= 500 ? label : error?.message,
    details: error?.message || 'Unexpected server error',
  });
};

const normalizePaymentMethod = (method) => {
  const normalized = String(method || '').trim().toUpperCase().replace(/\s+/g, '_');
  if (normalized === 'ONLINE') return 'ONLINE_PAYMENT';
  if (normalized === 'CREDIT_CARD' || normalized === 'DEBIT_CARD') return 'CARD';
  return PAYMENT_METHODS.includes(normalized) ? normalized : null;
};

const getPaymentNote = (paymentMethod, cardLast4) => {
  if (paymentMethod === 'CASH') return 'Cash payment recorded at front desk.';
  if (paymentMethod === 'CARD') return `Card payment approved${cardLast4 ? ` ending in ${cardLast4}` : ''}.`;
  return 'Online payment completed successfully.';
};

const getUniqueInvoiceIds = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(new Set(
    value
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0)
  ));
};

const emitPaymentChanged = (booking, totalPaid) => {
  if (global.io && booking) {
    global.io.emit('bookingChanged', {
      event: 'payment_completed',
      booking,
      roomId: booking.RoomID,
      roomNumber: booking.Room?.RoomNumber,
      revenue: totalPaid,
    });
  }
};

exports.getAvailableRooms = async (req, res) => {
  try {
    const rooms = await prisma.rooms.findMany({
      where: { Status: 'AVAILABLE' },
      orderBy: [{ Floor: 'asc' }, { RoomNumber: 'asc' }],
      include: roomInclude,
    });

    return res.json({
      success: true,
      data: rooms,
      message: 'Available rooms retrieved successfully',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load available rooms', error);
  }
};

exports.getMyStay = async (req, res) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Not authorized, invalid token payload',
      });
    }

    const guest = await resolveCurrentGuestProfile(req);
    if (!guest) {
      return res.json({ success: true, data: [], message: 'No guest profile found for this user' });
    }

    const bookings = await prisma.bookings.findMany({
      where: {
        GuestID: guest.GuestID,
        Status: { in: ACTIVE_STAY_STATUSES },
      },
      orderBy: { CheckInDate: 'desc' },
      include: bookingInclude,
    });

    return res.json({
      success: true,
      data: bookings,
      message: 'Guest stay retrieved successfully',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load guest stay', error);
  }
};

exports.getMyInvoices = async (req, res) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Not authorized, invalid token payload',
      });
    }

    const guest = await resolveCurrentGuestProfile(req);
    if (!guest) {
      return res.json({ success: true, data: [], message: 'No guest profile found for this user' });
    }

    const invoices = await prisma.financialLogs.findMany({
      where: {
        Booking: {
          GuestID: guest.GuestID,
        },
      },
      orderBy: { Date: 'desc' },
      include: invoiceInclude,
    });

    return res.json({
      success: true,
      data: invoices,
      message: 'Guest invoices retrieved successfully',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load guest invoices', error);
  }
};

exports.getPaymentDue = async (req, res) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Not authorized, invalid token payload',
      });
    }

    const guest = await resolveCurrentGuestProfile(req);
    if (!guest) {
      return res.json({ success: true, data: [], message: 'No guest profile found for this user' });
    }

    const invoices = await prisma.financialLogs.findMany({
      where: {
        Status: { not: 'PAID' },
        Booking: {
          GuestID: guest.GuestID,
          Status: 'CHECKED_OUT',
        },
      },
      orderBy: { Date: 'desc' },
      include: invoiceInclude,
    });

    return res.json({
      success: true,
      data: invoices,
      message: invoices.length ? 'Guest payment balance retrieved successfully' : 'No checked-out unpaid invoices found',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load payment balance', error);
  }
};

exports.payGuestInvoices = async (req, res) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Not authorized, invalid token payload',
      });
    }

    const guest = await resolveCurrentGuestProfile(req);
    if (!guest) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'A guest profile is required to make payments.',
      });
    }

    const invoiceIds = getUniqueInvoiceIds(req.body?.invoiceIds);
    const paymentMethod = normalizePaymentMethod(req.body?.paymentMethod);
    const cardLast4 = String(req.body?.cardLast4 || '').replace(/\D/g, '');

    if (invoiceIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'At least one invoice ID is required.',
      });
    }

    if (!paymentMethod) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Payment method must be ONLINE_PAYMENT, CARD, or CASH.',
      });
    }

    if (paymentMethod === 'CARD' && cardLast4.length !== 4) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'A valid card last4 value is required for card payments.',
      });
    }

    const paidAt = new Date();
    const paymentNote = getPaymentNote(paymentMethod, cardLast4);

    const result = await prisma.$transaction(async (tx) => {
      const invoices = await tx.financialLogs.findMany({
        where: {
          LogID: { in: invoiceIds },
          Status: { not: 'PAID' },
          Booking: {
            GuestID: guest.GuestID,
            Status: 'CHECKED_OUT',
          },
        },
        include: invoiceInclude,
      });

      if (invoices.length !== invoiceIds.length) {
        throw createHttpError(403, 'One or more invoices are not payable by this guest.', 'Forbidden');
      }

      const bookingIds = Array.from(new Set(invoices.map((invoice) => invoice.BookingID)));
      const totalPaid = invoices.reduce((total, invoice) => total + Number(invoice.Amount || 0), 0);

      for (const invoice of invoices) {
        const existingDescription = String(invoice.Description || '').trim();
        await tx.financialLogs.update({
          where: { LogID: invoice.LogID },
          data: {
            Status: 'PAID',
            PaymentMethod: paymentMethod,
            PaidAt: paidAt,
            Description: existingDescription
              ? `${existingDescription} ${paymentNote}`
              : paymentNote,
          },
        });
      }

      for (const bookingId of bookingIds) {
        const unpaidCount = await tx.financialLogs.count({
          where: {
            BookingID: bookingId,
            Status: { not: 'PAID' },
          },
        });

        if (unpaidCount === 0) {
          await tx.bookings.updateMany({
            where: {
              BookingID: bookingId,
              Status: 'CHECKED_OUT',
            },
            data: { Status: 'COMPLETED' },
          });
        }
      }

      const [updatedInvoices, updatedBookings] = await Promise.all([
        tx.financialLogs.findMany({
          where: { LogID: { in: invoiceIds } },
          orderBy: { Date: 'desc' },
          include: invoiceInclude,
        }),
        tx.bookings.findMany({
          where: { BookingID: { in: bookingIds } },
          include: bookingInclude,
        }),
      ]);

      return {
        invoices: updatedInvoices,
        bookings: updatedBookings,
        bookingIds,
        totalPaid,
      };
    });

    for (const booking of result.bookings) {
      emitPaymentChanged(booking, result.totalPaid);
    }

    try {
      await createInternalNotification(
        'Guest Payment Received',
        `${guest.FullName || 'Guest'} paid $${Number(result.totalPaid || 0).toLocaleString()} via ${paymentMethod}.`,
        'payment'
      );
    } catch (notificationError) {
      console.error('Failed to create guest payment notification:', notificationError);
    }

    return res.json({
      success: true,
      data: {
        invoices: result.invoices,
        bookings: result.bookings,
        paymentMethod,
        totalPaid: result.totalPaid,
        paidAt,
      },
      message: 'Payment completed successfully',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to process guest payment', error);
  }
};

exports.getMyServiceRequests = async (req, res) => {
  try {
    const guest = await resolveGuestForRequest(req);
    if (!guest) {
      return res.json({ success: true, data: [], message: 'No guest profile found for this user' });
    }

    const requests = await prisma.serviceRequests.findMany({
      where: { GuestID: guest.GuestID },
      orderBy: { CreatedAt: 'desc' },
      include: serviceRequestInclude,
    });

    return res.json({
      success: true,
      data: requests,
      message: 'Guest service requests retrieved successfully',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load guest service requests', error);
  }
};

exports.createServiceRequest = async (req, res, next) => {
  try {
    const guest = await resolveGuestForRequest(req);
    if (!guest) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'A guest profile is required to create service requests.',
      });
    }

    const checkedInBooking = await prisma.bookings.findFirst({
      where: {
        GuestID: guest.GuestID,
        Status: 'CHECKED_IN',
      },
      orderBy: { CheckInDate: 'desc' },
      include: bookingInclude,
    });

    if (!checkedInBooking) {
      return res.status(409).json({
        success: false,
        error: 'InvalidStayStatus',
        message: 'Room service and guest requests are available only after online check-in.',
      });
    }

    const submittedRoomId = Number(req.body.RoomID ?? req.body.roomId) || null;
    const submittedRoomNumber = String(req.body.RoomNumber ?? req.body.roomNumber ?? '').trim();

    if (submittedRoomId && submittedRoomId !== checkedInBooking.RoomID) {
      return res.status(403).json({
        success: false,
        error: 'RoomMismatch',
        message: 'Service requests can only be created for your checked-in room.',
      });
    }

    if (submittedRoomNumber && submittedRoomNumber !== checkedInBooking.Room?.RoomNumber) {
      return res.status(403).json({
        success: false,
        error: 'RoomMismatch',
        message: 'Service requests can only be created for your checked-in room.',
      });
    }

    req.body = {
      ...req.body,
      RoomID: checkedInBooking.RoomID,
      GuestID: guest.GuestID,
    };

    return serviceController.createServiceRequest(req, res, next);
  } catch (error) {
    return sendGuestError(res, 'Failed to create guest service request', error);
  }
};

exports.getMySupportTickets = async (req, res) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Not authorized, invalid token payload',
      });
    }

    const tickets = await prisma.supportTickets.findMany({
      where: { UserID: userId },
      orderBy: { CreatedAt: 'desc' },
      include: supportTicketInclude,
    });

    return res.json({
      success: true,
      data: tickets,
      message: 'Guest support tickets retrieved successfully',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load guest support tickets', error);
  }
};

exports.getCheckIn = async (req, res) => {
  try {
    const guest = await resolveGuestForRequest(req);
    if (!guest) {
      return res.json({ success: true, data: null, message: 'No guest profile found for this user' });
    }

    const booking = await prisma.bookings.findFirst({
      where: {
        GuestID: guest.GuestID,
        Status: 'CONFIRMED',
      },
      orderBy: { CheckInDate: 'asc' },
      include: bookingInclude,
    });

    return res.json({
      success: true,
      data: booking,
      message: booking ? 'Guest check-in booking retrieved successfully' : 'No confirmed booking is available for check-in',
    });
  } catch (error) {
    return sendGuestError(res, 'Failed to load guest check-in', error);
  }
};
