const express = require('express');

const router = express.Router();

const {
    getAllTickets,
    getTicketById
} = require('../controllers/ticketController');

router.get('/', getAllTickets);
router.get('/:id', getTicketById);

module.exports = router;