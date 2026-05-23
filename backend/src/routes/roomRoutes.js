const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const handlers = {
  getRooms: roomController.getRooms,
  createRoom: roomController.createRoom,
  getRoomById: roomController.getRoomById,
  updateRoomStatus: roomController.updateRoomStatus,
  updateRoom: roomController.updateRoom,
  deleteRoom: roomController.deleteRoom,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`roomController.${name} is not a valid route handler`);
  }
});

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Advanced List API (Pagination, Search, Filters)
router.get('/', roomController.getRooms);

// Create a new room
router.post('/', roomController.createRoom);

// Get a single room by ID
router.get('/:id', roomController.getRoomById);

// Quick action: Update room status only
router.put('/:id/status', roomController.updateRoomStatus);

// Full update of room details (now supports file upload for Image)
router.put('/:id', upload.single('image'), roomController.updateRoom);

// Delete room
router.delete('/:id', roomController.deleteRoom);

module.exports = router;
