# Four in a Row - Multiplayer Game

A real-time multiplayer Four in a Row (Connect Four) game built with the MERN stack and WebSockets. Features include JWT authentication, competitive AI bot, automatic reconnection, leaderboard, and instant rematch functionality.

## ✨ Features

- 🎮 **Real-time WebSocket gameplay** - Instant move updates
- 🤖 **Competitive AI Bot** - Strategic, non-random moves
- 🔐 **JWT authentication** with 7-day sessions
- ⏱️ **10-second matchmaking** - Auto-match with bot if no opponent
- 🔄 **30-second reconnection window** - Rejoin active games
- 🏆 **Leaderboard** - Track wins, losses, and win rates
- 🎯 **Instant rematch** - Either player can start
- ⌨️ **Keyboard controls** (A/D or arrow keys + spacebar)
- 📊 **Player statistics** - Games played, won, lost, drawn
- 🎨 **Responsive UI** with modern design
- 📱 **Mobile-friendly** interface

## 🤖 Bot AI Features

The competitive bot uses advanced strategy:
1. **Win immediately** if possible
2. **Block opponent's** winning move
3. **Create forks** (multiple winning paths)
4. **Block opponent's** forks
5. **Build sequences** on existing pieces
6. **Strategic positioning** (center preference)

No random moves - fully strategic gameplay!

## 🌐 Real-Time Features

- **WebSocket communication** for instant updates
- **Auto-reconnection** with 30-second timeout
- **Forfeit on disconnect** if player doesn't return
- **Live opponent status** indicators
- **Real-time leaderboard** updates

## Tech Stack

**Backend:**
- Node.js & Express.js
- Socket.IO for WebSockets
- MongoDB Atlas with Mongoose
- JWT authentication
- bcryptjs for password hashing

**Frontend:**
- React 18 with Vite
- Socket.IO Client
- Axios for API calls
- Modern CSS with responsive design

## Quick Start (Development)

### Backend Setup
```bash
cd backend
npm install
# Create .env file (see backend/.env.example)
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install
# Create .env file (see frontend/.env.example)
npm run dev
```

## 🎮 How to Play

1. **Register/Login** - Create an account or login
2. **Find Match** - Click "Find Match" in the lobby
3. **Wait or Play Bot** - Match with a player or bot after 10 seconds
4. **Play** - Use A/D or Arrow Keys to move, Spacebar to drop
5. **Win** - Connect 4 discs in a row!
6. **View Leaderboard** - Check your ranking
7. **Rematch** - Play again with the same opponent

## Production Deployment

**For complete step-by-step deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md)**

**For WebSocket implementation details, see [WEBSOCKET_IMPLEMENTATION.md](WEBSOCKET_IMPLEMENTATION.md)**

### Quick Overview

1. **Backend** - Deploy to Render/Railway/Heroku
   - Set environment variables (MONGODB_URI, JWT_SECRET, ALLOWED_ORIGINS, etc.)
   - Backend will be accessible at: `https://your-backend.render.com`

2. **Frontend** - Deploy to Vercel/Netlify/Cloudflare Pages
   - Set `VITE_API_URL` to your backend URL
   - Frontend will be accessible at: `https://your-app.vercel.app`

3. **Update Backend CORS**
   - Add frontend URL to `ALLOWED_ORIGINS` environment variable
   - Redeploy backend

### Environment Variables

**Backend (.env):**
```
PORT=5000
HOST=0.0.0.0
NODE_ENV=production
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
ALLOWED_ORIGINS=https://your-frontend-url.vercel.app
```

**Frontend (.env):**
```
VITE_API_URL=https://your-backend-url.render.com
```

## Game Rules

- Players take turns dropping pieces into a 7×6 grid
- First player to connect 4 pieces horizontally, vertically, or diagonally wins
- Use arrow keys to move, Enter to drop piece
- Automatic reconnection if disconnected (30 seconds)
- Either player can start a rematch after game ends

## Security Notes

- Never commit `.env` files (already in .gitignore)
- Use strong JWT_SECRET in production
- Keep MongoDB connection string secure
- Update ALLOWED_ORIGINS to only include your frontend URL in production

## Project Structure

```
FourInARow/
├── backend/
│   ├── controllers/     # Business logic
│   ├── models/         # MongoDB schemas
│   ├── routes/         # API endpoints
│   ├── middleware/     # Auth middleware
│   └── server.js       # Express app
├── frontend/
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── utils/      # Axios config
│   │   └── App.jsx     # Main app
│   └── vite.config.js  # Vite configuration
├── DEPLOYMENT.md       # Detailed deployment guide
└── README.md          # This file
```

## License

MIT

