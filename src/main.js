import * as THREE from 'three';
import './styles.css';
import { createMonacoSkyTexture } from './textures.js';
import { buildMonacoArena } from './arena.js';
import { DestructionSystem } from './destruction.js';
import { TargetDummySystem } from './targets.js';
import { GadgetSystem } from './gadgets.js';
import { CashoutSystem } from './cashout.js';
import { ArenaAudio } from './audio.js';
import { CLASS_DEFS } from './classes.js';
import { FPSPlayer } from './player.js';
import { WeaponViewmodel } from './weapons.js';
import { ShowUI } from './ui.js';

const canvas = document.querySelector('#game-canvas');
const dmgVignette = document.querySelector('#dmg-vignette');
const uiRoot = document.querySelector('#ui-layer');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = createMonacoSkyTexture();
scene.fog = new THREE.FogExp2(0xc4dff5, 0.0028);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 380);
scene.add(camera);

scene.add(new THREE.HemisphereLight(0xbde0ff, 0x8f826e, 1.05));
const sun = new THREE.DirectionalLight(0xfff5dc, 2.15);
sun.position.set(42, 68, 34);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 160;
sun.shadow.camera.left = -56;
sun.shadow.camera.right = 56;
sun.shadow.camera.top = 56;
sun.shadow.camera.bottom = -56;
sun.shadow.bias = -0.0006;
scene.add(sun);

const audio = new ArenaAudio();
const collidersRef = [];
const destruction = new DestructionSystem(scene, collidersRef, audio);
const arena = buildMonacoArena(scene, destruction);
collidersRef.push(...arena.colliders);
const targets = new TargetDummySystem(scene, audio);
const gadgets = new GadgetSystem(scene, destruction, targets, audio);
const cashout = new CashoutSystem(scene, audio);
const player = new FPSPlayer(camera, arena.colliders);
const weapon = new WeaponViewmodel(camera);

const settings = { sens: 0.0022, volume: 0.65 };
let selectedClassId = 'medium';
let currentCls = CLASS_DEFS[selectedClassId];
let elimsCount = 0;
let specCd = 0;
let breachCd = 0;
let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'victory'
let firing = false;

const raycaster = new THREE.Raycaster();
const centerNDC = new THREE.Vector2(0, 0);

function selectClass(id) {
  if (!CLASS_DEFS[id]) return;
  selectedClassId = id;
  currentCls = CLASS_DEFS[id];
  player.applyClass(currentCls);
  weapon.applyClass(currentCls);
  specCd = 0;
  if (mode === 'playing') ui.showToast(`${currentCls.label} EQUIPPED`);
}

function restartMatch() {
  destruction.resetAll();
  cashout.resetMatch();
  player.reset();
  elimsCount = 0;
  specCd = 0;
  startPlaying();
}

const ui = new ShowUI(uiRoot, {
  onSelectClass: (id) => selectClass(id),
  onPlay: () => startPlaying(),
  onResume: () => startPlaying(),
  onRestartMatch: () => restartMatch(),
  onMenu: () => {
    mode = 'menu';
    firing = false;
    weapon.root.visible = false;
    document.exitPointerLock?.();
    ui.showMenu(selectedClassId);
  },
  onSensChange: (s) => { settings.sens = s; player.mouseSens = s; },
  onVolChange: (v) => { settings.volume = v; if (audio.master) audio.master.gain.value = v; }
});
selectClass('medium');
ui.showMenu(selectedClassId);
weapon.root.visible = false;

