import Phaser from "phaser";

const TILE_SIZE = 64;
const COLS = 10;
const ROWS = 7;
const WIDTH = COLS * TILE_SIZE;
const HEIGHT = ROWS * TILE_SIZE;
const MOVE_DURATION_MS = 220;

const PLAYER_SCALE = 0.85;

const IDLE_FRAMES = {
  up: "player-up-idle",
  down: "player-down-idle",
  left: "player-left-idle",
  right: "player-right-idle"
};

let cursors;
let player;
let isMoving = false;
let gridPos = { x: 2, y: 4 };
let facing = "down";
let queuedDirection = null;

const blockers = [
  { x: 4, y: 2 },
  { x: 5, y: 2 },
  { x: 6, y: 2 },
  { x: 6, y: 3 },
  { x: 3, y: 5 }
];

const config = {
  type: Phaser.AUTO,
  width: WIDTH,
  height: HEIGHT,
  parent: "game",
  pixelArt: true,
  backgroundColor: "#dfeff8",
  scene: {
    preload,
    create,
    update
  }
};

new Phaser.Game(config);

function preload() {
  this.load.image(
    "ground",
    "/assets/kenney_sokoban-pack/PNG/Default%20size/Ground/ground_01.png"
  );
  this.load.image(
    "block",
    "/assets/kenney_sokoban-pack/PNG/Default%20size/Blocks/block_01.png"
  );
  this.load.image(
    "player-up-idle",
    "/assets/kenney_sokoban-pack/PNG/Default%20size/Player/player_03.png"
  );
  this.load.image(
    "player-down-idle",
    "/assets/kenney_sokoban-pack/PNG/Default%20size/Player/player_06.png"
  );
  this.load.image(
    "player-left-idle",
    "/assets/kenney_sokoban-pack/PNG/Default%20size/Player/player_12.png"
  );
  this.load.image(
    "player-right-idle",
    "/assets/kenney_sokoban-pack/PNG/Default%20size/Player/player_09.png"
  );
}

function create() {
  cursors = this.input.keyboard.createCursorKeys();

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      this.add.image(tileToWorld(x), tileToWorld(y), "ground");
    }
  }

  blockers.forEach((block) => {
    this.add.image(tileToWorld(block.x), tileToWorld(block.y), "block");
  });

  player = this.add
    .sprite(tileToWorld(gridPos.x), tileToWorld(gridPos.y), "player-down-idle")
    .setScale(PLAYER_SCALE);
  applyFacing(facing);

}

function update() {
  // Track the most recent held direction (or null if none).
  queuedDirection = getHeldDirection();

  if (isMoving) {
    return;
  }

  if (!queuedDirection) {
    return;
  }

  const dir = queuedDirection;
  queuedDirection = null;
  attemptMove(this, dir.dx, dir.dy, dir.facing);
}

function attemptMove(scene, dx, dy, facingDir) {
  const next = { x: gridPos.x + dx, y: gridPos.y + dy };

  if (isBlocked(next.x, next.y)) {
    facing = facingDir;
    applyFacing(facingDir);
    return;
  }

  isMoving = true;
  facing = facingDir;
  applyFacing(facingDir);

  scene.tweens.add({
    targets: player,
    x: tileToWorld(next.x),
    y: tileToWorld(next.y),
    duration: MOVE_DURATION_MS,
    ease: "Linear",
    onComplete: () => {
      gridPos = next;
      isMoving = false;
      applyFacing(facing);
      if (queuedDirection) {
        const dir = queuedDirection;
        queuedDirection = null;
        attemptMove(scene, dir.dx, dir.dy, dir.facing);
      }
    }
  });
}

function getHeldDirection() {
  const left = cursors.left.isDown;
  const right = cursors.right.isDown;
  const up = cursors.up.isDown;
  const down = cursors.down.isDown;

  if (left && !right) {
    return { dx: -1, dy: 0, facing: "left" };
  }
  if (right && !left) {
    return { dx: 1, dy: 0, facing: "right" };
  }
  if (up && !down) {
    return { dx: 0, dy: -1, facing: "up" };
  }
  if (down && !up) {
    return { dx: 0, dy: 1, facing: "down" };
  }

  return null;
}

function isBlocked(x, y) {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) {
    return true;
  }
  return blockers.some((block) => block.x === x && block.y === y);
}

function tileToWorld(value) {
  return value * TILE_SIZE + TILE_SIZE / 2;
}

function applyFacing(direction) {
  const frame = IDLE_FRAMES[direction];
  player.setTexture(frame);
  player.setFlipX(false);
}
