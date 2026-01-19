const Game = require('../models/Game');

// Check if user has an active game to reconnect to
exports.checkActiveGame = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find any active game where this user is a player
    const activeGame = await Game.findOne({
      $or: [
        { 'player1.userId': userId },
        { 'player2.userId': userId }
      ],
      isGameOver: false,
      status: 'active'
    }).sort({ updatedAt: -1 });

    if (!activeGame) {
      return res.json({
        success: true,
        hasActiveGame: false
      });
    }

    // Check if the game has timed out (30 seconds)
    const now = new Date();
    const player1Timeout = activeGame.player1.disconnected && 
      (now - activeGame.player1.lastActivity) > 30000;
    const player2Timeout = activeGame.player2.disconnected && 
      (now - activeGame.player2.lastActivity) > 30000;

    // Determine which player is reconnecting
    const isPlayer1 = activeGame.player1.userId?.toString() === userId;
    const playerNumber = isPlayer1 ? 1 : 2;

    // If player timed out, end the game
    if ((isPlayer1 && player1Timeout) || (!isPlayer1 && player2Timeout)) {
      activeGame.isGameOver = true;
      activeGame.status = 'finished';
      activeGame.winner = isPlayer1 ? 2 : 1; // Other player wins
      await activeGame.save();

      return res.json({
        success: true,
        hasActiveGame: false,
        timedOut: true
      });
    }

    res.json({
      success: true,
      hasActiveGame: true,
      game: activeGame,
      playerNumber
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Note: reconnectToGame removed - reconnection handled by WebSocket join-game event

// Note: markDisconnected and updateActivity removed - handled by WebSocket disconnect events
