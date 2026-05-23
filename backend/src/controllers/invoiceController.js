const prisma = require('../utils/db');
const { parsePositiveInteger, resolveGuestForRequest } = require('../utils/guestResolver');
const { createInternalNotification } = require('./notificationController');
const { isAdminRole } = require('../utils/userDto');

const invoiceInclude = {
  Booking: {
    include: {
      Guest: true,
      Room: { include: { RoomType: true } },
    },
  },
};

const normalizeStatus = (status) => String(status || '').trim().toUpperCase().replace(/\s+/g, '_');
const normalizePaymentMethod = (method) => String(method || '').trim().toUpperCase().replace(/\s+/g, '_') || null;

const emitBookingChanged = (event, invoice) => {
  if (global.io && invoice?.Booking) {
    global.io.emit('bookingChanged', {
      event,
      booking: invoice.Booking,
      roomId: invoice.Booking.RoomID,
      roomNumber: invoice.Booking.Room?.RoomNumber,
      revenue: invoice.Amount,
    });
  }
};

exports.getInvoices = async (req, res, next) => {
  try {
    const invoices = await prisma.financialLogs.findMany({
      orderBy: { Date: 'desc' },
      include: invoiceInclude,
    });

    res.json({ success: true, data: invoices, message: 'Invoices retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getMyInvoices = async (req, res, next) => {
  try {
    const guest = await resolveGuestForRequest(req);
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

    res.json({ success: true, data: invoices, message: 'Guest invoices retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getInvoiceSummary = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalRevenue,
      paidRevenue,
      unpaidRevenue,
      todayRevenue,
      activeServices,
    ] = await Promise.all([
      prisma.financialLogs.aggregate({ _sum: { Amount: true } }),
      prisma.financialLogs.aggregate({ where: { Status: 'PAID' }, _sum: { Amount: true } }),
      prisma.financialLogs.aggregate({ where: { Status: { not: 'PAID' } }, _sum: { Amount: true } }),
      prisma.financialLogs.aggregate({ where: { Date: { gte: startOfToday } }, _sum: { Amount: true } }),
      prisma.serviceRequests.count({ where: { Status: { not: 'COMPLETED' } } }),
    ]);

    res.json({
      success: true,
      data: {
        totalRevenue: totalRevenue._sum.Amount || 0,
        paidRevenue: paidRevenue._sum.Amount || 0,
        unpaidRevenue: unpaidRevenue._sum.Amount || 0,
        todayRevenue: todayRevenue._sum.Amount || 0,
        activeServices,
      },
      message: 'Invoice summary retrieved successfully',
    });
  } catch (error) {
    next(error);
  }
};

exports.updateInvoice = async (req, res, next) => {
  try {
    const id = parsePositiveInteger(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid invoice ID' });
    }

    const status = normalizeStatus(req.body.status ?? req.body.Status);
    const paymentMethod = normalizePaymentMethod(req.body.paymentMethod ?? req.body.PaymentMethod ?? req.body.method);

    if (!status && !paymentMethod) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Status or payment method is required' });
    }

    const data = {};
    if (status) {
      data.Status = status;
      data.PaidAt = status === 'PAID' ? new Date() : null;
    }
    if (paymentMethod) {
      data.PaymentMethod = paymentMethod;
    }

    if (!isAdminRole(req.user?.role)) {
      const guest = await resolveGuestForRequest(req);
      if (!guest) {
        return res.status(401).json({ success: false, error: 'Unauthorized', message: 'A guest profile is required to update invoices.' });
      }

      const existingInvoice = await prisma.financialLogs.findUnique({
        where: { LogID: id },
        select: {
          Booking: {
            select: { GuestID: true },
          },
        },
      });

      if (!existingInvoice) {
        return res.status(404).json({ success: false, error: 'NotFound', message: 'Invoice not found' });
      }

      if (existingInvoice.Booking?.GuestID !== guest.GuestID) {
        return res.status(403).json({ success: false, error: 'Forbidden', message: 'You can only update your own invoices.' });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const invoice = await tx.financialLogs.update({
        where: { LogID: id },
        data,
        include: invoiceInclude,
      });

      if (status === 'PAID' && invoice.BookingID) {
        const unpaidInvoiceCount = await tx.financialLogs.count({
          where: {
            BookingID: invoice.BookingID,
            Status: { not: 'PAID' },
          },
        });

        if (unpaidInvoiceCount === 0 && invoice.Booking?.Status === 'CHECKED_OUT') {
          await tx.bookings.update({
            where: { BookingID: invoice.BookingID },
            data: { Status: 'COMPLETED' },
          });
        }
      }

      return tx.financialLogs.findUnique({
        where: { LogID: id },
        include: invoiceInclude,
      });
    });

    if (status === 'PAID') {
      await createInternalNotification(
        'Payment Received',
        `Invoice INV-${updated.LogID} was paid for Room ${updated.Booking?.Room?.RoomNumber || 'N/A'}.`,
        'payment'
      );
      emitBookingChanged('payment_completed', updated);
    } else if (status) {
      await createInternalNotification(
        'Invoice Updated',
        `Invoice INV-${updated.LogID} status changed to ${updated.Status}.`,
        'payment'
      );
    }

    res.json({ success: true, data: updated, message: 'Invoice updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.markInvoicePaid = async (req, res, next) => {
  req.body = {
    ...req.body,
    status: 'PAID',
  };
  return exports.updateInvoice(req, res, next);
};
