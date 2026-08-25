const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {

        // Check if user information exists
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required'
            });
        }

        // Check user's role
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'Access denied'
            });
        }

        // User has permission
        next();
    };
};

module.exports = authorizeRoles;