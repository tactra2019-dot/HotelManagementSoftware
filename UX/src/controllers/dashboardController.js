const prisma = require('../utils/db');

exports.getStats = async (req, res, next) => {
  try {
    // REAL-TIME AGGREGATION FROM UNIFIED TABLES
    const [availableRooms, occupiedRooms, confirmedBookings] = await Promise.all([
      prisma.rooms.count({ where: { Status: 'AVAILABLE' } }),
      prisma.rooms.count({ where: { Status: 'OCCUPIED' } }),
      prisma.bookings.count({ where: { Status: 'CONFIRMED' } })
    ]);

    res.json({
      totalAvailableRooms: availableRooms,
      totalOccupiedRooms: occupiedRooms,
      totalGuests: confirmedBookings // Active Guests based on confirmed bookings
    });
  } catch (error) {
    next(error);
  }
};

exports.getRoomOverview = async (req, res, next) => {
  try {
    // Return pie chart data based on live room statuses
    const stats = await prisma.rooms.groupBy({
      by: ['Status'],
      _count: { Status: true }
    });
    
    // Map Prisma groupBy output to standard UI format
    const formattedStats = stats.map(s => ({
      status: s.Status,
      count: s._count.Status
    }));

    res.json(formattedStats);
  } catch (error) {
    next(error);
  }
};

exports.getRecentBookings = async (req, res, next) => {
  try {
    // Fetch 5 latest bookings, explicitly including Guests and Rooms
    const bookings = await prisma.bookings.findMany({
      take: 5,
      orderBy: { BookingID: 'desc' },
      include: {
        Guest: true,
        Room: true
      }
    });
    
    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

exports.getCheckinsToday = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const checkins = await prisma.bookings.findMany({
      where: {
        CheckInDate: { gte: today, lt: tomorrow },
        Status: 'CONFIRMED'
      },
      include: {
        Guest: true,
        Room: true
      }
    });

    res.json(checkins);
  } catch (error) {
    next(error);
  }
};
