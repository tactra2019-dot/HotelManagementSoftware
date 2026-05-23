const prisma = require('../utils/db');

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await prisma.settings.findFirst();
    
    // Create default if none exists
    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          Notifications: JSON.stringify({ email: true, booking: true, maintenance: false })
        }
      });
    }

    res.json({ success: true, data: settings, message: 'Settings retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const { hotelName, email, phone, address, currency, language, defaultRoomPrice, notifications } = req.body;
    
    let settings = await prisma.settings.findFirst();
    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          Notifications: JSON.stringify({ email: true, booking: true, maintenance: false })
        }
      });
    }

    const dataToUpdate = {};
    if (hotelName !== undefined) dataToUpdate.HotelName = hotelName;
    if (email !== undefined) dataToUpdate.Email = email;
    if (phone !== undefined) dataToUpdate.Phone = phone;
    if (address !== undefined) dataToUpdate.Address = address;
    if (currency !== undefined) dataToUpdate.Currency = currency;
    if (language !== undefined) dataToUpdate.Language = language;
    if (defaultRoomPrice !== undefined) dataToUpdate.DefaultRoomPrice = parseFloat(defaultRoomPrice);
    if (notifications !== undefined) {
      dataToUpdate.Notifications = typeof notifications === 'string' ? notifications : JSON.stringify(notifications);
    }

    const updatedSettings = await prisma.settings.update({
      where: { SettingID: settings.SettingID },
      data: dataToUpdate
    });

    res.json({ success: true, data: updatedSettings, message: 'Settings updated successfully' });
  } catch (error) {
    next(error);
  }
};
