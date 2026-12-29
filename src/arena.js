import * as THREE from 'three';
import {
  createCobbleTexture,
  createLimestoneTexture,
  createTerracottaRoofTexture,
  createSponsorBannerTexture
} from './textures.js';

/**
 * Phase 1: Sunlit Monaco-inspired virtual combat game-show arena!
 * Every building is structured with clean modular colliders so Phase 2
 * converts walls, balconies, and upper floors directly into destructible voxels.
 */
export function buildMonacoArena(scene, destruction = null) {
  const group = new THREE.Group();
  group.name = 'MonacoArena';
  scene.add(group);

  const colliders = [];

  function addSolidBox(x, y, z, w, h, d, mat, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + h * 0.5, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    const col = {
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minY: y,
      maxY: y + h,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      active: true
    };
    colliders.push(col);
    return { mesh, col };
  }

  /** Subdivides a wall or floor slab into real breakable voxel blocks! */
  function addDestructibleWall(x, y, z, w, h, d, mat, { cols = 3, rows = 3, maxHp = 70, material = 'stone', baseColor = 0xe6dac4 } = {}) {
    if (!destruction) return addSolidBox(x, y, z, w, h, d, mat);
    const cellW = w / cols;
    const cellH = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = x - w * 0.5 + cellW * (c + 0.5);
        const cy = y + cellH * r;
        const { mesh, col } = addSolidBox(cx, cy, z, cellW - 0.02, cellH - 0.02, d, mat, true);
        destruction.registerBlock(mesh, col, { maxHp, material, baseColor });
      }
    }
  }

  function addDestructibleFloor(x, y, z, w, h, d, mat, { nx = 4, nz = 4, maxHp = 48, material = 'wood', baseColor = 0x7c5334 } = {}) {
    if (!destruction) return addSolidBox(x, y, z, w, h, d, mat);
    const cw = w / nx;
    const cd = d / nz;
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        const cx = x - w * 0.5 + cw * (ix + 0.5);
        const cz = z - d * 0.5 + cd * (iz + 0.5);
        const { mesh, col } = addSolidBox(cx, y, cz, cw - 0.02, h, cd - 0.02, mat, true);
        destruction.registerBlock(mesh, col, { maxHp, material, baseColor });
      }
    }
  }

  // ---- 1. Massive Ground Plaza (160m x 160m Expanded Mediterranean Stadium!) ----
  const cobbleTex = createCobbleTexture();
  cobbleTex.repeat.set(28, 28);
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.90,
    metalness: 0.04
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), cobbleMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Clean red/gold/cyan arena ring markings framing the huge plaza
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff2e4c, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(10.5, 11.2, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  const goldRing = new THREE.Mesh(
    new THREE.RingGeometry(24.0, 24.6, 56),
    new THREE.MeshBasicMaterial({ color: 0xffd12b, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  goldRing.rotation.x = -Math.PI / 2;
  goldRing.position.y = 0.025;
  group.add(goldRing);

  // Expanded outer perimeter stadium boundary walls (160m x 160m playable space!)
  const wallBoundMat = new THREE.MeshStandardMaterial({ color: 0xdce3ea, roughness: 0.72 });
  const trimRed = new THREE.MeshBasicMaterial({ color: 0xff2e4c });
  const trimGold = new THREE.MeshBasicMaterial({ color: 0xffd12b });
  const trimCyan = new THREE.MeshBasicMaterial({ color: 0x00e5ff });

  const arenaHalf = 78;
  addSolidBox(0, 0, -arenaHalf, arenaHalf * 2 + 2, 10.5, 2, wallBoundMat, false);
  addSolidBox(0, 0, arenaHalf, arenaHalf * 2 + 2, 10.5, 2, wallBoundMat, false);
  addSolidBox(-arenaHalf, 0, 0, 2, 10.5, arenaHalf * 2, wallBoundMat, false);
  addSolidBox(arenaHalf, 0, 0, 2, 10.5, arenaHalf * 2, wallBoundMat, false);

  // Glowing top trim bars around outer boundary
  [
    [0, 10.6, -arenaHalf + 1.05, arenaHalf * 2, 0.45, 0.45, trimRed],
    [0, 10.6, arenaHalf - 1.05, arenaHalf * 2, 0.45, 0.45, trimCyan],
    [-arenaHalf + 1.05, 10.6, 0, 0.45, 0.45, arenaHalf * 2, trimGold],
    [arenaHalf - 1.05, 10.6, 0, 0.45, 0.45, arenaHalf * 2, trimGold]
  ].forEach(([x, y, z, w, h, d, m]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    bar.position.set(x, y, z);
    group.add(bar);
  });

  // ---- 2. Ornate Central Fountain Plaza Centerpiece ----
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.58 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x16b9e6, roughness: 0.14, metalness: 0.35 });
  addSolidBox(0, 0, 0, 8.2, 0.9, 8.2, marbleMat);
  const water = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 6.8), waterMat);
  water.position.set(0, 0.85, 0);
  group.add(water);
  addSolidBox(0, 0.9, 0, 1.9, 2.2, 1.9, marbleMat);
  const topBasin = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.2, 0.55, 16), marbleMat);
  topBasin.position.set(0, 3.15, 0);
  group.add(topBasin);

  // ---- 3. Four Accessible Multi-Story Monaco Courtyard Buildings ----
  const roofMat = new THREE.MeshStandardMaterial({ map: createTerracottaRoofTexture(), roughness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.88 });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.5, metalness: 0.65 });

  const buildingConfigs = [
    { x: -20, z: -18, w: 14, d: 12, color: '#eadcc3', bannerIdx: 0 }, // NW Cream
    { x: 20, z: -18, w: 14, d: 12, color: '#e6c59c', bannerIdx: 1 },  // NE Ochre
    { x: -20, z: 18, w: 14, d: 12, color: '#e5b89e', bannerIdx: 2 },  // SW Coral Terracotta
    { x: 20, z: 18, w: 14, d: 12, color: '#ded8ca', bannerIdx: 3 }   // SE Pale Limestone
  ];

  const banners = [
    createSponsorBannerTexture('APEX', '#ff2e4c', '#ffd12b', 'LIVE IN MONACO'),
    createSponsorBannerTexture('VOLTAIC', '#ffd12b', '#111827', 'SPONSORED ARENA'),
    createSponsorBannerTexture('KINETIX', '#00bcd4', '#0f172a', 'REACH THE FINALS'),
    createSponsorBannerTexture('SOLAREX', '#1e293b', '#ff2e4c', 'SEASON ONE')
  ];

  buildingConfigs.forEach((b) => {
    const wallMat = new THREE.MeshStandardMaterial({
      map: createLimestoneTexture(b.color),
      roughness: 0.82
    });
    const t = 0.8; // wall thickness
    const h1 = 4.6;
    const h2 = 4.4;
    const doorW = 3.8;
    const sideW = (b.w - doorW) * 0.5;
    const sideD = (b.d - doorW) * 0.5;

    const baseHexNum = parseInt(b.color.slice(1), 16);
    // Ground-floor DESTRUCTIBLE perimeter walls with wide open doorways!
    addDestructibleWall(b.x - (doorW + sideW) * 0.5, 0, b.z - b.d * 0.5, sideW, h1, t, wallMat, { cols: 2, rows: 3, maxHp: 65, baseColor: baseHexNum });
    addDestructibleWall(b.x + (doorW + sideW) * 0.5, 0, b.z - b.d * 0.5, sideW, h1, t, wallMat, { cols: 2, rows: 3, maxHp: 65, baseColor: baseHexNum });
    addDestructibleWall(b.x - (doorW + sideW) * 0.5, 0, b.z + b.d * 0.5, sideW, h1, t, wallMat, { cols: 2, rows: 3, maxHp: 65, baseColor: baseHexNum });
    addDestructibleWall(b.x + (doorW + sideW) * 0.5, 0, b.z + b.d * 0.5, sideW, h1, t, wallMat, { cols: 2, rows: 3, maxHp: 65, baseColor: baseHexNum });
    // West & East walls (destructible!)
    addDestructibleWall(b.x - b.w * 0.5, 0, b.z - (doorW + sideD) * 0.5, t, h1, sideD, wallMat, { cols: 1, rows: 3, maxHp: 65, baseColor: baseHexNum });
    addDestructibleWall(b.x - b.w * 0.5, 0, b.z + (doorW + sideD) * 0.5, t, h1, sideD, wallMat, { cols: 1, rows: 3, maxHp: 65, baseColor: baseHexNum });
    addDestructibleWall(b.x + b.w * 0.5, 0, b.z - (doorW + sideD) * 0.5, t, h1, sideD, wallMat, { cols: 1, rows: 3, maxHp: 65, baseColor: baseHexNum });
    addDestructibleWall(b.x + b.w * 0.5, 0, b.z + (doorW + sideD) * 0.5, t, h1, sideD, wallMat, { cols: 1, rows: 3, maxHp: 65, baseColor: baseHexNum });

    // Second-floor DESTRUCTIBLE wood slab (shoot or blast under enemies to drop them!)
    addDestructibleFloor(b.x - 1.8, h1, b.z, b.w - 3.6, 0.55, b.d, woodMat, { nx: 4, nz: 4, maxHp: 45, material: 'wood', baseColor: 0x7c5334 });
    addDestructibleFloor(b.x + b.w * 0.5 - 1.8, h1, b.z - b.d * 0.25, 3.6, 0.55, b.d * 0.5, woodMat, { nx: 2, nz: 2, maxHp: 45, material: 'wood', baseColor: 0x7c5334 });

    // Second-floor DESTRUCTIBLE parapet walls
    addDestructibleWall(b.x, h1 + 0.55, b.z - b.d * 0.5, b.w, 1.3, t, wallMat, { cols: 4, rows: 1, maxHp: 55, baseColor: baseHexNum });
    addDestructibleWall(b.x, h1 + 0.55, b.z + b.d * 0.5, b.w, 1.3, t, wallMat, { cols: 4, rows: 1, maxHp: 55, baseColor: baseHexNum });
    addDestructibleWall(b.x - b.w * 0.5, h1 + 0.55, b.z, t, 1.3, b.d, wallMat, { cols: 1, rows: 1, maxHp: 55, baseColor: baseHexNum });
    addDestructibleWall(b.x + b.w * 0.5, h1 + 0.55, b.z, t, 1.3, b.d, wallMat, { cols: 1, rows: 1, maxHp: 55, baseColor: baseHexNum });

    // Corner structural columns + flat-terraced roof trim overhead
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addSolidBox(b.x + sx * (b.w * 0.5 - 0.3), h1 + 0.55, b.z + sz * (b.d * 0.5 - 0.3), 1.0, h2, 1.0, darkIron);
      }
    }
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.2, 0.55, b.d + 1.2), roofMat);
    roofCap.position.set(b.x, h1 + h2 + 0.82, b.z);
    roofCap.castShadow = true;
    roofCap.receiveShadow = true;
    group.add(roofCap);

    // Exterior walkable stepped staircase leading cleanly from plaza right up to 2nd floor!
    const steps = 10;
    const stairStartZ = b.z > 0 ? b.z - b.d * 0.5 - 5.2 : b.z + b.d * 0.5 + 5.2;
    const stairDir = b.z > 0 ? 1 : -1;
    for (let s = 0; s < steps; s++) {
      const sh = ((s + 1) / steps) * (h1 + 0.55);
      addSolidBox(b.x + b.w * 0.5 - 1.8, 0, stairStartZ + stairDir * s * 0.56, 3.0, sh, 0.62, woodMat);
    }

    // Facade sponsor banner facing central plaza
    const bannerPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 2.4),
      new THREE.MeshBasicMaterial({ map: banners[b.bannerIdx] })
    );
    const faceZ = b.z < 0 ? b.z + b.d * 0.5 + 0.52 : b.z - b.d * 0.5 - 0.52;
    bannerPlane.position.set(b.x, h1 + 2.75, faceZ);
    bannerPlane.rotation.y = b.z < 0 ? 0 : Math.PI;
    group.add(bannerPlane);
  });

  // ---- 4. Tactical Street Cover (Planters, Market Kiosks, Low Walls) ----
  const planterMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.85 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3f8538, roughness: 0.9 });
  [
    [-11, 0, 2.4, 1.3, 6.2],
    [11, 0, 2.4, 1.3, 6.2],
    [0, -13, 6.6, 1.25, 2.2],
    [0, 13, 6.6, 1.25, 2.2]
  ].forEach(([x, z, w, h, d]) => {
    const { mesh, col } = addSolidBox(x, 0, z, w, h, d, planterMat);
    const bush = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.65, d * 0.78), bushMat);
    bush.position.set(0, h * 0.5 + 0.28, 0);
    mesh.add(bush);
    destruction?.registerBlock(mesh, col, { maxHp: 65, material: 'stone', baseColor: 0xc2b8a3 });
  });

  // ---- 5. Iconic THE FINALS Suspended Platform above the Fountain Plaza! ----
  const platMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.45, metalness: 0.55 });
  const platY = 10.2;
  addSolidBox(0, platY, 0, 13.5, 0.9, 13.5, platMat);

  // Glowing golden perimeter frame around suspended platform
  const pFrame = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.25, 13.8), trimGold);
  pFrame.position.set(0, platY + 0.05, 0);
  group.add(pFrame);

  // 4 taut steel suspension cables soaring upward to stadium rafters
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.5, metalness: 0.85 });
  for (const sx of [-6.2, 6.2]) {
    for (const sz of [-6.2, 6.2]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 34, 8), cableMat);
      cable.position.set(sx, platY + 17.4, sz);
      group.add(cable);
    }
  }

  // ---- 6. OUTER EXPANSION DISTRICT: Tall 3-Story Skyscraper Towers, Skybridges & 2nd Suspended Platform! ----
  const outerMatA = new THREE.MeshStandardMaterial({ map: createLimestoneTexture('#efe3ce'), roughness: 0.78 });
  const outerMatB = new THREE.MeshStandardMaterial({ map: createLimestoneTexture('#d6d2c7'), roughness: 0.78 });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.45, metalness: 0.55 });

  // 4 outer high-rise towers around the expanded boulevard!
  const towers = [
    { x: -48, z: -42, w: 16, h: 16.5, d: 16, mat: outerMatA, trim: trimRed },
    { x: 48, z: -42, w: 16, h: 19.0, d: 16, mat: outerMatB, trim: trimGold },
    { x: -48, z: 42, w: 16, h: 15.0, d: 16, mat: outerMatB, trim: trimCyan },
    { x: 48, z: 42, w: 16, h: 17.5, d: 16, mat: outerMatA, trim: trimRed }
  ];
  towers.forEach((tw) => {
    addSolidBox(tw.x, 0, tw.z, tw.w, tw.h, tw.d, tw.mat);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(tw.w + 0.6, 0.6, tw.d + 0.6), tw.trim);
    crown.position.set(tw.x, tw.h + 0.3, tw.z);
    group.add(crown);
  });

  // High elevated Skybridges spanning between the tall outer towers!
  addSolidBox(0, 14.5, -42, 82, 0.85, 5.2, bridgeMat);
  addSolidBox(0, 13.5, 42, 82, 0.85, 5.2, bridgeMat);

  // Second high North Suspended Platform for MEGA Jump Pad combos!
  addSolidBox(0, 17.5, -24, 15.0, 0.9, 11.0, bridgeMat);
  const pFrame2 = new THREE.Mesh(new THREE.BoxGeometry(15.3, 0.28, 11.3), trimCyan);
  pFrame2.position.set(0, 17.55, -24);
  group.add(pFrame2);
  for (const sx of [-6.8, 6.8]) {
    for (const sz of [-28.8, -19.2]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 28, 8), cableMat);
      cable.position.set(sx, 17.5 + 14.5, sz);
      group.add(cable);
    }
  }

  // ---- 7. Giant Floating Stadium Holo-Screens & Overhead Sponsor Ring (Expanded!) ----
  const holoRing = new THREE.Group();
  const holoSpecs = [
    [0, 34, -74, 0, banners[0]],
    [0, 34, 74, Math.PI, banners[1]],
    [-74, 34, 0, Math.PI / 2, banners[2]],
    [74, 34, 0, -Math.PI / 2, banners[3]]
  ];
  holoSpecs.forEach(([x, y, z, rotY, tex]) => {
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 14),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    screen.position.set(x, y, z);
    screen.rotation.y = rotY;
    holoRing.add(screen);
  });
  group.add(holoRing);

  return {
    group,
    colliders,
    update(elapsed) {
      // Gentle subtle virtual broadcast float on suspended stadium holo-boards
      holoRing.position.y = Math.sin(elapsed * 0.9) * 0.35;
    }
  };
}
