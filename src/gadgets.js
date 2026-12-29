import * as THREE from 'three';

/**
 * Phase 4 Sandbox Gadgets & Verticality System (THE FINALS playground!):
 * - Permanent & deployable glowing Jump Pads launching players onto rooftops & Suspended Platform!
 * - Interactive Red (explosive), Green (toxic gas), and Orange (fire) canisters: shoot or Pick Up/Throw [E]!
 * - Glowing Zipline rails connecting 2nd-floor balconies directly to the Suspended Platform!
 */
export class GadgetSystem {
  constructor(scene, destruction, targets, audio) {
    this.scene = scene;
    this.destruction = destruction;
    this.targets = targets;
    this.audio = audio;

    this.jumpPads = [];
    this.canisters = [];
    this.canisterMeshes = [];
    this.hazards = []; // active gas / fire area denial clouds
    this.ziplines = [];
    this.heldCanister = null;
    this.padCd = 0;
    this.deployCd = 0;
    this.activeZip = null;

    this._initJumpPads();
    this._initCanisters();
    this._initZiplines();
  }

  _initJumpPads() {
    // 10 BIG JUMP pads launching you high onto rooftops, skybridges & Suspended Platforms!
    const spots = [
      [0, 0, 9.2, 24.5],
      [0, 0, -9.2, 24.5],
      [-9.2, 0, 0, 24.5],
      [9.2, 0, 0, 24.5],
      [0, 0, 22.0, 29.5],    // MEGA Launch Pad right at spawn plaza!
      [-34, 0, -28, 30.0],   // Outer NW skyscraper launch pad!
      [34, 0, -28, 30.0],    // Outer NE skyscraper launch pad!
      [-34, 0, 28, 28.0],    // Outer SW launch pad!
      [34, 0, 28, 28.0],     // Outer SE launch pad!
      [-20, 5.15, -13.0, 23.0],
      [20, 5.15, -13.0, 23.0]
    ];
    for (const [x, y, z, power] of spots) {
      this.spawnJumpPad(new THREE.Vector3(x, y, z), power);
    }
  }

