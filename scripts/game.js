const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const WIDTH = 1000;
const HEIGHT = 360;
const GROUND = 284;
const DINO_X = 112;
const BOARD_KEY = 'pixelDinoSimpleBoard';
const NICK_KEY = 'pixelDinoSimpleNick';

const images = {};
const imageFiles = {
  background: 'images/desert_background.png',
  dino1: 'images/dino_run_1.png',
  dino2: 'images/dino_run_2.png',
  duck: 'images/dino_duck.png',
  smallCactus: 'images/cactus_small.png',
  tallCactus: 'images/cactus_tall.png',
  cactusGroup: 'images/cactus_group.png',
  rock: 'images/rock.png',
  thorns: 'images/thorns.png',
  flyer1: 'images/flyer_1.png',
  flyer2: 'images/flyer_2.png'
};

const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const startForm = document.getElementById('startForm');
const nicknameInput = document.getElementById('nickname');
const startButton = document.getElementById('startButton');
const scoreLabel = document.getElementById('score');
const headerPlayerLabel = document.getElementById('headerPlayer');
const finalScoreLabel = document.getElementById('finalScore');
const leaderboard = document.getElementById('leaderboard');
const playerNameLabel = document.getElementById('playerName');
const bestScoreLabel = document.getElementById('bestScore');
const jumpButton = document.getElementById('jumpButton');
const duckButton = document.getElementById('duckButton');

let playerName = '';
let board = loadBoard();
let lastTime = 0;
let isDuckPressed = false;

const player = {
  y: GROUND - 63,
  speedY: 0,
  onGround: true,
  ducking: false
};

const game = {
  running: false,
  score: 0,
  distance: 0,
  speed: 300,
  groundMove: 0,
  spawnTimer: 1.6,
  obstacles: []
};

function loadImage(name, path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      images[name] = image;
      resolve();
    };
    image.onerror = () => reject(new Error(`Не удалось загрузить ${path}`));
    image.src = path;
  });
}

