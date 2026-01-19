const express = require('express');
const router = express.Router();
const {
  getGame
} = require('../controllers/gameController');

// Only keep getGame for initial game load
router.get('/:id', getGame);

module.exports = router;
