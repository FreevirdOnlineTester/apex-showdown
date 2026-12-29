import * as THREE from 'three';

/**
 * First-person tactical Assault Rifle viewmodel (matte-black, red & gold sponsor trim!)
 * Includes walk sway, sprint tilt, slide cant, punchy kickback recoil, muzzle flash & reload.
 */
export class WeaponViewmodel {
  constructor(camera) {
    this.root = new THREE.Group();
    this.root.position.set(0.28, -0.26, -0.48);
    camera.add(this.root);

    const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.36, metalness: 0.72 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xff2e4c, roughness: 0.42, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd12b, roughness: 0.3, metalness: 0.8 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x00e5ff });

    // Receiver body
    this.body = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.38), gunMat);
    this.root.add(this.body);

    // Bold game-show sponsor accent stripe
    this.stripeMat = redMat;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.24), this.stripeMat);
    stripe.position.set(0, 0.015, -0.02);
    this.root.add(stripe);

    const goldAccent = new THREE.Mesh(new THREE.BoxGeometry(0.071, 0.012, 0.14), goldMat);
    goldAccent.position.set(0, -0.012, 0.04);
    this.root.add(goldAccent);

    // Barrel + muzzle brake
    this.barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 10), gunMat);
    this.barrel.rotation.x = Math.PI / 2;
    this.barrel.position.set(0, 0.012, -0.31);
    this.root.add(this.barrel);

    // Curved magazine
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.068), gunMat);
    mag.position.set(0, -0.10, -0.06);
    mag.rotation.x = 0.22;
    this.root.add(mag);

    // Holo optic frame + glowing cyan reticle dot
    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.042, 0.075), gunMat);
    optic.position.set(0, 0.064, 0.02);
    this.root.add(optic);
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.008), cyanGlow);
    dot.position.set(0, 0.068, 0.0);
    this.root.add(dot);

    // Muzzle flash star + point light
    this.flashMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff3a1, transparent: true, opacity: 0.9 })
    );
    this.flashMesh.position.set(0, 0.012, -0.47);
    this.flashMesh.visible = false;
    this.root.add(this.flashMesh);

    this.flashLight = new THREE.PointLight(0xffd27a, 0, 8);
    this.flashLight.position.set(0, 0.02, -0.5);
    this.root.add(this.flashLight);

    this.ammo = 30;
    this.maxAmmo = 30;
    this.fireRate = 0.098;
    this.reloadDuration = 1.2;
    this.fireCd = 0;
    this.recoil = 0;
    this.flashTimer = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.shooting = false;
  }

  applyClass(cls) {
    this.maxAmmo = cls.magSize;
    this.ammo = cls.magSize;
    this.fireRate = cls.fireRate;
    this.reloadDuration = cls.reloadTime;
    this.reloading = false;
    this.stripeMat.color.setHex(cls.accent);
    // Visually reshape gun silhouette per class (compact SMG / balanced AR / chonky LMG!)
    if (cls.id === 'light') {
      this.body.scale.set(0.84, 0.86, 0.72);
      this.barrel.scale.set(0.9, 0.62, 0.9);
    } else if (cls.id === 'heavy') {
      this.body.scale.set(1.28, 1.18, 1.18);
      this.barrel.scale.set(1.25, 1.32, 1.25);
    } else {
      this.body.scale.set(1, 1, 1);
      this.barrel.scale.set(1, 1, 1);
    }
  }

  startReload() {
    if (this.reloading || this.ammo >= this.maxAmmo) return;
    this.reloading = true;
    this.reloadTimer = this.reloadDuration;
  }

  tryFire() {
    if (this.reloading || this.fireCd > 0) return false;
    if (this.ammo <= 0) {
      this.startReload();
      return false;
    }
    this.ammo--;
    this.fireCd = this.fireRate;
    this.recoil = 1.0;
    this.flashTimer = 0.045;
    this.flashMesh.visible = true;
    this.flashMesh.rotation.z = Math.random() * Math.PI;
    this.flashLight.intensity = 6;
    if (this.ammo === 0) this.startReload();
    return true;
  }

  update(dt, { walkPhase, speed, sprinting, sliding, grounded }) {
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.recoil = THREE.MathUtils.lerp(this.recoil, 0, Math.min(1, dt * 16));

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.flashMesh.visible = false;
        this.flashLight.intensity = 0;
      }
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammo = this.maxAmmo;
      }
    }

    const bobAmp = grounded && !sliding ? Math.min(1, speed / 7) * 0.014 : 0;
    const bobX = Math.sin(walkPhase * 0.5) * bobAmp;
    const bobY = Math.abs(Math.cos(walkPhase * 0.5)) * bobAmp;
    const reloadDip = this.reloading ? -0.18 * Math.sin((this.reloadTimer / this.reloadDuration) * Math.PI) : 0;

    this.root.position.set(
      0.28 + bobX,
      -0.26 - bobY + reloadDip,
      -0.48 + this.recoil * 0.065
    );
    this.root.rotation.set(
      this.recoil * 0.09 + (sprinting ? -0.18 : 0),
      sprinting ? -0.32 : 0,
      sliding ? -0.36 : 0
    );
  }
}
