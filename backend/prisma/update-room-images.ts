import { PrismaClient } from '@prisma/client';
import { getRoomImageForSeed } from './roomImages';

const prisma = new PrismaClient();

async function main() {
  const rooms = await prisma.rooms.findMany({
    orderBy: { RoomNumber: 'asc' },
    include: { RoomType: true },
  });

  if (rooms.length === 0) {
    console.log('No rooms found. Run the seed manually before updating room images.');
    return;
  }

  let updatedCount = 0;

  for (const room of rooms) {
    const imageUrl = getRoomImageForSeed(room.RoomNumber, room.RoomType?.TypeName);

    if (room.ImageURL === imageUrl) {
      continue;
    }

    await prisma.rooms.update({
      where: { RoomID: room.RoomID },
      data: { ImageURL: imageUrl },
    });

    updatedCount += 1;
  }

  const updatedRooms = await prisma.rooms.findMany({
    select: { RoomNumber: true, ImageURL: true },
    orderBy: { RoomNumber: 'asc' },
  });
  const uniqueImages = new Set(updatedRooms.map((room) => room.ImageURL).filter(Boolean));

  console.log(`Room image update complete. Updated ${updatedCount} of ${rooms.length} rooms.`);
  console.log(`Rooms with images: ${updatedRooms.filter((room) => Boolean(room.ImageURL)).length}`);
  console.log(`Unique room images: ${uniqueImages.size}`);
}

main()
  .catch((error) => {
    console.error('Room image update failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
