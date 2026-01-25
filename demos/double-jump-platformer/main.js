import Phaser from "phaser";

const WIDTH = 800;
const HEIGHT = 450;
const TILE_SIZE = 18;
const SCALE = 2;
const TILE = TILE_SIZE * SCALE;
const JUMP_BUFFER_MS = 140;
const MAX_JUMPS = 2;
const GRAVITY_Y = 1200;
const JUMP_VELOCITY = -450;

let cursors;
let player;
let platforms;
let lastJumpPressed = -Infinity;
let jumpsRemaining = MAX_JUMPS;
let wasOnGround = false;

const config = {
  type: Phaser.AUTO,
  width: WIDTH,
  height: HEIGHT,
  parent: "game",
  pixelArt: true,
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: GRAVITY_Y },
      debug: false
    }
  },
  scene: {
    preload,
    create,
    update
  }
};

new Phaser.Game(config);

function preload() {
  this.load.image(
    "player",
    "/assets/kenney_pixel-platformer/Tiles/Characters/tile_0000.png"
  );
  this.load.image(
    "ground",
    "/assets/kenney_pixel-platformer/Tiles/tile_0040.png"
  );
}

function create() {
  this.cameras.main.setBackgroundColor("#b9e5ff");

  platforms = this.physics.add.staticGroup();

  createPlatformRow(platforms, 0, HEIGHT - TILE / 2, Math.ceil(WIDTH / TILE));
  createPlatformRow(platforms, TILE * 2, HEIGHT - TILE * 4, 5);
  createPlatformRow(platforms, TILE * 10, HEIGHT - TILE * 6, 4);
  createPlatformRow(platforms, TILE * 6, HEIGHT - TILE * 2.5, 3);

  player = this.physics.add.sprite(TILE * 2, HEIGHT - TILE * 6, "player");
  player.setScale(SCALE);
  player.setCollideWorldBounds(true);

  this.physics.add.collider(player, platforms);

  cursors = this.input.keyboard.createCursorKeys();

  this.add
    .text(16, 16, "Arrow keys to move. Space or Up to double jump.", {
      fontFamily: "Space Grotesk, sans-serif",
      fontSize: "14px",
      color: "#1a1c1f",
      backgroundColor: "rgba(255, 255, 255, 0.7)",
      padding: { x: 10, y: 6 }
    })
    .setScrollFactor(0)
    .setDepth(10);
}

function update() {
  if (!player || !cursors) {
    return;
  }

  const onGround = player.body.blocked.down || player.body.touching.down;
  if (onGround && !wasOnGround) {
    jumpsRemaining = MAX_JUMPS;
  }
  wasOnGround = onGround;

  if (cursors.left.isDown) {
    player.setVelocityX(-200);
  } else if (cursors.right.isDown) {
    player.setVelocityX(200);
  } else {
    player.setVelocityX(0);
  }

  const jumpPressed =
    Phaser.Input.Keyboard.JustDown(cursors.up) ||
    Phaser.Input.Keyboard.JustDown(cursors.space);

  if (jumpPressed) {
    lastJumpPressed = this.time.now;
  }

  const canConsumeJump = this.time.now - lastJumpPressed <= JUMP_BUFFER_MS;
  if (canConsumeJump && jumpsRemaining > 0) {
    player.setVelocityY(JUMP_VELOCITY);
    lastJumpPressed = -Infinity;
    jumpsRemaining -= 1;
  }
}

function createPlatformRow(group, startX, y, tiles) {
  const halfTile = TILE / 2;
  for (let i = 0; i < tiles; i += 1) {
    group
      .create(startX + halfTile + i * TILE, y, "ground")
      .setScale(SCALE)
      .refreshBody();
  }
}
