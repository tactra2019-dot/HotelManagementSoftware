const prisma = require('./db');
const { isAdminRole } = require('./userDto');

const parsePositiveInteger = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const getAuthUserId = (req) => parsePositiveInteger(req.user?.userId ?? req.user?.UserID);

const getAuthenticatedUser = async (req, client = prisma) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    return null;
  }

  return client.users.findUnique({
    where: { UserID: userId },
  });
};

const resolveGuestForRequest = async (req, client = prisma) => {
  const user = await getAuthenticatedUser(req, client);
  if (!user) {
    return null;
  }

  const existingGuest = await client.guests.findFirst({
    where: {
      OR: [
        { UserID: user.UserID },
        { Email: user.Username },
      ],
    },
  });

  if (existingGuest) {
    return existingGuest;
  }

  if (isAdminRole(user.Role)) {
    return null;
  }

  return client.guests.create({
    data: {
      FullName: user.FullName || user.Username,
      Email: user.Username,
      PhoneNumber: 'N/A',
      UserID: user.UserID,
    },
  });
};

module.exports = {
  getAuthUserId,
  getAuthenticatedUser,
  parsePositiveInteger,
  resolveGuestForRequest,
};