function startPlaying() {
  audio.unlock();
  mode = 'playing';
  weapon.root.visible = true;
  ui.showHUD(currentCls, cashout.scores);
  try {
    const p = canvas.requestPointerLock?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {}
}

function onElim(label) {
  elimsCount++;
  cashout.addCash('vogue', 500);
  ui.flashHitmarker('elim');
  ui.showToast(label);
  audio.playCrowdCheer();
  if (cashout.matchOver && mode !== 'victory') {
    finishMatch(cashout.winner, cashout.scores);
  }
}

function finishMatch(winner, scores) {
  mode = 'victory';
  firing = false;
  document.exitPointerLock?.();
  targets.spawnCoinBurst(player.pos.clone().add(new THREE.Vector3(0, 3.0, -4)));
  ui.showVictory(winner, scores, { elims: elimsCount, broken: destruction.destroyedCount });
}

function fireShot() {
  if (!weapon.tryFire()) return;
  audio.playShot();
  raycaster.setFromCamera(centerNDC, camera);

  const targetMeshes = targets.hitMeshes.filter((m) => m.userData.target.alive);
  const canMeshes = gadgets.canisterMeshes.filter((m) => m.userData.canister.alive);
  const blockMeshes = destruction.blockMeshes.filter((m) => m.visible);
  const hits = raycaster.intersectObjects([...targetMeshes, ...canMeshes, ...blockMeshes], false);

  const muzzleWorld = new THREE.Vector3();
  weapon.flashMesh.getWorldPosition(muzzleWorld);
  const endPt = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 80);

  if (hits.length > 0) {
    const h = hits[0];
    endPt.copy(h.point);
    if (h.object.userData.target) {
      const res = targets.damageTarget(h.object.userData.target, currentCls.damage, h.object.userData.isHead, h.point);
      if (res.elim) {
        onElim(res.isHead ? '+$500 HEADSHOT ELIM!' : '+$500 ELIMINATION!');
      } else if (res.hit) {
        ui.flashHitmarker(res.isHead ? 'head' : 'body');
      }
    } else if (h.object.userData.canister) {
      gadgets.damageCanister(h.object.userData.canister, 26);
      ui.flashHitmarker('body');
    } else if (h.object.userData.block) {
      destruction.damageBlock(h.object.userData.block, currentCls.wallDamage, h.point, raycaster.ray.direction);
    }
  }
  destruction.spawnTracer(muzzleWorld, endPt);
}

function throwBreach() {
  if (breachCd > 0) return;
  breachCd = 0.7;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = camera.position.clone().addScaledVector(dir, 0.9);
  destruction.throwBreachCharge(origin, dir);
}

function useSpecialization() {
  if (specCd > 0) return;
  specCd = currentCls.specCooldown;

  if (currentCls.id === 'light') {
    player.dash();
    audio.playDash();
    ui.showToast('DASH!');
  } else if (currentCls.id === 'medium') {
    player.hp = Math.min(player.maxHp, player.hp + 75);
    audio.playHeal();
    ui.showToast('+75 HEAL PULSE');
  } else if (currentCls.id === 'heavy') {
    audio.playShot();
    raycaster.setFromCamera(centerNDC, camera);
    const hits = raycaster.intersectObjects(
      [...destruction.blockMeshes.filter((m) => m.visible), ...targets.hitMeshes.filter((m) => m.userData.target.alive)],
      false
    );
    const muzzle = new THREE.Vector3();
    weapon.flashMesh.getWorldPosition(muzzle);
    const blastPt = hits.length > 0
      ? hits[0].point.clone()
      : raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 45);
    destruction.spawnTracer(muzzle, blastPt);
    destruction.spawnExplosion(blastPt, 5.2, 240);
    for (const t of targets.targets) {
      if (!t.alive) continue;
      if (t.group.position.distanceTo(blastPt) < 5.6) {
        const res = targets.damageTarget(t, 165, false, blastPt);
        if (res.elim) onElim('+$500 RPG ELIM!');
      }
    }
    player.shake = Math.max(player.shake, 0.65);
  }
}

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  player.locked = locked;
  if (!locked && mode === 'playing') {
    mode = 'paused';
    firing = false;
    ui.showPause(settings);
  }
});

