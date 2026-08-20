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

module.exports = {
    getAllTickets,
    getTicketById
};