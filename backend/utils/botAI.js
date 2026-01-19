/**
 * Competitive Bot AI for Four in a Row
 * Uses minimax-style strategy with move prioritization
 */

class BotAI {
  constructor() {
    this.ROWS = 6;
    this.COLS = 7;
  }

  /**
   * Get the best move for the bot
   * @param {Array} board - Current game board
   * @param {Number} botPlayer - Bot's player number (1 or 2)
   * @returns {Number} - Column index for the move
   */
  getBestMove(board, botPlayer) {
    const opponent = botPlayer === 1 ? 2 : 1;

    // Priority 1: Win if possible
    const winMove = this.findWinningMove(board, botPlayer);
    if (winMove !== -1) return winMove;

    // Priority 2: Block opponent from winning
    const blockMove = this.findWinningMove(board, opponent);
    if (blockMove !== -1) return blockMove;

    // Priority 3: Create a fork (two ways to win)
    const forkMove = this.findForkMove(board, botPlayer);
    if (forkMove !== -1) return forkMove;

    // Priority 4: Block opponent's fork
    const blockForkMove = this.findForkMove(board, opponent);
    if (blockForkMove !== -1) return blockForkMove;

    // Priority 5: Build on existing sequences
    const buildMove = this.findBuildMove(board, botPlayer);
    if (buildMove !== -1) return buildMove;

    // Priority 6: Play center column (strategic position)
    if (this.isValidMove(board, 3)) return 3;

    // Priority 7: Play near center columns
    const centerColumns = [2, 4, 1, 5];
    for (const col of centerColumns) {
      if (this.isValidMove(board, col)) return col;
    }

    // Fallback: First available column
    for (let col = 0; col < this.COLS; col++) {
      if (this.isValidMove(board, col)) return col;
    }

    return -1;
  }

  /**
   * Find a move that wins immediately
   */
  findWinningMove(board, player) {
    for (let col = 0; col < this.COLS; col++) {
      if (!this.isValidMove(board, col)) continue;

      const row = this.getLowestRow(board, col);
      board[row][col] = player;

      const isWin = this.checkWin(board, row, col, player);
      board[row][col] = 0; // Undo move

      if (isWin) return col;
    }
    return -1;
  }

  /**
   * Find a move that creates multiple winning opportunities
   */
  findForkMove(board, player) {
    for (let col = 0; col < this.COLS; col++) {
      if (!this.isValidMove(board, col)) continue;

      const row = this.getLowestRow(board, col);
      board[row][col] = player;

      let winningMoves = 0;
      for (let testCol = 0; testCol < this.COLS; testCol++) {
        if (!this.isValidMove(board, testCol)) continue;
        
        const testRow = this.getLowestRow(board, testCol);
        board[testRow][testCol] = player;

        if (this.checkWin(board, testRow, testCol, player)) {
          winningMoves++;
        }

        board[testRow][testCol] = 0;
      }

      board[row][col] = 0; // Undo move

      if (winningMoves >= 2) return col;
    }
    return -1;
  }

  /**
   * Find a move that extends existing sequences
   */
  findBuildMove(board, player) {
    let bestCol = -1;
    let bestScore = 0;

    for (let col = 0; col < this.COLS; col++) {
      if (!this.isValidMove(board, col)) continue;

      const row = this.getLowestRow(board, col);
      board[row][col] = player;

      const score = this.evaluatePosition(board, row, col, player);
      board[row][col] = 0;

      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }

    return bestScore > 0 ? bestCol : -1;
  }

  /**
   * Evaluate how good a position is
   */
  evaluatePosition(board, row, col, player) {
    let score = 0;

    // Check all directions and count consecutive pieces
    const directions = [
      [0, 1],   // Horizontal
      [1, 0],   // Vertical
      [1, 1],   // Diagonal \
      [1, -1]   // Diagonal /
    ];

    for (const [dr, dc] of directions) {
      let count = 1;
      let empty = 0;

      // Check positive direction
      for (let i = 1; i < 4; i++) {
        const r = row + dr * i;
        const c = col + dc * i;
        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS) break;
        if (board[r][c] === player) count++;
        else if (board[r][c] === 0) empty++;
        else break;
      }

      // Check negative direction
      for (let i = 1; i < 4; i++) {
        const r = row - dr * i;
        const c = col - dc * i;
        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS) break;
        if (board[r][c] === player) count++;
        else if (board[r][c] === 0) empty++;
        else break;
      }

      // Score based on count and available space
      if (count >= 2 && empty > 0) {
        score += count * count;
      }
    }

    return score;
  }

  /**
   * Check if a move results in a win
   */
  checkWin(board, row, col, player) {
    const directions = [
      [0, 1],   // Horizontal
      [1, 0],   // Vertical
      [1, 1],   // Diagonal \
      [1, -1]   // Diagonal /
    ];

    for (const [dr, dc] of directions) {
      let count = 1;

      // Check positive direction
      for (let i = 1; i < 4; i++) {
        const r = row + dr * i;
        const c = col + dc * i;
        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS) break;
        if (board[r][c] === player) count++;
        else break;
      }

      // Check negative direction
      for (let i = 1; i < 4; i++) {
        const r = row - dr * i;
        const c = col - dc * i;
        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS) break;
        if (board[r][c] === player) count++;
        else break;
      }

      if (count >= 4) return true;
    }

    return false;
  }

  /**
   * Check if a move is valid
   */
  isValidMove(board, col) {
    return col >= 0 && col < this.COLS && board[0][col] === 0;
  }

  /**
   * Get the lowest available row in a column
   */
  getLowestRow(board, col) {
    for (let row = this.ROWS - 1; row >= 0; row--) {
      if (board[row][col] === 0) return row;
    }
    return -1;
  }
}

module.exports = new BotAI();
