const normalizeRole = (role) => String(role || '').trim().toUpperCase();

const normalizeLoginType = (loginType) => {
  const normalized = normalizeRole(loginType);
  return normalized === 'ADMIN' || normalized === 'GUEST' ? normalized : null;
};

const isAdminRole = (role) => normalizeRole(role) === 'ADMIN';

const toIsoDateOnly = (value) => {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
};

const getGuestProfile = (user) => user?.GuestProfile || null;

const toCurrentUser = (user) => {
  const guestProfile = getGuestProfile(user);
  const role = normalizeRole(user.Role);
  const fullName = user.FullName || guestProfile?.FullName || '';
  const email = guestProfile?.Email || user.Username;

  return {
    UserID: user.UserID,
    Username: user.Username,
    Email: email,
    FullName: fullName,
    Role: role,
    Avatar: user.Avatar || '',
    DateOfBirth: toIsoDateOnly(guestProfile?.DateOfBirth),
    PhoneNumber: guestProfile?.PhoneNumber || null,
    IdentityNumber: guestProfile?.IdentityNumber || null,
    Address: guestProfile?.Address || null,
  };
};

module.exports = {
  isAdminRole,
  normalizeLoginType,
  normalizeRole,
  toCurrentUser,
};
