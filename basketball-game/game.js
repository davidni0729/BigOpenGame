// Basketball Shooter - Mobile Arcade Game
// A fun and interactive basketball shooting game

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameState = 'start'; // start, playing, gameOver
let score = 0;
let highScore = localStorage.getItem('basketballHighScore') || 0;
let timeLeft = 60;
let combo = 0;
let maxCombo = 0;

// Screen dimensions
let screenWidth, screenHeight;

// Ball properties
let ball = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 25,
    isFlying: false,
    rotation: 0,
    trail: []
};

// Hoop properties
let hoop = {
    x: 0,
    y: 0,
    width: 100,
    rimWidth: 10,
    netHeight: 40,
    direction: 1,
    speed: 2,
    scored: false
};

// Touch/drag state
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let dragEnd = { x: 0, y: 0 };

// Particles for effects
let particles = [];
let scorePopups = [];

// Physics constants
const GRAVITY = 0.4;
const AIR_RESISTANCE = 0.99;
const BOUNCE = 0.6;

// Colors
const COLORS = {
    ball: '#ff6b35',
    ballStripe: '#cc5528',
    hoop: '#e94560',
    net: '#ffffff',
    backboard: '#333',
    trajectory: 'rgba(255, 255, 255, 0.3)',
    particle: ['#ff6b35', '#e94560', '#ffd700', '#00ff88']
};

// Initialize game
function init() {
    resizeCanvas();
    resetBall();
    resetHoop();

    // Event listeners
    window.addEventListener('resize', resizeCanvas);

    // Touch events
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

    // Mouse events (for desktop testing)
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);

    // UI buttons
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('startBtn').addEventListener('touchend', startGame);
    document.getElementById('restartBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('touchend', startGame);

    // Start game loop
    gameLoop();
}

function resizeCanvas() {
    screenWidth = window.innerWidth;
    screenHeight = window.innerHeight;
    canvas.width = screenWidth;
    canvas.height = screenHeight;

    // Adjust ball radius for screen size
    ball.radius = Math.min(screenWidth, screenHeight) * 0.04;

    // Adjust hoop size
    hoop.width = screenWidth * 0.25;
    hoop.y = screenHeight * 0.25;

    resetBall();
}

function resetBall() {
    ball.x = screenWidth / 2;
    ball.y = screenHeight - screenHeight * 0.15;
    ball.vx = 0;
    ball.vy = 0;
    ball.isFlying = false;
    ball.rotation = 0;
    ball.trail = [];
    hoop.scored = false;
}

function resetHoop() {
    hoop.x = screenWidth / 2;
    hoop.y = screenHeight * 0.25;
}

function startGame() {
    gameState = 'playing';
    score = 0;
    combo = 0;
    maxCombo = 0;
    timeLeft = 60;
    particles = [];
    scorePopups = [];
    resetBall();
    resetHoop();

    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameOverScreen').style.display = 'none';

    // Start timer
    startTimer();
}

function startTimer() {
    const timerInterval = setInterval(() => {
        if (gameState !== 'playing') {
            clearInterval(timerInterval);
            return;
        }

        timeLeft--;
        if (timeLeft <= 0) {
            gameOver();
            clearInterval(timerInterval);
        }
    }, 1000);
}

function gameOver() {
    gameState = 'gameOver';

    if (score > highScore) {
        highScore = score;
        localStorage.setItem('basketballHighScore', highScore);
    }

    document.getElementById('finalScore').textContent = score;
    document.getElementById('highScoreDisplay').textContent = `High Score: ${highScore} | Max Combo: ${maxCombo}x`;
    document.getElementById('gameOverScreen').style.display = 'flex';
}

// Touch handlers
function handleTouchStart(e) {
    e.preventDefault();
    if (gameState !== 'playing' || ball.isFlying) return;

    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    dragStart.x = touch.clientX - rect.left;
    dragStart.y = touch.clientY - rect.top;
    dragEnd.x = dragStart.x;
    dragEnd.y = dragStart.y;
    isDragging = true;
}

function handleTouchMove(e) {
    e.preventDefault();
    if (!isDragging) return;

    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    dragEnd.x = touch.clientX - rect.left;
    dragEnd.y = touch.clientY - rect.top;
}

function handleTouchEnd(e) {
    e.preventDefault();
    if (!isDragging || ball.isFlying) return;

    shootBall();
    isDragging = false;
}

// Mouse handlers (for desktop)
function handleMouseDown(e) {
    if (gameState !== 'playing' || ball.isFlying) return;

    const rect = canvas.getBoundingClientRect();
    dragStart.x = e.clientX - rect.left;
    dragStart.y = e.clientY - rect.top;
    dragEnd.x = dragStart.x;
    dragEnd.y = dragStart.y;
    isDragging = true;
}

