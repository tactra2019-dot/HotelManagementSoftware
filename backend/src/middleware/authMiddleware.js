const jwt = require('jsonwebtoken');
const prisma = require('../utils/db');
const { normalizeRole } = require('../utils/userDto');

exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dua_leo_super_secret');
    const userId = Number(decoded.userId ?? decoded.UserID);

    if (!userId) {
      return res.status(401).json({ error: 'Not authorized, invalid token payload' });
    }

    const user = await prisma.users.findUnique({
      where: { UserID: userId },
    });

    if (!user) {
      return res.status(401).json({ error: 'Not authorized, user no longer exists' });
    }

    const role = normalizeRole(user.Role);
    if (!role) {
      return res.status(403).json({ error: 'Not authorized, invalid user role' });
    }

    req.user = {
      ...decoded,
      userId: user.UserID,
      UserID: user.UserID,
      username: user.Username,
      role,
      fullName: user.FullName,
      avatar: user.Avatar,
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Not authorized, token failed' });
  }
};

exports.requireRole = (...allowedRoles) => {
  const allowed = allowedRoles.map(normalizeRole).filter(Boolean);

  return (req, res, next) => {
    const role = normalizeRole(req.user?.role || req.user?.Role);

    if (!role || !allowed.includes(role)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'You do not have permission to access this resource',
      });
    }

    next();
  };
};

exports.requireAdmin = exports.requireRole('ADMIN');
