const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { createServer } = require('http');
const { Server } = require('socket.io');

dotenv.config();

const authRoutes = require('./src/routes/authRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const roomRoutes = require('./src/routes/roomRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const userRoutes = require('./src/routes/userRoutes');
const supportRoutes = require('./src/routes/supportRoutes');
const settingsRoutes = require('./src/routes/settingsRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const serviceRoutes = require('./src/routes/serviceRoutes');
const { protect } = require('./src/middleware/authMiddleware');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
  }
});

// Set io globally for controllers to access
global.io = io;

io.on('connection', (socket) => {
  console.log('Client connected to socket:', socket.id);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', '*']
}));
app.use(express.json());

// Serve static uploads
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Auth Route (Public)
app.use('/api/auth', authRoutes);

// Protected Routes
app.use('/api/dashboard', protect, dashboardRoutes);
app.use('/api/rooms', protect, roomRoutes);
app.use('/api/bookings', protect, bookingRoutes);
app.use('/api/users', protect, userRoutes);
app.use('/api/support', protect, supportRoutes);
app.use('/api/settings', protect, settingsRoutes);
app.use('/api/notifications', protect, notificationRoutes);
app.use('/api/services', protect, serviceRoutes);

// Root
app.get('/', (req, res) => {
  res.send('Dua Leo Hotel API Backend is running.');
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ 
    success: false, 
    error: err.name || 'ServerError',
    message: err.message || 'Internal Server Error' 
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server is running internally on port ${PORT}`);
});