function handleMouseMove(e) {
    if (!isDragging) return;

    const rect = canvas.getBoundingClientRect();
    dragEnd.x = e.clientX - rect.left;
    dragEnd.y = e.clientY - rect.top;
}

function handleMouseUp(e) {
    if (!isDragging || ball.isFlying) return;

    shootBall();
    isDragging = false;
}

function shootBall() {
    const dx = dragStart.x - dragEnd.x;
    const dy = dragStart.y - dragEnd.y;
    const power = Math.sqrt(dx * dx + dy * dy);

    if (power < 20) return; // Minimum swipe distance

    const maxPower = 50;
    const powerMultiplier = Math.min(power / 100, 1) * maxPower;

    const angle = Math.atan2(dy, dx);
    ball.vx = Math.cos(angle) * powerMultiplier * 0.5;
    ball.vy = Math.sin(angle) * powerMultiplier * 0.5;
    ball.isFlying = true;
}

function update() {
    if (gameState !== 'playing') return;

    // Update hoop position (moving target)
    updateHoop();

    // Update ball physics
    if (ball.isFlying) {
        updateBall();
        checkCollisions();
    }

    // Update particles
    updateParticles();

    // Update score popups
    updateScorePopups();
}

function updateHoop() {
    // Move hoop left and right
    hoop.x += hoop.speed * hoop.direction;

    const margin = hoop.width / 2 + 20;
    if (hoop.x > screenWidth - margin) {
        hoop.x = screenWidth - margin;
        hoop.direction = -1;
    } else if (hoop.x < margin) {
        hoop.x = margin;
        hoop.direction = 1;
    }

    // Increase speed based on score
    hoop.speed = 2 + Math.floor(score / 50) * 0.5;
}

function updateBall() {
    // Apply gravity
    ball.vy += GRAVITY;

    // Apply air resistance
    ball.vx *= AIR_RESISTANCE;
    ball.vy *= AIR_RESISTANCE;

    // Update position
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Rotation based on velocity
    ball.rotation += ball.vx * 0.05;

    // Add to trail
    ball.trail.push({ x: ball.x, y: ball.y, alpha: 1 });
    if (ball.trail.length > 15) ball.trail.shift();

    // Fade trail
    ball.trail.forEach((p, i) => {
        p.alpha = i / ball.trail.length;
    });

    // Check if ball is out of bounds
    if (ball.y > screenHeight + ball.radius * 2 ||
        ball.x < -ball.radius * 2 ||
        ball.x > screenWidth + ball.radius * 2) {
        // Missed shot - reset combo
        combo = 0;
        resetBall();
    }
}

function checkCollisions() {
    // Check scoring (ball passes through hoop)
    const hoopLeft = hoop.x - hoop.width / 2;
    const hoopRight = hoop.x + hoop.width / 2;
    const hoopTop = hoop.y;
    const hoopBottom = hoop.y + 20;

    // Ball center must pass through the hoop opening
    if (!hoop.scored &&
        ball.x > hoopLeft + ball.radius * 0.5 &&
        ball.x < hoopRight - ball.radius * 0.5 &&
        ball.y > hoopTop &&
        ball.y < hoopBottom + 30 &&
        ball.vy > 0) {

        // SCORE!
        hoop.scored = true;
        combo++;
        if (combo > maxCombo) maxCombo = combo;

        const points = 10 * combo;
        score += points;

        // Create celebration effects
        createScoreEffect(ball.x, ball.y, points, combo);
        createParticles(ball.x, ball.y, 20);

        // Reset ball after short delay
        setTimeout(() => resetBall(), 500);
    }

    // Collision with backboard
    const backboardX = hoop.x + hoop.width / 2 + 10;
    const backboardTop = hoop.y - 60;
    const backboardBottom = hoop.y + 30;

    if (ball.x + ball.radius > backboardX - 5 &&
        ball.x - ball.radius < backboardX + 10 &&
        ball.y > backboardTop &&
        ball.y < backboardBottom) {
        ball.x = backboardX - ball.radius - 5;
        ball.vx = -ball.vx * BOUNCE;
        createParticles(ball.x + ball.radius, ball.y, 5);
    }

    // Collision with rim (left side)
    const rimLeftX = hoop.x - hoop.width / 2;
    const rimRightX = hoop.x + hoop.width / 2;
    const rimY = hoop.y;

    // Left rim collision
    if (checkRimCollision(ball, rimLeftX, rimY)) {
        bounceFromRim(ball, rimLeftX, rimY);
    }

    // Right rim collision
    if (checkRimCollision(ball, rimRightX, rimY)) {
        bounceFromRim(ball, rimRightX, rimY);
    }
}

