const express = require('express');
const router = express.Router();
const { register, login, getCurrentUser, getLeaderboard } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getCurrentUser);
router.get('/leaderboard', getLeaderboard);

module.exports = router;