window.addEventListener('mousedown', (e) => {
  if (mode !== 'playing') return;
  audio.unlock();
  if (e.button === 0) firing = true;
  if (e.button === 2) throwBreach();
});
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) firing = false;
});
window.addEventListener('keydown', (e) => {
  if (mode !== 'playing') return;
  if (e.code === 'KeyR') { weapon.startReload(); audio.playReload(); }
  if (e.code === 'KeyG') throwBreach();
  if (e.code === 'KeyQ') useSpecialization();
  if (e.code === 'KeyE') {
    const handledCash = cashout.tryInteract(player, camera, (msg) => ui.showToast(msg));
    if (!handledCash) {
      const res = gadgets.tryInteract(player, camera);
      if (res === 'ZIP') ui.showToast('ZIPLINE!');
    }
  }
  if (e.code === 'KeyB') {
    if (gadgets.deployJumpPad(player)) ui.showToast('JUMP PAD DEPLOYED!');
  }
  if (e.code === 'Digit1') selectClass('light');
  if (e.code === 'Digit2') selectClass('medium');
  if (e.code === 'Digit3') selectClass('heavy');
  if (e.code === 'F9') { destruction.resetAll(); player.reset(); }
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTs = performance.now();
let elapsed = 0;

function animate(ts) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  elapsed += dt;

  arena.update(elapsed);
  targets.update(dt, elapsed, player.pos, mode === 'playing', (dmg) => {
    const dead = player.takeDamage(dmg);
    if (dmgVignette) {
      dmgVignette.style.opacity = '0.9';
      setTimeout(() => { if (dmgVignette) dmgVignette.style.opacity = '0'; }, 180);
    }
    if (dead) {
      ui.showToast('ELIMINATED — RESPAWNING!');
      player.reset();
    }
  });
  gadgets.update(dt, elapsed, player, camera, (_res, kind) => {
    onElim(kind === 'orange' ? '+$500 FIRE ELIM!' : '+$500 GAS ELIM!');
  });
  cashout.update(dt, elapsed, player, camera, (msg) => ui.showToast(msg), finishMatch);

  breachCd = Math.max(0, breachCd - dt);
  specCd = Math.max(0, specCd - dt);
  destruction.update(dt, (blastPos, strength) => {
    const d = player.pos.distanceTo(blastPos);
    if (d < 28) player.shake = Math.max(player.shake, strength * (1 - d / 28));
    for (const t of targets.targets) {
      if (!t.alive) continue;
      if (t.group.position.distanceTo(blastPos) < 5.0) {
        const res = targets.damageTarget(t, 180, false, blastPos);
        if (res.elim) onElim('+$500 BREACH ELIM!');
      }
    }
  });

  if (mode === 'menu' || mode === 'victory') {
    const a = elapsed * 0.14;
    camera.position.set(Math.sin(a) * 38, 15.5 + Math.sin(elapsed * 0.4) * 1.2, Math.cos(a) * 38);
    camera.lookAt(0, 7.2, -8);
  } else if (mode === 'playing') {
    player.step(dt);
    if (firing) fireShot();
    weapon.update(dt, {
      walkPhase: player.walkPhase,
      speed: Math.hypot(player.vel.x, player.vel.z),
      sprinting: player.sprinting,
      sliding: player.sliding,
      grounded: player.grounded
    });
    const combinedPrompt = cashout.getPromptText(player) || gadgets.getPromptText(player);
    ui.updateHUD({
      hp: player.hp,
      maxHp: player.maxHp,
      state: player.getMoveState(),
      ammo: weapon.ammo,
      maxAmmo: weapon.maxAmmo,
      reloading: weapon.reloading,
      recoil: weapon.recoil,
      broken: destruction.destroyedCount,
      scores: cashout.scores,
      cls: currentCls,
      specCd,
      promptText: combinedPrompt,
      objectiveText: cashout.getObjectiveStatus(player)
    });
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
