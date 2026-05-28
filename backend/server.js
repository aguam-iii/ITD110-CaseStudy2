const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');

// New DRRM Disaster Assignment Route Imports
const volunteerRoutes = require('./routes/volunteerRoutes');
const teamRoutes = require('./routes/teamRoutes');
const barangayRoutes = require('./routes/barangayRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// API Route Registration
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/barangays', barangayRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'Disaster Volunteer Barangay Assignments API (Neo4j) is active' });
});

const PORT = process.env.PORT || 5001;

const start = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
    });
};

start();
