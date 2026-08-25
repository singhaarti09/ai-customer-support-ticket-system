const pool = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// =========================
// REGISTER USER
// =========================

const register = async (req, res) => {
    try {
        let {
            name,
            email,
            password,
            role
        } = req.body;

        // =========================
        // REQUIRED FIELDS
        // =========================

        if (!name || !email || !password || !role) {
            return res.status(400).json({
                error: 'name, email, password and role are required'
            });
        }

        // Remove unnecessary spaces
        name = name.trim();
        email = email.trim().toLowerCase();

        // =========================
        // EMPTY VALUE VALIDATION
        // =========================

        if (!name || !email || !password) {
            return res.status(400).json({
                error: 'name, email and password cannot be empty'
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
        // EMAIL VALIDATION
        // =========================

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                error: 'Invalid email format'
            });
        }

        // =========================
        // ROLE VALIDATION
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

        res.status(201).json({
            message: 'User registered successfully',
            user: result.rows[0]
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error registering user'
        });
    }
};


// =========================
// LOGIN USER
// =========================

const login = async (req, res) => {
    try {
        const {
            email,
            password
        } = req.body;

        // =========================
        // REQUIRED FIELDS
        // =========================

        if (!email || !password) {
            return res.status(400).json({
                error: 'email and password are required'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // =========================
        // FIND USER
        // =========================

        const result = await pool.query(
            `SELECT
                user_id,
                name,
                email,
                role,
                password_hash
             FROM users
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        const user = result.rows[0];

        // =========================
        // CHECK PASSWORD
        // =========================

        if (!user.password_hash) {
            return res.status(401).json({
                error: 'This user does not have a password set'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        // =========================
        // CREATE JWT
        // =========================

        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1h'
            }
        );

        // =========================
        // RESPONSE
        // =========================

        res.json({
            message: 'Login successful',
            token,
            user: {
                user_id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Error logging in'
        });
    }
};


module.exports = {
    register,
    login
};