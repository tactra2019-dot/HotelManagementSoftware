const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');

// The Trigger Engine: Check-In (Booking Creation)
exports.createBooking = async (req, res, next) => {
  try {
    const { GuestID, RoomID, CheckInDate, CheckOutDate, TotalAmount } = req.body;

    if (!GuestID || !RoomID || !CheckInDate || !CheckOutDate || !TotalAmount) {
      return res.status(400).json({ error: 'Missing required booking fields.' });
    }

    let roomNumber = '';

    const result = await prisma.$transaction(async (tx) => {
      // 1. Insert into Bookings
      const newBooking = await tx.bookings.create({
        data: {
          GuestID: parseInt(GuestID),
          RoomID: parseInt(RoomID),
          CheckInDate: new Date(CheckInDate),
          CheckOutDate: new Date(CheckOutDate),
          TotalAmount: parseFloat(TotalAmount),
          Status: 'CONFIRMED'
        }
      });

      // 2. Sync Room: Update Rooms status to 'OCCUPIED'
      const room = await tx.rooms.update({
        where: { RoomID: parseInt(RoomID) },
        data: { Status: 'OCCUPIED' }
      });
      roomNumber = room.RoomNumber;

      // 3. Sync Concierge: Add +1 to TotalVisits and update LoyaltyPoints (Example: 1 pt per $10)
      const pointsEarned = Math.floor(parseFloat(TotalAmount) / 10);
      await tx.guests.update({
        where: { GuestID: parseInt(GuestID) },
        data: {
          TotalVisits: { increment: 1 },
          LoyaltyPoints: { increment: pointsEarned }
        }
      });

      // 4. Sync Analytics: Insert expected revenue into FinancialLogs
      await tx.financialLogs.create({
        data: {
          BookingID: newBooking.BookingID,
          Amount: newBooking.TotalAmount,
          Date: new Date() // Logs immediately on booking
        }
      });

      return newBooking;
    });
    
    await createInternalNotification(
      'New Booking Created',
      `New booking for Room ${roomNumber}`,
      'booking'
    );

    res.status(201).json({ message: 'Booking created and all modules synchronized successfully.', booking: result });
  } catch (error) {
    next(error);
  }
};

// The Trigger Engine: Check-Out (Booking Completion)
exports.checkoutBooking = async (req, res, next) => {
  try {
    const bookingId = parseInt(req.params.id);
    let roomNumber = '';

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update Bookings status to 'CHECKED_OUT'
      const updatedBooking = await tx.bookings.update({
        where: { BookingID: bookingId },
        data: { Status: 'CHECKED_OUT' },
        include: { Room: true, Guest: true }
      });
      roomNumber = updatedBooking.Room.RoomNumber;

      // 2. Sync Room: Update Rooms status to 'CLEANING'
      await tx.rooms.update({
        where: { RoomID: updatedBooking.RoomID },
        data: { Status: 'CLEANING' }
      });

      // 3. Sync Housekeeping: Auto-generate a 'HOUSEKEEPING' ServiceRequest
      await tx.serviceRequests.create({
        data: {
          RoomID: updatedBooking.RoomID,
          GuestID: updatedBooking.GuestID,
          Type: 'HOUSEKEEPING',
          Status: 'PENDING'
        }
      });

      return updatedBooking;
    });

    await createInternalNotification(
      'Checkout Completed',
      `Room ${roomNumber} has been checked out. Housekeeping requested.`,
      'housekeeping'
    );

    res.json({ message: 'Booking completed. Room set to CLEANING and Housekeeping notified.', booking: result });
  } catch (error) {
    next(error);
  }
};
