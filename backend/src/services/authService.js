const prisma = require('../utils/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { isAdminRole, normalizeLoginType, normalizeRole, toCurrentUser } = require('../utils/userDto');

const createAuthError = (status, error, message) => {
  const authError = new Error(message);
  authError.status = status;
  authError.code = error;
  return authError;
};

const signToken = (user) => {
  const role = normalizeRole(user.Role);
  return jwt.sign(
    { userId: user.UserID, role, username: user.Username }, 
    process.env.JWT_SECRET || 'dua_leo_super_secret', 
    { expiresIn: '1d' }
  );
};

exports.signToken = signToken;

exports.login = async ({ username, email, password, loginType }) => {
  const rawIdentifier = String(email ?? username ?? '').trim();
  const identifier = rawIdentifier.includes('@') ? rawIdentifier.toLowerCase() : rawIdentifier;
  const requestedLoginType = normalizeLoginType(loginType);

  if (!identifier || !password) {
    throw createAuthError(400, 'ValidationError', 'Email and password are required');
  }

  if (!requestedLoginType) {
    throw createAuthError(400, 'ValidationError', 'Login type must be ADMIN or GUEST');
  }

  const user = await prisma.users.findUnique({ where: { Username: identifier } });
  if (!user) {
    throw createAuthError(401, 'InvalidCredentials', 'Invalid credentials');
  }

  const valid = await bcrypt.compare(password, user.PasswordHash);
  if (!valid) {
    throw createAuthError(401, 'InvalidCredentials', 'Invalid credentials');
  }

  const role = normalizeRole(user.Role);
  if (!role) {
    throw createAuthError(403, 'InvalidRole', 'User role is not allowed');
  }

  if (requestedLoginType === 'ADMIN' && !isAdminRole(role)) {
    throw createAuthError(403, 'AccessDenied', 'Access denied. This account is not an administrator.');
  }

  if (requestedLoginType === 'GUEST' && isAdminRole(role)) {
    throw createAuthError(403, 'AccessDenied', 'Administrators must sign in using Admin Login.');
  }

  return {
    token: signToken(user),
    role,
    user: toCurrentUser(user),
  };
};
