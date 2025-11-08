// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
canvas.width = 800;
canvas.height = 600;

// Game state
let gameState = 'menu'; // 'menu', 'playing', 'gameOver'
let score = 0;
let lives = 3;

// Game objects
let player;
let aliens = [];
let playerBullets = [];
let alienBullets = [];
let explosions = [];

// Input handling
const keys = {};

// Player class
class Player {
    constructor() {
        this.width = 50;
        this.height = 30;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - this.height - 20;
        this.speed = 5;
        this.color = '#00ff00';
    }

    update() {
        if (keys['ArrowLeft'] && this.x > 0) {
            this.x -= this.speed;
        }
        if (keys['ArrowRight'] && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
    }

    draw() {
        ctx.fillStyle = this.color;
        // Draw ship body
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.lineTo(this.x + this.width / 4, this.y + this.height);
        ctx.lineTo(this.x + this.width * 3 / 4, this.y + this.height);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.closePath();
        ctx.fill();
        
        // Draw ship center
        ctx.fillRect(this.x + this.width / 4, this.y + this.height / 2, this.width / 2, this.height / 2);
    }

    shoot() {
        // Powerup: fire multiple bullets when score > 100
        if (score > 100) {
            // Fire 3 bullets in a spread pattern
            if (playerBullets.length < 3) {
                const centerX = this.x + this.width / 2;
                playerBullets.push(new Bullet(centerX - 15, this.y, -6, '#00ff00'));
                playerBullets.push(new Bullet(centerX, this.y, -7, '#00ff00'));
                playerBullets.push(new Bullet(centerX + 15, this.y, -6, '#00ff00'));
            }
        } else {
            // Normal single bullet
            if (playerBullets.length === 0) {
                playerBullets.push(new Bullet(this.x + this.width / 2, this.y, -5, '#00ff00'));
            }
        }
    }
}

// Alien class
class Alien {
    constructor(x, y, type = 0) {
        this.width = 40;
        this.height = 30;
        this.x = x;
        this.y = y;
        this.type = type; // 0, 1, or 2 for different rows
        this.color = type === 0 ? '#ff0000' : type === 1 ? '#ff8800' : '#ffff00';
        this.speed = 1;
        this.direction = 1; // 1 for right, -1 for left
    }

    update() {
        this.x += this.speed * this.direction;
    }

    draw() {
        ctx.fillStyle = this.color;
        // Draw alien body
        ctx.fillRect(this.x + 5, this.y + 10, this.width - 10, this.height - 15);
        // Draw alien head
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + 10, 8, 0, Math.PI * 2);
        ctx.fill();
        // Draw alien eyes
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 - 5, this.y + 8, 2, 0, Math.PI * 2);
        ctx.arc(this.x + this.width / 2 + 5, this.y + 8, 2, 0, Math.PI * 2);
        ctx.fill();
        // Draw alien legs
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x + 8, this.y + this.height - 5, 6, 5);
        ctx.fillRect(this.x + this.width - 14, this.y + this.height - 5, 6, 5);
    }

    shoot() {
        alienBullets.push(new Bullet(this.x + this.width / 2, this.y + this.height, 3, '#ff0000'));
    }
}

// Bullet class
class Bullet {
    constructor(x, y, speed, color) {
        this.width = 4;
        this.height = 10;
        this.x = x - this.width / 2;
        this.y = y;
        this.speed = speed;
        this.color = color;
    }

    update() {
        this.y += this.speed;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    isOffScreen() {
        return this.y < 0 || this.y > canvas.height;
    }
}

// Explosion class
class Explosion {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.particles = [];
        this.life = 30; // frames to live
        this.maxLife = 30;
        
