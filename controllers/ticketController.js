const pool = require('../db');

const getAllTickets = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                t.ticket_id, 
                t.subject, 
                t.description, 
                t.status, 
                t.priority, 
                t.category, 
                t.ai_summary, 
                t.ai_suggested_reply, 
                t.created_at, 
                t.updated_at,

                customer.user_id AS customer_id,
                customer.name AS customer_name,
                customer.email AS customer_email,

                agent.user_id AS agent_id,
                agent.name AS agent_name,
                agent.email AS agent_email

            FROM tickets t

            JOIN users customer 
                ON t.customer_id = customer.user_id

            LEFT JOIN users agent 
                ON t.assigned_agent_id = agent.user_id

            ORDER BY t.created_at DESC
        `);

        res.json(result.rows);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error fetching tickets'
        });
    }
};

const getTicketById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'SELECT * FROM tickets WHERE ticket_id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Ticket not found'
            });
        }

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error fetching ticket'
        });
    }
};

const getTicketMessages = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT 
                m.message_id,
                m.ticket_id,
                m.message,
                m.created_at,

                u.user_id AS sender_id,
                u.name AS sender_name,
                u.role AS sender_role

            FROM messages m

            JOIN users u
                ON m.sender_id = u.user_id

            WHERE m.ticket_id = $1

            ORDER BY m.created_at ASC
            `,
            [id]
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error fetching messages'
        });
    }
};

const addTicketMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { sender_id, message } = req.body;

        // Check required fields
        if (!sender_id || !message) {
            return res.status(400).json({
                error: 'sender_id and message are required'
            });
        }

        // Check that ticket exists
        const ticket = await pool.query(
            'SELECT * FROM tickets WHERE ticket_id = $1',
            [id]
        );

        if (ticket.rows.length === 0) {
            return res.status(404).json({
                error: 'Ticket not found'
            });
        }

        // Create message
        const result = await pool.query(
            `
            INSERT INTO messages
            (ticket_id, sender_id, message)
            VALUES ($1, $2, $3)
            RETURNING *
            `,
            [id, sender_id, message]
        );

        res.status(201).json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error creating message'
        });
    }
};

const updateTicketStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Allowed ticket statuses
        const allowedStatuses = [
            'Open',
            'In Progress',
            'Resolved'
        ];

        // Check if status is valid
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                error: 'Invalid status',
                allowedStatuses: allowedStatuses
            });
        }

        // Update ticket
        const result = await pool.query(
            `UPDATE tickets
             SET status = $1
             WHERE ticket_id = $2
             RETURNING *`,
            [status, id]
        );

        // Check if ticket exists
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Ticket not found'
            });
        }

        // Send updated ticket
        res.json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error updating ticket'
        });
    }
};

  const createTicket = async (req, res) => {
    try {
        const {
            customer_id,
            assigned_agent_id,
            subject,
            description,
            priority,
            category
        } = req.body;

        // =========================
        // REQUIRED FIELD VALIDATION
        // =========================

        if (!customer_id || !subject || !description) {
            return res.status(400).json({
                error: 'customer_id, subject and description are required'
            });
        }

        // =========================
        // EMPTY STRING VALIDATION
        // =========================

        if (
            String(subject).trim() === '' ||
            String(description).trim() === ''
        ) {
            return res.status(400).json({
                error: 'subject and description cannot be empty'
            });
        }

        // =========================
        // CHECK CUSTOMER
        // =========================

        const customer = await pool.query(
            `SELECT user_id, name, email, role
             FROM users
             WHERE user_id = $1
             AND role = 'customer'`,
            [customer_id]
        );

        if (customer.rows.length === 0) {
            return res.status(400).json({
                error: 'Invalid customer_id'
            });
        }

        // =========================
        // CHECK ASSIGNED AGENT
        // =========================

        if (assigned_agent_id) {
            const agent = await pool.query(
                `SELECT user_id, name, email, role
                 FROM users
                 WHERE user_id = $1
                 AND role = 'agent'`,
                [assigned_agent_id]
            );

            if (agent.rows.length === 0) {
                return res.status(400).json({
                    error: 'Invalid assigned_agent_id'
                });
            }
        }

        // =========================
        // ALLOWED PRIORITIES
        // =========================

        const allowedPriorities = [
            'Low',
            'Medium',
            'High',
            'Urgent'
        ];

        // =========================
        // ALLOWED CATEGORIES
        // =========================

        const allowedCategories = [
            'Account',
            'Payment',
            'Technical',
            'Shipping',
            'Refund',
            'Other'
        ];

        // =========================
        // DEFAULT VALUES
        // =========================

        const finalPriority = priority || 'Medium';
        const finalCategory = category || 'Other';

        // =========================
        // VALIDATE PRIORITY
        // =========================

        if (!allowedPriorities.includes(finalPriority)) {
            return res.status(400).json({
                error: 'Invalid priority',
                allowedPriorities
            });
        }

        // =========================
        // VALIDATE CATEGORY
        // =========================

        if (!allowedCategories.includes(finalCategory)) {
            return res.status(400).json({
                error: 'Invalid category',
                allowedCategories
            });
        }

        // =========================
        // CREATE TICKET
        // =========================

        const result = await pool.query(
            `INSERT INTO tickets
            (
                customer_id,
                assigned_agent_id,
                subject,
                description,
                priority,
                category
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                customer_id,
                assigned_agent_id || null,
                subject.trim(),
                description.trim(),
                finalPriority,
                finalCategory
            ]
        );

        // =========================
        // RESPONSE
        // =========================

        res.status(201).json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error creating ticket'
        });
    }
};  

const updateTicket = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            subject,
            description,
            status,
            priority,
            category,
            assigned_agent_id
        } = req.body;

        // Check if ticket exists
        const existingTicket = await pool.query(
            'SELECT * FROM tickets WHERE ticket_id = $1',
            [id]
        );

        if (existingTicket.rows.length === 0) {
            return res.status(404).json({
                error: 'Ticket not found'
            });
        }

        // Allowed values
        const allowedStatuses = [
            'Open',
            'In Progress',
            'Resolved'
        ];

        const allowedPriorities = [
            'Low',
            'Medium',
            'High',
            'Urgent'
        ];

        const allowedCategories = [
            'Account',
            'Payment',
            'Technical',
            'Shipping',
            'Refund',
            'Other'
        ];

        // Validate status if provided
        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                error: 'Invalid status',
                allowedStatuses
            });
        }

        // Validate priority if provided
        if (priority && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                error: 'Invalid priority',
                allowedPriorities
            });
        }

        // Validate category if provided
        if (category && !allowedCategories.includes(category)) {
            return res.status(400).json({
                error: 'Invalid category',
                allowedCategories
            });
        }

        // Keep existing values if they were not provided
        const currentTicket = existingTicket.rows[0];

        const updatedSubject = subject ?? currentTicket.subject;
        const updatedDescription = description ?? currentTicket.description;
        const updatedStatus = status ?? currentTicket.status;
        const updatedPriority = priority ?? currentTicket.priority;
        const updatedCategory = category ?? currentTicket.category;
        const updatedAgent = assigned_agent_id ?? currentTicket.assigned_agent_id;

        // Update ticket
        const result = await pool.query(
            `UPDATE tickets
             SET
                subject = $1,
                description = $2,
                status = $3,
                priority = $4,
                category = $5,
                assigned_agent_id = $6,
                updated_at = CURRENT_TIMESTAMP
             WHERE ticket_id = $7
             RETURNING *`,
            [
                updatedSubject,
                updatedDescription,
                updatedStatus,
                updatedPriority,
                updatedCategory,
                updatedAgent,
                id
            ]
        );

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error updating ticket'
        });
    }
};

const deleteTicket = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM tickets
             WHERE ticket_id = $1
             RETURNING *`,
            [id]
        );

        // Ticket doesn't exist
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Ticket not found'
            });
        }

        res.json({
            message: 'Ticket deleted successfully',
            ticket: result.rows[0]
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error deleting ticket'
        });
    }
};

const assignTicket = async (req, res) => {
    try {
        const { id } = req.params;
        const { assigned_agent_id } = req.body;

        // Check required field
        if (!assigned_agent_id) {
            return res.status(400).json({
                error: 'assigned_agent_id is required'
            });
        }

        // Check if ticket exists
        const ticket = await pool.query(
            'SELECT * FROM tickets WHERE ticket_id = $1',
            [id]
        );

        if (ticket.rows.length === 0) {
            return res.status(404).json({
                error: 'Ticket not found'
            });
        }

        // Check if user exists and is an agent
        const agent = await pool.query(
            `SELECT user_id, name, email, role
             FROM users
             WHERE user_id = $1
             AND role = 'agent'`,
            [assigned_agent_id]
        );

        if (agent.rows.length === 0) {
            return res.status(400).json({
                error: 'Invalid agent'
            });
        }

        // Assign ticket
        const result = await pool.query(
            `UPDATE tickets
             SET assigned_agent_id = $1
             WHERE ticket_id = $2
             RETURNING *`,
            [assigned_agent_id, id]
        );

        res.json({
            message: 'Ticket assigned successfully',
            ticket: result.rows[0],
            agent: agent.rows[0]
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error assigning ticket'
        });
    }
};

module.exports = {
    getAllTickets,
    getTicketById,
    getTicketMessages,
    addTicketMessage,
    updateTicketStatus,
    createTicket,
    updateTicket,
    deleteTicket,
    assignTicket
};