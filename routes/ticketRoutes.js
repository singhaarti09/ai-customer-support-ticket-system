const express = require('express');

const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const {
    getAllTickets,
    getTicketById,
    getTicketMessages,
    addTicketMessage,
    updateTicketStatus,
    createTicket,
    updateTicket,
    deleteTicket,
    assignTicket
} = require('../controllers/ticketController');

router.get('/',authenticateToken, getAllTickets);

router.post('/', authenticateToken,createTicket);

router.get('/:id/messages', authenticateToken,getTicketMessages);

router.post('/:id/messages', authenticateToken,addTicketMessage);

router.patch(
    '/:id/status',
    authenticateToken,
    authorizeRoles('agent'),
    updateTicketStatus
);

router.patch(
    '/:id/assign',
    authenticateToken,
    authorizeRoles('agent'),
    assignTicket
);

router.patch('/:id', authenticateToken, updateTicket);

router.delete(
    '/:id',
    authenticateToken,
    authorizeRoles('agent'),
    deleteTicket
);

router.get('/:id',authenticateToken, getTicketById);

module.exports = router;