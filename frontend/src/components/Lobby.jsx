import { useState } from 'react';
import axios from '../utils/axios';
import Leaderboard from './Leaderboard';
import './Lobby.css';

const Lobby = ({ onGameStart, user, onLogout }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const handleJoinGame = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post('/api/matchmaking/join');

      if (response.data.matched) {
        // Immediately matched with another player
        onGameStart({
          gameId: response.data.game._id,
          gameMode: response.data.gameMode,
          playerNumber: response.data.playerNumber,
          username: user.username,
          game: response.data.game
        });
      } else if (response.data.waiting) {
        // Entered waiting queue
        onGameStart({
          waiting: true,
          username: user.username
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join game');
      setLoading(false);
    }
  };

  return (
    <div className="lobby-container">
      <div className="lobby-card">
        <div className="lobby-header">
          <div>
            <h1>Four in a Row</h1>
            <p className="lobby-subtitle">🎮 Multiplayer Connect 4 Game</p>
          </div>
          <button onClick={onLogout} className="logout-button">
            Logout
          </button>
        </div>

        <div className="user-info">
          <div className="user-card">
            <h3>Welcome, {user.username}!</h3>
            <div className="user-stats">
              <div className="stat">
                <span className="stat-label">Games</span>
                <span className="stat-value">{user.gamesPlayed || 0}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Wins</span>
                <span className="stat-value win">{user.gamesWon || 0}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Losses</span>
                <span className="stat-value loss">{user.gamesLost || 0}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Draws</span>
                <span className="stat-value draw">{user.gamesDraw || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="lobby-actions">
          <button onClick={handleJoinGame} disabled={loading} className="join-button">
            {loading ? 'Finding Match...' : 'Find Match'}
          </button>
          
          <button onClick={() => setShowLeaderboard(true)} className="leaderboard-button">
            🏆 View Leaderboard
          </button>
        </div>

        <div className="lobby-info">
          <h3>How to Play:</h3>
          <ul>
            <li>🎯 Connect 4 discs in a row to win</li>
            <li>⌨️ Use <strong>A/D</strong> or <strong>Arrow Keys</strong> to move</li>
            <li>⌨️ Press <strong>Spacebar</strong> to drop disc</li>
            <li>⏱️ If no opponent joins in 10s, you'll play against AI</li>
          </ul>
        </div>
      </div>
      
      {showLeaderboard && (
        <Leaderboard 
          onClose={() => setShowLeaderboard(false)} 
          currentUser={user}
        />
      )}
    </div>
  );
};

export default Lobby;
