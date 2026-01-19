const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  board: {
    type: [[Number]],
    default: () => Array(6).fill(null).map(() => Array(7).fill(0))
  },
  currentPlayer: {
    type: Number,
    default: 1,
    enum: [1, 2]
  },
  winner: {
    type: Number,
    default: null
  },
  isDraw: {
    type: Boolean,
    default: false
  },
  isGameOver: {
    type: Boolean,
    default: false
  },
  moves: {
    type: [Number],
    default: []
  },
  gameMode: {
    type: String,
    enum: ['PvP', 'PvBot'],
    required: true
  },
  player1: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    username: {
      type: String,
      required: true
    },
    isBot: {
      type: Boolean,
      default: false
    },
    lastActivity: {
      type: Date,
      default: Date.now
    },
    disconnected: {
      type: Boolean,
      default: false
    }
  },
  player2: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    username: {
      type: String,
      default: null
    },
    isBot: {
      type: Boolean,
      default: false
    },
    lastActivity: {
      type: Date,
      default: Date.now
    },
    disconnected: {
      type: Boolean,
      default: false
    }
  },
  status: {
    type: String,
    enum: ['waiting', 'active', 'finished'],
    default: 'waiting'
  },
  rematchRequested: {
    type: Boolean,
    default: false
  },
  rematchRequestedBy: {
    type: Number,
    default: null
  },
  rematchGameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    default: null
  }
}, {
  timestamps: true
});

// Indexes for performance
gameSchema.index({ 'player1.userId': 1, status: 1 });
gameSchema.index({ 'player2.userId': 1, status: 1 });
gameSchema.index({ status: 1, updatedAt: -1 });
gameSchema.index({ isGameOver: 1, status: 1 });
gameSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Game', gameSchema);
