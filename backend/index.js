require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const connectDB = require('./configs/db');

// Import routes
const authRoutes = require('./api/authRoutes');
const formRoutes = require('./api/formRoutes');
const publicRoutes = require('./api/publicRoutes');

const app = express();
const port = 3001;

// Connect to MongoDB
connectDB();

// Middleware
app.use(bodyParser.json());
app.use(cors());

// Health check
app.get('/ping', (req, res) => {
  res.status(200).json({ success: true, message: 'Server is up!' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/public', publicRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

app.listen(port, () => {
  console.log(`🚀 Server is running on port ${port}`);
});