function cleanName(value) {
  return String(value || '')
    .replace(/[<>\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

function loadBoard() {
  try {
    const saved = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]');
    if (!Array.isArray(saved)) return [];

    const unique = new Map();
    saved.forEach(item => {
      if (!item || typeof item.name !== 'string' || !Number.isFinite(item.score)) return;
      const name = cleanName(item.name);
      if (!name) return;
      const key = name.toLocaleLowerCase();
      const previous = unique.get(key);
      if (!previous || item.score > previous.score) unique.set(key, { name, score: Math.max(0, Math.floor(item.score)) });
    });
    return [...unique.values()].sort((a, b) => b.score - a.score).slice(0, 50);
  } catch {
    return [];
  }
}

function saveBoard() {
  try {
    localStorage.setItem(BOARD_KEY, JSON.stringify(board));
  } catch {
    // Игра продолжит работать, даже если сохранение недоступно.
  }
}

function getBest(name) {
  const item = board.find(entry => entry.name.toLowerCase() === name.toLowerCase());
  return item ? item.score : 0;
}

function showBoard() {
  leaderboard.replaceChildren();
  const top = [...board].sort((a, b) => b.score - a.score).slice(0, 10);

  if (!top.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Рекордов пока нет';
    leaderboard.appendChild(empty);
    return;
  }

  top.forEach((entry, index) => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const points = document.createElement('span');
    name.className = 'name';
    points.className = 'points';
    name.textContent = `${index + 1}. ${entry.name}`;
    points.textContent = entry.score;
    row.append(name, points);
    leaderboard.appendChild(row);
  });
}

function updatePlayerInfo() {
  const visibleName = playerName || 'Гость';
  playerNameLabel.textContent = visibleName;
  headerPlayerLabel.textContent = visibleName;
  bestScoreLabel.textContent = getBest(playerName);
  showBoard();
}

function resetGame() {
  game.running = true;
  game.score = 0;
  game.distance = 0;
  game.speed = 300;
  game.groundMove = 0;
  game.spawnTimer = 1.7;
  game.obstacles = [];
  player.y = GROUND - 63;
  player.speedY = 0;
  player.onGround = true;
  player.ducking = false;
  isDuckPressed = false;
  scoreLabel.textContent = '00000';
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  updatePlayerInfo();
  lastTime = performance.now();
}

function startGame(event) {
  if (event) event.preventDefault();
  playerName = cleanName(nicknameInput.value) || 'Игрок';
  nicknameInput.value = playerName;
  try {
    localStorage.setItem(NICK_KEY, playerName);
  } catch {
    // Ник останется доступен в течение текущего запуска.
  }
  resetGame();
}

function finishGame() {
  if (!game.running) return;
  game.running = false;
  const oldBest = getBest(playerName);
  const existing = board.find(entry => entry.name.toLowerCase() === playerName.toLowerCase());

  if (existing) existing.score = Math.max(existing.score, game.score);
  else board.push({ name: playerName, score: game.score });

  board.sort((a, b) => b.score - a.score);
  board = board.slice(0, 50);
  saveBoard();
  finalScoreLabel.textContent = game.score;
  bestScoreLabel.textContent = Math.max(oldBest, game.score);
  showBoard();
  gameOverScreen.classList.remove('hidden');
}

function jump() {
  if (!game.running || !player.onGround || player.ducking) return;
  player.speedY = -590;
  player.onGround = false;
}

function setDuck(value) {
  isDuckPressed = value;
  player.ducking = Boolean(value && player.onGround);
}

function addObstacle(type) {
  const obstacle = { type, x: WIDTH + 30, y: 0, width: 0, height: 0, hit: {} };

  if (type === 'smallCactus') {
    obstacle.width = 38;
    obstacle.height = 53;
    obstacle.hit = { x: 9, y: 8, width: 20, height: 43 };
  } else if (type === 'tallCactus') {
    obstacle.width = 42;
    obstacle.height = 67;
    obstacle.hit = { x: 10, y: 8, width: 22, height: 56 };
  } else if (type === 'cactusGroup') {
    obstacle.width = 76;
    obstacle.height = 58;
    obstacle.hit = { x: 8, y: 9, width: 58, height: 45 };
  } else if (type === 'rock') {
    obstacle.width = 48;
    obstacle.height = 35;
    obstacle.hit = { x: 8, y: 7, width: 31, height: 25 };
  } else if (type === 'thorns') {
    obstacle.width = 76;
    obstacle.height = 31;
    obstacle.hit = { x: 5, y: 10, width: 64, height: 16 };
  } else if (type === 'flyer') {
    obstacle.width = 70;
    obstacle.height = 39;
    obstacle.y = GROUND - 63;
    obstacle.hit = { x: 9, y: 10, width: 51, height: 17 };
  }

  if (type !== 'flyer') obstacle.y = GROUND - obstacle.height;
  game.obstacles.push(obstacle);
  return obstacle.width;
}

// По одному препятствию за раз: достаточно места для реакции и следующего прыжка.
function spawnObstacle() {
  const roll = Math.random();
  let type;

  if (game.score > 220 && roll < 0.12) type = 'flyer';
  else if (roll < 0.30) type = 'smallCactus';
  else if (roll < 0.48) type = 'rock';
  else if (roll < 0.66) type = 'tallCactus';
  else if (roll < 0.83) type = 'cactusGroup';
  else type = 'thorns';

  const width = addObstacle(type);
  const gap = 500 + Math.random() * 190;
  game.spawnTimer = (width + gap) / game.speed;
}

function playerBox() {
  if (player.ducking && player.onGround) {
    return { x: DINO_X + 13, y: GROUND - 30, width: 55, height: 26 };
  }
  return { x: DINO_X + 14, y: player.y + 12, width: 42, height: 44 };
}

function obstacleBox(obstacle) {
  return {
    x: obstacle.x + obstacle.hit.x,
    y: obstacle.y + obstacle.hit.y,
    width: obstacle.hit.width,
    height: obstacle.hit.height
  };
}

function collides(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}

function update(delta) {
  if (!game.running) return;

  game.speed = Math.min(390, 300 + game.score * 0.045);
  game.distance += game.speed * delta;
  game.score = Math.floor(game.distance / 8);
  scoreLabel.textContent = String(game.score).padStart(5, '0');
  game.groundMove = (game.groundMove + game.speed * delta) % 90;

  game.spawnTimer -= delta;
  if (game.spawnTimer <= 0) spawnObstacle();

  if (!player.onGround) {
    player.speedY += 1500 * delta;
    player.y += player.speedY * delta;
    if (player.y >= GROUND - 63) {
      player.y = GROUND - 63;
      player.speedY = 0;
      player.onGround = true;
      player.ducking = isDuckPressed;
    }
  } else {
    player.ducking = isDuckPressed;
  }

  const dino = playerBox();
  for (let i = game.obstacles.length - 1; i >= 0; i--) {
    const obstacle = game.obstacles[i];
    obstacle.x -= game.speed * delta;

    if (obstacle.x + obstacle.width < 0) {
      game.obstacles.splice(i, 1);
      continue;
    }
    if (collides(dino, obstacleBox(obstacle))) {
      finishGame();
      break;
    }
  }
}

function drawGround() {
  ctx.fillStyle = '#96734f';
  ctx.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  ctx.fillStyle = '#647e55';
  ctx.fillRect(0, GROUND, WIDTH, 5);
  ctx.fillStyle = '#d6bb83';
  ctx.fillRect(0, GROUND + 5, WIDTH, 2);

  for (let i = 0; i < 16; i++) {
    const x = (i * 90 - game.groundMove + 90) % WIDTH;
    ctx.fillStyle = '#b28d60';
    ctx.fillRect(x + 10, GROUND + 23, 16, 3);
    ctx.fillRect(x + 51, GROUND + 44, 8, 3);
    ctx.fillStyle = '#6f6048';
    ctx.fillRect(x + 37, GROUND + 14, 4, 3);
  }
}

function drawPlayer() {
  if (player.ducking && player.onGround) {
    ctx.drawImage(images.duck, DINO_X, GROUND - 39, 76, 39);
    return;
  }
  const frame = Math.floor(performance.now() / 125) % 2 === 0 ? images.dino1 : images.dino2;
  ctx.drawImage(frame, DINO_X, player.y, 72, 63);
}

function drawObstacles() {
  for (const obstacle of game.obstacles) {
    let image = images[obstacle.type];
    if (obstacle.type === 'flyer') {
      image = Math.floor(performance.now() / 160) % 2 === 0 ? images.flyer1 : images.flyer2;
    }
    ctx.drawImage(image, obstacle.x, obstacle.y, obstacle.width, obstacle.height);
  }
}

function draw() {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(images.background, 0, 0, WIDTH, HEIGHT);
  drawGround();
  drawObstacles();
  drawPlayer();
}

function loop(time) {
  const delta = Math.min((time - lastTime) / 1000 || 0, 0.025);
  lastTime = time;
  update(delta);
  draw();
  requestAnimationFrame(loop);
}

startForm.addEventListener('submit', startGame);
document.getElementById('restartButton').addEventListener('click', resetGame);
document.getElementById('changeNameButton').addEventListener('click', () => {
  game.running = false;
  gameOverScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  nicknameInput.value = playerName;
  nicknameInput.focus();
});

// Левая кнопка мыши — прыжок, правая — присесть, пока кнопка зажата.
canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 && event.button !== 2) return;
  event.preventDefault();

  if (event.button === 2) {
    canvas.setPointerCapture?.(event.pointerId);
    setDuck(true);
    return;
  }

  jump();
});

