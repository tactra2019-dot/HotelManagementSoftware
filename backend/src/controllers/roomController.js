const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');

const HOUSEKEEPING_TYPES = ['HOUSEKEEPING', 'CLEANING', 'DEEP_CLEAN', 'MAINTENANCE'];

const normalizeRoomStatus = (status) => {
  const normalized = String(status || '').trim().toUpperCase().replace(/\s+/g, '_');
  return normalized === 'DIRTY' ? 'CLEANING' : normalized;
};

const ensureRoomWorkRequest = async (client, room) => {
  const status = String(room.Status || '').toUpperCase();
  if (status !== 'CLEANING' && status !== 'MAINTENANCE') {
    return;
  }

  const requestType = status === 'MAINTENANCE' ? 'MAINTENANCE' : 'HOUSEKEEPING';
  const existing = await client.serviceRequests.findFirst({
    where: {
      RoomID: room.RoomID,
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
      RoomID: room.RoomID,
      GuestID: null,
      Type: requestType,
      Message: status === 'MAINTENANCE'
        ? 'Room status changed to MAINTENANCE.'
        : 'Room status changed to CLEANING.',
      Status: 'PENDING',
      Amount: 0,
    },
  });
};

const completeRoomWorkRequests = async (client, roomId) => {
  await client.serviceRequests.updateMany({
    where: {
      RoomID: roomId,
      Type: { in: HOUSEKEEPING_TYPES },
      Status: { not: 'COMPLETED' },
    },
    data: { Status: 'COMPLETED' },
  });
};

exports.getRooms = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { search, floor, roomType, status } = req.query;

    const where = {};
    if (search) where.RoomNumber = { contains: search };
    if (floor) where.Floor = parseInt(floor);
    if (roomType) where.RoomTypeID = parseInt(roomType);
    if (status) where.Status = normalizeRoomStatus(status);

    const [rooms, totalCount] = await Promise.all([
      prisma.rooms.findMany({
        where,
        skip,
        take: limit,
        orderBy: { RoomNumber: 'asc' },
        include: { RoomType: true }
      }),
      prisma.rooms.count({ where })
    ]);

    res.json({
      success: true,
      data: rooms,
      pagination: {
        totalCount,
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit)
      },
      message: "Rooms retrieved successfully"
    });
  } catch (error) {
    next(error);
  }
};

exports.getRoomById = async (req, res, next) => {
  try {
    const room = await prisma.rooms.findUnique({
      where: { RoomID: parseInt(req.params.id) },
      include: { RoomType: true }
    });
    
    if (!room) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }
    
    res.json({ success: true, data: room, message: 'Room retrieved' });
  } catch (error) {
    next(error);
  }
};

exports.updateRoomStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const normalizedStatus = normalizeRoomStatus(status);
    const updatedRoom = await prisma.$transaction(async (tx) => {
      const room = await tx.rooms.update({
        where: { RoomID: parseInt(req.params.id) },
        data: { Status: normalizedStatus },
        include: { RoomType: true }
      });

      if (normalizedStatus === 'CLEANING' || normalizedStatus === 'MAINTENANCE') {
        await ensureRoomWorkRequest(tx, room);
      }

      if (normalizedStatus === 'AVAILABLE') {
        await completeRoomWorkRequests(tx, room.RoomID);
      }

      return room;
    });

    await createInternalNotification(
      'Room Status Changed',
      `Room ${updatedRoom.RoomNumber} is now ${updatedRoom.Status}`,
      'room'
    );

    res.json({ success: true, data: updatedRoom, message: 'Room status updated' });
  } catch (error) {
    next(error);
  }
};

exports.createRoom = async (req, res, next) => {
  try {
    const { RoomNumber, Floor, Status, RoomTypeID } = req.body;
    const newRoom = await prisma.$transaction(async (tx) => {
      const room = await tx.rooms.create({
        data: {
          RoomNumber,
          Floor: parseInt(Floor),
          Status: Status ? normalizeRoomStatus(Status) : 'AVAILABLE',
          RoomTypeID: parseInt(RoomTypeID)
        },
        include: { RoomType: true }
      });

      await ensureRoomWorkRequest(tx, room);
      return room;
    });
    res.status(201).json({ success: true, data: newRoom, message: 'Room created successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updateRoom = async (req, res, next) => {
  try {
    const { RoomNumber, Floor, Status, RoomTypeID, Price, status, price } = req.body;
    
    // Check old status to see if it changed
    const oldRoom = await prisma.rooms.findUnique({
       where: { RoomID: parseInt(req.params.id) }
    });
    
    const updateStatus = Status || status;
    const updatePrice = Price || price;

    const data = {};
    if (RoomNumber) data.RoomNumber = RoomNumber;
    if (Floor) data.Floor = parseInt(Floor);
    if (updateStatus) data.Status = normalizeRoomStatus(updateStatus);
    if (RoomTypeID) data.RoomTypeID = parseInt(RoomTypeID);
    if (updatePrice) data.Price = parseFloat(updatePrice);

    if (req.file) {
      const baseUrl = process.env.VITE_API_URL || 'http://localhost:5000';
      data.ImageURL = `${baseUrl}/uploads/${req.file.filename}`;
    }

    const updatedRoom = await prisma.$transaction(async (tx) => {
      const room = await tx.rooms.update({
        where: { RoomID: parseInt(req.params.id) },
        data,
        include: { RoomType: true }
      });

      if (data.Status === 'CLEANING' || data.Status === 'MAINTENANCE') {
        await ensureRoomWorkRequest(tx, room);
      }

      if (data.Status === 'AVAILABLE') {
        await completeRoomWorkRequests(tx, room.RoomID);
      }

      return room;
    });
    
    if (oldRoom && oldRoom.Status !== updatedRoom.Status) {
       await createInternalNotification(
         'Room Status Changed',
         `Room ${updatedRoom.RoomNumber} is now ${updatedRoom.Status}`,
         'room'
       );
    }

    res.json({ success: true, data: updatedRoom, message: 'Room updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.deleteRoom = async (req, res, next) => {
  try {
    await prisma.rooms.delete({
      where: { RoomID: parseInt(req.params.id) }
    });
    res.json({ success: true, message: 'Room deleted successfully' });
  } catch (error) {
    next(error);
  }
};
