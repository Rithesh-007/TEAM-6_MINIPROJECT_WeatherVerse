// Rain Catcher Game (Fixed Version)
class RainCatcherGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        if (!this.canvas) {
            console.error("Canvas element with id 'game-canvas' not found.");
            return;
        }

        this.ctx = this.canvas.getContext('2d');
        this.isPlaying = false;
        this.score = 0;
        this.timeLeft = 30;
        this.difficulty = 'medium';

        // LocalStorage-based High Score
        this.highScore = parseInt(localStorage.getItem('RAIN_HIGH_SCORE') || '0');

        this.umbrella = {
            x: this.canvas.width / 2 - 40,
            y: this.canvas.height - 60,
            width: 80,
            height: 20,
            speed: 8
        };

        this.raindrops = [];
        this.keys = {};

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateHighScore();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const maxWidth = 800;
        const maxHeight = 500;

        this.canvas.width = Math.min(container?.offsetWidth || 800, maxWidth);
        this.canvas.height = maxHeight;

        this.umbrella.x = this.canvas.width / 2 - 40;
        this.umbrella.y = this.canvas.height - 60;
    }

    setupEventListeners() {
        const startBtn = document.getElementById('start-game-btn');
        if (startBtn) startBtn.addEventListener('click', () => this.startGame());

        const diffSelect = document.getElementById('difficulty-select');
        if (diffSelect) diffSelect.addEventListener('change', (e) => {
            this.difficulty = e.target.value;
        });

        document.addEventListener('keydown', (e) => this.keys[e.key] = true);
        document.addEventListener('keyup', (e) => this.keys[e.key] = false);
    }

    startGame() {
        this.isPlaying = true;
        this.score = 0;
        this.timeLeft = 30;
        this.raindrops = [];
        this.umbrella.x = this.canvas.width / 2 - 40;

        const overlay = document.getElementById('game-overlay');
        if (overlay) overlay.classList.add('hidden');

        this.updateScore();
        this.updateTimer();

        this.gameLoop();
        this.timerLoop();
    }

    gameLoop() {
        if (!this.isPlaying) return;

        this.update();
        this.draw();

        requestAnimationFrame(() => this.gameLoop());
    }

    timerLoop() {
        if (!this.isPlaying) return;

        this.timeLeft--;
        this.updateTimer();

        if (this.timeLeft <= 0) {
            this.endGame();
            return;
        }

        setTimeout(() => this.timerLoop(), 1000);
    }

    update() {
        if (this.keys['ArrowLeft'] && this.umbrella.x > 0) {
            this.umbrella.x -= this.umbrella.speed;
        }
        if (this.keys['ArrowRight'] && this.umbrella.x < this.canvas.width - this.umbrella.width) {
            this.umbrella.x += this.umbrella.speed;
        }

        if (Math.random() < 0.05) this.spawnRaindrop();

        const windEffect = this.getWindEffect();

        this.raindrops = this.raindrops.filter(drop => {
            drop.y += drop.speed;
            drop.x += windEffect;

            if (this.checkCollision(drop)) {
                this.score++;
                this.updateScore();
                return false;
            }
            return drop.y < this.canvas.height;
        });
    }

    spawnRaindrop() {
        this.raindrops.push({
            x: Math.random() * this.canvas.width,
            y: 0,
            width: 4,
            height: 15,
            speed: 3 + Math.random() * 2
        });
    }

    getWindEffect() {
        const speeds = {
            easy: 0,
            medium: (Math.random() - 0.5) * 1.5,
            hard: (Math.random() - 0.5) * 3
        };
        return speeds[this.difficulty] || 0;
    }

    checkCollision(drop) {
        return (
            drop.x > this.umbrella.x &&
            drop.x < this.umbrella.x + this.umbrella.width &&
            drop.y + drop.height > this.umbrella.y &&
            drop.y < this.umbrella.y + this.umbrella.height
        );
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // background blur
        this.ctx.fillStyle = 'rgba(20, 30, 48, 0.25)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // raindrops
        this.ctx.fillStyle = '#4fc3f7';
        this.raindrops.forEach(drop => {
            this.ctx.fillRect(drop.x, drop.y, drop.width, drop.height);
        });

        // umbrella
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.beginPath();
        this.ctx.arc(
            this.umbrella.x + this.umbrella.width / 2,
            this.umbrella.y,
            this.umbrella.width / 2,
            Math.PI,
            0
        );
        this.ctx.fill();

        // handle
        this.ctx.strokeStyle = '#ff6b6b';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(this.umbrella.x + this.umbrella.width / 2, this.umbrella.y);
        this.ctx.lineTo(this.umbrella.x + this.umbrella.width / 2, this.umbrella.y + 30);
        this.ctx.stroke();
    }

    endGame() {
        this.isPlaying = false;
        const overlay = document.getElementById('game-overlay');
        const scoreText = `Final Score: ${this.score}`;

        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('RAIN_HIGH_SCORE', this.highScore);
            this.updateHighScore();
        }

        if (overlay) {
            overlay.querySelector('h3').textContent = 'Game Over!';
            overlay.querySelector('p').textContent = scoreText;
            overlay.classList.remove('hidden');
        }
    }

    updateScore() {
        const el = document.getElementById('game-score');
        if (el) el.textContent = this.score;
    }

    updateTimer() {
        const el = document.getElementById('game-timer');
        if (el) el.textContent = this.timeLeft;
    }

    updateHighScore() {
        const el = document.getElementById('high-score');
        if (el) el.textContent = this.highScore;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new RainCatcherGame();
});
