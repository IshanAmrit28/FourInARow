const Game = require('../models/Game');

// Request a rematch
exports.requestRematch = async (req, res) => {
  try {
    const userId = req.user.id;
    const { gameId } = req.params;

    const game = await Game.findById(gameId);

    if (!game) {
      return res.status(404).json({ message: 'Game not found' });
    }

    if (!game.isGameOver) {
      return res.status(400).json({ message: 'Game is not finished yet' });
    }

    // Check if user is part of this game
    const isPlayer1 = game.player1.userId?.toString() === userId;
    const isPlayer2 = game.player2.userId?.toString() === userId;

    if (!isPlayer1 && !isPlayer2) {
      return res.status(403).json({ message: 'You are not part of this game' });
    }

    const playerNumber = isPlayer1 ? 1 : 2;

    // Check if rematch already exists
    if (game.rematchGameId) {
      const rematchGame = await Game.findById(game.rematchGameId);
      if (rematchGame) {
        return res.json({
          success: true,
          rematchExists: true,
          game: rematchGame,
          playerNumber
        });
      }
    }

    // Check if opponent is a bot
    if (game.gameMode === 'PvBot') {
      // Create immediate rematch with bot
      const newGame = await Game.create({
        board: Array(6).fill(null).map(() => Array(7).fill(0)),
        currentPlayer: 1,
        gameMode: 'PvBot',
        status: 'active',
        player1: {
          userId: game.player1.userId,
          username: game.player1.username,
          isBot: false
        },
        player2: {
          username: 'AI Bot',
          isBot: true
        }
      });

      game.rematchGameId = newGame._id;
      await game.save();

      return res.json({
        success: true,
        rematchCreated: true,
        game: newGame,
        playerNumber: 1
      });
    }

    // PvP rematch
    if (!game.rematchRequested) {
      // First player requesting rematch
      game.rematchRequested = true;
      game.rematchRequestedBy = playerNumber;
      await game.save();

      return res.json({
        success: true,
        waitingForOpponent: true
      });
    } else {
      // Second player accepting rematch - create new game
      const newGame = await Game.create({
        board: Array(6).fill(null).map(() => Array(7).fill(0)),
        currentPlayer: 1,
        gameMode: 'PvP',
        status: 'active',
        player1: {
          userId: game.player1.userId,
          username: game.player1.username,
          isBot: false
        },
        player2: {
          userId: game.player2.userId,
          username: game.player2.username,
          isBot: false
        }
      });

      game.rematchGameId = newGame._id;
      await game.save();

      return res.json({
        success: true,
        rematchCreated: true,
        game: newGame,
        playerNumber
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Note: checkRematch removed - rematch status now communicated via WebSocket
