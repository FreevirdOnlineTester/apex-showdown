import * as THREE from 'three';

/**
 * FULL Quick Cashout Mode (THE FINALS core broadcast loop!):
 * - Vault -> Unlock [E] -> Glowing Golden Cashbox -> Carry/Throw [E] -> Deposit at Station A or B
 * - 32s active Cashout countdown with sky-high vertical beacon beam
 * - Rival teams can contest & player can STEAL [E]
 * - First team to $20,000 WINS THE MATCH!
 */
export class CashoutSystem {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;

    this.scores = { vogue: 0, powerhouses: 0 };
    this.targetScore = 20000;
    this.roundNum = 1;
    this.matchOver = false;
    this.winner = null;

    this.vaultSpots = [
      new THREE.Vector3(0, 0, -28),
      new THREE.Vector3(-28, 0, 0),
      new THREE.Vector3(28, 0, 0)
    ];

    this.stations = [];
    this._createStations();
    this._createVaultAndBox();

    this.state = 'vault_locked'; // 'vault_locked' | 'box_loose' | 'box_held' | 'cashing_out'
    this.owner = null;
    this.activeStation = null;
    this.cashoutTimer = 0;
    this.cashoutDuration = 32;
    this.vaultRespawn = 0;
    this.aiStealTimer = 0;
    this.boxVel = new THREE.Vector3();
    this.boxHeld = false;

