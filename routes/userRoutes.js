const express = require('express');

const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
} = require('../controllers/userController');

router.post(
    '/',
    authenticateToken,
    authorizeRoles('agent'),
    createUser
);
router.get('/', authenticateToken, getAllUsers);
router.get(
    '/:id',
    authenticateToken,
    getUserById
);
router.patch(
    '/:id',
    authenticateToken,
    authorizeRoles('agent'),
    updateUser
);
router.delete(
    '/:id',
    authenticateToken,
    authorizeRoles('agent'),
    deleteUser
);

module.exports = router;