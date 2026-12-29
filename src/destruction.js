import * as THREE from 'three';

/**
 * Modular Destructible Block & Physics Rubble Engine (THE FINALS signature destruction!)
 * - Supports crack/fracture damage states before shattering
 * - Disables collider instantly on shatter so players walk through holes & fall through floors
 * - Pooled tumbling physics rubble chunks + expanding concrete dust clouds + bullet tracers
 */
export class DestructionSystem {
  constructor(scene, colliders, audio) {
    this.scene = scene;
    this.colliders = colliders;
    this.audio = audio;

    this.blocks = [];
    this.blockMeshes = [];
    this.destroyedCount = 0;

    // Pooled tumbling rubble chunks
    this.debris = [];
    const chunkGeo = new THREE.BoxGeometry(0.36, 0.28, 0.34);
    for (let i = 0; i < 180; i++) {
      const m = new THREE.Mesh(chunkGeo, new THREE.MeshStandardMaterial({ color: 0xe2d5be, roughness: 0.9 }));
      m.visible = false;
      m.castShadow = false;
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        life: 0,
        maxLife: 1
      });
    }
    this.debrisCursor = 0;

    // Pooled expanding concrete dust clouds
    this.dust = [];
    const dustGeo = new THREE.SphereGeometry(0.55, 7, 6);
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(
        dustGeo,
        new THREE.MeshBasicMaterial({ color: 0xe8dfd0, transparent: true, opacity: 0.45, depthWrite: false })
      );
      m.visible = false;
      this.scene.add(m);
      this.dust.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
    }
    this.dustCursor = 0;

    // Active tracer beams
    this.tracers = [];
    // Active thrown breach charges
    this.charges = [];
    // Explosion shockwave rings + flash lights
    this.waves = [];
  }

  registerBlock(mesh, collider, { maxHp = 75, material = 'stone', baseColor = 0xe6dac4 } = {}) {
    const mat = mesh.material.clone();
    mesh.material = mat;
    const block = {
      mesh,
      mat,
      collider,
      hp: maxHp,
      maxHp,
      material,
      baseColor: new THREE.Color(baseColor),
      destroyed: false,
      pos: mesh.position.clone()
    };
    mesh.userData.block = block;
    this.blocks.push(block);
    this.blockMeshes.push(mesh);
    return block;
  }

  resetAll() {
    for (const b of this.blocks) {
      b.destroyed = false;
      b.hp = b.maxHp;
      b.mesh.visible = true;
      b.collider.active = true;
      b.mat.color.copy(b.baseColor);
      b.mat.emissive.setHex(0x000000);
      b.mat.emissiveIntensity = 0;
    }
    this.destroyedCount = 0;
    for (const d of this.debris) d.mesh.visible = false;
    for (const p of this.dust) p.mesh.visible = false;
    for (const c of this.charges) this.scene.remove(c.mesh);
    this.charges = [];
  }

  damageBlock(block, dmg, impactPoint = null, forceDir = null) {
    if (!block || block.destroyed) return;
    block.hp -= dmg;

    if (impactPoint) {
      this.spawnDebris(impactPoint, 3, block.baseColor.getHex(), forceDir, 4.5);
      this.spawnDust(impactPoint, 1, 0.7);
    }

    if (block.hp <= 0) {
      this.shatterBlock(block, impactPoint || block.pos, forceDir);
    } else {
      const ratio = block.hp / block.maxHp;
      // Visible crack/fracture wear progression!
      if (ratio < 0.35) {
        block.mat.color.copy(block.baseColor).multiplyScalar(0.58);
        block.mat.emissive.setHex(0x7c4314);
        block.mat.emissiveIntensity = 0.25;
      } else if (ratio < 0.70) {
        block.mat.color.copy(block.baseColor).multiplyScalar(0.78);
      }
      this.audio?.playImpact(block.material);
    }
  }

  shatterBlock(block, origin, forceDir = null) {
    if (block.destroyed) return;
    block.destroyed = true;
    block.mesh.visible = false;
    block.collider.active = false;
    this.destroyedCount++;

    this.audio?.playShatter(block.material);
    this.spawnDebris(block.pos, 10, block.baseColor.getHex(), forceDir, 9.5);
    this.spawnDust(block.pos, 3, 1.35);
  }

  spawnExplosion(center, radius = 4.2, damage = 180) {
    this.audio?.playExplosion();

    // Damage all destructible blocks inside blast sphere!
    for (const b of this.blocks) {
      if (b.destroyed) continue;
      const dist = b.pos.distanceTo(center);
      if (dist <= radius) {
        const falloff = 1 - dist / (radius * 1.15);
        const dir = b.pos.clone().sub(center).normalize();
        this.damageBlock(b, damage * falloff, b.pos, dir);
      }
    }

    // Expanding shockwave ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.1, 24),
      new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.position.copy(center);
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);

    const flash = new THREE.PointLight(0xff9b38, 18, 22);
    flash.position.copy(center).add(new THREE.Vector3(0, 0.5, 0));
    this.scene.add(flash);

    this.waves.push({ ring, flash, life: 0, maxLife: 0.42 });

    // Big blast dust + rubble burst
    this.spawnDust(center, 8, 2.2);
    this.spawnDebris(center, 22, 0xd8c3a5, new THREE.Vector3(0, 1, 0), 14.5);
  }

  throwBreachCharge(origin, dir) {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xff2e4c, emissive: 0xff2e4c, emissiveIntensity: 1.2, roughness: 0.3 })
    );
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.035, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xffd12b })
    );
    grp.add(core, band);
    grp.position.copy(origin);
    this.scene.add(grp);

    this.charges.push({
      mesh: grp,
      vel: dir.clone().multiplyScalar(22).add(new THREE.Vector3(0, 4.5, 0)),
      fuse: 1.15,
      stuck: false
    });
  }

  spawnTracer(start, end) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.075 });
  }

  spawnDebris(origin, count, colorHex, forceDir = null, speed = 8) {
    for (let i = 0; i < count; i++) {
      const d = this.debris[this.debrisCursor];
      this.debrisCursor = (this.debrisCursor + 1) % this.debris.length;
      d.mesh.visible = true;
      d.mesh.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.1));
      d.mesh.material.color.setHex(colorHex).offsetHSL(0, 0, (Math.random() - 0.5) * 0.1);
      d.mesh.scale.setScalar(0.55 + Math.random() * 1.15);

      const dir = forceDir ? forceDir.clone() : new THREE.Vector3(Math.random() - 0.5, 0.4 + Math.random(), Math.random() - 0.5).normalize();
      d.vel.set(
        (dir.x + (Math.random() - 0.5) * 1.2) * speed * (0.5 + Math.random() * 0.7),
        Math.max(1.8, (dir.y + 0.5 + Math.random() * 0.8) * speed * 0.65),
        (dir.z + (Math.random() - 0.5) * 1.2) * speed * (0.5 + Math.random() * 0.7)
      );
      d.rot.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      d.life = 0;
      d.maxLife = 2.4 + Math.random() * 1.6;
    }
  }

  spawnDust(origin, count, scale = 1) {
    for (let i = 0; i < count; i++) {
      const p = this.dust[this.dustCursor];
      this.dustCursor = (this.dustCursor + 1) % this.dust.length;
      p.mesh.visible = true;
      p.mesh.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.4));
      p.mesh.scale.setScalar(0.75 * scale);
      p.mesh.material.opacity = 0.52;
      p.vel.set((Math.random() - 0.5) * 2.8, 0.9 + Math.random() * 1.8, (Math.random() - 0.5) * 2.8);
      p.life = 0;
      p.maxLife = 0.85 + Math.random() * 0.55;
    }
  }

  update(dt, onCameraShake) {
    // Tumbling physics rubble chunks
    for (const d of this.debris) {
      if (!d.mesh.visible) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.mesh.visible = false;
        continue;
      }
      d.vel.y -= 21.0 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.rot.x * dt;
      d.mesh.rotation.y += d.rot.y * dt;
      d.mesh.rotation.z += d.rot.z * dt;
      if (d.mesh.position.y < 0.16) {
        d.mesh.position.y = 0.16;
        d.vel.y *= -0.36;
        d.vel.x *= 0.68;
        d.vel.z *= 0.68;
      }
      if (d.life > d.maxLife * 0.7) {
        const s = 1 - (d.life - d.maxLife * 0.7) / (d.maxLife * 0.3);
        d.mesh.scale.setScalar(Math.max(0.01, s));
      }
    }

    // Expanding concrete dust clouds
    for (const p of this.dust) {
      if (!p.mesh.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.visible = false;
        continue;
      }
      const u = p.life / p.maxLife;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(0.95);
      p.mesh.scale.addScalar(dt * 3.1);
      p.mesh.material.opacity = (1 - u) * 0.44;
    }

    // Bullet tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Shockwave rings & explosion lights
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life += dt;
      const u = w.life / w.maxLife;
      w.ring.scale.setScalar(1 + u * 6.5);
      w.ring.material.opacity = (1 - u) * 0.85;
      w.flash.intensity = (1 - u) * 18;
      if (w.life >= w.maxLife) {
        this.scene.remove(w.ring);
        this.scene.remove(w.flash);
        this.waves.splice(i, 1);
      }
    }

    // Thrown Breach Charges
    for (let i = this.charges.length - 1; i >= 0; i--) {
      const c = this.charges[i];
      c.fuse -= dt;
      if (!c.stuck) {
        c.vel.y -= 18.0 * dt;
        const next = c.mesh.position.clone().addScaledVector(c.vel, dt);
        c.mesh.rotation.x += dt * 8;
        c.mesh.rotation.y += dt * 6;
        // Stick to floor or any active collider
        if (next.y <= 0.22) {
          next.y = 0.22;
          c.stuck = true;
        } else {
          for (const col of this.colliders) {
            if (col.active === false) continue;
            if (next.x >= col.minX - 0.15 && next.x <= col.maxX + 0.15 &&
                next.y >= col.minY - 0.15 && next.y <= col.maxY + 0.15 &&
                next.z >= col.minZ - 0.15 && next.z <= col.maxZ + 0.15) {
              c.stuck = true;
              break;
            }
          }
        }
        c.mesh.position.copy(next);
      }
      // Pulse glow rapidly right before blast
      const pulse = Math.sin(c.fuse * 28) > 0 ? 1.8 : 0.4;
      c.mesh.children[0].material.emissiveIntensity = pulse;

      if (c.fuse <= 0) {
        const p = c.mesh.position.clone();
        this.scene.remove(c.mesh);
        this.charges.splice(i, 1);
        this.spawnExplosion(p, 4.6, 195);
        if (onCameraShake) onCameraShake(p, 0.72);
      }
    }
  }
}
