const express = require('express');

const pool = require('./db');

const app = express();

// Middleware
// This allows Express to read JSON data sent from the frontend
app.use(express.json());


// =========================
// HOME / TEST ROUTE
// =========================

app.get('/', (req, res) => {
    res.json({
        message: 'Customer Support API is running'
    });
});


// =========================
// GET ALL TICKETS
// =========================

app.get('/tickets', async (req, res) => {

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

});



// =========================
// GET ONE TICKET
// =========================

app.get('/tickets/:id', async (req, res) => {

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
        error:' Error fetching ticket'
    });

}

});

// =========================
// GET MESSAGES FOR A TICKET
// =========================

app.get('/tickets/:id/messages', async (req, res) => {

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

});

// =========================
// ADD MESSAGE TO A TICKET
// =========================

app.post('/tickets/:id/messages', async (req, res) => {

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
            [
                id,
                sender_id,
                message
            ]
        );


        res.status(201).json(result.rows[0]);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: 'Error creating message'
        });

    }

});




// =========================
// UPDATE TICKET STATUS
// =========================

app.patch('/tickets/:id/status', async (req, res) => {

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

});




// =========================
// CREATE A NEW TICKET
// =========================

app.post('/tickets', async (req, res) => {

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
        // SET DEFAULT VALUES
        // =========================

        const finalPriority = priority || 'Medium';

        const finalCategory = category || 'Other';


        // =========================
        // VALIDATE PRIORITY
        // =========================

        if (!allowedPriorities.includes(finalPriority)) {

            return res.status(400).json({
                error: 'Invalid priority',
                allowedPriorities: allowedPriorities
            });

        }


        // =========================
        // VALIDATE CATEGORY
        // =========================

        if (!allowedCategories.includes(finalCategory)) {

            return res.status(400).json({
                error: 'Invalid category',
                allowedCategories: allowedCategories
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
                subject,
                description,
                finalPriority,
                finalCategory
            ]
        );


        // =========================
        // SEND RESPONSE
        // =========================

        res.status(201).json(result.rows[0]);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: 'Error creating ticket'
        });

    }

});
// =========================
// DELETE TICKET
// =========================

app.delete('/tickets/:id', async (req, res) => {

    try {

        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM tickets
             WHERE ticket_id = $1
             RETURNING *`,
            [id]
        );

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

});
// =========================
// UPDATE TICKET
// =========================

app.put('/tickets/:id', async (req, res) => {

    try {

        const { id } = req.params;

        const {
            subject,
            description,
            priority,
            category,
            assigned_agent_id
        } = req.body;

        // Allowed values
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

        // Validate priority if provided
        if (priority && !allowedPriorities.includes(priority)) {

            return res.status(400).json({
                error: 'Invalid priority',
                allowedPriorities: allowedPriorities
            });

        }

        // Validate category if provided
        if (category && !allowedCategories.includes(category)) {

            return res.status(400).json({
                error: 'Invalid category',
                allowedCategories: allowedCategories
            });

        }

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

        const currentTicket = existingTicket.rows[0];

        // Update ticket
        const result = await pool.query(
            `UPDATE tickets
             SET
                subject = $1,
                description = $2,
                priority = $3,
                category = $4,
                assigned_agent_id = $5,
                updated_at = CURRENT_TIMESTAMP
             WHERE ticket_id = $6
             RETURNING *`,
            [
                subject ?? currentTicket.subject,
                description ?? currentTicket.description,
                priority ?? currentTicket.priority,
                category ?? currentTicket.category,
                assigned_agent_id ?? currentTicket.assigned_agent_id,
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

});
// =========================
// START SERVER
// =========================


app.listen(5000, () => {

    console.log('Server running on port 5000');

});
