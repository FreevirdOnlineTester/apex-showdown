import * as THREE from 'three';

/**
 * 2-TEAM 3v3 CONTESTANTS (THE VOGUE vs POWERHOUSES) — FAIR 1v1 DUEL AI!
 * - Team 1 (THE VOGUE - Cyan): You + 2 AI teammates (mixed Light/Medium/Heavy builds)
 * - Team 2 (POWERHOUSES - Red): Max 3 rival AI contestants (mixed Light/Medium/Heavy builds)
 * - STRICT 1-ON-1 RULE: ONLY ONE enemy AI engages & fires at you at a time!
 *   The other 2 rivals hold strategic positions until your current duel ends.
 */
export class TargetDummySystem {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;
    this.targets = [];      // ONLY enemy team (POWERHOUSES — 3 max!)
    this.allies = [];       // Friendly teammates (THE VOGUE — 2 AI + You = 3 max!)
    this.hitMeshes = [];
    this.enemyTracers = [];
    this.activeDueller = null;

    // Pooled spinning golden coins
    this.coins = [];
    const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.035, 10);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd12b,
      emissive: 0xd99b00,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.9
    });
    for (let i = 0; i < 120; i++) {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.visible = false;
      this.scene.add(m);
      this.coins.push({ mesh: m, vel: new THREE.Vector3(), rotSpeed: 0, life: 0, maxLife: 1 });
    }
    this.coinCursor = 0;

    // Pooled celebratory confetti pieces
    this.confetti = [];
    const confGeo = new THREE.PlaneGeometry(0.22, 0.12);
    const confColors = [0xff2e4c, 0xffd12b, 0x00e5ff, 0xffffff];
    for (let i = 0; i < 72; i++) {
      const m = new THREE.Mesh(
        confGeo,
        new THREE.MeshBasicMaterial({ color: confColors[i % confColors.length], side: THREE.DoubleSide })
      );
      m.visible = false;
      this.scene.add(m);
      this.confetti.push({ mesh: m, vel: new THREE.Vector3(), rot: new THREE.Vector3(), life: 0 });
    }
    this.confCursor = 0;

    this._spawnTeams();
  }

  _buildCharacter(x, y, z, color, buildLabel, isEnemy) {
    const visorMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.55 });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x11151b, metalness: 0.7 });
    const scale = buildLabel === 'LIGHT' ? 0.88 : buildLabel === 'HEAVY' ? 1.15 : 1.0;

    const grp = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.25 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.28), darkMat);
    legs.position.y = 0.39;
    legs.castShadow = true;
    grp.add(legs);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.34), bodyMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    grp.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), bodyMat);
    head.position.y = 1.68;
    head.castShadow = true;
    grp.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.06), visorMat);
    visor.position.set(0, 1.70, 0.16);
    grp.add(visor);

    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.65), gunMat);
    gun.position.set(0.32, 1.24, 0.34);
    grp.add(gun);

    // Floating HP bar (red for rival, cyan for ally!)
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBg.position.set(0, 2.22, 0);
    grp.add(hpBg);
    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.91, 0.08),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    hpFill.position.set(0, 2.22, 0.01);
    grp.add(hpFill);

    grp.scale.setScalar(scale);
    grp.position.set(x, y, z);
    this.scene.add(grp);

    return { grp, bodyMat, hpFill, hpBg, legs, torso, head, visor };
  }

  _spawnTeams() {
    // Team 2: POWERHOUSES (MAX 3 rival contestants — 1 Light, 1 Medium, 1 Heavy!)
    const enemies = [
      { x: -6.0, y: 0, z: -12.0, build: 'LIGHT', hp: 175, speed: 5.4, dmg: 11 },
      { x: 0.0, y: 0, z: -24.0, build: 'MEDIUM', hp: 250, speed: 4.5, dmg: 13 },
      { x: 16.5, y: 5.15, z: -13.5, build: 'HEAVY', hp: 325, speed: 0, dmg: 14 }
    ];

    enemies.forEach((s) => {
      const ch = this._buildCharacter(s.x, s.y, s.z, 0xff2e4c, s.build, true);
      const target = {
        group: ch.grp,
        bodyMat: ch.bodyMat,
        hpFill: ch.hpFill,
        hpBg: ch.hpBg,
        baseX: s.x,
        baseY: s.y,
        baseZ: s.z,
        team: 'POWERHOUSES',
        build: s.build,
        color: 0xff2e4c,
        hp: s.hp,
        maxHp: s.hp,
        speed: s.speed,
        dmg: s.dmg,
        alive: true,
        respawnTimer: 0,
        fireCd: 1.15 + Math.random() * 0.8,
        strafeDir: Math.random() < 0.5 ? 1 : -1,
        strafeTimer: 1.6,
        flashTimer: 0
      };
      [ch.legs, ch.torso, ch.head, ch.visor].forEach((m) => {
        m.userData.target = target;
        m.userData.isHead = m === ch.head || m === ch.visor;
        this.hitMeshes.push(m);
      });
      this.targets.push(target);
    });

    // Team 1: THE VOGUE — 2 friendly AI teammates (+ You = 3 max!)
    const allies = [
      { x: -10.5, y: 0, z: 18.0, build: 'LIGHT' },
      { x: 10.5, y: 0, z: 18.0, build: 'HEAVY' }
    ];
    allies.forEach((a, idx) => {
      const ch = this._buildCharacter(a.x, a.y, a.z, 0x00e5ff, a.build, false);
      this.allies.push({
        group: ch.grp,
        baseX: a.x,
        baseZ: a.z,
        build: a.build,
        phase: idx * 1.9,
        fireCd: 1.8 + idx * 0.6
      });
    });
  }

  _spawnTracer(start, end, colorHex) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.enemyTracers.push({ line, life: 0.095 });
  }

  damageTarget(target, dmg, isHead) {
    if (!target || !target.alive) return { hit: false };
    const finalDmg = isHead ? dmg * 2.0 : dmg;
    target.hp = Math.max(0, target.hp - finalDmg);
    target.flashTimer = 0.08;
    target.bodyMat.emissive.setHex(isHead ? 0xffd12b : 0xffffff);
    target.bodyMat.emissiveIntensity = 0.85;
    target.hpFill.scale.x = Math.max(0.01, target.hp / target.maxHp);

    if (target.hp <= 0) {
      target.alive = false;
      target.respawnTimer = 6.0;
      target.group.visible = false;
      if (this.activeDueller === target) this.activeDueller = null;
      this.spawnCoinBurst(target.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
      this.audio?.playElim();
      return { hit: true, isHead, elim: true, team: target.team };
    }

    if (isHead) this.audio?.playHeadshot();
    else this.audio?.playHitmarker();
    return { hit: true, isHead, elim: false };
  }

  spawnCoinBurst(origin) {
    for (let i = 0; i < 28; i++) {
      const c = this.coins[this.coinCursor];
      this.coinCursor = (this.coinCursor + 1) % this.coins.length;
      c.mesh.visible = true;
      c.mesh.position.copy(origin);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 5.2;
      c.vel.set(Math.cos(ang) * spd, 4.5 + Math.random() * 6.0, Math.sin(ang) * spd);
      c.rotSpeed = 10 + Math.random() * 14;
      c.life = 0;
      c.maxLife = 2.2 + Math.random() * 1.1;
    }
    for (let i = 0; i < 18; i++) {
      const f = this.confetti[this.confCursor];
      this.confCursor = (this.confCursor + 1) % this.confetti.length;
      f.mesh.visible = true;
      f.mesh.position.copy(origin);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 4.5;
      f.vel.set(Math.cos(ang) * spd, 3.8 + Math.random() * 4.2, Math.sin(ang) * spd);
      f.rot.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      f.life = 2.0 + Math.random() * 0.8;
    }
  }

  update(dt, elapsed, playerPos = null, combatActive = false, onPlayerHit = null) {
    // 1. Pick strictly ONE closest alive rival for fair 1v1 combat!
    if (playerPos && combatActive) {
      if (!this.activeDueller || !this.activeDueller.alive) {
        let best = null;
        let bestD = Infinity;
        for (const t of this.targets) {
          if (!t.alive) continue;
          const d = t.group.position.distanceTo(playerPos);
          if (d < bestD) { bestD = d; best = t; }
        }
        this.activeDueller = best;
      }
    } else {
      this.activeDueller = null;
    }

    // 2. Update the 3 POWERHOUSES rivals (ONLY activeDueller chases/shoots you!)
    for (const t of this.targets) {
      if (!t.alive) {
        t.respawnTimer -= dt;
        if (t.respawnTimer <= 0) {
          t.alive = true;
          t.hp = t.maxHp;
          t.hpFill.scale.x = 1;
          t.group.position.set(t.baseX, t.baseY, t.baseZ);
          t.group.visible = true;
          t.bodyMat.emissiveIntensity = 0;
        }
        continue;
      }

      if (t.flashTimer > 0) {
        t.flashTimer -= dt;
        if (t.flashTimer <= 0) t.bodyMat.emissiveIntensity = 0;
      }

      if (!playerPos || !combatActive) continue;

      const isDuelling = t === this.activeDueller;
      const dx = playerPos.x - t.group.position.x;
      const dz = playerPos.z - t.group.position.z;
      const dist = Math.hypot(dx, dz);

      t.group.rotation.y = Math.atan2(dx, dz);

      // Highlight the active 1v1 opponent slightly brighter so it's crystal clear!
      t.hpBg.scale.setScalar(isDuelling ? 1.15 : 0.78);

      if (isDuelling) {
        // ONLY this single enemy engages in fair 1v1 combat!
        if (t.speed > 0 && dist > 11.0 && dist < 56) {
          t.group.position.x += (dx / dist) * t.speed * dt;
          t.group.position.z += (dz / dist) * t.speed * dt;
        } else if (t.speed > 0 && dist <= 16) {
          t.strafeTimer -= dt;
          if (t.strafeTimer <= 0) {
            t.strafeTimer = 1.4 + Math.random() * 1.2;
            t.strafeDir *= -1;
          }
          const rx = -dz / (dist || 1);
          const rz = dx / (dist || 1);
          t.group.position.x += rx * t.strafeDir * t.speed * 0.72 * dt;
          t.group.position.z += rz * t.strafeDir * t.speed * 0.72 * dt;
        }

        t.group.position.x = THREE.MathUtils.clamp(t.group.position.x, -70, 70);
        t.group.position.z = THREE.MathUtils.clamp(t.group.position.z, -70, 70);

        t.fireCd -= dt;
        if (t.fireCd <= 0 && dist < 44) {
          t.fireCd = 1.05 + Math.random() * 0.75;
          const muzzle = t.group.position.clone().add(new THREE.Vector3(0, 1.32, 0));
          const spread = new THREE.Vector3((Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.9);
          const aimPt = playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)).add(spread);
          this._spawnTracer(muzzle, aimPt, 0xff2e4c);
          const hitChance = dist < 16 ? 0.50 : dist < 30 ? 0.30 : 0.18;
          if (Math.random() < hitChance && onPlayerHit) onPlayerHit(t.dmg);
        }
      } else if (t.speed > 0) {
        // Non-duelling teammates patrol quietly back near their guard zone
        t.group.position.x = t.baseX + Math.sin(elapsed * 0.7 + t.baseZ) * 2.5;
      }
    }

    // 3. Friendly AI teammates (THE VOGUE) patrol gracefully beside your flank
    for (const a of this.allies) {
      a.group.position.x = a.baseX + Math.sin(elapsed * 0.65 + a.phase) * 2.6;
      if (this.activeDueller && this.activeDueller.alive) {
        const dx = this.activeDueller.group.position.x - a.group.position.x;
        const dz = this.activeDueller.group.position.z - a.group.position.z;
        a.group.rotation.y = Math.atan2(dx, dz);
      }
    }

    // Tracers, coins & confetti updates
    for (let i = this.enemyTracers.length - 1; i >= 0; i--) {
      const tr = this.enemyTracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        this.enemyTracers.splice(i, 1);
      }
    }

    for (const c of this.coins) {
      if (!c.mesh.visible) continue;
      c.life += dt;
      if (c.life >= c.maxLife) { c.mesh.visible = false; continue; }
      c.vel.y -= 17.5 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.y += c.rotSpeed * dt;
      c.mesh.rotation.z += c.rotSpeed * 0.4 * dt;
      if (c.mesh.position.y < 0.14) {
        c.mesh.position.y = 0.14;
        c.vel.y *= -0.48;
        c.vel.x *= 0.72;
        c.vel.z *= 0.72;
      }
    }

    for (const f of this.confetti) {
      if (!f.mesh.visible) continue;
      f.life -= dt;
      if (f.life <= 0) { f.mesh.visible = false; continue; }
      f.vel.y -= 6.5 * dt;
      f.vel.x *= 0.985;
      f.vel.z *= 0.985;
      f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.rotation.x += f.rot.x * dt;
      f.mesh.rotation.y += f.rot.y * dt;
    }
  }
}
