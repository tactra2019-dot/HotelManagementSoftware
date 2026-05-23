const prisma = require('../utils/db');
const { parsePositiveInteger, resolveGuestForRequest } = require('../utils/guestResolver');

const guestInclude = {
  User: {
    select: {
      UserID: true,
      Username: true,
      FullName: true,
      Role: true,
      Avatar: true,
    },
  },
  Bookings: {
    include: {
      Room: { include: { RoomType: true } },
    },
    orderBy: { CheckInDate: 'desc' },
  },
  ServiceRequests: {
    include: { Room: true },
    orderBy: { CreatedAt: 'desc' },
  },
};

exports.getGuests = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = search
      ? {
          OR: [
            { FullName: { contains: search } },
            { PhoneNumber: { contains: search } },
            { Email: { contains: search } },
          ],
        }
      : {};

    const guests = await prisma.guests.findMany({
      where,
      orderBy: { GuestID: 'desc' },
      include: guestInclude,
    });

    res.json({ success: true, data: guests, message: 'Guests retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getMyGuestProfile = async (req, res, next) => {
  try {
    const guest = await resolveGuestForRequest(req);
    if (!guest) {
      return res.status(404).json({ success: false, error: 'NotFound', message: 'Guest profile not found' });
    }

    const fullGuest = await prisma.guests.findUnique({
      where: { GuestID: guest.GuestID },
      include: guestInclude,
    });

    res.json({ success: true, data: fullGuest, message: 'Guest profile retrieved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.createGuest = async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName ?? req.body.FullName ?? '').trim();
    const phoneNumber = String(req.body.phone ?? req.body.PhoneNumber ?? '').trim();
    const email = String(req.body.email ?? req.body.Email ?? '').trim() || null;
    const identityNumber = String(req.body.identityNumber ?? req.body.IdentityNumber ?? '').trim() || null;
    const nationality = String(req.body.nationality ?? req.body.Nationality ?? '').trim() || null;
    const address = String(req.body.address ?? req.body.Address ?? '').trim() || null;
    const dobValue = req.body.dateOfBirth ?? req.body.DateOfBirth ?? null;
    const dateOfBirth = dobValue ? new Date(dobValue) : null;

    if (!fullName || !phoneNumber) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Full name and phone number are required' });
    }

    if (dateOfBirth && Number.isNaN(dateOfBirth.getTime())) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Date of birth must be valid' });
    }

    const guestData = {
      FullName: fullName,
      PhoneNumber: phoneNumber,
    };

    if (email) {
      guestData.Email = email;
    }
    if (identityNumber) {
      guestData.IdentityNumber = identityNumber;
    }
    if (nationality) {
      guestData.Nationality = nationality;
    }
    if (address) {
      guestData.Address = address;
    }
    if (dateOfBirth) {
      guestData.DateOfBirth = dateOfBirth;
    }

    const guest = email
      ? await prisma.guests.upsert({
          where: { Email: email },
          update: {
            FullName: fullName,
            PhoneNumber: phoneNumber,
            IdentityNumber: identityNumber,
            Nationality: nationality,
            Address: address,
            DateOfBirth: dateOfBirth,
          },
          create: guestData,
          include: guestInclude,
        })
      : await prisma.guests.create({
          data: guestData,
          include: guestInclude,
        });

    res.status(201).json({ success: true, data: guest, message: 'Guest saved successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updateGuest = async (req, res, next) => {
  try {
    const id = parsePositiveInteger(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Invalid guest ID' });
    }

    const data = {};
    if (req.body.fullName !== undefined || req.body.FullName !== undefined) {
      data.FullName = String(req.body.fullName ?? req.body.FullName).trim();
    }
    if (req.body.phone !== undefined || req.body.PhoneNumber !== undefined) {
      data.PhoneNumber = String(req.body.phone ?? req.body.PhoneNumber).trim();
    }
    if (req.body.email !== undefined || req.body.Email !== undefined) {
      data.Email = String(req.body.email ?? req.body.Email).trim() || null;
    }
    if (req.body.identityNumber !== undefined || req.body.IdentityNumber !== undefined) {
      data.IdentityNumber = String(req.body.identityNumber ?? req.body.IdentityNumber).trim() || null;
    }
    if (req.body.nationality !== undefined || req.body.Nationality !== undefined) {
      data.Nationality = String(req.body.nationality ?? req.body.Nationality).trim() || null;
    }
    if (req.body.address !== undefined || req.body.Address !== undefined) {
      data.Address = String(req.body.address ?? req.body.Address).trim() || null;
    }
    if (req.body.dateOfBirth !== undefined || req.body.DateOfBirth !== undefined) {
      const dateOfBirth = new Date(req.body.dateOfBirth ?? req.body.DateOfBirth);
      if (Number.isNaN(dateOfBirth.getTime())) {
        return res.status(400).json({ success: false, error: 'ValidationError', message: 'Date of birth must be valid' });
      }
      data.DateOfBirth = dateOfBirth;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'No valid fields provided for update' });
    }

    const guest = await prisma.guests.update({
      where: { GuestID: id },
      data,
      include: guestInclude,
    });

    res.json({ success: true, data: guest, message: 'Guest updated successfully' });
  } catch (error) {
    next(error);
  }
};
