const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const { createServer } = require('http');
const { Server } = require('socket.io');

dotenv.config({ path: path.join(__dirname, '.env') });

const authRoutes = require('./src/routes/authRoutes');
const adminBookingRoutes = require('./src/routes/adminBookingRoutes');
const adminSupportRoutes = require('./src/routes/adminSupportRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const roomRoutes = require('./src/routes/roomRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const userRoutes = require('./src/routes/userRoutes');
const guestRoutes = require('./src/routes/guestRoutes');
const guestPortalRoutes = require('./src/routes/guestPortalRoutes');
const supportRoutes = require('./src/routes/supportRoutes');
const settingsRoutes = require('./src/routes/settingsRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const serviceRoutes = require('./src/routes/serviceRoutes');
const invoiceRoutes = require('./src/routes/invoiceRoutes');
const housekeepingRoutes = require('./src/routes/housekeepingRoutes');
const conciergeRoutes = require('./src/routes/conciergeRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');
const analyticsRoutes = require('./src/routes/analyticsRoutes');
const { protect, requireAdmin } = require('./src/middleware/authMiddleware');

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
  origin: '*'
}));
app.use(express.json());

// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Auth Route (Public)
app.use('/api/auth', authRoutes);

// Protected Routes
app.use('/api/admin/bookings', protect, adminBookingRoutes);
app.use('/api/admin/support-tickets', protect, requireAdmin, adminSupportRoutes);
app.use('/api/dashboard', protect, dashboardRoutes);
app.use('/api/rooms', protect, roomRoutes);
app.use('/api/bookings', protect, bookingRoutes);
app.use("/api/users", userRoutes);
app.use('/api/guest', protect, guestPortalRoutes);
app.use('/api/guests', protect, guestRoutes);
app.use('/api/support', protect, supportRoutes);
app.use('/api/settings', protect, settingsRoutes);
app.use('/api/notifications', protect, notificationRoutes);
app.use('/api/services', protect, serviceRoutes);
app.use('/api/invoices', protect, invoiceRoutes);
app.use('/api/housekeeping', protect, housekeepingRoutes);
app.use('/api/concierge', protect, conciergeRoutes);
app.use('/api/payments', protect, paymentRoutes);
app.use('/api/analytics', protect, analyticsRoutes);

// JSON 404 for API routes. This prevents Express from returning HTML to the frontend.
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'NotFound',
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Root
const frontendDistPath = path.join(__dirname, '../frontend/dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');

if (fs.existsSync(frontendIndexPath)) {
  app.use(express.static(frontendDistPath));

  app.get('*', (req, res) => {
    res.sendFile(frontendIndexPath);
  });
} else {
  app.get('/', (req, res) => {
    res.send('Dua Leo Hotel API Backend is running.');
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || err.statusCode || 500;
  const message = status >= 500 ? 'Internal Server Error' : err.message;

  console.error(err.stack || err);
  res.status(status).json({
    success: false, 
    error: status >= 500 ? 'InternalServerError' : err.name || 'RequestError',
    message: message || 'Internal Server Error'
  });
});

httpServer.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Backend was not started.`);
    console.error(`Find the process: netstat -ano | findstr :${PORT}`);
    console.error('Stop it: taskkill /PID <PID> /F');
    console.error(`Or run: npx kill-port ${PORT}`);
    process.exit(1);
  }

  console.error('Backend failed to start:', error.message);
  process.exit(1);
});

httpServer.listen(PORT, () => {
  console.log(`Server is running internally on port ${PORT}`);
});
