const prisma = require('../utils/db');

exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await prisma.notifications.findMany({
      orderBy: { CreatedAt: 'desc' },
      take: 50 // Limit to 50 latest 
    });
    res.json({ success: true, data: notifications });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const notification = await prisma.notifications.update({
      where: { NotificationID: parseInt(id) },
      data: { IsRead: true }
    });
    res.json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    await prisma.notifications.updateMany({
      where: { IsRead: false },
      data: { IsRead: true }
    });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

// Internal utility to create notification
exports.createInternalNotification = async (title, message, type = 'info') => {
  try {
    const notification = await prisma.notifications.create({
      data: { Title: title, Message: message, Type: type }
    });
    
    if (global.io) {
      global.io.emit('newNotification', notification);
    }
  } catch (error) {
    console.error('Failed to create internal notification', error);
  }
};
