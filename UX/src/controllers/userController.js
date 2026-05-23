const prisma = require('../utils/db');
const bcrypt = require('bcryptjs');

exports.updateProfile = async (req, res, next) => {
  try {
    // Determine the values to update
    const { name } = req.body;
    
    // In a real application, you'd get the UserID from the verified JWT (req.user)
    // For this prototype, we'll update the explicit admin user (tactra2019@gmail.com) 
    // or just the first user we find if we don't have request.user wired perfectly yet.
    
    let userId = req.user?.UserID;
    
    if (!userId) {
       const defaultUser = await prisma.users.findFirst();
       if (!defaultUser) {
           return res.status(404).json({ success: false, error: 'UserNotFound', message: 'No user found to update.'});
       }
       userId = defaultUser.UserID;
    }

    const dataToUpdate = {};
    if (name) dataToUpdate.FullName = name;

    // If an image was uploaded, store the URL
    if (req.file) {
      const baseUrl = process.env.VITE_API_URL || 'http://localhost:5000';
      dataToUpdate.Avatar = `${baseUrl}/uploads/avatar/${req.file.filename}`;
    }

    const updatedUser = await prisma.users.update({
      where: { UserID: userId },
      data: dataToUpdate,
    });
    
    // hide password hash before sending
    const { PasswordHash, ...userResponseData } = updatedUser;

    res.json({ success: true, data: userResponseData, message: 'Profile updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Current and new password are required' });
    }

    let userId = req.user?.UserID;
    if (!userId) {
       const defaultUser = await prisma.users.findFirst();
       if (!defaultUser) {
           return res.status(404).json({ success: false, error: 'UserNotFound', message: 'No user found.'});
       }
       userId = defaultUser.UserID;
    }

    const user = await prisma.users.findUnique({ where: { UserID: userId } });
    if (!user) return res.status(404).json({ success: false, error: 'UserNotFound', message: 'User not found' });

    // Compare passwords
    const isMatch = await bcrypt.compare(currentPassword, user.PasswordHash);
    if (!isMatch && currentPassword !== user.PasswordHash) { // also check plain text for temp prototype seed compatibility
      return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Incorrect current password' });
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    await prisma.users.update({
      where: { UserID: userId },
      data: { PasswordHash: newPasswordHash }
    });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};
