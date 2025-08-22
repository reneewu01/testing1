class MazeGame {
    constructor() {
        this.canvas = document.getElementById('maze-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = document.getElementById('game-overlay');
        
        // Game state
        this.gameState = 'menu'; // menu, playing, paused, completed
        this.currentLevel = 1;
        this.score = 0;
        this.startTime = 0;
        this.gameTimer = null;
        this.difficulty = 'easy';
        
        // Maze properties
        this.mazeSize = 15;
        this.cellSize = 26;
        this.maze = [];
        this.player = { x: 1, y: 1 };
        this.goal = { x: 13, y: 13 };
        this.stars = [];
        
        // Sound effects
        this.soundEnabled = true;
        this.audioContext = null;
        
        // Initialize the game
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.setupAudio();
        this.generateMaze();
        this.showMenu();
    }
    
    setupEventListeners() {
        // Game buttons
        document.getElementById('start-button').addEventListener('click', () => this.startGame());
        document.getElementById('next-level-button').addEventListener('click', () => this.nextLevel());
        document.getElementById('restart-button').addEventListener('click', () => this.restartGame());
        
        // Control buttons
        document.getElementById('pause-button').addEventListener('click', () => this.togglePause());
        document.getElementById('sound-toggle').addEventListener('click', () => this.toggleSound());
        document.getElementById('help-button').addEventListener('click', () => this.showHelp());
        
        // Difficulty buttons
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.changeDifficulty(e.target.dataset.difficulty));
        });
        
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // Touch controls for mobile
        this.canvas.addEventListener('touchstart', (e) => this.handleTouch(e));
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
    }
    
    setupAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Audio not supported');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.soundEnabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    generateMaze() {
        // Initialize maze with walls
        this.maze = Array(this.mazeSize).fill().map(() => Array(this.mazeSize).fill(1));
        
        // Use recursive backtracking to generate maze
        this.generatePath(1, 1);
        
        // Ensure start and goal are accessible
        this.maze[1][1] = 0; // Start
        this.maze[this.goal.y][this.goal.x] = 0; // Goal
        
        // Add some random paths for easier navigation
        this.addRandomPaths();
        
        // Generate stars
        this.generateStars();
    }
    
    generatePath(x, y) {
        this.maze[y][x] = 0;
        
        const directions = [
            [0, -2], [2, 0], [0, 2], [-2, 0]
        ];
        
        // Shuffle directions
        for (let i = directions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [directions[i], directions[j]] = [directions[j], directions[i]];
        }
        
        for (let [dx, dy] of directions) {
            const newX = x + dx;
            const newY = y + dy;
            
            if (newX > 0 && newX < this.mazeSize - 1 && newY > 0 && newY < this.mazeSize - 1) {
                if (this.maze[newY][newX] === 1) {
                    this.maze[y + dy/2][x + dx/2] = 0;
                    this.generatePath(newX, newY);
                }
            }
        }
    }
    
    addRandomPaths() {
        // Add some additional paths for easier navigation
        const extraPaths = Math.floor(this.mazeSize * 0.3);
        
        for (let i = 0; i < extraPaths; i++) {
            const x = Math.floor(Math.random() * (this.mazeSize - 2)) + 1;
            const y = Math.floor(Math.random() * (this.mazeSize - 2)) + 1;
            
            if (this.maze[y][x] === 1) {
                this.maze[y][x] = 0;
            }
        }
    }
    
    generateStars() {
        this.stars = [];
        const starCount = Math.floor(this.mazeSize * 0.4);
        
        for (let i = 0; i < starCount; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * (this.mazeSize - 2)) + 1;
                y = Math.floor(Math.random() * (this.mazeSize - 2)) + 1;
            } while (
                this.maze[y][x] === 1 || 
                (x === this.player.x && y === this.player.y) ||
                (x === this.goal.x && y === this.goal.y) ||
                this.stars.some(star => star.x === x && star.y === y)
            );
            
            this.stars.push({ x, y, collected: false });
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.startTime = Date.now();
        this.startTimer();
        this.hideOverlay();
        this.draw();
        
        this.playSound(800, 0.3); // Start sound
    }
    
    startTimer() {
        this.gameTimer = setInterval(() => {
            if (this.gameState === 'playing') {
                this.updateTimer();
            }
        }, 1000);
    }
    
    updateTimer() {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        document.getElementById('timer').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    nextLevel() {
        this.currentLevel++;
        this.score += 50; // Bonus for completing level
        this.updateScore();
        this.generateMaze();
        this.player = { x: 1, y: 1 };
        this.showMenu();
        
        // Update level display
        document.getElementById('current-level').textContent = this.currentLevel;
        
        this.playSound(1000, 0.5); // Level up sound
    }
    
    restartGame() {
        this.currentLevel = 1;
        this.score = 0;
        this.updateScore();
        document.getElementById('current-level').textContent = this.currentLevel;
        this.generateMaze();
        this.player = { x: 1, y: 1 };
        this.showMenu();
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            clearInterval(this.gameTimer);
            this.showPauseMenu();
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.startTimer();
            this.hideOverlay();
        }
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        const btn = document.getElementById('sound-toggle');
        btn.textContent = this.soundEnabled ? '🔊 Sound' : '🔇 Sound';
    }
    
    showHelp() {
        alert(`🎮 How to Play:
        
• Use arrow keys or tap to move the mouse
• Find the cheese 🧀 to complete each level
• Collect stars ⭐ for bonus points
• Avoid hitting the walls
• Complete levels quickly for better scores!

Good luck! 🍀`);
    }
    
    changeDifficulty(difficulty) {
        this.difficulty = difficulty;
        
        // Update active button
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-difficulty="${difficulty}"]`).classList.add('active');
        
        // Adjust maze size based on difficulty
        switch (difficulty) {
            case 'easy':
                this.mazeSize = 12;
                this.cellSize = 30;
                break;
            case 'medium':
                this.mazeSize = 15;
                this.cellSize = 26;
                break;
            case 'hard':
                this.mazeSize = 18;
                this.cellSize = 22;
                break;
        }
        
        // Update canvas size
        this.canvas.width = this.mazeSize * this.cellSize;
        this.canvas.height = this.mazeSize * this.cellSize;
        
        // Regenerate maze
        this.generateMaze();
        this.player = { x: 1, y: 1 };
        this.draw();
        
        this.playSound(600, 0.2); // Difficulty change sound
    }
    
    handleKeyPress(e) {
        if (this.gameState !== 'playing') return;
        
        let newX = this.player.x;
        let newY = this.player.y;
        
        switch (e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                newY--;
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                newY++;
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                newX--;
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                newX++;
                break;
            default:
                return;
        }
        
        this.movePlayer(newX, newY);
        e.preventDefault();
    }
    
    handleTouch(e) {
        if (this.gameState !== 'playing') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        
        this.handleTouchDirection(x, y);
        e.preventDefault();
    }
    
    handleClick(e) {
        if (this.gameState !== 'playing') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        this.handleTouchDirection(x, y);
    }
    
    handleTouchDirection(x, y) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        let newX = this.player.x;
        let newY = this.player.y;
        
        if (Math.abs(x - centerX) > Math.abs(y - centerY)) {
            // Horizontal movement
            if (x > centerX) {
                newX++;
            } else {
                newX--;
            }
        } else {
            // Vertical movement
            if (y > centerY) {
                newY++;
            } else {
                newY--;
            }
        }
        
        this.movePlayer(newX, newY);
    }
    
    movePlayer(newX, newY) {
        if (newX < 0 || newX >= this.mazeSize || newY < 0 || newY >= this.mazeSize) {
            return; // Out of bounds
        }
        
        if (this.maze[newY][newX] === 1) {
            this.playSound(200, 0.1); // Wall hit sound
            return; // Wall
        }
        
        // Check for star collection
        const starIndex = this.stars.findIndex(star => 
            star.x === newX && star.y === newY && !star.collected
        );
        
        if (starIndex !== -1) {
            this.stars[starIndex].collected = true;
            this.score += 10;
            this.updateScore();
            this.playSound(1200, 0.3); // Star collection sound
            this.createParticles(newX, newY);
        }
        
        this.player.x = newX;
        this.player.y = newY;
        
        this.draw();
        
        // Check if goal reached
        if (newX === this.goal.x && newY === this.goal.y) {
            this.levelCompleted();
        }
    }
    
    createParticles(x, y) {
        const canvasRect = this.canvas.getBoundingClientRect();
        const centerX = canvasRect.left + x * this.cellSize + this.cellSize / 2;
        const centerY = canvasRect.top + y * this.cellSize + this.cellSize / 2;
        
        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = centerX + 'px';
            particle.style.top = centerY + 'px';
            document.body.appendChild(particle);
            
            setTimeout(() => {
                if (particle.parentNode) {
                    particle.parentNode.removeChild(particle);
                }
            }, 1000);
        }
    }
    
    levelCompleted() {
        this.gameState = 'completed';
        clearInterval(this.gameTimer);
        
        // Calculate time bonus
        const timeElapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const timeBonus = Math.max(0, 100 - timeElapsed * 2);
        this.score += timeBonus;
        this.updateScore();
        
        this.playSound(1500, 1); // Victory sound
        
        // Show completion overlay
        document.getElementById('overlay-title').textContent = '🎉 Level Complete! 🎉';
        document.getElementById('overlay-message').textContent = 
            `Great job! You found the cheese! 🧀\nTime: ${Math.floor(timeElapsed)}s | Stars: ${this.stars.filter(s => s.collected).length}`;
        
        document.getElementById('start-button').style.display = 'none';
        document.getElementById('next-level-button').style.display = 'inline-block';
        document.getElementById('restart-button').style.display = 'inline-block';
        
        this.showOverlay();
        
        // Check for achievements
        this.checkAchievements();
    }
    
    checkAchievements() {
        const achievements = document.getElementById('achievements-list');
        
        if (this.currentLevel === 1) {
            this.unlockAchievement('🎯 First Steps', achievements);
        }
        
        if (this.score >= 50) {
            this.unlockAchievement('⭐ Star Collector', achievements);
        }
        
        if (this.currentLevel >= 3) {
            this.unlockAchievement('🏆 Speed Runner', achievements);
        }
    }
    
    unlockAchievement(text, container) {
        const achievement = document.createElement('div');
        achievement.className = 'achievement fade-in';
        achievement.textContent = text;
        achievement.style.opacity = '1';
        container.appendChild(achievement);
        
        this.playSound(800, 0.4); // Achievement sound
    }
    
    showMenu() {
        document.getElementById('overlay-title').textContent = 'Welcome to Maze Adventure!';
        document.getElementById('overlay-message').textContent = 'Help the little mouse find the cheese! 🧀';
        
        document.getElementById('start-button').style.display = 'inline-block';
        document.getElementById('next-level-button').style.display = 'none';
        document.getElementById('restart-button').style.display = 'none';
        
        this.showOverlay();
    }
    
    showPauseMenu() {
        document.getElementById('overlay-title').textContent = '⏸️ Game Paused';
        document.getElementById('overlay-message').textContent = 'Click Resume to continue playing!';
        
        document.getElementById('start-button').textContent = 'Resume';
        document.getElementById('start-button').style.display = 'inline-block';
        document.getElementById('next-level-button').style.display = 'none';
        document.getElementById('restart-button').style.display = 'none';
        
        this.showOverlay();
    }
    
    showOverlay() {
        this.overlay.style.display = 'flex';
    }
    
    hideOverlay() {
        this.overlay.style.display = 'none';
    }
    
    updateScore() {
        document.getElementById('score').textContent = this.score;
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw maze
        for (let y = 0; y < this.mazeSize; y++) {
            for (let x = 0; x < this.mazeSize; x++) {
                if (this.maze[y][x] === 1) {
                    this.ctx.fillStyle = '#4a5568';
                    this.ctx.fillRect(x * this.cellSize, y * this.cellSize, this.cellSize, this.cellSize);
                }
            }
        }
        
        // Draw stars
        this.stars.forEach(star => {
            if (!star.collected) {
                this.drawStar(star.x * this.cellSize + this.cellSize / 2, 
                            star.y * this.cellSize + this.cellSize / 2);
            }
        });
        
        // Draw goal (cheese)
        this.drawCheese(this.goal.x * this.cellSize + this.cellSize / 2, 
                       this.goal.y * this.cellSize + this.cellSize / 2);
        
        // Draw player (mouse)
        this.drawMouse(this.player.x * this.cellSize + this.cellSize / 2, 
                      this.player.y * this.cellSize + this.cellSize / 2);
    }
    
    drawStar(x, y) {
        this.ctx.fillStyle = '#feca57';
        this.ctx.beginPath();
        
        for (let i = 0; i < 5; i++) {
            const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const radius = i % 2 === 0 ? 8 : 4;
            const starX = x + radius * Math.cos(angle);
            const starY = y + radius * Math.sin(angle);
            
            if (i === 0) {
                this.ctx.moveTo(starX, starY);
            } else {
                this.ctx.lineTo(starX, starY);
            }
        }
        
        this.ctx.closePath();
        this.ctx.fill();
        
        // Add sparkle effect
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
    }
    
    drawCheese(x, y) {
        const size = this.cellSize * 0.6;
        
        // Cheese wedge
        this.ctx.fillStyle = '#feca57';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size / 2);
        this.ctx.lineTo(x + size / 2, y + size / 2);
        this.ctx.lineTo(x - size / 2, y + size / 2);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Cheese holes
        this.ctx.fillStyle = '#e67e22';
        this.ctx.beginPath();
        this.ctx.arc(x - size / 4, y, 3, 0, 2 * Math.PI);
        this.ctx.arc(x + size / 6, y + size / 4, 2, 0, 2 * Math.PI);
        this.ctx.arc(x, y - size / 6, 2.5, 0, 2 * Math.PI);
        this.ctx.fill();
    }
    
    drawMouse(x, y) {
        const size = this.cellSize * 0.5;
        
        // Mouse body
        this.ctx.fillStyle = '#8b4513';
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, 2 * Math.PI);
        this.ctx.fill();
        
        // Mouse ears
        this.ctx.fillStyle = '#cd853f';
        this.ctx.beginPath();
        this.ctx.arc(x - size * 0.3, y - size * 0.3, size * 0.4, 0, 2 * Math.PI);
        this.ctx.arc(x + size * 0.3, y - size * 0.3, size * 0.4, 0, 2 * Math.PI);
        this.ctx.fill();
        
        // Mouse eyes
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(x - size * 0.2, y - size * 0.1, 2, 0, 2 * Math.PI);
        this.ctx.arc(x + size * 0.2, y - size * 0.1, 2, 0, 2 * Math.PI);
        this.ctx.fill();
        
        // Mouse nose
        this.ctx.fillStyle = '#ff69b4';
        this.ctx.beginPath();
        this.ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
        this.ctx.fill();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new MazeGame();
});

