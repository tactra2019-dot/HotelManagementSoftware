const prisma = require('../utils/db');

const ACTIVE_SERVICE_STATUSES = ['PENDING', 'ASSIGNED', 'IN_PROGRESS'];
const HOUSEKEEPING_TYPES = ['HOUSEKEEPING', 'CLEANING', 'DEEP_CLEAN', 'MAINTENANCE'];

const serviceRequestInclude = {
  Room: { include: { RoomType: true } },
  Guest: true,
};

const parsePositiveInteger = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const normalizeStatus = (value) => String(value || '').trim().toUpperCase().replace(/\s+/g, '_');

const isConciergeCandidate = (request) => {
  const type = String(request.Type || '').toUpperCase();
  return !HOUSEKEEPING_TYPES.includes(type);
};

const getPriorityScore = (request) => {
  const type = String(request.Type || '').toUpperCase();
  const message = String(request.Message || '').toUpperCase();
  const status = normalizeStatus(request.Status);

  let score = 0;
  if (type.includes('CONCIERGE') || type.includes('CHAUFFEUR') || message.includes('AIRPORT') || message.includes('TRANSFER')) {
    score += 100;
  } else if (type.includes('ROOM_SERVICE') || type.includes('LAUNDRY')) {
    score += 75;
  } else {
    score += 50;
  }

  if (status === 'PENDING') score += 20;
  if (status === 'ASSIGNED' || status === 'IN_PROGRESS') score += 10;

  return score;
};

const sortPriorityRequests = (a, b) => {
  const scoreDiff = getPriorityScore(b) - getPriorityScore(a);
  if (scoreDiff !== 0) return scoreDiff;
  return new Date(b.CreatedAt).getTime() - new Date(a.CreatedAt).getTime();
};

const getActiveConciergeRequestById = async (id) => {
  return prisma.serviceRequests.findFirst({
    where: {
      RequestID: id,
      Status: { in: ACTIVE_SERVICE_STATUSES },
      Type: { notIn: HOUSEKEEPING_TYPES },
    },
    include: serviceRequestInclude,
  });
};

exports.getStats = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const tomorrow = new Date(startOfToday);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalRooms,
      availableRooms,
      reservedRooms,
      occupiedRooms,
      cleaningRooms,
      maintenanceRooms,
      activeBookings,
      pendingBookings,
      checkInsToday,
      revenue,
      paidRevenue,
      unpaidInvoices,
    ] = await Promise.all([
      prisma.rooms.count(),
      prisma.rooms.count({ where: { Status: 'AVAILABLE' } }),
      prisma.rooms.count({ where: { Status: 'RESERVED' } }),
      prisma.rooms.count({ where: { Status: 'OCCUPIED' } }),
      prisma.rooms.count({ where: { Status: 'CLEANING' } }),
      prisma.rooms.count({ where: { Status: 'MAINTENANCE' } }),
      prisma.bookings.count({ where: { Status: { in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] } } }),
      prisma.bookings.count({ where: { Status: 'CONFIRMED' } }),
      prisma.bookings.count({
        where: {
          CheckInDate: { gte: startOfToday, lt: tomorrow },
          Status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        },
      }),
      prisma.financialLogs.aggregate({ _sum: { Amount: true } }),
      prisma.financialLogs.aggregate({ where: { Status: 'PAID' }, _sum: { Amount: true } }),
      prisma.financialLogs.count({ where: { Status: { not: 'PAID' } } }),
    ]);

    res.json({
      success: true,
      data: {
        totalRooms,
        totalAvailableRooms: availableRooms,
        totalReservedRooms: reservedRooms,
        totalOccupiedRooms: occupiedRooms,
        totalCleaningRooms: cleaningRooms,
        totalMaintenanceRooms: maintenanceRooms,
        totalBookedRooms: activeBookings,
        pendingBookings,
        checkInsToday,
        totalRevenue: revenue._sum.Amount || 0,
        paidRevenue: paidRevenue._sum.Amount || 0,
        unpaidInvoices,
      },
      totalAvailableRooms: availableRooms,
      totalOccupiedRooms: occupiedRooms,
      totalGuests: activeBookings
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

    res.json({ success: true, data: formattedStats, message: 'Room overview retrieved successfully' });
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
        Room: { include: { RoomType: true } }
      }
    });
    
    res.json({ success: true, data: bookings, message: 'Recent bookings retrieved successfully' });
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
        Room: { include: { RoomType: true } }
      }
    });

    res.json({ success: true, data: checkins, message: 'Today check-ins retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getConciergePriority = async (req, res, next) => {
  try {
    const requests = await prisma.serviceRequests.findMany({
      where: {
        Status: { in: ACTIVE_SERVICE_STATUSES },
        Type: { notIn: HOUSEKEEPING_TYPES },
      },
      orderBy: { CreatedAt: 'desc' },
      include: serviceRequestInclude,
      take: 25,
    });

    const priorityRequest = requests
      .filter(isConciergeCandidate)
      .sort(sortPriorityRequests)[0] || null;

    res.json({
      success: true,
      data: priorityRequest,
      message: priorityRequest ? 'Concierge priority request retrieved successfully' : 'No active concierge priority request',
    });
  } catch (error) {
    next(error);
  }
};

exports.assignConciergePriority = async (req, res, next) => {
  try {
    const id = parsePositiveInteger(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid service request ID' });
    }

    const existing = await getActiveConciergeRequestById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'NotFound', message: 'Active concierge request not found' });
    }

    const updated = await prisma.serviceRequests.update({
      where: { RequestID: id },
      data: { Status: 'IN_PROGRESS' },
      include: serviceRequestInclude,
    });

    res.json({ success: true, data: updated, message: 'Concierge request assigned successfully' });
  } catch (error) {
    next(error);
  }
};

exports.dismissConciergePriority = async (req, res, next) => {
  try {
    const id = parsePositiveInteger(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid service request ID' });
    }

    const existing = await getActiveConciergeRequestById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'NotFound', message: 'Active concierge request not found' });
    }

    const updated = await prisma.serviceRequests.update({
      where: { RequestID: id },
      data: { Status: 'DISMISSED' },
      include: serviceRequestInclude,
    });

    res.json({ success: true, data: updated, message: 'Concierge request dismissed successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getHousekeepingStatus = async (req, res, next) => {
  try {
    const [totalRooms, availableRooms, cleaningRooms, maintenanceRooms] = await Promise.all([
      prisma.rooms.count(),
      prisma.rooms.count({ where: { Status: 'AVAILABLE' } }),
      prisma.rooms.count({ where: { Status: 'CLEANING' } }),
      prisma.rooms.count({ where: { Status: 'MAINTENANCE' } }),
    ]);

    const roomsNeedingWork = cleaningRooms + maintenanceRooms;
    const readyPercent = totalRooms ? Math.round((availableRooms / totalRooms) * 100) : 0;

    res.json({
      success: true,
      data: {
        totalRooms,
        availableRooms,
        cleaningRooms,
        maintenanceRooms,
        roomsNeedingWork,
        readyPercent,
        message: `${roomsNeedingWork} rooms currently under cleaning or maintenance according to live room status.`,
      },
      message: 'Housekeeping status retrieved successfully',
    });
  } catch (error) {
    next(error);
  }
};
