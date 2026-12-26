const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const eventRoutes = require('./routes/eventRoutes');
const adminRoutes = require('./routes/adminRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const achievementRoutes = require('./routes/achievementRoutes');
const studentRoutes = require('./routes/studentRoutes');

dotenv.config();

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());

// Basic health-check route
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'UniEvent Hub API is running',
    databaseConnected: mongoose.connection.readyState === 1,
  });
});

// Fail fast with a clear 503 when MongoDB is not connected
// (avoids MongooseError when bufferCommands is disabled)
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message:
        'Database is not connected. Configure MONGODB_URI and ensure MongoDB is running.',
    });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/students', studentRoutes);

// Route-level fallback for Mongoose/MongoDB errors when offline
app.use((err, req, res, next) => {
  if (
    err &&
    (err.name === 'MongooseError' ||
      err.name === 'MongoNetworkError' ||
      (err.message && err.message.includes('buffering timed out')))
  ) {
    console.warn('[AI Studio] Database offline — returning mock empty response');
    if (req.method === 'GET') {
      return res.json(req.path.endsWith('s') || req.path.endsWith('s/') ? [] : {});
    }
    return res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable (database offline)',
    });
  }
  next(err);
});

// Serve built frontend static assets
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));

// Express 5 SPA fallback (avoid '*' wildcard syntax which throws in Express 5)
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  io.emit('activeUsers', io.engine.clientsCount);
  socket.on('disconnect', () => {
    io.emit('activeUsers', io.engine.clientsCount);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`UniEvent Hub server running on http://0.0.0.0:${PORT}`);
});