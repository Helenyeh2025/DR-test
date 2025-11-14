// 五子棋游戏类
class GomokuGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 15; // 15x15 棋盘
        this.cellSize = this.canvas.width / (this.gridSize + 1);
        this.board = []; // 棋盘状态
        this.currentPlayer = 'black'; // 当前玩家
        this.gameOver = false;
        this.moveHistory = []; // 移动历史，用于悔棋
        this.scores = { black: 0, white: 0 }; // 计分

        this.init();
    }

    init() {
        // 初始化棋盘
        for (let i = 0; i < this.gridSize; i++) {
            this.board[i] = [];
            for (let j = 0; j < this.gridSize; j++) {
                this.board[i][j] = null;
            }
        }

        this.drawBoard();
        this.setupEventListeners();
        this.updatePlayerTurn();
        this.updateScores();
    }

    drawBoard() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制棋盘背景
        this.ctx.fillStyle = '#daa520';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制网格
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1;

        for (let i = 0; i < this.gridSize; i++) {
            // 垂直线
            this.ctx.beginPath();
            this.ctx.moveTo(this.cellSize * (i + 1), this.cellSize);
            this.ctx.lineTo(this.cellSize * (i + 1), this.cellSize * this.gridSize);
            this.ctx.stroke();

            // 水平线
            this.ctx.beginPath();
            this.ctx.moveTo(this.cellSize, this.cellSize * (i + 1));
            this.ctx.lineTo(this.cellSize * this.gridSize, this.cellSize * (i + 1));
            this.ctx.stroke();
        }

        // 绘制星位（天元和四个星）
        const starPoints = [
            [3, 3], [3, 11], [7, 7], [11, 3], [11, 11]
        ];
        this.ctx.fillStyle = '#000';
        starPoints.forEach(([x, y]) => {
            this.ctx.beginPath();
            this.ctx.arc(
                this.cellSize * (x + 1),
                this.cellSize * (y + 1),
                4,
                0,
                2 * Math.PI
            );
            this.ctx.fill();
        });

        // 重新绘制所有棋子
        this.moveHistory.forEach(move => {
            this.drawPiece(move.x, move.y, move.player);
        });
    }

    drawPiece(x, y, player) {
        const centerX = this.cellSize * (x + 1);
        const centerY = this.cellSize * (y + 1);
        const radius = this.cellSize * 0.4;

        // 绘制棋子阴影
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;

        // 绘制棋子
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);

        if (player === 'black') {
            // 黑色棋子渐变
            const gradient = this.ctx.createRadialGradient(
                centerX - radius * 0.3,
                centerY - radius * 0.3,
                radius * 0.1,
                centerX,
                centerY,
                radius
            );
            gradient.addColorStop(0, '#666');
            gradient.addColorStop(1, '#000');
            this.ctx.fillStyle = gradient;
        } else {
            // 白色棋子渐变
            const gradient = this.ctx.createRadialGradient(
                centerX - radius * 0.3,
                centerY - radius * 0.3,
                radius * 0.1,
                centerX,
                centerY,
                radius
            );
            gradient.addColorStop(0, '#fff');
            gradient.addColorStop(1, '#ddd');
            this.ctx.fillStyle = gradient;
        }

        this.ctx.fill();
        this.ctx.strokeStyle = player === 'black' ? '#000' : '#999';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        // 重置阴影
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;

        // 如果是最后一步，标记红点
        if (this.moveHistory.length > 0) {
            const lastMove = this.moveHistory[this.moveHistory.length - 1];
            if (lastMove.x === x && lastMove.y === y) {
                this.ctx.fillStyle = 'red';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, radius * 0.2, 0, 2 * Math.PI);
                this.ctx.fill();
            }
        }
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => this.handleClick(e));

        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restart();
        });

        document.getElementById('undoBtn').addEventListener('click', () => {
            this.undo();
        });

        document.getElementById('newGameBtn').addEventListener('click', () => {
            this.hideModal();
            this.restart();
        });
    }

    handleClick(e) {
        if (this.gameOver) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 计算最近的交叉点
        const gridX = Math.round(x / this.cellSize) - 1;
        const gridY = Math.round(y / this.cellSize) - 1;

        // 检查是否在有效范围内
        if (gridX < 0 || gridX >= this.gridSize || gridY < 0 || gridY >= this.gridSize) {
            return;
        }

        // 检查该位置是否已有棋子
        if (this.board[gridX][gridY] !== null) {
            return;
        }

        // 落子
        this.makeMove(gridX, gridY);
    }

    makeMove(x, y) {
        // 更新棋盘状态
        this.board[x][y] = this.currentPlayer;

        // 记录移动历史
        this.moveHistory.push({ x, y, player: this.currentPlayer });

        // 绘制棋子
        this.drawBoard();

        // 检查胜负
        if (this.checkWin(x, y)) {
            this.gameOver = true;
            this.scores[this.currentPlayer]++;
            this.updateScores();
            setTimeout(() => {
                this.showModal(`${this.currentPlayer === 'black' ? '黑方' : '白方'} 获胜！`);
            }, 100);
            return;
        }

        // 检查平局（棋盘满）
        if (this.moveHistory.length === this.gridSize * this.gridSize) {
            this.gameOver = true;
            setTimeout(() => {
                this.showModal('平局！');
            }, 100);
            return;
        }

        // 切换玩家
        this.currentPlayer = this.currentPlayer === 'black' ? 'white' : 'black';
        this.updatePlayerTurn();
    }

    checkWin(x, y) {
        const player = this.board[x][y];
        const directions = [
            [1, 0],  // 水平
            [0, 1],  // 垂直
            [1, 1],  // 右下斜
            [1, -1]  // 右上斜
        ];

        for (let [dx, dy] of directions) {
            let count = 1; // 当前位置算一个

            // 正向检查
            let i = 1;
            while (true) {
                const nx = x + dx * i;
                const ny = y + dy * i;
                if (nx < 0 || nx >= this.gridSize || ny < 0 || ny >= this.gridSize) break;
                if (this.board[nx][ny] !== player) break;
                count++;
                i++;
            }

            // 反向检查
            i = 1;
            while (true) {
                const nx = x - dx * i;
                const ny = y - dy * i;
                if (nx < 0 || nx >= this.gridSize || ny < 0 || ny >= this.gridSize) break;
                if (this.board[nx][ny] !== player) break;
                count++;
                i++;
            }

            if (count >= 5) {
                return true;
            }
        }

        return false;
    }

    undo() {
        if (this.moveHistory.length === 0 || this.gameOver) {
            return;
        }

        // 移除最后一步
        const lastMove = this.moveHistory.pop();
        this.board[lastMove.x][lastMove.y] = null;

        // 切换回上一个玩家
        this.currentPlayer = lastMove.player;

        // 重新绘制棋盘
        this.drawBoard();
        this.updatePlayerTurn();
    }

    restart() {
        // 重置棋盘
        for (let i = 0; i < this.gridSize; i++) {
            for (let j = 0; j < this.gridSize; j++) {
                this.board[i][j] = null;
            }
        }

        this.moveHistory = [];
        this.currentPlayer = 'black';
        this.gameOver = false;

        this.drawBoard();
        this.updatePlayerTurn();
    }

    updatePlayerTurn() {
        const playerText = this.currentPlayer === 'black' ? '黑方' : '白方';
        document.getElementById('current-player').textContent = playerText;
        document.getElementById('current-player').style.color =
            this.currentPlayer === 'black' ? '#333' : '#666';
    }

    updateScores() {
        document.getElementById('black-score').textContent = this.scores.black;
        document.getElementById('white-score').textContent = this.scores.white;
    }

    showModal(message) {
        document.getElementById('modalMessage').textContent = message;
        document.getElementById('gameModal').classList.add('show');
    }

    hideModal() {
        document.getElementById('gameModal').classList.remove('show');
    }
}

// 初始化游戏
window.addEventListener('DOMContentLoaded', () => {
    new GomokuGame();
});
