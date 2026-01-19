const express = require('express');
const router = express.Router();
const {
  requestRematch
} = require('../controllers/rematchController');
const { protect } = require('../middleware/auth');

// Keep request endpoint, but rematch status now communicated via WebSocket
router.post('/request/:gameId', protect, requestRematch);

module.exports = router;
