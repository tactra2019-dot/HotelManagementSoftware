const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');
const { parsePositiveInteger, resolveGuestForRequest } = require('../utils/guestResolver');

const requestInclude = {
  Room: { include: { RoomType: true } },
  Guest: true,
};

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const normalizeStatus = (status) => String(status || 'PENDING').trim().toUpperCase().replace(/\s+/g, '_');
const normalizeType = (type) => String(type || 'OTHER').trim().toUpperCase().replace(/\s+/g, '_');
const HOUSEKEEPING_TYPES = ['HOUSEKEEPING', 'CLEANING', 'DEEP_CLEAN', 'MAINTENANCE'];
const ACTIVE_BOOKING_STATUSES = ['CHECKED_IN'];
const SERVICE_CHARGE_BY_TYPE = {
  ROOM_SERVICE: 45,
  LAUNDRY: 30,
  CHAUFFEUR_PICKUP: 120,
  EXTRA_TOWELS: 0,
  CLEANING: 0,
  HOUSEKEEPING: 0,
  DEEP_CLEAN: 0,
  MAINTENANCE: 0,
  OTHER: 0,
};

const parseAmount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

const getServiceAmount = (type, suppliedAmount) => {
  const parsedAmount = parseAmount(suppliedAmount);
  if (parsedAmount !== null) {
    return parsedAmount;
  }

  return SERVICE_CHARGE_BY_TYPE[type] ?? SERVICE_CHARGE_BY_TYPE.OTHER;
};

const resolveRoom = async (client, value) => {
  const numericId = parsePositiveInteger(value);
  if (numericId) {
    const roomById = await client.rooms.findUnique({
      where: { RoomID: numericId },
      include: { RoomType: true },
    });

    if (roomById) {
      return roomById;
    }
  }

  const roomNumber = String(value || '').trim();
  if (!roomNumber) {
    return null;
  }

  return client.rooms.findUnique({
    where: { RoomNumber: roomNumber },
    include: { RoomType: true },
  });
};

const findActiveBookingForService = async (client, { roomId, guestId }) => {
  const where = {
    RoomID: roomId,
    Status: { in: ACTIVE_BOOKING_STATUSES },
  };

  if (guestId) {
    where.GuestID = guestId;
  }

  return client.bookings.findFirst({
    where,
    orderBy: { BookingID: 'desc' },
    select: { BookingID: true },
  });
};

const ensureRoomWorkRequest = async (client, room) => {
  const roomStatus = String(room.Status || '').toUpperCase();
  if (roomStatus !== 'CLEANING' && roomStatus !== 'MAINTENANCE') {
    return null;
  }

  const requestType = roomStatus === 'MAINTENANCE' ? 'MAINTENANCE' : 'HOUSEKEEPING';
  const existing = await client.serviceRequests.findFirst({
    where: {
      RoomID: room.RoomID,
      Type: { in: HOUSEKEEPING_TYPES },
      Status: { not: 'COMPLETED' },
    },
    select: { RequestID: true },
  });

  if (existing) {
    return existing;
  }

  return client.serviceRequests.create({
    data: {
      RoomID: room.RoomID,
      GuestID: null,
      Type: requestType,
      Message: roomStatus === 'MAINTENANCE'
        ? 'Room status is MAINTENANCE and requires maintenance follow-up.'
        : 'Room status is CLEANING and requires housekeeping follow-up.',
      Status: 'PENDING',
      Amount: 0,
    },
  });
};

