const prisma = require('../utils/db');
const bcrypt = require('bcryptjs');
const authService = require('../services/authService');

const DEFAULT_GUEST_AVATAR = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=400&auto=format&fit=crop';

const toRegisterUserResponse = (user) => ({
  UserID: user.UserID,
  Username: user.Username,
  FullName: user.FullName || '',
  Role: user.Role,
  Avatar: user.Avatar || '',
});

exports.login = async (req, res, next) => {
  try {
    const authResult = await authService.login(req.body || {});

    res.json({
      success: true,
      message: 'Login successful',
      ...authResult
    });

  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        error: error.code || 'AuthenticationError',
        message: error.message,
      });
    }
    next(error);
  }
};

exports.registerGuest = async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName ?? req.body.FullName ?? '').trim();
    const email = String(req.body.email ?? req.body.Email ?? req.body.username ?? req.body.Username ?? '').trim().toLowerCase();
    const phoneNumber = String(req.body.phoneNumber ?? req.body.PhoneNumber ?? req.body.phone ?? '').trim();
    const password = String(req.body.password ?? req.body.Password ?? '');
    const confirmPasswordValue = req.body.confirmPassword ?? req.body.ConfirmPassword;
    const confirmPassword = confirmPasswordValue === undefined ? undefined : String(confirmPasswordValue);
    const identityNumber = String(req.body.identityNumber ?? req.body.IdentityNumber ?? '').trim() || null;
    const nationality = String(req.body.nationality ?? req.body.Nationality ?? '').trim() || null;
    const address = String(req.body.address ?? req.body.Address ?? '').trim() || null;
    const avatar = String(req.body.avatar ?? req.body.Avatar ?? '').trim() || DEFAULT_GUEST_AVATAR;
    const dobValue = req.body.dateOfBirth ?? req.body.DateOfBirth ?? null;
    const dateOfBirth = dobValue ? new Date(dobValue) : null;

    if (!fullName || !email || !phoneNumber || !password) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Full name, email, phone, and password are required' });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Password must be at least 6 characters' });
    }

    if (dateOfBirth && Number.isNaN(dateOfBirth.getTime())) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Date of birth must be a valid date' });
    }

    const existingUser = await prisma.users.findUnique({ where: { Username: email } });
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'Email already registered', message: 'Email already registered' });
    }

    const existingGuest = await prisma.guests.findUnique({ where: { Email: email } });
    if (existingGuest?.UserID) {
      return res.status(409).json({ success: false, error: 'Email already registered', message: 'Email already registered' });
    }

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.users.create({
        data: {
          Username: email,
          PasswordHash: await bcrypt.hash(password, 10),
          FullName: fullName,
          Role: 'GUEST',
          Avatar: avatar,
        },
      });

      const guestData = {
        FullName: fullName,
        Email: email,
        PhoneNumber: phoneNumber,
        IdentityNumber: identityNumber,
        Nationality: nationality,
        Address: address,
        DateOfBirth: dateOfBirth,
        UserID: createdUser.UserID,
      };

      if (existingGuest) {
        await tx.guests.update({
          where: { GuestID: existingGuest.GuestID },
          data: guestData,
        });
      } else {
        await tx.guests.create({ data: guestData });
      }

      return createdUser;
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: toRegisterUserResponse(user),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, error: 'Email already registered', message: 'Email already registered' });
    }
    next(error);
  }
};
