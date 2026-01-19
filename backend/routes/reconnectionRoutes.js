const express = require('express');
const router = express.Router();
const {
  checkActiveGame
} = require('../controllers/reconnectionController');
const { protect } = require('../middleware/auth');

// Only keep check endpoint for initial reconnection on page load
router.get('/check', protect, checkActiveGame);

module.exports = router;
