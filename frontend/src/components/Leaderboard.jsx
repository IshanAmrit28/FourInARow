import { useState, useEffect } from 'react';
import axios from '../utils/axios';
import './Leaderboard.css';

const Leaderboard = ({ onClose, currentUser }) => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await axios.get('/api/auth/leaderboard?limit=20');
      setLeaderboard(response.data.leaderboard);
      setLoading(false);
    } catch (err) {
      setError('Failed to load leaderboard');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="leaderboard-overlay">
        <div className="leaderboard-modal">
          <div className="loading">Loading leaderboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="leaderboard-overlay" onClick={onClose}>
      <div className="leaderboard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="leaderboard-header">
          <h2>🏆 Leaderboard</h2>
          <button onClick={onClose} className="close-button">×</button>
        </div>

        {error ? (
          <div className="error-message">{error}</div>
        ) : (
          <div className="leaderboard-content">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Wins</th>
                  <th>Losses</th>
                  <th>Draws</th>
                  <th>Total</th>
                  <th>Win Rate</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((player) => (
                  <tr 
                    key={player.username}
                    className={player.username === currentUser?.username ? 'current-user' : ''}
                  >
                    <td className="rank">
                      {player.rank === 1 && '🥇'}
                      {player.rank === 2 && '🥈'}
                      {player.rank === 3 && '🥉'}
                      {player.rank > 3 && player.rank}
                    </td>
                    <td className="username">
                      {player.username}
                      {player.username === currentUser?.username && ' (You)'}
                    </td>
                    <td className="wins">{player.gamesWon}</td>
                    <td className="losses">{player.gamesLost}</td>
                    <td className="draws">{player.gamesDraw}</td>
                    <td className="total">{player.gamesPlayed}</td>
                    <td className="win-rate">{player.winRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {leaderboard.length === 0 && (
              <div className="no-data">
                <p>No players yet. Be the first!</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
