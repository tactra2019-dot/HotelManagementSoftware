const prisma = require('../utils/db');

exports.getAllRooms = async (filters = {}) => {
  const { status, roomTypeId, search } = filters;
  const where = {};
  
  if (status) where.Status = status;
  if (roomTypeId) where.RoomTypeID = parseInt(roomTypeId);
  if (search) where.RoomNumber = { contains: search };

  return prisma.rooms.findMany({ 
    where, 
    include: { 
      RoomType: { select: { TypeName: true, Price: true, MaxPersons: true } } 
    } 
  });
};

exports.createRoom = async (data) => {
  return prisma.rooms.create({
    data: {
      RoomNumber: data.RoomNumber,
      Status: data.Status || 'Available',
      RoomTypeID: parseInt(data.RoomTypeID)
    }
  });
};

exports.updateRoom = async (id, data) => {
  return prisma.rooms.update({ 
    where: { RoomID: parseInt(id) }, 
    data: {
      ...(data.RoomNumber && { RoomNumber: data.RoomNumber }),
      ...(data.Status && { Status: data.Status }),
      ...(data.RoomTypeID && { RoomTypeID: parseInt(data.RoomTypeID) })
    } 
  });
};

exports.deleteRoom = async (id) => {
  return prisma.rooms.delete({ 
    where: { RoomID: parseInt(id) } 
  });
};
