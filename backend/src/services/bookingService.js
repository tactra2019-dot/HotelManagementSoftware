const prisma = require('../utils/db');

exports.getAllBookings = async (status) => {
  const where = status ? { Status: status } : {};
  return prisma.bookings.findMany({ 
    where, 
    include: { 
      Guest: { select: { FullName: true } }, 
      Room: { select: { RoomNumber: true } } 
    } 
  });
};

exports.createBooking = async (data) => {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.bookings.create({ 
      data: {
        GuestID: parseInt(data.GuestID),
        RoomID: parseInt(data.RoomID),
        CheckInDate: new Date(data.CheckInDate),
        CheckOutDate: new Date(data.CheckOutDate),
        TotalAmount: parseFloat(data.TotalAmount),
        Status: data.Status || 'CONFIRMED'
      } 
    });
    
    // Automatically update the Room status
    await tx.rooms.update({ 
      where: { RoomID: booking.RoomID }, 
      data: { Status: 'OCCUPIED' } 
    });
    
    return booking;
  });
};

exports.updateBookingStatus = async (id, status) => {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.bookings.update({ 
      where: { BookingID: parseInt(id) }, 
      data: { Status: status } 
    });
    
    // Cascade room status changes
    if (status === 'CHECKED_OUT') {
      await tx.rooms.update({ 
        where: { RoomID: booking.RoomID }, 
        data: { Status: 'CLEANING' } 
      });
    } else if (status === 'CANCELLED') {
      await tx.rooms.update({ 
        where: { RoomID: booking.RoomID }, 
        data: { Status: 'AVAILABLE' } 
      });
    }
    
    return booking;
  });
};
