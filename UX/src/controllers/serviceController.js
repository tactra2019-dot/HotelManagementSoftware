const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');

exports.createServiceRequest = async (req, res, next) => {
  try {
    const { RoomID, GuestID, Type, Status } = req.body;

    const room = await prisma.rooms.findUnique({ where: { RoomID: parseInt(RoomID) } });

    const newRequest = await prisma.serviceRequests.create({
      data: {
        RoomID: parseInt(RoomID),
        GuestID: GuestID ? parseInt(GuestID) : null,
        Type: Type || 'OTHER',
        Status: Status || 'PENDING'
      }
    });

    await createInternalNotification(
      'Guest Service Requested',
      `Room ${room ? room.RoomNumber : RoomID} requested ${Type}`,
      'service'
    );

    res.status(201).json({ success: true, data: newRequest, message: 'Service request created' });
  } catch (error) {
    next(error);
  }
};
