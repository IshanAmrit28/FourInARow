const Game = require('../models/Game');
const User = require('../models/User');
const botAI = require('../utils/botAI');
const jwt = require('jsonwebtoken');

// Store active connections: gameId -> { player1Socket, player2Socket }
const gameRooms = new Map();
// Store disconnection timers: socketId -> timeout
const disconnectTimers = new Map();
// Store socket to user mapping: socketId -> { userId, gameId, playerNumber }
const socketUsers = new Map();

const DISCONNECT_TIMEOUT = 30000; // 30 seconds

// WebSocket authentication middleware
const authenticateSocket = (socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return next(new Error('Authentication error: No token provided'));
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    socket.userId = decoded.id;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid token'));
  }
};

module.exports = (io) => {
  // Apply authentication middleware
  io.use(authenticateSocket);
  
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}, User: ${socket.userId}`);

    /**
     * Player joins a game room
     */
    socket.on('join-game', async ({ gameId, userId, playerNumber }) => {
      try {
        console.log(`Player joining game: ${gameId}, Player: ${playerNumber}`);
        
        socket.join(gameId);
        
        // Store socket-user mapping
        socketUsers.set(socket.id, { userId, gameId, playerNumber });
        
        // Store socket in game room
        if (!gameRooms.has(gameId)) {
          gameRooms.set(gameId, { player1Socket: null, player2Socket: null });
        }
        
        const room = gameRooms.get(gameId);
        if (playerNumber === 1) {
          room.player1Socket = socket.id;
        } else {
          room.player2Socket = socket.id;
        }
        
        // Clear any existing disconnect timer for this user
        const existingTimer = Array.from(disconnectTimers.entries())
          .find(([, data]) => data.userId === userId && data.gameId === gameId);
        if (existingTimer) {
          clearTimeout(existingTimer[1].timeout);
          disconnectTimers.delete(existingTimer[0]);
        }
        
        // Update player activity
        const game = await Game.findById(gameId);
        if (game) {
          if (playerNumber === 1) {
            game.player1.lastActivity = Date.now();
            game.player1.disconnected = false;
          } else {
            game.player2.lastActivity = Date.now();
            game.player2.disconnected = false;
          }
          await game.save();
          
          // Notify other players
          socket.to(gameId).emit('player-connected', {
            playerNumber,
            game
          });
          
          // Send current game state to joining player
          socket.emit('game-state', game);
        }
      } catch (error) {
        console.error('Join game error:', error);
        socket.emit('error', { message: 'Failed to join game' });
      }
    });

    /**
     * Player makes a move
     */
    socket.on('make-move', async ({ gameId, column, playerNumber }) => {
      try {
        const game = await Game.findById(gameId);
        
        if (!game) {
          return socket.emit('error', { message: 'Game not found' });
        }
        
        if (game.isGameOver) {
          return socket.emit('error', { message: 'Game is already over' });
        }
        
        if (game.currentPlayer !== playerNumber) {
          return socket.emit('error', { message: 'Not your turn' });
        }
        
        // Validate column
        if (column < 0 || column > 6 || game.board[0][column] !== 0) {
          return socket.emit('error', { message: 'Invalid move' });
        }
        
        // Find lowest available row
        let row = -1;
        for (let r = 5; r >= 0; r--) {
          if (game.board[r][column] === 0) {
            row = r;
            break;
          }
        }
        
        // Place the disc
        game.board[row][column] = playerNumber;
        game.moves.push(column);
        
        // Update activity
        if (playerNumber === 1) {
          game.player1.lastActivity = Date.now();
        } else {
          game.player2.lastActivity = Date.now();
        }
        
        // Check for winner
        const isWin = checkWinner(game.board, row, column, playerNumber);
        
        if (isWin) {
          game.winner = playerNumber;
          game.isGameOver = true;
          game.status = 'finished';
          
          // Update user statistics
          await updateGameStats(game);
          
          await game.save();
          
          // Notify all players
          io.to(gameId).emit('game-over', {
            game,
            winner: playerNumber,
            winningPlayer: playerNumber === 1 ? game.player1.username : game.player2.username
          });
        } else if (isBoardFull(game.board)) {
          game.isDraw = true;
          game.isGameOver = true;
          game.status = 'finished';
          
          // Update user statistics
          await updateGameStats(game);
          
          await game.save();
          
          // Notify all players
          io.to(gameId).emit('game-over', {
            game,
            isDraw: true
          });
        } else {
          // Switch player
          game.currentPlayer = game.currentPlayer === 1 ? 2 : 1;
          await game.save();
          
          // Notify all players of the move
          io.to(gameId).emit('move-made', {
            game,
            row,
            column,
            player: playerNumber
          });
          
          // If next player is bot, make bot move
          if (game.gameMode === 'PvBot' && game.player2.isBot && game.currentPlayer === 2) {
            setTimeout(() => makeBotMove(io, gameId), 500);
          }
        }
      } catch (error) {
        console.error('Make move error:', error);
        socket.emit('error', { message: 'Failed to make move' });
      }
    });

    /**
     * Player disconnects
     */
    socket.on('disconnect', async () => {
      console.log(`Socket disconnected: ${socket.id}`);
      
      const userData = socketUsers.get(socket.id);
      if (!userData) return;
      
      const { userId, gameId, playerNumber } = userData;
      
      try {
        const game = await Game.findById(gameId);
        
        if (!game || game.isGameOver) {
          // Clean up
          socketUsers.delete(socket.id);
          return;
        }
        
        // Mark player as disconnected
        if (playerNumber === 1) {
          game.player1.disconnected = true;
        } else {
          game.player2.disconnected = true;
        }
        await game.save();
        
        // Notify other players
        socket.to(gameId).emit('player-disconnected', {
          playerNumber,
          message: `${playerNumber === 1 ? game.player1.username : game.player2.username} disconnected. Waiting for reconnection...`
        });
        
        // Start disconnect timer (30 seconds)
        const timer = setTimeout(async () => {
          try {
            const currentGame = await Game.findById(gameId);
            
            if (!currentGame || currentGame.isGameOver) {
              disconnectTimers.delete(socket.id);
              return;
            }
            
            // Check if player is still disconnected
            const stillDisconnected = playerNumber === 1 
              ? currentGame.player1.disconnected 
              : currentGame.player2.disconnected;
            
            if (stillDisconnected) {
              // Forfeit game - opponent wins
              currentGame.winner = playerNumber === 1 ? 2 : 1;
              currentGame.isGameOver = true;
              currentGame.status = 'finished';
              
              // Update user statistics
              await updateGameStats(currentGame);
              
              await currentGame.save();
              
              // Notify all players
              io.to(gameId).emit('game-over', {
                game: currentGame,
                winner: currentGame.winner,
                forfeited: true,
                message: `${playerNumber === 1 ? currentGame.player1.username : currentGame.player2.username} failed to reconnect. Game forfeited.`
              });
              
              // Clean up
              gameRooms.delete(gameId);
            }
            
            disconnectTimers.delete(socket.id);
          } catch (error) {
            console.error('Disconnect timer error:', error);
          }
        }, DISCONNECT_TIMEOUT);
        
        disconnectTimers.set(socket.id, {
          timeout: timer,
          userId,
          gameId,
          playerNumber
        });
        
      } catch (error) {
        console.error('Disconnect handler error:', error);
      }
      
      socketUsers.delete(socket.id);
    });

    /**
     * Request rematch
     */
    socket.on('request-rematch', async ({ gameId, playerNumber }) => {
      try {
        const game = await Game.findById(gameId);
        
        if (!game) {
          return socket.emit('error', { message: 'Game not found' });
        }
        
        // Notify opponent of rematch request
        socket.to(gameId).emit('rematch-requested', {
          playerNumber,
          username: playerNumber === 1 ? game.player1.username : game.player2.username
        });
      } catch (error) {
        console.error('Request rematch error:', error);
      }
    });
  });
};

/**
 * Bot makes a move
 */
async function makeBotMove(io, gameId) {
  try {
    const game = await Game.findById(gameId);
    
    if (!game || game.isGameOver || game.currentPlayer !== 2) {
      return;
    }
    
    // Get bot's best move
    const column = botAI.getBestMove(game.board, 2);
    
    if (column === -1) {
      console.error('Bot could not find valid move');
      return;
    }
    
    // Find lowest available row
    let row = -1;
    for (let r = 5; r >= 0; r--) {
      if (game.board[r][column] === 0) {
        row = r;
        break;
      }
    }
    
    // Place bot's disc
    game.board[row][column] = 2;
    game.moves.push(column);
    game.player2.lastActivity = Date.now();
    
    // Check for winner
    const isWin = checkWinner(game.board, row, column, 2);
    
    if (isWin) {
      game.winner = 2;
      game.isGameOver = true;
      game.status = 'finished';
      
      await updateGameStats(game);
      await game.save();
      
      io.to(gameId).emit('game-over', {
        game,
        winner: 2,
        winningPlayer: 'AI Bot'
      });
    } else if (isBoardFull(game.board)) {
      game.isDraw = true;
      game.isGameOver = true;
      game.status = 'finished';
      
      await updateGameStats(game);
      await game.save();
      
      io.to(gameId).emit('game-over', {
        game,
        isDraw: true
      });
    } else {
      game.currentPlayer = 1;
      await game.save();
      
      io.to(gameId).emit('move-made', {
        game,
        row,
        column,
        player: 2
      });
    }
  } catch (error) {
    console.error('Bot move error:', error);
  }
}

/**
 * Update game statistics for players
 */
async function updateGameStats(game) {
  try {
    if (game.winner) {
      // Winner
      const winnerUserId = game.winner === 1 ? game.player1.userId : game.player2.userId;
      const loserUserId = game.winner === 1 ? game.player2.userId : game.player1.userId;
      
      if (winnerUserId) {
        await User.findByIdAndUpdate(winnerUserId, {
          $inc: { gamesPlayed: 1, gamesWon: 1 }
        });
      }
      
      if (loserUserId) {
        await User.findByIdAndUpdate(loserUserId, {
          $inc: { gamesPlayed: 1, gamesLost: 1 }
        });
      }
    } else if (game.isDraw) {
      // Draw
      if (game.player1.userId) {
        await User.findByIdAndUpdate(game.player1.userId, {
          $inc: { gamesPlayed: 1, gamesDraw: 1 }
        });
      }
      
      if (game.player2.userId) {
        await User.findByIdAndUpdate(game.player2.userId, {
          $inc: { gamesPlayed: 1, gamesDraw: 1 }
        });
      }
    }
  } catch (error) {
    console.error('Update stats error:', error);
  }
}

/**
 * Check if a move results in a win
 */
function checkWinner(board, row, col, player) {
  const ROWS = 6;
  const COLS = 7;
  
  // Check horizontal
  let count = 1;
  for (let c = col - 1; c >= 0 && board[row][c] === player; c--) count++;
  for (let c = col + 1; c < COLS && board[row][c] === player; c++) count++;
  if (count >= 4) return true;
  
  // Check vertical
  count = 1;
  for (let r = row + 1; r < ROWS && board[r][col] === player; r++) count++;
  if (count >= 4) return true;
  
  // Check diagonal (top-left to bottom-right)
  count = 1;
  for (let r = row - 1, c = col - 1; r >= 0 && c >= 0 && board[r][c] === player; r--, c--) count++;
  for (let r = row + 1, c = col + 1; r < ROWS && c < COLS && board[r][c] === player; r++, c++) count++;
  if (count >= 4) return true;
  
  // Check diagonal (top-right to bottom-left)
  count = 1;
  for (let r = row - 1, c = col + 1; r >= 0 && c < COLS && board[r][c] === player; r--, c++) count++;
  for (let r = row + 1, c = col - 1; r < ROWS && c >= 0 && board[r][c] === player; r++, c--) count++;
  if (count >= 4) return true;
  
  return false;
}

/**
 * Check if board is full (draw)
 */
function isBoardFull(board) {
  return board[0].every(cell => cell !== 0);
}
