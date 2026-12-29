import * as THREE from 'three';

/**
 * Crisp THE FINALS-style FPS controller:
 * - Smooth PointerLock mouse look
 * - Fast WASD ground control + Sprint (Shift)
 * - Jump (Space) with Coyote Time & Jump Buffering
 * - Tactical Slide / Crouch (C / ControlLeft)
 * - Solid AABB collision against arena walls, stairs, floors & suspended platform
 */
export class FPSPlayer {
  constructor(camera, colliders) {
    this.camera = camera;
    this.colliders = colliders;

    this.radius = 0.45;
    this.standHeight = 1.72;
    this.slideHeight = 1.02;
    this.eyeHeight = this.standHeight;

    this.pos = new THREE.Vector3(0, 0, 26); // Start facing sunlit fountain & suspended platform!
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0.04;

    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.sprinting = false;
    this.sliding = false;
    this.slideTimer = 0;
    this.walkPhase = 0;
    this.roll = 0;
    this.shake = 0;
    this.hp = 250;
    this.maxHp = 250;
    this.regenDelay = 0;
    this.walkSpeed = 7.4;
    this.sprintSpeed = 10.6;
    this.jumpVel = 8.9;
    this.mouseSens = 0.0022;
    this.locked = false;

    this.keys = {};
    this._bindInputs();
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Space' && !this.keys['Space']) {
        this.jumpBuffer = 0.14;
      }
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      const sens = this.mouseSens || 0.0022;
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.42, 1.42);
    });
  }

  applyClass(cls) {
    this.maxHp = cls.hp;
    this.hp = cls.hp;
    this.walkSpeed = cls.walkSpeed;
    this.sprintSpeed = cls.sprintSpeed;
    this.jumpVel = cls.jumpVel;
  }

  dash() {
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const f = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
    const s = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);
    const dir = new THREE.Vector3().addScaledVector(fwd, f).addScaledVector(right, s);
    if (dir.lengthSq() === 0) dir.copy(fwd);
    dir.normalize();
    this.vel.x = dir.x * 24;
    this.vel.z = dir.z * 24;
    this.vel.y = Math.max(this.vel.y, 2.2);
  }

  reset() {
    this.pos.set(0, 0, 26);
    this.vel.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0.04;
    this.sliding = false;
    this.hp = this.maxHp;
    this.regenDelay = 0;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    this.regenDelay = 4.2;
    this.shake = Math.max(this.shake, 0.25);
    return this.hp <= 0;
  }

  getMoveState() {
    if (this.sliding) return 'SLIDE';
    if (!this.grounded) return 'AIR';
    if (this.sprinting) return 'SPRINT';
    const horiz = Math.hypot(this.vel.x, this.vel.z);
    return horiz > 1.2 ? 'MOVE' : 'READY';
  }

  step(dt) {
    const fwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const side = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const wantSprint = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']) && fwd > 0;
    const wantCrouch = !!(this.keys['KeyC'] || this.keys['ControlLeft']);

    // Tactical slide trigger while sprinting!
    if (wantCrouch && this.grounded && !this.sliding && Math.hypot(this.vel.x, this.vel.z) > 7.5) {
      this.sliding = true;
      this.slideTimer = 0.55;
      const boostDir = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.vel.x += boostDir.x * 5.2;
      this.vel.z += boostDir.z * 5.2;
    }
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0 || !wantCrouch) this.sliding = false;
    }

    this.sprinting = wantSprint && !this.sliding;

    // Out-of-combat HP auto-regen (just like THE FINALS!)
    if (this.regenDelay > 0) {
      this.regenDelay -= dt;
    } else if (this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 26 * dt);
    }

    // Movement vector relative to camera yaw
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = new THREE.Vector3().addScaledVector(forward, fwd).addScaledVector(right, side);
    if (wish.lengthSq() > 0) wish.normalize();

    const targetSpeed = this.sliding ? this.sprintSpeed * 1.1 : this.sprinting ? this.sprintSpeed : this.walkSpeed;
    const accel = this.grounded ? (this.sliding ? 3.5 : 14.0) : 5.2;

    this.vel.x = THREE.MathUtils.lerp(this.vel.x, wish.x * targetSpeed, Math.min(1, accel * dt));
    this.vel.z = THREE.MathUtils.lerp(this.vel.z, wish.z * targetSpeed, Math.min(1, accel * dt));

    // Coyote time & jump buffer for buttery platforming!
    if (this.grounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.vel.y = this.jumpVel;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.sliding = false;
    }

    // Gravity
    this.vel.y -= 23.0 * dt;

    // Horizontal move + AABB resolution (smooth step-up for stairs <= 0.65m!)
    this.pos.x += this.vel.x * dt;
    this._resolveHorizontal();
    this.pos.z += this.vel.z * dt;
    this._resolveHorizontal();

    // Vertical move + floor/ceiling resolution
    this.pos.y += this.vel.y * dt;
    this.grounded = false;

    if (this.pos.y <= 0) {
      this.pos.y = 0;
      this.vel.y = 0;
      this.grounded = true;
    }

    const curH = this.sliding ? this.slideHeight : this.standHeight;
    for (const c of this.colliders) {
      if (c.active === false) continue;
      if (this.pos.x + this.radius > c.minX && this.pos.x - this.radius < c.maxX &&
          this.pos.z + this.radius > c.minZ && this.pos.z - this.radius < c.maxZ) {
        // Landing on top surface / stair tread
        if (this.vel.y <= 0 && this.pos.y >= c.maxY - 0.68 && this.pos.y <= c.maxY + 0.12) {
          this.pos.y = c.maxY;
          this.vel.y = 0;
          this.grounded = true;
        }
        // Head bump on ceiling
        else if (this.vel.y > 0 && this.pos.y + curH >= c.minY && this.pos.y < c.minY) {
          this.pos.y = c.minY - curH;
          this.vel.y = 0;
        }
      }
    }

    // Smooth camera eye height, subtle walk bob & slide roll cant
    const targetEye = this.sliding ? this.slideHeight : this.standHeight;
    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, targetEye, Math.min(1, dt * 14));

    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && horizSpeed > 1.0 && !this.sliding) {
      this.walkPhase += dt * (this.sprinting ? 13.5 : 9.2);
    }
    const bobY = this.grounded && !this.sliding ? Math.sin(this.walkPhase) * 0.045 * Math.min(1, horizSpeed / 7) : 0;

    const targetRoll = this.sliding ? -0.09 : -side * 0.025;
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, Math.min(1, dt * 10));

    this.shake = Math.max(0, this.shake - dt * 2.1);
    const sx = (Math.random() - 0.5) * this.shake * 0.26;
    const sy = (Math.random() - 0.5) * this.shake * 0.26;
    this.camera.position.set(this.pos.x + sx, this.pos.y + this.eyeHeight + bobY + sy, this.pos.z);
    const euler = new THREE.Euler(this.pitch, this.yaw, this.roll, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);

    // Subtle dynamic sprint/slide FOV kick!
    const targetFov = this.sliding ? 84 : this.sprinting ? 80 : 75;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 8));
      this.camera.updateProjectionMatrix();
    }
  }

  _resolveHorizontal() {
    const r = this.radius;
    const stepLimit = 0.68;
    const curH = this.sliding ? this.slideHeight : this.standHeight;

    for (const c of this.colliders) {
      if (c.active === false) continue;
      // Ignore floors below our step-up threshold or ceilings above head
      if (c.maxY <= this.pos.y + stepLimit || c.minY >= this.pos.y + curH) continue;

      if (this.pos.x + r > c.minX && this.pos.x - r < c.maxX &&
          this.pos.z + r > c.minZ && this.pos.z - r < c.maxZ) {
        const pushLeft = this.pos.x + r - c.minX;
        const pushRight = c.maxX - (this.pos.x - r);
        const pushBack = this.pos.z + r - c.minZ;
        const pushFront = c.maxZ - (this.pos.z - r);
        const minPush = Math.min(pushLeft, pushRight, pushBack, pushFront);
        if (minPush === pushLeft) this.pos.x -= pushLeft;
        else if (minPush === pushRight) this.pos.x += pushRight;
        else if (minPush === pushBack) this.pos.z -= pushBack;
        else this.pos.z += pushFront;
      }
    }
  }
}
