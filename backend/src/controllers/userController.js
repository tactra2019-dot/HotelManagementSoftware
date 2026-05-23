const prisma = require('../utils/db');
const bcrypt = require('bcryptjs');
const { isAdminRole, toCurrentUser } = require('../utils/userDto');

const getAuthenticatedUserId = (req) => {
  const userId = Number(req.user?.UserID ?? req.user?.userId);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
};

const getUploadBaseUrl = (req) => {
  if (process.env.PUBLIC_URL) {
    return process.env.PUBLIC_URL.replace(/\/$/, '');
  }

  return `${req.protocol}://${req.get('host')}`;
};

const userProfileInclude = {
  GuestProfile: true,
};

const getUserWithProfile = (userId, client = prisma) => {
  return client.users.findUnique({
    where: { UserID: userId },
    include: userProfileInclude,
  });
};

const parseNullableString = (value) => {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = String(value ?? '').trim();
  return trimmed || null;
};

const parseOptionalDate = (value) => {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || String(value).trim() === '') {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'INVALID_DATE';
  }
  return date;
};

exports.getMe = async (req, res, next) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Authentication is required' });
    }

    const user = await getUserWithProfile(userId);

    if (!user) {
      return res.status(404).json({ success: false, error: 'UserNotFound', message: 'User not found' });
    }

    res.json({ success: true, data: toCurrentUser(user), user: toCurrentUser(user), message: 'Current user retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updateMe = async (req, res, next) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Authentication is required' });
    }

    const body = req.body || {};
    const userDataToUpdate = {};
    const guestDataToUpdate = {};
    const fullName = body.FullName ?? body.fullName ?? body.name;
    if (fullName !== undefined) {
      const normalizedName = String(fullName).trim();
      if (!normalizedName) {
        return res.status(400).json({ success: false, error: 'ValidationError', message: 'Full name cannot be empty' });
      }
      userDataToUpdate.FullName = normalizedName;
      guestDataToUpdate.FullName = normalizedName;
    }

    if (req.file) {
      userDataToUpdate.Avatar = `${getUploadBaseUrl(req)}/uploads/avatar/${req.file.filename}`;
    } else if (body.Avatar !== undefined || body.avatar !== undefined) {
      userDataToUpdate.Avatar = String(body.Avatar ?? body.avatar ?? '').trim();
    }

    const phoneNumber = parseNullableString(body.PhoneNumber ?? body.phoneNumber ?? body.phone);
    if (phoneNumber !== undefined) {
      guestDataToUpdate.PhoneNumber = phoneNumber || '';
    }

    const identityNumber = parseNullableString(body.IdentityNumber ?? body.identityNumber);
    if (identityNumber !== undefined) {
      guestDataToUpdate.IdentityNumber = identityNumber;
    }

    const address = parseNullableString(body.Address ?? body.address);
    if (address !== undefined) {
      guestDataToUpdate.Address = address;
    }

    const dateOfBirth = parseOptionalDate(body.DateOfBirth ?? body.dateOfBirth);
    if (dateOfBirth === 'INVALID_DATE') {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Date of birth must be a valid date' });
    }
    if (dateOfBirth !== undefined) {
      guestDataToUpdate.DateOfBirth = dateOfBirth;
    }

    const currentUser = await getUserWithProfile(userId);
    if (!currentUser) {
      return res.status(404).json({ success: false, error: 'UserNotFound', message: 'User not found' });
    }

    const shouldPersistGuestProfile = Object.keys(guestDataToUpdate).length > 0 && !isAdminRole(currentUser.Role);

    if (Object.keys(userDataToUpdate).length === 0 && !shouldPersistGuestProfile) {
      if (!currentUser) {
        return res.status(404).json({ success: false, error: 'UserNotFound', message: 'User not found' });
      }
      return res.json({ success: true, data: toCurrentUser(currentUser), user: toCurrentUser(currentUser), message: 'No profile changes submitted' });
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      if (Object.keys(userDataToUpdate).length > 0) {
        await tx.users.update({
          where: { UserID: userId },
          data: userDataToUpdate,
        });
      }

      if (shouldPersistGuestProfile) {
        const guestPayload = {
          FullName: guestDataToUpdate.FullName || currentUser.FullName || currentUser.Username,
          PhoneNumber: guestDataToUpdate.PhoneNumber ?? currentUser.GuestProfile?.PhoneNumber ?? '',
          Email: currentUser.GuestProfile?.Email || currentUser.Username,
          UserID: currentUser.UserID,
          ...guestDataToUpdate,
        };

        if (currentUser.GuestProfile) {
          await tx.guests.update({
            where: { GuestID: currentUser.GuestProfile.GuestID },
            data: guestDataToUpdate,
          });
        } else {
          await tx.guests.create({
            data: guestPayload,
          });
        }
      }

      return getUserWithProfile(userId, tx);
    });

    res.json({ success: true, data: toCurrentUser(updatedUser), user: toCurrentUser(updatedUser), message: 'Profile updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = exports.updateMe;

exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Current and new password are required' });
    }

    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Authentication is required' });
    }

    const user = await prisma.users.findUnique({ where: { UserID: userId } });
    if (!user) return res.status(404).json({ success: false, error: 'UserNotFound', message: 'User not found' });

    // Compare passwords
    const isMatch = await bcrypt.compare(currentPassword, user.PasswordHash);
    if (!isMatch) {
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
