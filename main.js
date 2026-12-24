const game = document.querySelector('#game');
const hero = document.querySelector('#hero');

const BASE_TOP = 77;
const BACKGROUND_SPEED = 62;
const OBSTACLE_SPEED = 245;
const JUMP_VELOCITY = -610;
const NORMAL_GRAVITY = 1650;
const HELD_GRAVITY = 650;
const MAX_HOLD_TIME = 0.32;

let heroY = 0;
let heroVelocity = 0;
let jumpHeld = false;
let jumpHoldTime = 0;
let lastFrame = 0;
let spawnTimer = 1;
let obstacles = [];
let backgroundOffset = 0;
let running = true;
let overlay = null;

function groundTop() {
    return game.clientHeight * (BASE_TOP / 100);
}

function setHeroGrounded() {
    heroY = groundTop() - hero.offsetHeight;
    hero.style.top = `${groundTop() - hero.offsetHeight}px`;
    hero.style.transform = 'translate3d(0, 0, 0)';
}

function startJump() {
    if (!running || heroVelocity !== 0 || heroY < groundTop() - hero.offsetHeight - 1) return;
    heroVelocity = JUMP_VELOCITY;
    jumpHoldTime = 0;
    jumpHeld = true;
}

function createObstacle() {
    // Four distinct silhouettes, with a rare pair that still leaves a fair gap.
    const types = ['obstacle--cactus', 'obstacle--rock', 'obstacle--stump', 'obstacle--bush'];
    const count = 1; // Every obstacle gets its own fair, jumpable approach.
    for (let i = 0; i < count; i++) {
        const obstacle = document.createElement('div');
        const type = types[Math.floor(Math.random() * types.length)];
        obstacle.className = `obstacle ${type}`;
        obstacle.dataset.x = String(game.clientWidth + 30 + i * 62);
        obstacle.style.left = '0px';
        obstacle.style.transform = `translate3d(${obstacle.dataset.x}px, 0, 0)`;
        game.appendChild(obstacle);
        obstacles.push(obstacle);
    }
}

function overlaps(a, b) {
    return a.left + 9 < b.right - 7 &&
           a.right - 8 > b.left + 7 &&
           a.top + 7 < b.bottom - 5 &&
           a.bottom - 5 > b.top + 7;
}

function endGame() {
    running = false;
    jumpHeld = false;
    overlay = document.createElement('div');
    overlay.className = 'game-message';
    overlay.innerHTML = '<div>Игра окончена</div><small>Нажми, чтобы начать заново</small>';
    overlay.addEventListener('pointerdown', event => {
        event.stopPropagation();
        restartGame();
    });
    game.appendChild(overlay);
}

function restartGame() {
    obstacles.forEach(item => item.remove());
    obstacles = [];
    if (overlay) overlay.remove();
    overlay = null;
    spawnTimer = 1;
    backgroundOffset = 0;
    lastFrame = 0;
    running = true;
    heroVelocity = 0;
    jumpHeld = false;
    hero.classList.remove('hero--airborne');
    hero.style.transform = 'translate3d(0, 0, 0)';
    setHeroGrounded();
    requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
    if (!running) return;
    const delta = Math.min((timestamp - (lastFrame || timestamp)) / 1000, 0.04);
    lastFrame = timestamp;

    // Holding Space / mouse / touch gives a higher jump; releasing makes the
    // character fall sooner, so jump height is directly controlled by the player.
    if (heroVelocity !== 0) {
        const holdingUpward = jumpHeld && heroVelocity < 0 && jumpHoldTime < MAX_HOLD_TIME;
        heroVelocity += (holdingUpward ? HELD_GRAVITY : NORMAL_GRAVITY) * delta;
        if (holdingUpward) jumpHoldTime += delta;
        heroY += heroVelocity * delta;
        const floorY = groundTop() - hero.offsetHeight;
        if (heroY >= floorY) {
            heroY = floorY;
            heroVelocity = 0;
            jumpHeld = false;
        }
        hero.style.top = `${floorY}px`;
        hero.style.transform = `translate3d(0, ${heroY - floorY}px, 0)`;
        hero.classList.toggle('hero--airborne', heroVelocity !== 0);
    }

    backgroundOffset += BACKGROUND_SPEED * delta;
    const backgroundWidth = game.clientHeight * (1920 / 768);
    backgroundOffset %= backgroundWidth;
    game.style.backgroundPositionX = `${-backgroundOffset}px`;

    spawnTimer -= delta;
    if (spawnTimer <= 0) {
        createObstacle();
        // The fixed movement speed and generous spacing keep every obstacle jumpable.
        spawnTimer = 2.35 + Math.random() * 0.75;
    }

    const heroRect = hero.getBoundingClientRect();
    for (const obstacle of obstacles) {
        const left = Number(obstacle.dataset.x) - OBSTACLE_SPEED * delta;
        obstacle.dataset.x = String(left);
        obstacle.style.transform = `translate3d(${left}px, 0, 0)`;
        if (left + obstacle.offsetWidth < 0) {
            obstacle.remove();
            continue;
        }
        if (overlaps(heroRect, obstacle.getBoundingClientRect())) {
            endGame();
            return;
        }
    }
    obstacles = obstacles.filter(item => item.isConnected);
    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
        event.preventDefault();
        if (!event.repeat) {
            if (!running) restartGame();
            startJump();
        }
        jumpHeld = true;
    }
});

document.addEventListener('keyup', event => {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
        jumpHeld = false;
        if (heroVelocity < -120) heroVelocity *= 0.72;
    }
});

game.addEventListener('pointerdown', event => {
    if (!running) return;
    event.preventDefault();
    startJump();
});
function releaseJump() {
    jumpHeld = false;
    if (heroVelocity < -120) heroVelocity *= 0.72;
}
window.addEventListener('pointerup', releaseJump);
window.addEventListener('pointercancel', releaseJump);
window.addEventListener('blur', releaseJump);
window.addEventListener('resize', () => {
    if (heroVelocity === 0) setHeroGrounded();
});

setHeroGrounded();
requestAnimationFrame(gameLoop);
