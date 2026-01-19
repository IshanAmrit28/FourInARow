import { useState, useEffect } from 'react';
import axios from '../utils/axios';
import { getSocket } from '../utils/socket';
import './GameBoard.css';

const GameBoard = ({ 
  initialGameId, 
  gameMode, 
  playerNumber, 
  username, 
  initialGame,
  onExit,
  onStatsUpdate
}) => {
  const [game, setGame] = useState(initialGame);
  const [selectedColumn, setSelectedColumn] = useState(3);
  const [loading, setLoading] = useState(!initialGame);
  const [error, setError] = useState(null);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [rematchRequested, setRematchRequested] = useState(false);
  const [rematchRequestedBy, setRematchRequestedBy] = useState(null);
  const [socket, setSocket] = useState(null);

  // Initialize socket connection
  useEffect(() => {
    const socketInstance = getSocket();
    setSocket(socketInstance);

    return () => {
      // Don't disconnect socket on unmount, just clean up listeners
      if (socketInstance) {
        socketInstance.off('game-state');
        socketInstance.off('move-made');
        socketInstance.off('game-over');
        socketInstance.off('player-connected');
        socketInstance.off('player-disconnected');
        socketInstance.off('rematch-requested');
        socketInstance.off('error');
      }
    };
  }, []);

  // Join game room when socket is ready
  useEffect(() => {
    if (socket && game?._id) {
      const userId = JSON.parse(localStorage.getItem('user')).id;
      
      socket.emit('join-game', {
        gameId: game._id,
        userId,
        playerNumber
      });

      // Listen for game state updates
      socket.on('game-state', (updatedGame) => {
        console.log('Received game state:', updatedGame);
        setGame(updatedGame);
      });

      // Listen for moves
      socket.on('move-made', ({ game: updatedGame, row, column, player }) => {
        console.log('Move made:', { row, column, player });
        setGame(updatedGame);
      });

      // Listen for game over
      socket.on('game-over', ({ game: updatedGame, winner, isDraw, forfeited, message }) => {
        console.log('Game over:', { winner, isDraw, forfeited });
        setGame(updatedGame);
        if (forfeited && message) {
          setError(message);
        }
        // Refresh user stats after game ends
        if (onStatsUpdate) {
          setTimeout(() => onStatsUpdate(), 500);
        }
      });

      // Listen for player connection
      socket.on('player-connected', ({ playerNumber: connectedPlayer, game: updatedGame }) => {
        console.log('Player connected:', connectedPlayer);
        setGame(updatedGame);
        setOpponentDisconnected(false);
        if (connectedPlayer !== playerNumber) {
          setError(`${connectedPlayer === 1 ? updatedGame.player1.username : updatedGame.player2.username} reconnected!`);
          setTimeout(() => setError(null), 3000);
        }
      });

      // Listen for player disconnection
      socket.on('player-disconnected', ({ playerNumber: disconnectedPlayer, message }) => {
        console.log('Player disconnected:', disconnectedPlayer);
        if (disconnectedPlayer !== playerNumber) {
          setOpponentDisconnected(true);
          setError(message);
        }
      });

      // Listen for rematch requests
      socket.on('rematch-requested', ({ playerNumber: requestingPlayer, username: requestingUsername }) => {
        console.log('Rematch requested by:', requestingUsername);
        setRematchRequested(true);
        setRematchRequestedBy(requestingPlayer);
        setError(`${requestingUsername} wants a rematch!`);
        setTimeout(() => setError(null), 5000);
      });

      // Listen for errors
      socket.on('error', ({ message }) => {
        console.error('Socket error:', message);
        setError(message);
        setTimeout(() => setError(null), 3000);
      });
    }
  }, [socket, game?._id, playerNumber]);

  useEffect(() => {
    if (!initialGame && initialGameId) {
      loadGame();
    }
  }, [initialGameId, initialGame]);

  useEffect(() => {
    if (!initialGame && initialGameId) {
      loadGame();
    }
  }, [initialGameId, initialGame]);

  const loadGame = async () => {
    try {
      const response = await axios.get(`/api/games/${initialGameId}`);
      setGame(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load game');
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!game || game.isGameOver) return;
      
      // In PvP, only allow moves if it's player's turn
      if (game.gameMode === 'PvP' && game.currentPlayer !== playerNumber) {
        return;
      }

      // In PvBot, only allow controls if it's player's turn
      if (game.gameMode === 'PvBot' && game.currentPlayer !== 1) {
        return;
      }

      switch(e.key.toLowerCase()) {
        case 'a':
        case 'arrowleft':
          setSelectedColumn(prev => Math.max(0, prev - 1));
          break;
        case 'd':
        case 'arrowright':
          setSelectedColumn(prev => Math.min(6, prev + 1));
          break;
        case ' ':
          e.preventDefault();
          makeMove(selectedColumn);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [game, selectedColumn, playerNumber]);

  const makeMove = async (column) => {
    if (!game || game.isGameOver || !socket) return;
    
    // In PvP, only allow moves if it's player's turn
    if (game.gameMode === 'PvP' && game.currentPlayer !== playerNumber) {
      setError("Not your turn!");
      setTimeout(() => setError(null), 2000);
      return;
    }

    // In PvBot, only allow moves if it's player's turn
    if (game.gameMode === 'PvBot' && game.currentPlayer !== 1) {
      return;
    }

    // Check if column is full
    if (game.board[0][column] !== 0) {
      setError("Column is full!");
      setTimeout(() => setError(null), 2000);
      return;
    }

    // Emit move to server via WebSocket
    socket.emit('make-move', {
      gameId: game._id,
      column,
      playerNumber
    });

    setError(null);
  };

  const handleBotTurn = async (currentGame) => {
    // Bot moves are now handled automatically by the server via WebSocket
    // No need for client-side bot logic anymore
  };

  const resetGame = async () => {
    if (!game) return;

    try {
      const response = await axios.post(`/api/rematch/request/${game._id}`);
      
      if (response.data.waitingForOpponent) {
        setRematchRequested(true);
        setRematchRequestedBy(playerNumber);
      } else if (response.data.rematchCreated || response.data.rematchExists) {
        const newGame = response.data.game;
        setGame(newGame);
        setSelectedColumn(3);
        setError(null);
        setRematchRequested(false);
        setRematchRequestedBy(null);
      }
    } catch (err) {
      setError('Failed to start rematch');
      console.error(err);
    }
  };

  if (loading) {
    return <div className="loading">Loading game...</div>;
  }

  if (!game) {
    return <div className="error">Failed to load game</div>;
  }

  return (
    <div className="game-container">
      <h1>Four in a Row</h1>
      
      <div className="game-info">
        <div className="player-info">
          <span className="player-name">
            {game.player1.username} 
            {playerNumber === 1 && ' (You)'}
          </span>
          <span className="vs">vs</span>
          <span className="player-name">
            {game.player2?.username || 'Waiting...'} 
            {playerNumber === 2 && ' (You)'}
            {game.player2?.isBot && ' 🤖'}
          </span>
        </div>

        {opponentDisconnected && !game.isGameOver && (
          <div className="disconnect-warning">
            ⚠️ Opponent disconnected - waiting for reconnection (30s timeout)
          </div>
        )}

        {game.isGameOver ? (
          <div className="game-over">
            {game.winner ? (
              <h2>
                {game.winner === playerNumber 
                  ? '🎉 You Win!' 
                  : `${game.winner === 1 ? game.player1.username : game.player2.username} Wins!`
                }
              </h2>
            ) : (
              <h2>It's a Draw! 🤝</h2>
            )}
          </div>
        ) : (
          <h2>
            {game.gameMode === 'PvP' 
              ? (game.currentPlayer === playerNumber ? "Your Turn! 🎯" : "Opponent's Turn...")
              : (game.currentPlayer === 1 ? "Your Turn! 🎯" : "Bot is thinking... 🤖")
            }
          </h2>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="board-container">
        <div className="column-indicators">
          {[0, 1, 2, 3, 4, 5, 6].map(col => (
            <div 
              key={col} 
              className={`column-indicator ${selectedColumn === col ? 'active' : ''}`}
            >
              {selectedColumn === col && !game.isGameOver && '▼'}
            </div>
          ))}
        </div>

        <div className="board">
          {game.board.map((row, rowIndex) => (
            <div key={rowIndex} className="row">
              {row.map((cell, colIndex) => (
                <div 
                  key={colIndex} 
                  className={`cell ${cell === 1 ? 'player1' : cell === 2 ? 'player2' : ''}`}
                  onClick={() => makeMove(colIndex)}
                >
                  {cell !== 0 && <div className="disc"></div>}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="controls">
        <p><strong>Controls:</strong> A/D or Arrow Keys to move, Spacebar to drop</p>
        <div className="control-buttons">
          {game.isGameOver && (
            <>
              {rematchRequested && rematchRequestedBy !== playerNumber ? (
                <button onClick={resetGame} className="reset-button pulsing">
                  Accept Rematch 🎮
                </button>
              ) : rematchRequested && rematchRequestedBy === playerNumber ? (
                <button disabled className="reset-button waiting">
                  Waiting for opponent... ⏳
                </button>
              ) : (
                <button onClick={resetGame} className="reset-button">
                  New Game
                </button>
              )}
            </>
          )}
          <button onClick={onExit} className="exit-button">Exit to Lobby</button>
        </div>
      </div>
    </div>
  );
};

export default GameBoard;
