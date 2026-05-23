const prisma = require('../utils/db');

exports.getStats = async () => {
  const availableCount = await prisma.rooms.count({ where: { Status: 'Available' } });
  const occupiedCount = await prisma.rooms.count({ where: { Status: 'Occupied' } });
  
  // Total guests approximated from distinct confirmed bookings
  const activeBookings = await prisma.bookings.findMany({ 
    where: { Status: 'Confirmed' }, 
    select: { GuestID: true } 
  });
  const totalGuests = new Set(activeBookings.map(b => b.GuestID)).size;
  
  return { 
    totalAvailableRooms: availableCount, 
    totalOccupiedRooms: occupiedCount, 
    totalGuests 
  };
};

exports.getRoomOverview = async () => {
  const stats = await prisma.rooms.groupBy({ 
    by: ['Status'], 
    _count: { Status: true } 
  });
  return stats.map(s => ({
    status: s.Status,
    count: s._count.Status
  }));
};

exports.getRecentBookings = async () => {
  return prisma.bookings.findMany({
    take: 5,
    orderBy: { BookingID: 'desc' },
    include: { 
      Guest: { select: { FullName: true, Email: true } }, 
      Room: { select: { RoomNumber: true } } 
    }
  });
};

exports.getCheckinsToday = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return prisma.bookings.findMany({
    where: { 
      CheckInDate: { gte: today, lt: tomorrow } 
    },
    include: { 
      Guest: { select: { FullName: true } }, 
      Room: { select: { RoomNumber: true } } 
    }
  });
};
