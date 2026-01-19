const Game = require('../models/Game');
const User = require('../models/User');

// Store waiting players - now maps userId to player data
const waitingPlayers = new Map(); // userId -> {userId, username, timestamp}

/**
 * Join matchmaking queue (requires authentication)
 */
exports.joinQueue = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const username = req.user.username;

    // Check if there's a waiting player (excluding self)
    const waitingPlayerEntries = Array.from(waitingPlayers.entries())
      .filter(([id]) => id !== userId);
    
    if (waitingPlayerEntries.length > 0) {
      // Match with first waiting player
      const [player1Id, player1Data] = waitingPlayerEntries[0];
      waitingPlayers.delete(player1Id);

      // Create PvP game
      const game = await Game.create({
        gameMode: 'PvP',
        player1: {
          userId: player1Id,
          username: player1Data.username,
          isBot: false
        },
        player2: {
          userId: userId,
          username: username,
          isBot: false
        },
        status: 'active'
      });

      return res.json({
        matched: true,
        gameMode: 'PvP',
        game,
        playerNumber: 2
      });
    } else {
      // Add to waiting queue
      waitingPlayers.set(userId, {
        userId,
        username,
        timestamp: Date.now()
      });

      return res.json({
        matched: false,
        waiting: true,
        username
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Check matchmaking status and handle timeout (requires authentication)
 */
exports.checkMatchmaking = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const username = req.user.username;

    if (!waitingPlayers.has(userId)) {
      // Check if player is already in a game
      const existingGame = await Game.findOne({
        $or: [
          { 'player1.userId': userId },
          { 'player2.userId': userId }
        ],
        status: 'active'
      }).sort({ createdAt: -1 });

      if (existingGame) {
        const playerNumber = existingGame.player1.userId.toString() === userId ? 1 : 2;
        return res.json({
          matched: true,
          gameMode: existingGame.gameMode,
          game: existingGame,
          playerNumber
        });
      }

      return res.json({ waiting: false, matched: false });
    }

    const playerData = waitingPlayers.get(userId);
    const waitTime = Date.now() - playerData.timestamp;

    // If waited more than 10 seconds, start game with bot
    if (waitTime >= 10000) {
      waitingPlayers.delete(userId);

      const game = await Game.create({
        gameMode: 'PvBot',
        player1: {
          userId: userId,
          username: username,
          isBot: false
        },
        player2: {
          userId: null,
          username: 'AI Bot',
          isBot: true
        },
        status: 'active'
      });

      return res.json({
        matched: true,
        gameMode: 'PvBot',
        game,
        playerNumber: 1,
        botStarted: true
      });
    }

    return res.json({
      waiting: true,
      waitTime: Math.floor(waitTime / 1000),
      matched: false
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Cancel matchmaking (requires authentication)
 */
exports.cancelQueue = async (req, res) => {
  try {
    const userId = req.user._id.toString();

    if (waitingPlayers.has(userId)) {
      waitingPlayers.delete(userId);
      return res.json({ success: true, message: 'Removed from queue' });
    }

    return res.json({ success: false, message: 'Not in queue' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Get waiting players count (for debugging)
 */
exports.getQueueStatus = async (req, res) => {
  try {
    return res.json({
      waitingPlayers: Array.from(waitingPlayers.keys()),
      count: waitingPlayers.size
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
