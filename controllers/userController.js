const pool = require('../db');
const bcrypt = require('bcrypt');

const createUser = async (req, res) => {

    try {

        let { name, email, role, password } = req.body;

        // =========================
        // REQUIRED FIELD VALIDATION
        // =========================

        if (!name || !email || !role || !password) {
            return res.status(400).json({
                error: 'name, email, role and password are required'
            });
        }

        // Remove unnecessary spaces
        name = name.trim();
        email = email.trim().toLowerCase();

        // =========================
        // EMPTY VALUE VALIDATION
        // =========================

        if (!name || !email || !password.trim()) {
            return res.status(400).json({
                error: 'name, email and password cannot be empty'
            });
        }

        // =========================
        // EMAIL VALIDATION
        // =========================

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                error: 'Invalid email format'
            });
        }

        // =========================
        // PASSWORD VALIDATION
        // =========================

        if (password.length < 6) {
            return res.status(400).json({
                error: 'Password must be at least 6 characters'
            });
        }

        // =========================
        // ALLOWED ROLES
        // =========================

        const allowedRoles = [
            'customer',
            'agent'
        ];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                error: 'Invalid role',
                allowedRoles
            });
        }

        // =========================
        // CHECK DUPLICATE EMAIL
        // =========================

        const existingUser = await pool.query(
            'SELECT user_id FROM users WHERE email = $1',
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: 'Email already exists'
            });
        }

        // =========================
        // HASH PASSWORD
        // =========================

        const passwordHash = await bcrypt.hash(password, 10);

        // =========================
        // CREATE USER
        // =========================

        const result = await pool.query(
            `INSERT INTO users
            (name, email, role, password_hash)
            VALUES ($1, $2, $3, $4)
            RETURNING user_id, name, email, role`,
            [
                name,
                email,
                role,
                passwordHash
            ]
        );

        // =========================
        // SEND RESPONSE
        // =========================

        res.status(201).json(result.rows[0]);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: 'Error creating user'
        });

    }

};

const getAllUsers = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                user_id,
                name,
                email,
                role
             FROM users
             ORDER BY user_id ASC`
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error fetching users'
        });
    }
};

const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT
                user_id,
                name,
                email,
                role
             FROM users
             WHERE user_id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error fetching user'
        });
    }
};

const updateUser = async (req, res) => {
    try {
        const { id } = req.params;

        let {
            name,
            email,
            role
        } = req.body;

        // =========================
        // CHECK IF USER EXISTS
        // =========================

        const existingUser = await pool.query(
            'SELECT * FROM users WHERE user_id = $1',
            [id]
        );

        if (existingUser.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        const currentUser = existingUser.rows[0];

        // =========================
        // NAME VALIDATION
        // =========================

        if (name !== undefined) {
            name = name.trim();

            if (!name) {
                return res.status(400).json({
                    error: 'Name cannot be empty'
                });
            }
        }

        // =========================
        // EMAIL VALIDATION
        // =========================

        if (email !== undefined) {
            email = email.trim().toLowerCase();

            if (!email) {
                return res.status(400).json({
                    error: 'Email cannot be empty'
                });
            }

            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(email)) {
                return res.status(400).json({
                    error: 'Invalid email format'
                });
            }

            // Check duplicate email
            const existingEmail = await pool.query(
                `SELECT * FROM users
                 WHERE email = $1
                 AND user_id != $2`,
                [email, id]
            );

            if (existingEmail.rows.length > 0) {
                return res.status(409).json({
                    error: 'Email already exists'
                });
            }
        }

        // =========================
        // ROLE VALIDATION
        // =========================

        if (role !== undefined) {

            const allowedRoles = [
                'customer',
                'agent'
            ];

            if (!allowedRoles.includes(role)) {
                return res.status(400).json({
                    error: 'Invalid role',
                    allowedRoles
                });
            }
        }

        // =========================
        // KEEP OLD VALUES
        // =========================

        const updatedName = name ?? currentUser.name;
        const updatedEmail = email ?? currentUser.email;
        const updatedRole = role ?? currentUser.role;

        // =========================
        // UPDATE USER
        // =========================

        const result = await pool.query(
            `UPDATE users
             SET
                name = $1,
                email = $2,
                role = $3
             WHERE user_id = $4
             RETURNING user_id, name, email, role`,
            [
                updatedName,
                updatedEmail,
                updatedRole,
                id
            ]
        );

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error updating user'
        });
    }
};

const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM users
             WHERE user_id = $1
             RETURNING *`,
            [id]
        );

        // User doesn't exist
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        res.json({
            message: 'User deleted successfully',
            user: result.rows[0]
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error deleting user'
        });
    }
};

module.exports = {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
};