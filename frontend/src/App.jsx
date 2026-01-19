import { useState, useEffect } from 'react';
import axios from './utils/axios';
import { initSocket, disconnectSocket } from './utils/socket';
import Auth from './components/Auth';
import Lobby from './components/Lobby';
import WaitingRoom from './components/WaitingRoom';
import GameBoard from './components/GameBoard';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gameState, setGameState] = useState({
    screen: 'lobby', // 'lobby', 'waiting', 'game'
    username: null,
    gameId: null,
    gameMode: null,
    playerNumber: null,
    game: null
  });

  // Check for existing token on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      
      if (token && storedUser) {
        try {
          // Verify token is still valid
          const response = await axios.get('/api/auth/me');
          if (response.data.success) {
            setUser(response.data.user);
            setIsAuthenticated(true);
            
            // Initialize socket connection when authenticated
            initSocket();
            
            // Check if user has an active game to reconnect to
            const reconnectResponse = await axios.get('/api/reconnection/check');
            if (reconnectResponse.data.hasActiveGame) {
              const game = reconnectResponse.data.game;
              const playerNumber = reconnectResponse.data.playerNumber;
              
              // Automatically reconnect to the game
              setGameState({
                screen: 'game',
                username: response.data.user.username,
                gameId: game._id,
                gameMode: game.gameMode,
                playerNumber: playerNumber,
                game: game
              });
            }
          }
        } catch (error) {
          // Token invalid, clear storage
          console.error('Auth check failed:', error.response?.status, error.message);
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const handleGameStart = (data) => {
    if (data.waiting) {
      setGameState({
        screen: 'waiting',
        username: data.username,
        gameId: null,
        gameMode: null,
        playerNumber: null,
        game: null
      });
    } else {
      setGameState({
        screen: 'game',
        username: data.username,
        gameId: data.gameId,
        gameMode: data.gameMode,
        playerNumber: data.playerNumber,
        game: data.game
      });
    }
  };

  const handleBackToLobby = async () => {
    // Refresh user stats when returning to lobby
    try {
      const response = await axios.get('/api/auth/me');
      if (response.data.success) {
        setUser(response.data.user);
      }
    } catch (error) {
      console.error('Failed to refresh user stats:', error);
    }
    
    setGameState({
      screen: 'lobby',
      username: null,
      gameId: null,
      gameMode: null,
      playerNumber: null,
      game: null
    });
  };

  const refreshUserStats = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      if (response.data.success) {
        setUser(response.data.user);
      }
    } catch (error) {
      console.error('Failed to refresh user stats:', error);
    }
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    // Initialize socket connection
    initSocket();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
    handleBackToLobby();
    // Disconnect socket
    disconnectSocket();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <div style={{ textAlign: 'center', color: 'white', fontSize: '1.5rem' }}>
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div>
        <Auth onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  return (
    <div>
      {gameState.screen === 'lobby' && (
        <Lobby onGameStart={handleGameStart} user={user} onLogout={handleLogout} />
      )}
      
      {gameState.screen === 'waiting' && (
        <WaitingRoom 
          username={gameState.username}
          onGameStart={handleGameStart}
          onCancel={handleBackToLobby}
        />
      )}
      
      {gameState.screen === 'game' && (
        <GameBoard 
          initialGameId={gameState.gameId}
          gameMode={gameState.gameMode}
          playerNumber={gameState.playerNumber}
          username={gameState.username}
          initialGame={gameState.game}
          onExit={handleBackToLobby}
          onStatsUpdate={refreshUserStats}
        />
      )}
    </div>
  );
}

export default App;