  spawnJumpPad(pos, power = 18.8) {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.65, 0.2, 20),
      new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.45, metalness: 0.6 })
    );
    base.position.y = 0.1;
    grp.add(base);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 0.24, 20),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    core.position.y = 0.12;
    grp.add(core);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.38, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd12b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.26;
    grp.add(ring);

    grp.position.copy(pos);
    this.scene.add(grp);
    this.jumpPads.push({ group: grp, ring, pos: pos.clone(), power, cooldown: 0, pulse: 0 });
  }

  _initCanisters() {
    const spots = [
      { x: -5.5, y: 0, z: 16.5, type: 'red' },
      { x: 5.5, y: 0, z: 16.5, type: 'red' },
      { x: -12.8, y: 0, z: -8.5, type: 'green' },
      { x: 12.8, y: 0, z: -8.5, type: 'orange' },
      { x: -12.8, y: 0, z: 8.5, type: 'orange' },
      { x: 12.8, y: 0, z: 8.5, type: 'green' },
      { x: -5.0, y: 11.1, z: 0, type: 'red' },
      { x: 5.0, y: 11.1, z: 0, type: 'red' }
    ];
    for (const s of spots) this._spawnCanister(s.x, s.y, s.z, s.type);
  }

  _spawnCanister(x, y, z, type) {
    const colorMap = { red: 0xff2e4c, green: 0x22c55e, orange: 0xff7a18 };
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorMap[type],
      emissive: colorMap[type],
      emissiveIntensity: 0.22,
      roughness: 0.35,
      metalness: 0.45
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.05, 12), mat);
    body.position.y = 0.52;
    body.castShadow = true;
    grp.add(body);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.295, 0.295, 0.14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    band.position.y = 0.52;
    grp.add(band);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7 })
    );
    cap.position.y = 1.1;
    grp.add(cap);

    grp.position.set(x, y, z);
    this.scene.add(grp);

    const can = {
      group: grp,
      body,
      type,
      hp: 25,
      alive: true,
      respawnTimer: 0,
      spawnPos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      thrown: false,
      fuse: 0
    };
    body.userData.canister = can;
    this.canisterMeshes.push(body);
    this.canisters.push(can);
  }

  _initZiplines() {
    // Extra outer plaza & tower ziplines linking tall buildings!
    const pairs = [
      { a: new THREE.Vector3(-14.5, 6.2, -13.0), b: new THREE.Vector3(-5.8, 11.4, -4.5) },
      { a: new THREE.Vector3(14.5, 6.2, -13.0), b: new THREE.Vector3(5.8, 11.4, -4.5) },
      { a: new THREE.Vector3(-42.0, 17.5, -36.0), b: new THREE.Vector3(-7.0, 18.6, -24.0) },
      { a: new THREE.Vector3(42.0, 19.8, -36.0), b: new THREE.Vector3(7.0, 18.6, -24.0) }
    ];
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd12b });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x242d3a, metalness: 0.75 });

    for (const p of pairs) {
      const curve = new THREE.LineCurve3(p.a, p.b);
      const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.06, 6, false), mat);
      this.scene.add(rail);

      for (const end of [p.a, p.b]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.4, 8), postMat);
        post.position.set(end.x, end.y - 0.6, end.z);
        this.scene.add(post);
      }
      this.ziplines.push({ a: p.a, b: p.b });
    }
  }

  damageCanister(can, dmg) {
    if (!can || !can.alive) return;
    can.hp -= dmg;
    if (can.hp <= 0) this.detonateCanister(can);
  }

  detonateCanister(can) {
    if (!can.alive) return;
    can.alive = false;
    can.group.visible = false;
    can.respawnTimer = 11.0;
    can.thrown = false;
    if (this.heldCanister === can) this.heldCanister = null;

    const p = can.group.position.clone().add(new THREE.Vector3(0, 0.5, 0));

    if (can.type === 'red') {
      this.destruction.spawnExplosion(p, 5.2, 230);
      // Splash rival contestants!
      for (const t of this.targets.targets) {
        if (!t.alive) continue;
        if (t.group.position.distanceTo(p) < 5.8) {
          this.targets.damageTarget(t, 175, false, p);
        }
      }
    } else {
      // Green Gas or Orange Fire area-denial hazard cloud!
      const isGas = can.type === 'green';
      const cloud = new THREE.Mesh(
        new THREE.SphereGeometry(isGas ? 4.2 : 3.6, 14, 10),
        new THREE.MeshBasicMaterial({
          color: isGas ? 0x22c55e : 0xff7a18,
          transparent: true,
          opacity: isGas ? 0.34 : 0.42,
          depthWrite: false
        })
      );
      cloud.position.copy(p);
      cloud.scale.set(1, isGas ? 0.72 : 0.55, 1);
      this.scene.add(cloud);
      this.audio?.playGasHiss();
      this.hazards.push({ mesh: cloud, pos: p, radius: isGas ? 4.5 : 3.9, life: isGas ? 7.0 : 6.0, tick: 0, type: can.type });
    }
  }

  tryInteract(player, camera) {
    // Throw held canister!
    if (this.heldCanister) {
      const can = this.heldCanister;
      this.heldCanister = null;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      can.group.position.copy(camera.position).addScaledVector(dir, 1.1);
      can.vel.copy(dir).multiplyScalar(24).add(new THREE.Vector3(0, 4.0, 0));
      can.thrown = true;
      can.fuse = 1.3;
      this.audio?.playJumpPad(0.6);
      return 'THROWN';
    }

    // Try riding nearby Zipline!
    for (const z of this.ziplines) {
      const dA = player.pos.distanceTo(z.a);
      const dB = player.pos.distanceTo(z.b);
      if (dA < 3.0) {
        this.activeZip = { start: z.a.clone(), end: z.b.clone(), t: 0 };
        this.audio?.playJumpPad(0.7);
        return 'ZIP';
      } else if (dB < 3.0) {
        this.activeZip = { start: z.b.clone(), end: z.a.clone(), t: 0 };
        this.audio?.playJumpPad(0.7);
        return 'ZIP';
      }
    }

    // Try picking up nearby canister!
    let best = null;
    let bestDist = 3.2;
    for (const c of this.canisters) {
      if (!c.alive || c.thrown) continue;
      const d = player.pos.distanceTo(c.group.position);
      if (d < bestDist) {
        best = c;
        bestDist = d;
      }
    }
    if (best) {
      this.heldCanister = best;
      return 'PICKED';
    }
    return null;
  }

  getPromptText(player) {
    if (this.heldCanister) return `[E] THROW ${this.heldCanister.type.toUpperCase()} CANISTER`;
    for (const z of this.ziplines) {
      if (player.pos.distanceTo(z.a) < 3.0 || player.pos.distanceTo(z.b) < 3.0) return '[E] RIDE ZIPLINE';
    }
    for (const c of this.canisters) {
      if (!c.alive || c.thrown) continue;
      if (player.pos.distanceTo(c.group.position) < 3.2) return `[E] PICK UP ${c.type.toUpperCase()} CANISTER`;
    }
    return '';
  }

  deployJumpPad(player) {
    if (this.deployCd > 0) return false;
    this.deployCd = 6.0;
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const p = player.pos.clone().addScaledVector(fwd, 2.5);
    this.spawnJumpPad(p, 28.0); // BIG MEGA jump launch!
    this.audio?.playJumpPad(0.5);
    return true;
  }

  update(dt, elapsed, player, camera, onElimCallback) {
    this.padCd = Math.max(0, this.padCd - dt);
    this.deployCd = Math.max(0, this.deployCd - dt);

    // Active zipline ride smoothly carries player above arena!
    if (this.activeZip) {
      this.activeZip.t += dt * 1.15;
      const u = Math.min(1, this.activeZip.t);
      player.pos.lerpVectors(this.activeZip.start, this.activeZip.end, u);
      player.vel.set(0, 0, 0);
      if (u >= 1) {
        player.vel.y = 4.2;
        this.activeZip = null;
      }
    }

    // Jump Pad activation + visual bounce ring
    for (const jp of this.jumpPads) {
      jp.pulse = Math.max(0, jp.pulse - dt * 2.5);
      jp.ring.scale.setScalar(1 + jp.pulse * 0.55 + Math.sin(elapsed * 4) * 0.04);
      const horiz = Math.hypot(player.pos.x - jp.pos.x, player.pos.z - jp.pos.z);
      const vert = Math.abs(player.pos.y - jp.pos.y);
      if (this.padCd <= 0 && horiz < 1.65 && vert < 1.1) {
        this.padCd = 0.45;
        player.vel.y = jp.power;
        player.grounded = false;
        jp.pulse = 1.0;
        this.audio?.playJumpPad(1.0);
      }
    }

    // Held canister floats smoothly in lower-left hand view
    if (this.heldCanister) {
      const dir = new THREE.Vector3();
      const right = new THREE.Vector3();
      camera.getWorldDirection(dir);
      right.crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      this.heldCanister.group.position
        .copy(camera.position)
        .addScaledVector(dir, 1.35)
        .addScaledVector(right, -0.46)
        .add(new THREE.Vector3(0, -0.58, 0));
      this.heldCanister.group.rotation.y = elapsed * 1.2;
    }

    // Canister respawn + thrown flight physics
    for (const c of this.canisters) {
      if (!c.alive) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.alive = true;
          c.hp = 25;
          c.group.visible = true;
          c.group.position.copy(c.spawnPos);
          c.group.rotation.set(0, 0, 0);
        }
        continue;
      }
      if (c.thrown) {
        c.fuse -= dt;
        c.vel.y -= 18.0 * dt;
        c.group.position.addScaledVector(c.vel, dt);
        c.group.rotation.x += dt * 7;
        if (c.group.position.y < 0.35 || c.fuse <= 0) {
          this.detonateCanister(c);
        }
      }
    }

    // Gas / Fire area-denial hazards ticking damage on rival contestants!
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      h.tick += dt;
      h.mesh.rotation.y += dt * 0.6;
      if (h.tick >= 0.45) {
        h.tick = 0;
        for (const t of this.targets.targets) {
          if (!t.alive) continue;
          if (t.group.position.distanceTo(h.pos) < h.radius) {
            const res = this.targets.damageTarget(t, h.type === 'orange' ? 28 : 22, false, t.group.position);
            if (res.elim && onElimCallback) onElimCallback(res, h.type);
          }
        }
      }
      if (h.life <= 0) {
        this.scene.remove(h.mesh);
        this.hazards.splice(i, 1);
      } else if (h.life < 1.2) {
        h.mesh.material.opacity = (h.life / 1.2) * 0.35;
      }
    }
  }
}