// Отпускание правой кнопки отменяет приседание, даже если курсор ушёл с canvas.
window.addEventListener('pointerup', event => {
  if (event.button === 2) setDuck(false);
});
window.addEventListener('pointercancel', () => setDuck(false));

jumpButton.addEventListener('click', jump);

duckButton.addEventListener('pointerdown', event => {
  event.preventDefault();
  duckButton.setPointerCapture(event.pointerId);
  setDuck(true);
});
['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach(type => {
  duckButton.addEventListener(type, () => setDuck(false));
});

duckButton.addEventListener('keydown', event => {
  if (event.code === 'Space' || event.code === 'Enter') {
    event.preventDefault();
    setDuck(true);
  }
});
duckButton.addEventListener('keyup', event => {
  if (event.code === 'Space' || event.code === 'Enter') setDuck(false);
});
duckButton.addEventListener('blur', () => setDuck(false));

window.addEventListener('keydown', event => {
  if (document.activeElement === nicknameInput) {
    if (event.key === 'Enter') startGame(event);
    return;
  }
  if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
    event.preventDefault();
    if (!event.repeat) jump();
  }
  if (event.code === 'ArrowDown' || event.code === 'KeyS') {
    event.preventDefault();
    setDuck(true);
  }
});

window.addEventListener('keyup', event => {
  if (event.code === 'ArrowDown' || event.code === 'KeyS') setDuck(false);
});
window.addEventListener('blur', () => setDuck(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setDuck(false);
});
canvas.addEventListener('contextmenu', event => event.preventDefault());
document.getElementById('gameArea').addEventListener('contextmenu', event => event.preventDefault());

try {
  nicknameInput.value = localStorage.getItem(NICK_KEY) || '';
  playerName = cleanName(nicknameInput.value);
} catch {
  nicknameInput.value = '';
  playerName = '';
}
updatePlayerInfo();

Promise.all(Object.entries(imageFiles).map(([name, path]) => loadImage(name, path)))
  .then(() => {
    startButton.disabled = false;
    startButton.textContent = 'Начать игру';
    requestAnimationFrame(loop);
  })
  .catch(error => {
    console.error(error);
    startButton.disabled = true;
    startButton.textContent = 'Ошибка загрузки картинок';
  });
