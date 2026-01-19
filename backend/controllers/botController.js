const botAI = require('../utils/botAI');
const Game = require('../models/Game');

/**
 * Get the bot's next move without executing it
 */
exports.getBotMove = async (req, res) => {
  try {
    const game = await Game.findById(req.params.id);
    
    if (!game) {
      return res.status(404).json({ message: 'Game not found' });
    }

    if (game.isGameOver) {
      return res.status(400).json({ message: 'Game is already over' });
    }

    if (game.gameMode !== 'PvBot' || !game.player2.isBot) {
      return res.status(400).json({ message: 'Not a bot game' });
    }

    if (game.currentPlayer !== 2) {
      return res.status(400).json({ message: 'Not bot\'s turn' });
    }

    const botMove = botAI.getBestMove(game.board, 2);

    if (botMove === -1) {
      return res.status(400).json({ message: 'No valid move available' });
    }

    res.json({ column: botMove });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
