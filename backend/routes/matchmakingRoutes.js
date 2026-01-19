const express = require('express');
const router = express.Router();
const {
  joinQueue,
  checkMatchmaking,
  cancelQueue
} = require('../controllers/matchmakingController');
const { protect } = require('../middleware/auth');

// All matchmaking routes require authentication
router.post('/join', protect, joinQueue);
router.get('/check', protect, checkMatchmaking);
router.delete('/cancel', protect, cancelQueue);

module.exports = router;
