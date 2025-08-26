const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const wrapper = document.querySelector('.canvas-wrapper');

// --- Game Constants & Colors ---
const PADDLE_WIDTH = 120;
const PADDLE_HEIGHT = 20;
const BALL_RADIUS = 12;
const BRICK_ROW_COUNT = 6;
const BRICK_COLUMN_COUNT = 10;
const BRICK_WIDTH = 65;
const BRICK_HEIGHT = 20;
const BRICK_PADDING = 10;
const BRICK_OFFSET_TOP = 40;
const BRICK_OFFSET_LEFT = 35;

const COLOR = {
    BALL: '#ff00ff',
    PADDLE: '#00ffcc',
    BRICK: '#00ffcc',
    SCORE: '#e0e0e0',
    LIVES: '#ff00ff'
};

// --- Game State ---
let score = 0;
let lives = 3;
let bricks = [];
let rightPressed = false;
let leftPressed = false;
let isGameOver = false;
let particles = [];
let powerUps = [];

let paddle = {
    x: (canvas.width - PADDLE_WIDTH) / 2,
    width: PADDLE_WIDTH
};

let ball = {
    x: canvas.width / 2,
    y: canvas.height - 50,
    dx: 5,
    dy: -5
};

// --- Initialization ---
function initializeBricks() {
    bricks = [];
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        bricks[c] = [];
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            bricks[c][r] = { x: 0, y: 0, status: 1 };
        }
    }
}

// --- Drawing Functions ---
const drawBall = () => {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = COLOR.BALL;
    ctx.fill();
    ctx.closePath();
    // Add a glow effect
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLOR.BALL;
};

const drawPaddle = () => {
    ctx.beginPath();
    ctx.rect(paddle.x, canvas.height - PADDLE_HEIGHT, paddle.width, PADDLE_HEIGHT);
    ctx.fillStyle = COLOR.PADDLE;
    ctx.fill();
    ctx.closePath();
    // Add a glow effect
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLOR.PADDLE;
};

const drawBricks = () => {
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            if (bricks[c][r].status === 1) {
                const brickX = c * (BRICK_WIDTH + BRICK_PADDING) + BRICK_OFFSET_LEFT;
                const brickY = r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;
                ctx.beginPath();
                ctx.rect(brickX, brickY, BRICK_WIDTH, BRICK_HEIGHT);
                ctx.fillStyle = COLOR.BRICK;
                ctx.fill();
                ctx.closePath();
            }
        }
    }
};

const drawUI = () => {
    ctx.font = '20px "Consolas", "Courier New", monospace';
    ctx.fillStyle = COLOR.SCORE;
    ctx.fillText('SCORE: ' + score, 8, 25);
    ctx.fillStyle = COLOR.LIVES;
    ctx.fillText('LIVES: ' + lives, canvas.width - 100, 25);
};

// --- Effects ---
function createParticles(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x,
            y: y,
            dx: (Math.random() - 0.5) * 4,
            dy: (Math.random() - 0.5) * 4,
            size: Math.random() * 3 + 1,
            life: 30,
            color: color
        });
    }
}

function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.dx;
        p.y += p.dy;
        p.life--;

        if (p.life <= 0) {
            particles.splice(i, 1);
        } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.life / 30;
            ctx.fill();
            ctx.closePath();
        }
    }
    ctx.globalAlpha = 1.0;
}

function screenShake() {
    wrapper.classList.add('shake');
    setTimeout(() => wrapper.classList.remove('shake'), 100);
}
// Add this to your CSS for the shake effect
const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = `
    .shake { animation: shake 0.1s linear; }
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-3px); }
        75% { transform: translateX(3px); }
    }
`;
document.head.appendChild(styleSheet);


// --- Power-ups ---
const POWER_UP_TYPES = [
    { type: 'wide_paddle', color: '#00a8ff' },
    { type: 'fast_ball', color: '#e84118' }
];

function spawnPowerUp(x, y) {
    if (Math.random() > 0.8) { // 20% chance to drop
        const type = POWER_UP_TYPES[Math.floor(Math.random() * POWER_UP_TYPES.length)];
        powerUps.push({
            x: x + BRICK_WIDTH / 2,
            y: y,
            dy: 2,
            size: 10,
            ...type
        });
    }
}

