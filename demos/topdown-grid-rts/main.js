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

let player;
let isMoving = false;
let gridPos = { x: 2, y: 4 };
let facing = "down";
let pathQueue = [];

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
  this.input.mouse.disableContextMenu();
  this.input.on("pointerdown", (pointer) => {
    if (pointer.button !== 2) {
      return;
    }

    const target = worldToTile(pointer.worldX, pointer.worldY);
    if (!target || isBlocked(target.x, target.y)) {
      return;
    }

    const path = findPath(gridPos, target);
    if (!path) {
      return;
    }

    pathQueue = path;
    if (!isMoving) {
      advancePath(this);
    }
  });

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
  if (isMoving) {
    return;
  }

  advancePath(this);
}

function advancePath(scene) {
  while (
    pathQueue.length > 0 &&
    pathQueue[0].x === gridPos.x &&
    pathQueue[0].y === gridPos.y
  ) {
    pathQueue.shift();
  }

  if (pathQueue.length === 0) {
    return;
  }

  startMove(scene, pathQueue.shift());
}

function startMove(scene, next) {
  if (isBlocked(next.x, next.y)) {
    pathQueue = [];
    return;
  }

  const dir = directionFromDelta(next.x - gridPos.x, next.y - gridPos.y);
  if (dir) {
    facing = dir;
    applyFacing(dir);
  }

  isMoving = true;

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
      advancePath(scene);
    }
  });
}

function findPath(start, goal) {
  const key = (pos) => `${pos.x},${pos.y}`;
  const queue = [start];
  const cameFrom = new Map();
  cameFrom.set(key(start), null);

  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === goal.x && current.y === goal.y) {
      break;
    }

    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 }
    ];

    neighbors.forEach((neighbor) => {
      const neighborKey = key(neighbor);
      if (cameFrom.has(neighborKey) || isBlocked(neighbor.x, neighbor.y)) {
        return;
      }
      cameFrom.set(neighborKey, current);
      queue.push(neighbor);
    });
  }

  if (!cameFrom.has(key(goal))) {
    return null;
  }

  const path = [];
  let current = goal;
  while (current) {
    if (current.x === start.x && current.y === start.y) {
      break;
    }
    path.push(current);
    current = cameFrom.get(key(current));
  }

  return path.reverse();
}

function directionFromDelta(dx, dy) {
  if (dx === 1 && dy === 0) {
    return "right";
  }
  if (dx === -1 && dy === 0) {
    return "left";
  }
  if (dx === 0 && dy === 1) {
    return "down";
  }
  if (dx === 0 && dy === -1) {
    return "up";
  }
  return null;
}

function worldToTile(worldX, worldY) {
  const x = Math.floor(worldX / TILE_SIZE);
  const y = Math.floor(worldY / TILE_SIZE);
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) {
    return null;
  }
  return { x, y };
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
