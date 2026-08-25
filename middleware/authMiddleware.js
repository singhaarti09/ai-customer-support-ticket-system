const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    try {
        // Get Authorization header
        const authHeader = req.headers.authorization;

        // Check if token exists
        if (!authHeader) {
            return res.status(401).json({
                error: 'Access token required'
            });
        }

        // Expected format:
        // Bearer TOKEN
        const parts = authHeader.split(' ');

        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            return res.status(401).json({
                error: 'Invalid authorization format'
            });
        }

        const token = parts[1];

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Store user information in request
        req.user = decoded;

        // Continue to route
        next();

    } catch (err) {
        console.error(err);

        return res.status(401).json({
            error: 'Invalid or expired token'
        });
    }
};

module.exports = authenticateToken;