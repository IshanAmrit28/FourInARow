import { useState, useEffect } from 'react';
import axios from '../utils/axios';
import './WaitingRoom.css';

const WaitingRoom = ({ username, onGameStart, onCancel }) => {
  const [waitTime, setWaitTime] = useState(0);
  const [status, setStatus] = useState('Searching for opponent...');

  useEffect(() => {
    const checkInterval = setInterval(async () => {
      try {
        const response = await axios.get('/api/matchmaking/check');

        if (response.data.matched) {
          clearInterval(checkInterval);
          
          if (response.data.botStarted) {
            setStatus('No opponent found. Starting game with AI Bot!');
          } else {
            setStatus('Opponent found! Starting game...');
          }

          setTimeout(() => {
            onGameStart({
              gameId: response.data.game._id,
              gameMode: response.data.gameMode,
              playerNumber: response.data.playerNumber,
              username,
              game: response.data.game
            });
          }, 1000);
        } else if (response.data.waiting) {
          setWaitTime(response.data.waitTime);
        }
      } catch (error) {
        console.error('Matchmaking check error:', error);
      }
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [username, onGameStart]);

  const handleCancel = async () => {
    try {
      await axios.delete('/api/matchmaking/cancel');
      onCancel();
    } catch (error) {
      console.error('Cancel error:', error);
      onCancel();
    }
  };

  const remainingTime = Math.max(0, 10 - waitTime);

  return (
    <div className="waiting-room-container">
      <div className="waiting-room-card">
        <div className="spinner-container">
          <div className="spinner"></div>
        </div>
        
        <h2>{status}</h2>
        <p className="username-display">Player: <strong>{username}</strong></p>
        
        <div className="timer-container">
          <div className="timer-bar">
            <div 
              className="timer-progress" 
              style={{ width: `${(waitTime / 10) * 100}%` }}
            ></div>
          </div>
          <p className="timer-text">
            {waitTime < 10 
              ? `Waiting for opponent... ${remainingTime}s remaining`
              : 'Starting game with AI Bot...'
            }
          </p>
        </div>

        <button onClick={handleCancel} className="cancel-button">
          Cancel Matchmaking
        </button>

        <div className="waiting-info">
          <p>💡 If no player joins within 10 seconds, you'll automatically play against a competitive AI bot.</p>
        </div>
      </div>
    </div>
  );
};

export default WaitingRoom;