    this.resetMatch();
  }

  _createStations() {
    const spots = [
      { id: 'A', pos: new THREE.Vector3(0, 11.1, 0), label: 'STATION A (PLATFORM)' },
      { id: 'B', pos: new THREE.Vector3(26, 0, -18), label: 'STATION B (COURTYARD)' }
    ];

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b232e, roughness: 0.4, metalness: 0.72 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xffd12b });

    spots.forEach((s) => {
      const grp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 1.3), darkMat);
      base.position.y = 1.1;
      base.castShadow = true;
      grp.add(base);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.75, 1.36), trimMat);
      screen.position.y = 1.55;
      grp.add(screen);

      // Towering glowing light beacon beam visible across the ENTIRE 160m stadium!
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffd12b,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 52, 12, 1, true), beamMat);
      beam.position.y = 26;
      grp.add(beam);

      grp.position.copy(s.pos);
      this.scene.add(grp);
      this.stations.push({ id: s.id, label: s.label, group: grp, screen, beam, beamMat, pos: s.pos.clone() });
    });
  }

  _createVaultAndBox() {
    // Glowing golden Vault cube
    this.vaultGroup = new THREE.Group();
    const vMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.35, metalness: 0.78 });
    const vBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), vMat);
    vBody.position.y = 1.05;
    vBody.castShadow = true;
    this.vaultGroup.add(vBody);
    const vTrim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.34, 2.18), new THREE.MeshBasicMaterial({ color: 0xffd12b }));
    vTrim.position.y = 1.05;
    this.vaultGroup.add(vTrim);
    const vBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.6, 48, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
    );
    vBeam.position.y = 24;
    this.vaultGroup.add(vBeam);
    this.scene.add(this.vaultGroup);

    // Portable glowing golden Cashbox!
    this.boxGroup = new THREE.Group();
    const boxBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.62, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xffd12b, emissive: 0xd99b00, emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.22 })
    );
    this.boxGroup.add(boxBody);
    this.boxGroup.visible = false;
    this.scene.add(this.boxGroup);
  }

  resetMatch() {
    this.scores = { vogue: 0, powerhouses: 0 };
    this.roundNum = 1;
    this.matchOver = false;
    this.winner = null;
    this._spawnNextVault();
  }

  _spawnNextVault() {
    const spot = this.vaultSpots[(this.roundNum - 1) % this.vaultSpots.length];
    this.vaultGroup.position.copy(spot);
    this.vaultGroup.visible = true;
    this.boxGroup.visible = false;
    this.boxHeld = false;
    this.state = 'vault_locked';
    this.activeStation = null;
    this.owner = null;
    this.cashoutTimer = 0;
    this.aiStealTimer = 0;
    this.stations.forEach((st) => {
      st.beamMat.color.setHex(0xffd12b);
      st.beamMat.opacity = 0.16;
      st.screen.material.color.setHex(0xffd12b);
    });
  }

  addCash(team, amount) {
    if (this.matchOver) return;
    this.scores[team] = (this.scores[team] || 0) + amount;
    if (this.scores[team] >= this.targetScore) {
      this.matchOver = true;
      this.winner = team;
    }
  }

  tryInteract(player, camera, onEvent) {
    if (this.matchOver) return false;

    // 1. Unlock Vault
    if (this.state === 'vault_locked' && player.pos.distanceTo(this.vaultGroup.position) < 4.5) {
      this.vaultGroup.visible = false;
      this.boxGroup.position.copy(this.vaultGroup.position).add(new THREE.Vector3(0, 1.2, 0));
      this.boxGroup.visible = true;
      this.boxHeld = true;
      this.state = 'box_held';
      this.audio?.playVaultOpen();
      this.audio?.playCrowdCheer();
      onEvent?.('VAULT UNLOCKED! CARRY TO STATION A OR B!');
      return true;
    }

    // 2. Pick up loose Cashbox
    if (this.state === 'box_loose' && player.pos.distanceTo(this.boxGroup.position) < 3.6) {
      this.boxHeld = true;
      this.state = 'box_held';
      onEvent?.('CASHBOX SECURED!');
      return true;
    }

    // 3. Deposit held Cashbox into nearby Station A/B OR Throw it forward!
    if (this.state === 'box_held' && this.boxHeld) {
      for (const st of this.stations) {
        if (player.pos.distanceTo(st.pos) < 5.0) {
          this._startCashout(st, 'vogue', onEvent);
          return true;
        }
      }
      // Throw Cashbox forward across plaza!
      this.boxHeld = false;
      this.state = 'box_loose';
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      this.boxGroup.position.copy(camera.position).addScaledVector(dir, 1.2);
      this.boxVel.copy(dir).multiplyScalar(19).add(new THREE.Vector3(0, 4.5, 0));
      return true;
    }

    // 4. Steal active enemy Cashout!
    if (this.state === 'cashing_out' && this.activeStation && this.owner !== 'vogue') {
      if (player.pos.distanceTo(this.activeStation.pos) < 5.0) {
        this.owner = 'vogue';
        this.activeStation.beamMat.color.setHex(0x00e5ff);
        this.activeStation.screen.material.color.setHex(0x00e5ff);
        this.audio?.playCashoutSteal();
        this.audio?.playCrowdCheer();
        onEvent?.('CASHOUT STOLEN BY THE VOGUE!');
        return true;
      }
    }
    return false;
  }

  _startCashout(st, team, onEvent) {
    this.boxHeld = false;
    this.boxGroup.visible = false;
    this.state = 'cashing_out';
    this.owner = team;
    this.activeStation = st;
    this.cashoutTimer = this.cashoutDuration;
    this.aiStealTimer = 11.5;

    const hex = team === 'vogue' ? 0x00e5ff : 0xff2e4c;
    st.beamMat.color.setHex(hex);
    st.beamMat.opacity = 0.42;
    st.screen.material.color.setHex(hex);

    this.audio?.playVaultOpen();
    this.audio?.playCrowdCheer();
    onEvent?.(`CASHOUT STARTED AT ${st.id}! DEFEND ${this.cashoutDuration}s!`);
  }

  getPromptText(player) {
    if (this.matchOver) return '';
    if (this.state === 'vault_locked' && player.pos.distanceTo(this.vaultGroup.position) < 4.5) {
      return '[E] UNLOCK VAULT & GRAB CASHBOX';
    }
    if (this.state === 'box_loose' && player.pos.distanceTo(this.boxGroup.position) < 3.6) {
      return '[E] PICK UP CASHBOX';
    }
    if (this.state === 'box_held') {
      for (const st of this.stations) {
        if (player.pos.distanceTo(st.pos) < 5.0) return `[E] DEPOSIT CASHBOX (${st.label})`;
      }
      return '[E] THROW CASHBOX';
    }
    if (this.state === 'cashing_out' && this.activeStation && this.owner !== 'vogue') {
      if (player.pos.distanceTo(this.activeStation.pos) < 5.0) return `[E] STEAL CASHOUT STATION ${this.activeStation.id}!`;
    }
    return '';
  }

  getObjectiveStatus(player) {
    if (this.matchOver) return 'MATCH COMPLETE';
    if (this.state === 'vault_locked') {
      const d = Math.round(player.pos.distanceTo(this.vaultGroup.position));
      return `VAULT • ${d}m`;
    }
    if (this.state === 'box_loose') {
      const d = Math.round(player.pos.distanceTo(this.boxGroup.position));
      return `CASHBOX • ${d}m`;
    }
    if (this.state === 'box_held') {
      const dA = Math.round(player.pos.distanceTo(this.stations[0].pos));
      const dB = Math.round(player.pos.distanceTo(this.stations[1].pos));
      return `DEPOSIT → A(${dA}m) / B(${dB}m)`;
    }
    if (this.state === 'cashing_out' && this.activeStation) {
      const teamLabel = this.owner === 'vogue' ? 'YOURS' : this.owner.toUpperCase();
      return `CASHOUT ${this.activeStation.id} (${teamLabel}) • ${Math.ceil(this.cashoutTimer)}s`;
    }
    return '';
  }

  update(dt, elapsed, player, camera, onEvent, onMatchWin) {
    if (this.matchOver) return;

    // Vault pulse animation
    if (this.vaultGroup.visible) {
      this.vaultGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.12;
    }

    // Held Cashbox floats smoothly in player off-hand!
    if (this.state === 'box_held' && this.boxHeld) {
      const dir = new THREE.Vector3();
      const right = new THREE.Vector3();
      camera.getWorldDirection(dir);
      right.crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      this.boxGroup.position
        .copy(camera.position)
        .addScaledVector(dir, 1.25)
        .addScaledVector(right, -0.45)
        .add(new THREE.Vector3(0, -0.52, 0));
      this.boxGroup.rotation.y = elapsed * 2.0;

      // Auto-deposit if player walks right onto station!
      for (const st of this.stations) {
        if (player.pos.distanceTo(st.pos) < 2.6) {
          this._startCashout(st, 'vogue', onEvent);
          break;
        }
      }
    }

    // Loose thrown Cashbox physics + bounce deposit check
    if (this.state === 'box_loose') {
      this.boxVel.y -= 18.0 * dt;
      this.boxGroup.position.addScaledVector(this.boxVel, dt);
      this.boxGroup.rotation.y += dt * 3.0;
      if (this.boxGroup.position.y < 0.35) {
        this.boxGroup.position.y = 0.35;
        this.boxVel.y *= -0.35;
        this.boxVel.x *= 0.72;
        this.boxVel.z *= 0.72;
      }
      for (const st of this.stations) {
        if (this.boxGroup.position.distanceTo(st.pos) < 3.2) {
          this._startCashout(st, 'vogue', onEvent);
          break;
        }
      }
    }

    // Active Cashout countdown + dramatic rival steal attempt!
    if (this.state === 'cashing_out' && this.activeStation) {
      this.cashoutTimer -= dt;
      this.activeStation.beamMat.opacity = 0.32 + Math.sin(elapsed * 8) * 0.12;

      if (this.owner === 'vogue') {
        this.aiStealTimer -= dt;
        if (this.aiStealTimer <= 0 && this.cashoutTimer > 7) {
          // Occasional exciting rival steal event!
          this.aiStealTimer = 18;
          // Only rival team POWERHOUSES can contest/steal!
          if (player.pos.distanceTo(this.activeStation.pos) > 12) {
            this.owner = 'powerhouses';
            this.activeStation.beamMat.color.setHex(0xff2e4c);
            this.activeStation.screen.material.color.setHex(0xff2e4c);
            this.audio?.playCashoutSteal();
            onEvent?.(`POWERHOUSES STOLE STATION ${this.activeStation.id}!`);
          }
        }
      }

      if (this.cashoutTimer <= 0) {
        const winnerTeam = this.owner;
        this.addCash(winnerTeam, 10000);
        this.audio?.playCrowdCheer();
        this.audio?.playElim();

        if (this.matchOver) {
          this.audio?.playVictory();
          onMatchWin?.(this.winner, this.scores);
        } else {
          this.roundNum++;
          onEvent?.(`+$10,000 CASHOUT FOR ${winnerTeam.toUpperCase()}!`);
          this._spawnNextVault();
        }
      }
    }
  }
}
