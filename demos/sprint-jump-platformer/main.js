import Phaser from "phaser";

const WIDTH = 800;
const HEIGHT = 450;
const TILE_SIZE = 18;
const SCALE = 2;
const TILE = TILE_SIZE * SCALE;
const JUMP_BUFFER_MS = 140;
const GRAVITY_Y = 1200;
const JUMP_VELOCITY = -450;
const JUMP_VELOCITY_SPRINT = -520;
const MOVE_SPEED = 200;
const SPRINT_SPEED = 320;
const SPRINT_RAMP_ACCEL = 900;
const WALK_ANIM_SPEED = 1;
const SPRINT_ANIM_SPEED = 1.6;
const GROUND_ACCEL = 2400;
const AIR_ACCEL = 600;
const PLAYER_TEXTURE_SIZE = 128;
const PLAYER_SCALE = (TILE * 1.4) / PLAYER_TEXTURE_SIZE;

let cursors;
let sprintKey;
let player;
let platforms;
let lastJumpPressed = -Infinity;
let facingDir = 1;
let currentMaxSpeed = MOVE_SPEED;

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
    "player-idle",
    "/assets/kenney_new-platformer-pack-1.1/Sprites/Characters/Default/character_green_idle.png"
  );
  this.load.image(
    "player-walk-0",
    "/assets/kenney_new-platformer-pack-1.1/Sprites/Characters/Default/character_green_walk_a.png"
  );
  this.load.image(
    "player-walk-1",
    "/assets/kenney_new-platformer-pack-1.1/Sprites/Characters/Default/character_green_walk_b.png"
  );
  this.load.image(
    "player-jump",
    "/assets/kenney_new-platformer-pack-1.1/Sprites/Characters/Default/character_green_jump.png"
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

  player = this.physics.add.sprite(TILE * 2, HEIGHT - TILE * 6, "player-idle");
  player.setScale(PLAYER_SCALE);
  player.setCollideWorldBounds(true);

  this.physics.add.collider(player, platforms);

  cursors = this.input.keyboard.createCursorKeys();
  sprintKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);

  this.anims.create({
    key: "walk",
    frames: [{ key: "player-walk-0" }, { key: "player-walk-1" }],
    frameRate: 6,
    repeat: -1
  });

  this.add
    .text(16, 16, "Arrow keys to move. Hold Z to sprint. Space/Up to jump.", {
      fontFamily: "Space Grotesk, sans-serif",
      fontSize: "14px",
      color: "#1a1c1f",
      backgroundColor: "rgba(255, 255, 255, 0.7)",
      padding: { x: 10, y: 6 }
    })
    .setScrollFactor(0)
    .setDepth(10);
}

function update(_time, delta) {
  if (!player || !cursors) {
    return;
  }

  const onGround = player.body.blocked.down || player.body.touching.down;
  // Sprint ramp: ease max speed up/down instead of snapping to full sprint.
  // wantsSprint -> player is holding Z AND pushing left/right.
  const wantsSprint =
    sprintKey.isDown && (cursors.left.isDown || cursors.right.isDown);
  // desiredMaxSpeed -> where we want the cap to end up this frame.
  const desiredMaxSpeed = wantsSprint ? SPRINT_SPEED : MOVE_SPEED;
  // speedStep -> how much the cap can change this frame (accel * dt).
  const speedStep = SPRINT_RAMP_ACCEL * ((delta || 0) / 1000);
  // currentMaxSpeed -> smoothly move the cap toward the desired cap.
  currentMaxSpeed = moveTowards(currentMaxSpeed, desiredMaxSpeed, speedStep);

  // sprintFactor -> normalized 0..1 value of ramp progress.
  const sprintFactor =
    (currentMaxSpeed - MOVE_SPEED) / (SPRINT_SPEED - MOVE_SPEED);
  // sprintBlend -> clamped 0..1 so it is safe to use for lerps.
  const sprintBlend = Math.min(1, Math.max(0, sprintFactor));
  const targetX = cursors.left.isDown
    ? -currentMaxSpeed
    : cursors.right.isDown
      ? currentMaxSpeed
      : 0;
  const accel = onGround ? GROUND_ACCEL : AIR_ACCEL;
  const maxDelta = accel * ((delta || 0) / 1000);
  const nextVx = moveTowards(player.body.velocity.x, targetX, maxDelta);

  player.setVelocityX(nextVx);

  const jumpPressed =
    Phaser.Input.Keyboard.JustDown(cursors.up) ||
    Phaser.Input.Keyboard.JustDown(cursors.space);

  if (jumpPressed) {
    lastJumpPressed = this.time.now;
  }

  // Treat as "full sprint" only near the top of the ramp.
  const atFullSprint = wantsSprint && sprintBlend > 0.95;
  if (onGround && this.time.now - lastJumpPressed <= JUMP_BUFFER_MS) {
    player.setVelocityY(atFullSprint ? JUMP_VELOCITY_SPRINT : JUMP_VELOCITY);
    lastJumpPressed = -Infinity;
  }

  if (player.body.velocity.x > 5) {
    facingDir = 1;
  } else if (player.body.velocity.x < -5) {
    facingDir = -1;
  }
  player.setFlipX(facingDir === -1);

  if (!onGround) {
    player.anims.stop();
    player.setTexture("player-jump");
  } else if (Math.abs(player.body.velocity.x) > 5) {
    player.anims.play("walk", true);
    player.anims.timeScale =
      WALK_ANIM_SPEED +
      (SPRINT_ANIM_SPEED - WALK_ANIM_SPEED) * sprintBlend;
  } else {
    player.anims.stop();
    player.setTexture("player-idle");
    player.anims.timeScale = WALK_ANIM_SPEED;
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

function moveTowards(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}