function checkRimCollision(ball, rimX, rimY) {
    const dx = ball.x - rimX;
    const dy = ball.y - rimY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < ball.radius + hoop.rimWidth / 2;
}

function bounceFromRim(ball, rimX, rimY) {
    const dx = ball.x - rimX;
    const dy = ball.y - rimY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance === 0) return;

    // Normal vector
    const nx = dx / distance;
    const ny = dy / distance;

    // Push ball out of rim
    const overlap = ball.radius + hoop.rimWidth / 2 - distance;
    ball.x += nx * overlap;
    ball.y += ny * overlap;

    // Reflect velocity
    const dot = ball.vx * nx + ball.vy * ny;
    ball.vx = (ball.vx - 2 * dot * nx) * BOUNCE;
    ball.vy = (ball.vy - 2 * dot * ny) * BOUNCE;

    createParticles(rimX, rimY, 5);
}

function createParticles(x, y, count) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: Math.random() * 5 + 2,
            color: COLORS.particle[Math.floor(Math.random() * COLORS.particle.length)],
            life: 1
        });
    }
}

function createScoreEffect(x, y, points, combo) {
    scorePopups.push({
        x: x,
        y: y,
        points: points,
        combo: combo,
        life: 1,
        vy: -3
    });
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1; // gravity
        p.life -= 0.02;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function updateScorePopups() {
    for (let i = scorePopups.length - 1; i >= 0; i--) {
        const p = scorePopups[i];
        p.y += p.vy;
        p.life -= 0.02;

        if (p.life <= 0) {
            scorePopups.splice(i, 1);
        }
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = 'transparent';
    ctx.clearRect(0, 0, screenWidth, screenHeight);

    // Draw background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, screenHeight);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(0.5, '#16213e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, screenWidth, screenHeight);

    // Draw floor
    ctx.fillStyle = '#2d3436';
    ctx.fillRect(0, screenHeight - 50, screenWidth, 50);

    // Draw trajectory preview
    if (isDragging && !ball.isFlying) {
        drawTrajectory();
    }

    // Draw hoop
    drawHoop();

    // Draw ball trail
    drawBallTrail();

    // Draw ball
    drawBall();

    // Draw particles
    drawParticles();

    // Draw score popups
    drawScorePopups();

    // Draw UI
    if (gameState === 'playing') {
        drawUI();
    }

    // Draw drag indicator
    if (isDragging && !ball.isFlying) {
        drawDragIndicator();
    }
}

function drawTrajectory() {
    const dx = dragStart.x - dragEnd.x;
    const dy = dragStart.y - dragEnd.y;
    const power = Math.sqrt(dx * dx + dy * dy);

    if (power < 20) return;

    const maxPower = 50;
    const powerMultiplier = Math.min(power / 100, 1) * maxPower;

    const angle = Math.atan2(dy, dx);
    let vx = Math.cos(angle) * powerMultiplier * 0.5;
    let vy = Math.sin(angle) * powerMultiplier * 0.5;
    let x = ball.x;
    let y = ball.y;

    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let i = 0; i < 30; i++) {
        vy += GRAVITY;
        x += vx;
        y += vy;

        ctx.lineTo(x, y);

        if (y > screenHeight) break;
    }

    ctx.strokeStyle = COLORS.trajectory;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawHoop() {
    const hoopX = hoop.x;
    const hoopY = hoop.y;
    const width = hoop.width;

    // Draw backboard
    ctx.fillStyle = '#555';
    ctx.fillRect(hoopX + width / 2, hoopY - 60, 15, 90);

    // Draw backboard white rectangle
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(hoopX + width / 2 - 30, hoopY - 50, 40, 40);

    // Draw rim (orange/red)
    ctx.strokeStyle = COLORS.hoop;
    ctx.lineWidth = hoop.rimWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hoopX - width / 2, hoopY);
    ctx.lineTo(hoopX + width / 2, hoopY);
    ctx.stroke();

    // Draw rim ends (circles)
    ctx.fillStyle = COLORS.hoop;
    ctx.beginPath();
    ctx.arc(hoopX - width / 2, hoopY, hoop.rimWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hoopX + width / 2, hoopY, hoop.rimWidth / 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw net
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;

    const netSegments = 8;
    const netBottom = hoopY + hoop.netHeight;

    for (let i = 0; i <= netSegments; i++) {
        const topX = hoopX - width / 2 + (width / netSegments) * i;
        const bottomX = hoopX - width / 4 + (width / 2 / netSegments) * i;

        ctx.beginPath();
        ctx.moveTo(topX, hoopY + 5);
        ctx.quadraticCurveTo(
            (topX + bottomX) / 2,
            hoopY + hoop.netHeight / 2 + Math.sin(Date.now() / 200 + i) * 3,
            bottomX,
            netBottom
        );
        ctx.stroke();
    }

    // Horizontal net lines
    for (let j = 1; j <= 3; j++) {
        const y = hoopY + 5 + (hoop.netHeight / 4) * j;
        const shrinkFactor = j / 4;
        const leftX = hoopX - width / 2 + (width / 4) * shrinkFactor;
        const rightX = hoopX + width / 2 - (width / 4) * shrinkFactor;

        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(rightX, y);
        ctx.stroke();
    }
}

function drawBallTrail() {
    ball.trail.forEach((p, i) => {
        ctx.globalAlpha = p.alpha * 0.5;
        ctx.fillStyle = COLORS.ball;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ball.radius * (i / ball.trail.length), 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function drawBall() {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rotation);

    // Ball gradient
    const ballGradient = ctx.createRadialGradient(-5, -5, 0, 0, 0, ball.radius);
    ballGradient.addColorStop(0, '#ff8c5a');
    ballGradient.addColorStop(0.5, COLORS.ball);
    ballGradient.addColorStop(1, '#cc4400');

    // Main ball
    ctx.fillStyle = ballGradient;
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Ball lines
    ctx.strokeStyle = COLORS.ballStripe;
    ctx.lineWidth = 2;

    // Vertical line
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius - 2, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(-ball.radius + 2, 0);
    ctx.lineTo(ball.radius - 2, 0);
    ctx.stroke();

    // Curved lines
    ctx.beginPath();
    ctx.arc(ball.radius * 0.3, 0, ball.radius * 0.7, -Math.PI / 2 - 0.3, Math.PI / 2 + 0.3);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-ball.radius * 0.3, 0, ball.radius * 0.7, Math.PI / 2 - 0.3, -Math.PI / 2 + 0.3, true);
    ctx.stroke();

    ctx.restore();
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function drawScorePopups() {
    scorePopups.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.font = `bold ${30 + p.combo * 5}px Arial`;
        ctx.textAlign = 'center';

        // Draw combo text
        if (p.combo > 1) {
            ctx.fillStyle = '#ffd700';
            ctx.fillText(`${p.combo}x COMBO!`, p.x, p.y - 30);
        }

        // Draw points
        ctx.fillStyle = '#00ff88';
        ctx.fillText(`+${p.points}`, p.x, p.y);
    });
    ctx.globalAlpha = 1;
}

function drawUI() {
    // Score
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(`Score: ${score}`, 20, 40);

    // Time
    ctx.textAlign = 'right';
    const timeColor = timeLeft <= 10 ? '#e94560' : '#fff';
    ctx.fillStyle = timeColor;
    ctx.fillText(`Time: ${timeLeft}s`, screenWidth - 20, 40);

    // Combo
    if (combo > 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd700';
        ctx.font = `bold ${20 + combo * 2}px Arial`;
        ctx.fillText(`${combo}x`, screenWidth / 2, 40);
    }

    // High score
    ctx.font = '16px Arial';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#888';
    ctx.fillText(`Best: ${highScore}`, 20, 70);
}

function drawDragIndicator() {
    const dx = dragStart.x - dragEnd.x;
    const dy = dragStart.y - dragEnd.y;
    const power = Math.sqrt(dx * dx + dy * dy);

    if (power < 10) return;

    // Draw power indicator line
    ctx.strokeStyle = 'rgba(255, 107, 53, 0.8)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(ball.x + dx * 0.5, ball.y + dy * 0.5);
    ctx.stroke();

    // Draw arrow head
    const angle = Math.atan2(dy, dx);
    const arrowLength = 15;
    const arrowX = ball.x + dx * 0.5;
    const arrowY = ball.y + dy * 0.5;

    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(
        arrowX - arrowLength * Math.cos(angle - 0.4),
        arrowY - arrowLength * Math.sin(angle - 0.4)
    );
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(
        arrowX - arrowLength * Math.cos(angle + 0.4),
        arrowY - arrowLength * Math.sin(angle + 0.4)
    );
    ctx.stroke();

    // Power text
    const powerPercent = Math.min(power / 200, 1) * 100;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${Math.round(powerPercent)}%`, ball.x, ball.y - ball.radius - 20);
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start the game when page loads
window.onload = init;
