import { PrismaClient } from '@prisma/client';
import { getRoomImageForSeed, getRoomTypeFallbackImage } from './roomImages';

const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const HOTEL_NAME = 'Dua Leo Luxury Hotel';

const daysFromNow = (days: number, hour = 12, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const nightsBetween = (checkInDate: Date, checkOutDate: Date) => {
  const msPerNight = 1000 * 60 * 60 * 24;
  return Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / msPerNight));
};

const buildBookingTotal = (nightlyRate: number, checkInDate: Date, checkOutDate: Date) => {
  return nightlyRate * nightsBetween(checkInDate, checkOutDate);
};

async function resetDatabase() {
  console.log('Clearing existing data...');

  await prisma.$transaction([
    prisma.financialLogs.deleteMany(),
    prisma.serviceRequests.deleteMany(),
    prisma.bookings.deleteMany(),
    prisma.supportTickets.deleteMany(),
    prisma.notifications.deleteMany(),
    prisma.settings.deleteMany(),
    prisma.rooms.deleteMany(),
    prisma.roomTypes.deleteMany(),
    prisma.guests.deleteMany(),
    prisma.users.deleteMany(),
  ]);
}

async function main() {
  console.log(`Seeding ${HOTEL_NAME}...`);

  await resetDatabase();

  console.log('Creating hotel settings...');
  await prisma.settings.create({
    data: {
      HotelName: HOTEL_NAME,
      Email: 'reservations@dualeoluxuryhotel.com',
      Phone: '+84 28 3822 6868',
      Address: '88 Nguyen Hue Boulevard, District 1, Ho Chi Minh City, Vietnam',
      Currency: 'USD',
      Language: 'en-US',
      DefaultRoomPrice: 340,
      Notifications: JSON.stringify({
        email: true,
        booking: true,
        maintenance: true,
      }),
    },
  });

  console.log('Creating users and mirrored guest profiles...');

  const adminUser = await prisma.users.create({
    data: {
      Username: 'tactra2019@gmail.com',
      PasswordHash: await bcrypt.hash('06022006', 10),
      FullName: 'Hotel Administrator',
      Role: 'ADMIN',
      Avatar: 'https://i.pinimg.com/736x/7f/58/1b/7f581bc6dcde5813f149b66def5b40a8.jpg',
    },
  });

  const guestSeeds = [
    {
      key: 'testGuest',
      fullName: 'Test Guest',
      email: 'guest@gmail.com',
      phoneNumber: '+1 555 0100',
      password: '123456',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=400&auto=format&fit=crop',
    },
    {
      key: 'ava',
      fullName: 'Ava Sinclair',
      email: 'ava.sinclair@dualeo.test',
      phoneNumber: '+1 305 555 0182',
      password: 'AvaStay2026!',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop',
    },
    {
      key: 'liam',
      fullName: 'Liam Chen',
      email: 'liam.chen@dualeo.test',
      phoneNumber: '+65 8123 4456',
      password: 'LiamStay2026!',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop',
    },
    {
      key: 'sofia',
      fullName: 'Sofia Laurent',
      email: 'sofia.laurent@dualeo.test',
      phoneNumber: '+33 6 81 24 55 19',
      password: 'SofiaStay2026!',
      avatar: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?q=80&w=400&auto=format&fit=crop',
    },
  ];

  const guestUsersByKey: Record<string, any> = {};
  const guestsByKey: Record<string, any> = {};

  // The schema does not directly relate Users to Guests, so we seed mirrored
  // profiles with matching names and emails to keep auth and hotel records aligned.
  for (const guestSeed of guestSeeds) {
    guestUsersByKey[guestSeed.key] = await prisma.users.create({
      data: {
        Username: guestSeed.email,
        PasswordHash: await bcrypt.hash(guestSeed.password, 10),
        FullName: guestSeed.fullName,
        Role: 'GUEST',
        Avatar: guestSeed.avatar,
      },
    });

    guestsByKey[guestSeed.key] = await prisma.guests.create({
      data: {
        FullName: guestSeed.fullName,
        Email: guestSeed.email,
        PhoneNumber: guestSeed.phoneNumber,
        UserID: guestUsersByKey[guestSeed.key].UserID,
      },
    });
  }

  console.log('Creating room types...');
  const roomTypeSeeds = [
    {
      key: 'deluxe',
      TypeName: 'Deluxe',
      Price: 340,
      MaxPersons: 2,
      ImageURL: getRoomTypeFallbackImage('deluxe'),
    },
    {
      key: 'suite',
      TypeName: 'Suite',
      Price: 690,
      MaxPersons: 4,
      ImageURL: getRoomTypeFallbackImage('suite'),
    },
    {
      key: 'penthouse',
      TypeName: 'Penthouse',
      Price: 1650,
      MaxPersons: 6,
      ImageURL: getRoomTypeFallbackImage('penthouse'),
    },
  ];

  const roomTypesByKey: Record<string, any> = {};
  for (const roomTypeSeed of roomTypeSeeds) {
    roomTypesByKey[roomTypeSeed.key] = await prisma.roomTypes.create({
      data: {
        TypeName: roomTypeSeed.TypeName,
        Price: roomTypeSeed.Price,
        MaxPersons: roomTypeSeed.MaxPersons,
        ImageURL: roomTypeSeed.ImageURL,
      },
    });
  }

  console.log('Creating rooms...');
  const roomSeeds: any[] = [];

  const statuses = ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'];

  for (let floor = 1; floor <= 5; floor++) {
    for (let roomNum = 1; roomNum <= 10; roomNum++) {
      const roomNumber = `${floor}${roomNum.toString().padStart(2, '0')}`;
      const key = roomNumber;
      
      // Room type distribution: Floors 1-4: 8 Deluxe, 2 Suite; Floor 5: 4 Deluxe, 4 Suite, 2 Penthouse
      let roomTypeKey: string;
      let basePrice: number;
      
      if (floor === 5) {
        if (roomNum <= 4) {
          roomTypeKey = 'deluxe'; basePrice = 340;
        } else if (roomNum <= 8) {
          roomTypeKey = 'suite'; basePrice = 690;
        } else {
          roomTypeKey = 'penthouse'; basePrice = 1650;
        }
      } else {
        roomTypeKey = roomNum <= 8 ? 'deluxe' : 'suite';
        basePrice = roomTypeKey === 'deluxe' ? 340 : 690;
      }
      
      // Dynamic pricing variation ±5%
      const priceVariation = basePrice * (0.95 + Math.random() * 0.1);
      const price = Math.round(priceVariation);
      
      // Status distribution: 40% AVAILABLE, 20% OCCUPIED, 30% CLEANING, 10% MAINTENANCE
      const statusIndex = Math.floor(Math.random() * 100);
      let status: string;
      if (statusIndex < 40) status = 'AVAILABLE';
      else if (statusIndex < 60) status = 'OCCUPIED';
      else if (statusIndex < 90) status = 'CLEANING';
      else status = 'MAINTENANCE';
      
      roomSeeds.push({
        key,
        RoomNumber: roomNumber,
        Floor: floor,
        Status: status,
        Price: price,
        roomTypeKey,
        ImageURL: getRoomImageForSeed(roomNumber, roomTypeKey)
      });
    }
  }

  const roomsByKey: Record<string, any> = {};
  for (const roomSeed of roomSeeds) {
    roomsByKey[roomSeed.key] = await prisma.rooms.create({
      data: {
        RoomNumber: roomSeed.RoomNumber,
        Floor: roomSeed.Floor,
        Status: roomSeed.Status,
        Price: roomSeed.Price,
        ImageURL: roomSeed.ImageURL,
        RoomTypeID: roomTypesByKey[roomSeed.roomTypeKey].RoomTypeID,
      },
    });
  }

  console.log('Creating bookings...');
  const bookingSeeds = [
    {
      key: 'testGuest_current',
      guestKey: 'testGuest',
      roomKey: '101',
      Status: 'CONFIRMED',
      checkInDate: daysFromNow(0, 15),
      checkOutDate: daysFromNow(2, 11),
    },
    {
      key: 'ava_current',
      guestKey: 'ava',
      roomKey: '202',
      Status: 'CONFIRMED',
      checkInDate: daysFromNow(-1, 15),
      checkOutDate: daysFromNow(3, 11),
    },
    {
      key: 'liam_current',
      guestKey: 'liam',
      roomKey: '303',
      Status: 'CONFIRMED',
      checkInDate: daysFromNow(-2, 15),
      checkOutDate: daysFromNow(2, 11),
    },
    {
      key: 'sofia_current',
      guestKey: 'sofia',
      roomKey: '503',
      Status: 'CONFIRMED',
      checkInDate: daysFromNow(-3, 15),
      checkOutDate: daysFromNow(2, 11),
    },
    {
      key: 'ava_completed',
      guestKey: 'ava',
      roomKey: '304',
      Status: 'CHECKED_OUT',
      checkInDate: daysFromNow(-24, 15),
      checkOutDate: daysFromNow(-20, 11),
    },
    {
      key: 'liam_completed',
      guestKey: 'liam',
      roomKey: '203',
      Status: 'CHECKED_OUT',
      checkInDate: daysFromNow(-9, 15),
      checkOutDate: daysFromNow(-6, 11),
    },
    {
      key: 'sofia_future',
      guestKey: 'sofia',
      roomKey: '402',
      Status: 'CONFIRMED',
      checkInDate: daysFromNow(10, 15),
      checkOutDate: daysFromNow(14, 11),
    },
  ];

  const bookingsByKey: Record<string, any> = {};
  for (const bookingSeed of bookingSeeds) {
    const room = roomsByKey[bookingSeed.roomKey];
    bookingsByKey[bookingSeed.key] = await prisma.bookings.create({
      data: {
        GuestID: guestsByKey[bookingSeed.guestKey].GuestID,
        RoomID: room.RoomID,
        CheckInDate: bookingSeed.checkInDate,
        CheckOutDate: bookingSeed.checkOutDate,
        TotalAmount: buildBookingTotal(room.Price || 0, bookingSeed.checkInDate, bookingSeed.checkOutDate),
        Status: bookingSeed.Status,
      },
    });

    await prisma.rooms.update({
      where: { RoomID: room.RoomID },
      data: {
        Status: bookingSeed.Status === 'CHECKED_OUT' ? 'CLEANING' : 'OCCUPIED',
      },
    });
  }

  console.log('Updating guest loyalty and visit statistics...');
  const now = new Date();
  for (const guestSeed of guestSeeds) {
    const guestBookings = Object.values(bookingsByKey).filter((booking: any) => booking.GuestID === guestsByKey[guestSeed.key].GuestID);
    const activeOrCompletedBookings = guestBookings.filter((booking: any) => booking.CheckInDate <= now);

    await prisma.guests.update({
      where: { GuestID: guestsByKey[guestSeed.key].GuestID },
      data: {
        TotalVisits: activeOrCompletedBookings.length,
        LoyaltyPoints: activeOrCompletedBookings.reduce((total: number, booking: any) => {
          return total + Math.floor(booking.TotalAmount / 10);
        }, 0),
      },
    });
  }

  console.log('Creating financial logs...');
  await prisma.financialLogs.createMany({
    data: [
      {
        BookingID: bookingsByKey.testGuest_current.BookingID,
        Amount: bookingsByKey.testGuest_current.TotalAmount,
        Date: daysFromNow(0, 16),
        Status: 'UNPAID',
      },
      {
        BookingID: bookingsByKey.ava_current.BookingID,
        Amount: bookingsByKey.ava_current.TotalAmount,
        Date: daysFromNow(-1, 18),
        Status: 'UNPAID',
      },
      {
        BookingID: bookingsByKey.liam_current.BookingID,
        Amount: bookingsByKey.liam_current.TotalAmount,
        Date: daysFromNow(-2, 18),
        Status: 'UNPAID',
      },
      {
        BookingID: bookingsByKey.sofia_current.BookingID,
        Amount: bookingsByKey.sofia_current.TotalAmount,
        Date: daysFromNow(-3, 18),
        Status: 'UNPAID',
      },
      {
        BookingID: bookingsByKey.ava_completed.BookingID,
        Amount: bookingsByKey.ava_completed.TotalAmount,
        Date: daysFromNow(-20, 9),
        Status: 'PAID',
        PaymentMethod: 'CARD',
        PaidAt: daysFromNow(-20, 9, 30),
      },
      {
        BookingID: bookingsByKey.liam_completed.BookingID,
        Amount: bookingsByKey.liam_completed.TotalAmount,
        Date: daysFromNow(-6, 9),
        Status: 'PAID',
        PaymentMethod: 'TRANSFER',
        PaidAt: daysFromNow(-6, 9, 30),
      },
    ],
  });

  console.log('Creating service requests...');
  await prisma.serviceRequests.createMany({
    data: [
      {
        RoomID: roomsByKey['101'].RoomID,
        GuestID: guestsByKey.testGuest.GuestID,
        Type: 'ROOM_SERVICE',
        Message: 'Welcome tray requested for arrival.',
        Status: 'PENDING',
      },
      {
        RoomID: roomsByKey['202'].RoomID,
        GuestID: guestsByKey.ava.GuestID,
        Type: 'EXTRA_TOWELS',
        Message: 'Extra towels and bottled water.',
        Status: 'COMPLETED',
      },
      {
        RoomID: roomsByKey['303'].RoomID,
        GuestID: guestsByKey.liam.GuestID,
        Type: 'ROOM_SERVICE',
        Message: 'Club sandwich and sparkling water.',
        Status: 'IN_PROGRESS',
      },
      {
        RoomID: roomsByKey['503'].RoomID,
        GuestID: guestsByKey.sofia.GuestID,
        Type: 'CHAUFFEUR_PICKUP',
        Message: 'Airport pickup coordination.',
        Status: 'COMPLETED',
      },
      {
        RoomID: roomsByKey['304'].RoomID,
        GuestID: guestsByKey.ava.GuestID,
        Type: 'LAUNDRY',
        Message: 'Express laundry for evening wear.',
        Status: 'COMPLETED',
      },
      {
        RoomID: roomsByKey['203'].RoomID,
        GuestID: guestsByKey.liam.GuestID,
        Type: 'HOUSEKEEPING',
        Message: 'Post-checkout cleaning.',
        Status: 'PENDING',
      },
      {
        RoomID: roomsByKey['305'].RoomID,
        GuestID: null,
        Type: 'DEEP_CLEAN',
        Message: 'Scheduled deep clean.',
        Status: 'PENDING',
      },
      {
        RoomID: roomsByKey['502'].RoomID,
        GuestID: null,
        Type: 'MAINTENANCE',
        Message: 'HVAC inspection.',
        Status: 'IN_PROGRESS',
      },
    ],
  });

  console.log('Creating guest support tickets...');
  await prisma.supportTickets.createMany({
    data: [
      {
        Subject: 'Late checkout request for current stay',
        Message: 'Could I arrange a 2 PM checkout for Room 202 if occupancy allows?',
        UserID: guestUsersByKey.ava.UserID,
        CreatedAt: daysFromNow(-1, 20),
      },
      {
        Subject: 'Need invoice copy for completed stay',
        Message: 'Please email me the final invoice for my previous stay in Room 203.',
        UserID: guestUsersByKey.liam.UserID,
        CreatedAt: daysFromNow(-2, 10),
      },
      {
        Subject: 'Spa scheduling during upcoming itinerary',
        Message: 'I would like help coordinating a spa appointment around my penthouse stay.',
        UserID: guestUsersByKey.sofia.UserID,
        CreatedAt: daysFromNow(0, 9),
      },
    ],
  });

  console.log('Creating admin notifications...');
  await prisma.notifications.createMany({
    data: [
      {
        Title: 'VIP Penthouse Arrival In House',
        Message: 'Sofia Laurent is currently checked into Room 503 with premium concierge services enabled.',
        Type: 'booking',
        IsRead: false,
        CreatedAt: daysFromNow(-3, 16),
      },
      {
        Title: 'Housekeeping Queue Updated',
        Message: 'Room 203 has been marked CLEANING after Liam Chen checked out this week.',
        Type: 'housekeeping',
        IsRead: false,
        CreatedAt: daysFromNow(-6, 11),
      },
      {
        Title: 'Support Ticket Received',
        Message: 'Ava Sinclair requested a late checkout extension for Room 202.',
        Type: 'support',
        IsRead: false,
        CreatedAt: daysFromNow(-1, 20),
      },
      {
        Title: 'Maintenance Escalation',
        Message: 'Penthouse Room 502 remains under maintenance pending HVAC inspection.',
        Type: 'maintenance',
        IsRead: true,
        CreatedAt: daysFromNow(-1, 8),
      },
      {
        Title: 'Future Suite Booking Confirmed',
        Message: 'Sofia Laurent has a confirmed upcoming booking for Room 402 next week.',
        Type: 'booking',
        IsRead: true,
        CreatedAt: daysFromNow(0, 7),
      },
      {
        Title: 'Revenue Snapshot',
        Message: 'High-value occupied stays in Rooms 202, 303, and 503 have been logged to Financials.',
        Type: 'finance',
        IsRead: true,
        CreatedAt: daysFromNow(0, 6),
      },
    ],
  });

  const [userCount, guestCount, roomCount, bookingCount, financialCount, serviceCount, ticketCount, notificationCount] = await Promise.all([
    prisma.users.count(),
    prisma.guests.count(),
    prisma.rooms.count(),
    prisma.bookings.count(),
    prisma.financialLogs.count(),
    prisma.serviceRequests.count(),
    prisma.supportTickets.count(),
    prisma.notifications.count(),
  ]);

  console.log(`Seed complete for ${HOTEL_NAME}.`);
  console.table({
    adminUser: adminUser.Username,
    users: userCount,
    guests: guestCount,
    rooms: roomCount,
    bookings: bookingCount,
    financialLogs: financialCount,
    serviceRequests: serviceCount,
    supportTickets: ticketCount,
    notifications: notificationCount,
  });
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