function updateAndDrawPowerUps() {
    for (let i = powerUps.length - 1; i >= 0; i--) {
        let p = powerUps[i];
        p.y += p.dy;

        // Draw it
        ctx.beginPath();
        ctx.rect(p.x - p.size / 2, p.y, p.size, p.size);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.closePath();
        
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;

        // Collision with paddle
        if (
            p.y + p.size > canvas.height - PADDLE_HEIGHT &&
            p.x > paddle.x &&
            p.x < paddle.x + paddle.width
        ) {
            activatePowerUp(p.type);
            powerUps.splice(i, 1);
        } else if (p.y > canvas.height) {
            powerUps.splice(i, 1);
        }
    }
}

function activatePowerUp(type) {
    createParticles(paddle.x + paddle.width / 2, canvas.height - PADDLE_HEIGHT / 2, '#fff');
    if (type === 'wide_paddle') {
        paddle.width = PADDLE_WIDTH * 1.5;
        setTimeout(() => paddle.width = PADDLE_WIDTH, 7000); // Lasts 7 seconds
    } else if (type === 'fast_ball') {
        ball.dx *= 1.5;
        ball.dy *= 1.5;
        setTimeout(() => {
            ball.dx /= 1.5;
            ball.dy /= 1.5;
        }, 7000);
    }
}

// --- Game Logic ---
function collisionDetection() {
    // Brick collision
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            let b = bricks[c][r];
            if (b.status === 1) {
                if (ball.x > b.x && ball.x < b.x + BRICK_WIDTH && ball.y > b.y && ball.y < b.y + BRICK_HEIGHT) {
                    ball.dy = -ball.dy;
                    b.status = 0;
                    score++;
                    createParticles(b.x + BRICK_WIDTH / 2, b.y + BRICK_HEIGHT / 2, COLOR.BRICK);
                    spawnPowerUp(b.x, b.y);
                    screenShake();

                    if (score === BRICK_ROW_COUNT * BRICK_COLUMN_COUNT) {
                        alert('SYSTEM HACKED. YOU WIN!');
                        document.location.reload();
                    }
                }
            }
        }
    }

    // Wall collision
    if (ball.x + ball.dx > canvas.width - BALL_RADIUS || ball.x + ball.dx < BALL_RADIUS) {
        ball.dx = -ball.dx;
        screenShake();
    }
    if (ball.y + ball.dy < BALL_RADIUS) {
        ball.dy = -ball.dy;
        screenShake();
    } else if (ball.y + ball.dy > canvas.height - BALL_RADIUS) {
        // Paddle collision
        if (ball.x > paddle.x && ball.x < paddle.x + paddle.width) {
            ball.dy = -ball.dy;
        } else { // Game Over condition
            lives--;
            if (lives <= 0) {
                isGameOver = true;
            } else {
                ball.x = canvas.width / 2;
                ball.y = canvas.height - 50;
                ball.dx = 5;
                ball.dy = -5;
                paddle.x = (canvas.width - PADDLE_WIDTH) / 2;
            }
        }
    }
}

function movePaddle() {
    if (rightPressed && paddle.x < canvas.width - paddle.width) {
        paddle.x += 8;
    } else if (leftPressed && paddle.x > 0) {
        paddle.x -= 8;
    }
}

function drawGameOver() {
    ctx.textAlign = 'center';
    ctx.font = '48px "Consolas", "Courier New", monospace';
    ctx.fillStyle = COLOR.LIVES;
    ctx.fillText('CONNECTION LOST', canvas.width / 2, canvas.height / 2 - 20);
    ctx.shadowBlur = 20;
    ctx.shadowColor = COLOR.LIVES;
    
    ctx.font = '24px "Consolas", "Courier New", monospace';
    ctx.fillStyle = COLOR.SCORE;
    ctx.fillText('Press Enter to reconnect', canvas.width / 2, canvas.height / 2 + 20);
    ctx.shadowBlur = 0;
}

// --- Main Game Loop ---
function draw() {
    if (isGameOver) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawGameOver();
        return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Reset shadow for elements that don't need it
    ctx.shadowBlur = 0;
    
    drawBricks();
    drawUI();
    updateAndDrawPowerUps();
    updateAndDrawParticles();
    
    // Have to draw ball and paddle last so their glow is on top
    drawPaddle();
    drawBall();
    
    collisionDetection();
    movePaddle();

    ball.x += ball.dx;
    ball.y += ball.dy;

    requestAnimationFrame(draw);
}

// --- Event Listeners ---
document.addEventListener('keydown', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = true;
    else if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = true;
    else if (e.key === 'Enter' && isGameOver) document.location.reload();
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = false;
    else if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = false;
});

// --- Start Game ---
initializeBricks();
draw();