exports.getServiceRequests = async (req, res, next) => {
  try {
    const requests = await prisma.serviceRequests.findMany({
      orderBy: { CreatedAt: 'desc' },
      include: requestInclude,
    });

    res.json({ success: true, data: requests, message: 'Service requests retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getMyServiceRequests = async (req, res, next) => {
  try {
    const guest = await resolveGuestForRequest(req);
    if (!guest) {
      return res.json({ success: true, data: [], message: 'No guest profile found for this user' });
    }

    const requests = await prisma.serviceRequests.findMany({
      where: { GuestID: guest.GuestID },
      orderBy: { CreatedAt: 'desc' },
      include: requestInclude,
    });

    res.json({ success: true, data: requests, message: 'Guest service requests retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getHousekeepingRequests = async (req, res, next) => {
  try {
    const requests = await prisma.$transaction(async (tx) => {
      const roomsNeedingWork = await tx.rooms.findMany({
        where: { Status: { in: ['CLEANING', 'MAINTENANCE'] } },
        include: { RoomType: true },
      });

      for (const room of roomsNeedingWork) {
        await ensureRoomWorkRequest(tx, room);
      }

      return tx.serviceRequests.findMany({
        where: {
          Type: { in: HOUSEKEEPING_TYPES },
          Status: { not: 'COMPLETED' },
        },
        orderBy: { CreatedAt: 'desc' },
        include: requestInclude,
      });
    });

    res.json({ success: true, data: requests, message: 'Housekeeping requests retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.createServiceRequest = async (req, res, next) => {
  try {
    const {
      RoomID,
      roomId,
      RoomNumber,
      roomNumber,
      GuestID,
      guestId,
      Type,
      type,
      Status,
      status,
      AssignedTo,
      assignedTo,
      Amount,
      amount,
      Message,
      message,
      details,
    } = req.body;

    const roomLookupValue = RoomID ?? roomId ?? RoomNumber ?? roomNumber;
    const requestType = normalizeType(Type ?? type);
    const requestStatus = normalizeStatus(Status ?? status);
    const requestMessage = String(Message ?? message ?? details ?? '').trim() || null;
    const requestAssignedTo = String(AssignedTo ?? assignedTo ?? '').trim() || null;
    const requestAmount = getServiceAmount(requestType, Amount ?? amount);

    if (!roomLookupValue) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'RoomID or RoomNumber is required' });
    }

    const room = await resolveRoom(prisma, roomLookupValue);
    if (!room) {
      return res.status(404).json({ success: false, error: 'RoomNotFound', message: 'Room not found' });
    }

    let resolvedGuestId = parsePositiveInteger(GuestID ?? guestId);
    if (!resolvedGuestId) {
      const guest = await resolveGuestForRequest(req);
      resolvedGuestId = guest?.GuestID ?? null;
    }

    if (resolvedGuestId) {
      const guest = await prisma.guests.findUnique({
        where: { GuestID: resolvedGuestId },
        select: { GuestID: true },
      });

      if (!guest) {
        return res.status(404).json({ success: false, error: 'GuestNotFound', message: 'Guest not found' });
      }
    }

    const newRequest = await prisma.$transaction(async (tx) => {
      const createdRequest = await tx.serviceRequests.create({
        data: {
          RoomID: room.RoomID,
          GuestID: resolvedGuestId,
          Type: requestType,
          Message: requestMessage,
          Status: requestStatus,
          AssignedTo: requestAssignedTo,
          Amount: requestAmount,
        },
        include: requestInclude,
      });

      if (requestAmount > 0) {
        const activeBooking = await findActiveBookingForService(tx, {
          roomId: room.RoomID,
          guestId: resolvedGuestId,
        });

        if (activeBooking) {
          await tx.financialLogs.create({
            data: {
              BookingID: activeBooking.BookingID,
              Amount: requestAmount,
              Date: new Date(),
              Status: 'UNPAID',
              Description: `${requestType.replace(/_/g, ' ')} request for Room ${room.RoomNumber}`,
            },
          });
        }
      }

      return createdRequest;
    });

    await createInternalNotification(
      'Guest Service Requested',
      `Room ${room.RoomNumber} requested ${requestType.replace(/_/g, ' ')}`,
      'service'
    );

    res.status(201).json({ success: true, data: newRequest, message: 'Service request created successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updateServiceRequest = async (req, res, next) => {
  try {
    const id = parsePositiveInteger(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid service request ID' });
    }

    const existing = await prisma.serviceRequests.findUnique({
      where: { RequestID: id },
      include: requestInclude,
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: 'NotFound', message: 'Service request not found' });
    }

    const data = {};
    if (req.body.Type !== undefined || req.body.type !== undefined) data.Type = normalizeType(req.body.Type ?? req.body.type);
    if (req.body.Status !== undefined || req.body.status !== undefined) data.Status = normalizeStatus(req.body.Status ?? req.body.status);
    if (req.body.AssignedTo !== undefined || req.body.assignedTo !== undefined) {
      data.AssignedTo = String(req.body.AssignedTo ?? req.body.assignedTo ?? '').trim() || null;
    }
    if (req.body.Amount !== undefined || req.body.amount !== undefined) {
      const parsedAmount = parseAmount(req.body.Amount ?? req.body.amount);
      if (parsedAmount === null) {
        return res.status(400).json({ success: false, error: 'ValidationError', message: 'Amount must be zero or greater' });
      }
      data.Amount = parsedAmount;
    }
    if (req.body.Message !== undefined || req.body.message !== undefined || req.body.details !== undefined) {
      data.Message = String(req.body.Message ?? req.body.message ?? req.body.details ?? '').trim() || null;
    }

    const roomValue = req.body.RoomID ?? req.body.roomId ?? req.body.RoomNumber ?? req.body.roomNumber;
    if (roomValue !== undefined) {
      const room = await resolveRoom(prisma, roomValue);
      if (!room) {
        return res.status(404).json({ success: false, error: 'RoomNotFound', message: 'Room not found' });
      }
      data.RoomID = room.RoomID;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'No valid fields provided for update' });
    }

    const updated = await prisma.serviceRequests.update({
      where: { RequestID: id },
      data,
      include: requestInclude,
    });

    if (
      HOUSEKEEPING_TYPES.includes(updated.Type) &&
      updated.Status === 'COMPLETED' &&
      ['CLEANING', 'MAINTENANCE'].includes(String(updated.Room.Status || '').toUpperCase())
    ) {
      await prisma.rooms.update({
        where: { RoomID: updated.RoomID },
        data: { Status: 'AVAILABLE' },
      });
    }

    res.json({ success: true, data: updated, message: 'Service request updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.completeServiceRequest = async (req, res, next) => {
  req.body = { ...req.body, status: 'COMPLETED' };
  return exports.updateServiceRequest(req, res, next);
};