        // Create particles
        const particleCount = 12;
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 / particleCount) * i;
            const speed = 2 + Math.random() * 3;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 3 + Math.random() * 4,
                color: `hsl(${Math.random() * 60}, 100%, ${50 + Math.random() * 50}%)` // Yellow to red
            });
        }
    }
    
    update() {
        this.life--;
        this.particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.1; // gravity
            particle.size *= 0.95; // shrink over time
        });
    }
    
    draw() {
        const alpha = this.life / this.maxLife;
        this.particles.forEach(particle => {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = particle.color;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
    
    isDead() {
        return this.life <= 0;
    }
}

// Initialize game
function initGame() {
    player = new Player();
    aliens = [];
    playerBullets = [];
    alienBullets = [];
    explosions = [];
    score = 0;
    lives = 3;
    
    // Create aliens in a grid pattern
    const alienRows = 5;
    const alienCols = 10;
    const alienSpacing = 50;
    const startX = 100;
    const startY = 50;
    
    for (let row = 0; row < alienRows; row++) {
        for (let col = 0; col < alienCols; col++) {
            const type = Math.floor(row / 2); // Different types for different rows
            aliens.push(new Alien(
                startX + col * alienSpacing,
                startY + row * 40,
                type
            ));
        }
    }
    
    updateUI();
}

// Collision detection
function checkCollisions() {
    // Player bullets vs aliens
    for (let i = playerBullets.length - 1; i >= 0; i--) {
        const bullet = playerBullets[i];
        for (let j = aliens.length - 1; j >= 0; j--) {
            const alien = aliens[j];
            if (bullet.x < alien.x + alien.width &&
                bullet.x + bullet.width > alien.x &&
                bullet.y < alien.y + alien.height &&
                bullet.y + bullet.height > alien.y) {
                // Collision detected - create explosion
                explosions.push(new Explosion(
                    alien.x + alien.width / 2,
                    alien.y + alien.height / 2
                ));
                
                playerBullets.splice(i, 1);
                aliens.splice(j, 1);
                score += 10 * (alien.type + 1); // More points for higher rows
                updateUI();
                
                // Speed up aliens as fewer remain
                const speedIncrease = (50 - aliens.length) / 50;
                aliens.forEach(a => {
                    a.speed = 1 + speedIncrease * 2;
                });
                break;
            }
        }
    }
    
    // Alien bullets vs player
    for (let i = alienBullets.length - 1; i >= 0; i--) {
        const bullet = alienBullets[i];
        if (bullet.x < player.x + player.width &&
            bullet.x + bullet.width > player.x &&
            bullet.y < player.y + player.height &&
            bullet.y + bullet.height > player.y) {
            // Player hit
            alienBullets.splice(i, 1);
            lives--;
            updateUI();
            
            if (lives <= 0) {
                gameOver();
            }
        }
    }
    
    // Aliens vs player (game over if aliens reach player)
    for (const alien of aliens) {
        if (alien.y + alien.height >= player.y) {
            gameOver();
            break;
        }
    }
    
    // Check if all aliens are destroyed
    if (aliens.length === 0) {
        // Level complete - restart with more aliens
        initGame();
    }
}

// Update alien movement
function updateAliens() {
    let shouldMoveDown = false;
    let shouldReverse = false;
    
    // Check if any alien hits the edge
    for (const alien of aliens) {
        if (alien.x <= 0 || alien.x + alien.width >= canvas.width) {
            shouldReverse = true;
            shouldMoveDown = true;
            break;
        }
    }
    
    if (shouldReverse) {
        aliens.forEach(alien => {
            alien.direction *= -1;
            if (shouldMoveDown) {
                alien.y += 20;
            }
        });
    }
}

// Random alien shooting
function alienShoot() {
    if (aliens.length > 0 && Math.random() < 0.002) {
        const randomAlien = aliens[Math.floor(Math.random() * aliens.length)];
        randomAlien.shoot();
    }
}

// Remove off-screen bullets
function cleanBullets() {
    playerBullets = playerBullets.filter(bullet => !bullet.isOffScreen());
    alienBullets = alienBullets.filter(bullet => !bullet.isOffScreen());
}

// Update UI
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('lives').textContent = lives;
}

// Game over
function gameOver() {
    gameState = 'gameOver';
    document.getElementById('finalScore').textContent = score;
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

// Start game
function startGame() {
    gameState = 'playing';
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    initGame();
    gameLoop();
}

// Restart game
function restartGame() {
    startGame();
}

// Game loop
function gameLoop() {
    if (gameState !== 'playing') return;
    
    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Update game objects
    player.update();
    player.draw();
    
    aliens.forEach(alien => {
        alien.update();
        alien.draw();
    });
    
    updateAliens();
    
    playerBullets.forEach(bullet => {
        bullet.update();
        bullet.draw();
    });
    
    alienBullets.forEach(bullet => {
        bullet.update();
        bullet.draw();
    });
    
    // Update and draw explosions
    explosions.forEach(explosion => {
        explosion.update();
        explosion.draw();
    });
    explosions = explosions.filter(explosion => !explosion.isDead());
    
    alienShoot();
    cleanBullets();
    checkCollisions();
    
    requestAnimationFrame(gameLoop);
}

// Event listeners
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && gameState === 'playing') {
        e.preventDefault();
        player.shoot();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', restartGame);

// Initialize on load
window.addEventListener('load', () => {
    // Ensure correct initial state
    document.getElementById('startScreen').classList.remove('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    updateUI();
});

