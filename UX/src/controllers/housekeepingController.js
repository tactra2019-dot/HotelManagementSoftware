const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');

// List Housekeeping Tasks
exports.getHousekeepingTasks = async (req, res, next) => {
  try {
    const tasks = await prisma.serviceRequests.findMany({
      where: { Type: 'HOUSEKEEPING' },
      include: { Room: true, Guest: true }
    });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// Lifecycle: Mark Task as Completed
exports.completeTask = async (req, res, next) => {
  try {
    const requestId = parseInt(req.params.id);
    let roomNumber = '';

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update ServiceRequests status to 'COMPLETED'
      const completedTask = await tx.serviceRequests.update({
        where: { RequestID: requestId },
        data: { Status: 'COMPLETED' },
        include: { Room: true }
      });
      
      roomNumber = completedTask.Room.RoomNumber;

      // 2. Sync Room: Auto-update related Room from 'CLEANING' to 'AVAILABLE'
      // We only do this if it's a Housekeeping task and the room is currently cleaning
      if (completedTask.Type === 'HOUSEKEEPING' && completedTask.Room.Status === 'CLEANING') {
        await tx.rooms.update({
          where: { RoomID: completedTask.RoomID },
          data: { Status: 'AVAILABLE' }
        });
      }

      return completedTask;
    });

    await createInternalNotification(
      'Housekeeping Completed',
      `Housekeeping finished Room ${roomNumber}`,
      'housekeeping'
    );

    res.json({ message: 'Housekeeping task completed and room inventory synchronized.', task: result });
  } catch (error) {
    next(error);
  }
};
