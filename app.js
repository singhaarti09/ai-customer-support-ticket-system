const express = require('express');
const cors = require('cors');

const ticketRoutes = require('./routes/ticketRoutes');

const userRoutes = require('./routes/userRoutes');

const authRoutes = require('./routes/authRoutes');


const app = express();

// Middleware
app.use(cors());
app.use(express.json());

app.use('/tickets', ticketRoutes);
app.use('/users', userRoutes);
app.use('/auth', authRoutes);
// =========================
// HOME / TEST ROUTE
// =========================

app.get('/', (req, res) => {
    res.json({
        message: 'Customer Support API is running'
    });
});

// =========================
// START SERVER
// =========================

app.listen(5000, () => {

    console.log('Server running on port 5000');

});
