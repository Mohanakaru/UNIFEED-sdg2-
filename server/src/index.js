const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

// PREVENT CRASHES: Global Error Handling
process.on('uncaughtException', (err) => {
    console.error('CRITICAL ERROR (Uncaught Exception):', err);
    // Keep server alive if possible, or restart logic (manual for now)
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('CRITICAL ERROR (Unhandled Rejection):', reason);
});

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    console.log(`[DEBUG] ${req.method} ${req.url}`);
    next();
});

// Routes
const donationRoutes = require('./routes/donations');
const mapRoutes = require('./routes/maps');
const receiverRoutes = require('./routes/receiver');
const matchingRoutes = require('./routes/matching');
const deliveryRoutes = require('./routes/delivery');
const adminRoutes = require('./routes/admin');
const gamificationRoutes = require('./routes/gamification');
const authRoutes = require('./routes/auth');

app.use('/api/donations', donationRoutes);

app.use('/api/maps', mapRoutes);
app.use('/api/receivers', receiverRoutes);
app.use('/api/matching', matchingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', deliveryRoutes); // delivery routes are mounted at root /api because they have /delivery
app.use('/api/gamification', gamificationRoutes);
app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
    res.send('UNIFEED Backend Running');
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
