import * as THREE from 'three';

interface ExpandingRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface AfterimageGhost {
  group: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  maxAge: number;
}

interface AuraStreak {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
}

export class EmoteFxController {
  private scene: THREE.Scene;
  private basketballGroup: THREE.Group;
  private auraGroup: THREE.Group;
  private lightningGroup: THREE.Group;
  private lightningBolts: THREE.Mesh[] = [];
  private rings: ExpandingRing[] = [];
  private ghosts: AfterimageGhost[] = [];
  private streaks: AuraStreak[] = [];

  private ghostSpawnCooldown = 0;
  private streakSpawnCooldown = 0;

  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // 1. 3D Orange Roblox Basketball with black seam stripes
    this.basketballGroup = new THREE.Group();
    const ballGeo = new THREE.SphereGeometry(0.32, 16, 14);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.48,
      metalness: 0.05,
    });
    const seamGeo = new THREE.TorusGeometry(0.322, 0.018, 6, 20);
    const seamMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    this.sharedGeos.push(ballGeo, seamGeo);
    this.sharedMats.push(ballMat, seamMat);

    const sphere = new THREE.Mesh(ballGeo, ballMat);
    const seam1 = new THREE.Mesh(seamGeo, seamMat);
    const seam2 = new THREE.Mesh(seamGeo, seamMat);
    seam2.rotation.y = Math.PI / 2;
    const seam3 = new THREE.Mesh(seamGeo, seamMat);
    seam3.rotation.x = Math.PI / 2;
    this.basketballGroup.add(sphere, seam1, seam2, seam3);
    this.basketballGroup.visible = false;
    this.scene.add(this.basketballGroup);

    // 2. Blue Aura Lines Group (during Huss dribble)
    this.auraGroup = new THREE.Group();
    const auraBarGeo = new THREE.BoxGeometry(0.06, 1.35, 0.06);
    const auraBarMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    });
    this.sharedGeos.push(auraBarGeo);
    this.sharedMats.push(auraBarMat);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(auraBarGeo, auraBarMat);
      bar.position.set(Math.cos(ang) * 1.15, 1.3, Math.sin(ang) * 1.15);
      this.auraGroup.add(bar);
    }
    this.auraGroup.visible = false;
    this.scene.add(this.auraGroup);

    // 3. Crackling Golden-Yellow Lightning Bolts Group (during 3s Flash Speed Mode)
    this.lightningGroup = new THREE.Group();
    const boltGeo = new THREE.BoxGeometry(0.09, 1.25, 0.09);
    const boltMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
    });
    this.sharedGeos.push(boltGeo);
    this.sharedMats.push(boltMat);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const seg = new THREE.Mesh(boltGeo, boltMat);
      seg.position.set(Math.cos(ang) * 1.1, 1.45, Math.sin(ang) * 1.1);
      seg.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.42;
      this.lightningGroup.add(seg);
      this.lightningBolts.push(seg);
    }
    this.lightningGroup.visible = false;
    this.scene.add(this.lightningGroup);

    // 4. Pooled Ground Shockwave & Beat Rings
    const ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);
    this.sharedGeos.push(ringGeo);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({
        mesh,
        mat,
        active: false,
        age: 0,
        maxAge: 0.6,
        maxRadius: 6,
      });
    }

    // 5. Pooled Semi-Transparent Flash Afterimage Ghost Trails
    const torsoGhostGeo = new THREE.BoxGeometry(1.05, 1.1, 0.56);
    const headGhostGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
    const limbGhostGeo = new THREE.BoxGeometry(0.42, 0.96, 0.42);
    this.sharedGeos.push(torsoGhostGeo, headGhostGeo, limbGhostGeo);

    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfacc15 : 0xf97316,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      });
      const g = new THREE.Group();
      const torso = new THREE.Mesh(torsoGhostGeo, mat);
      torso.position.y = 1.65;
      const head = new THREE.Mesh(headGhostGeo, mat);
      head.position.y = 2.68;
      const lLeg = new THREE.Mesh(limbGhostGeo, mat);
      lLeg.position.set(-0.28, 0.56, 0);
      const rLeg = new THREE.Mesh(limbGhostGeo, mat);
      rLeg.position.set(0.28, 0.56, 0);
      g.add(torso, head, lLeg, rLeg);
      g.visible = false;
      this.scene.add(g);
      this.ghosts.push({
        group: g,
        mat,
        active: false,
        age: 0,
        maxAge: 0.36,
      });
    }

    // 6. Pooled Speed Streaks & Explosion Sparks
    const streakGeo = new THREE.BoxGeometry(0.14, 0.14, 1.85);
    this.sharedGeos.push(streakGeo);
    for (let i = 0; i < 38; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xef4444 : i % 2 === 0 ? 0xfef08a : 0xfb923c,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(streakGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.streaks.push({
        mesh,
        mat,
        active: false,
        age: 0,
        maxAge: 0.48,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
  }

  public spawnRing(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxRadius = 6.5,
    maxAge = 0.55
  ) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.maxAge = maxAge;
        r.maxRadius = maxRadius;
        r.mat.color.setHex(colorHex);
        r.mat.opacity = 0.9;
        r.mesh.position.set(x, y + 0.06, z);
        r.mesh.scale.setScalar(0.35);
        r.mesh.visible = true;
        return;
      }
    }
  }

  public spawnHussExplosion(x: number, y: number, z: number) {
    this.spawnRing(x, y, z, 0xef4444, 14.0, 0.65);
    this.spawnRing(x, y + 0.08, z, 0xf97316, 10.5, 0.56);
    this.spawnRing(x, y + 0.16, z, 0xfde047, 7.2, 0.44);
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      this.spawnStreak(
        x,
        y + 0.9,
        z,
        Math.cos(ang) * (15 + (i % 4) * 4.5),
        3.2 + (i % 5) * 1.6,
        Math.sin(ang) * (15 + (i % 4) * 4.5),
        i % 3 === 0 ? 0xef4444 : i % 2 === 0 ? 0xfacc15 : 0xf97316,
        0.52
      );
    }
  }

  private spawnStreak(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    maxAge = 0.36
  ) {
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      if (!s.active) {
        s.active = true;
        s.age = 0;
        s.maxAge = maxAge;
        s.vx = vx;
        s.vy = vy;
        s.vz = vz;
        s.mat.color.setHex(colorHex);
        s.mat.opacity = 0.92;
        s.mesh.position.set(x, y, z);
        s.mesh.rotation.y = Math.atan2(vx, vz);
        s.mesh.scale.set(1, 1, 1);
        s.mesh.visible = true;
        return;
      }
    }
  }

  private spawnGhost(x: number, y: number, z: number, yaw: number, scale: number) {
    for (let i = 0; i < this.ghosts.length; i++) {
      const g = this.ghosts[i];
      if (!g.active) {
        g.active = true;
        g.age = 0;
        g.maxAge = 0.34;
        g.mat.opacity = 0.48;
        g.group.position.set(x, y, z);
        g.group.rotation.y = yaw;
        g.group.scale.setScalar(scale);
        g.group.visible = true;
        return;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    opts: {
      playerX: number;
      playerY: number;
      playerZ: number;
      playerYaw: number;
      avatarScale: number;
      hSpeed: number;
      ballVisible: boolean;
      ballLocalX: number;
      ballLocalY: number;
      blueAuraActive: boolean;
      flashActive: boolean;
    }
  ) {
    const s = opts.avatarScale;

    // 1. Update 3D Basketball position relative to avatar yaw
    this.basketballGroup.visible = opts.ballVisible;
    if (opts.ballVisible) {
      const cosY = Math.cos(opts.playerYaw);
      const sinY = Math.sin(opts.playerYaw);
      const fwdOffset = -0.82 * s; // in front (-Z in avatar space)
      const worldX = opts.playerX + cosY * opts.ballLocalX * s + sinY * (-fwdOffset);
      const worldZ = opts.playerZ - sinY * opts.ballLocalX * s + cosY * (-fwdOffset);
      this.basketballGroup.position.set(worldX, opts.playerY + opts.ballLocalY * s, worldZ);
      this.basketballGroup.scale.setScalar(s);
      this.basketballGroup.rotation.x += dt * 11;
      this.basketballGroup.rotation.z += dt * 7;
    }

    // 2. Blue Aura Lines around avatar during Huss Stage 2 dribble
    this.auraGroup.visible = opts.blueAuraActive;
    if (opts.blueAuraActive) {
      this.auraGroup.position.set(opts.playerX, opts.playerY, opts.playerZ);
      this.auraGroup.scale.setScalar(s);
      this.auraGroup.rotation.y = elapsed * 4.2;
      for (let i = 0; i < this.auraGroup.children.length; i++) {
        const bar = this.auraGroup.children[i];
        bar.position.y = 0.9 + ((elapsed * 4.5 + i * 0.25) % 1.4);
      }
    }

    // 3. Crackling Golden-Yellow Lightning Bolts & Afterimage Ghost Trails during Flash Speed Mode
    this.lightningGroup.visible = opts.flashActive;
    if (opts.flashActive) {
      this.lightningGroup.position.set(opts.playerX, opts.playerY, opts.playerZ);
      this.lightningGroup.scale.setScalar(s);
      this.lightningGroup.rotation.y = -elapsed * 7.5;
      for (let i = 0; i < this.lightningBolts.length; i++) {
        const bolt = this.lightningBolts[i];
        const ang = (i / this.lightningBolts.length) * Math.PI * 2 + Math.sin(elapsed * 22 + i) * 0.3;
        const rad = (0.85 + Math.sin(elapsed * 28 + i * 1.7) * 0.35);
        bolt.position.set(
          Math.cos(ang) * rad,
          0.95 + ((elapsed * 9 + i * 0.37) % 1.4),
          Math.sin(ang) * rad
        );
        bolt.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.35 + Math.sin(elapsed * 32 + i) * 0.28);
        bolt.scale.y = 0.75 + Math.abs(Math.sin(elapsed * 24 + i)) * 0.65;
      }

      this.ghostSpawnCooldown = Math.max(0, this.ghostSpawnCooldown - dt);
      this.streakSpawnCooldown = Math.max(0, this.streakSpawnCooldown - dt);
      if (this.ghostSpawnCooldown <= 0 && opts.hSpeed > 1.5) {
        this.ghostSpawnCooldown = 0.032;
        this.spawnGhost(opts.playerX, opts.playerY, opts.playerZ, opts.playerYaw, s);
      }
      if (this.streakSpawnCooldown <= 0) {
        this.streakSpawnCooldown = 0.028;
        const backX = Math.sin(opts.playerYaw);
        const backZ = Math.cos(opts.playerYaw);
        this.spawnStreak(
          opts.playerX + (Math.random() - 0.5) * 1.6 * s,
          opts.playerY + (0.4 + Math.random() * 2.1) * s,
          opts.playerZ + (Math.random() - 0.5) * 1.6 * s,
          backX * (12 + Math.random() * 8),
          0.4,
          backZ * (12 + Math.random() * 8),
          Math.random() > 0.35 ? 0xfde047 : 0xf97316,
          0.3
        );
      }
    }

    // 4. Advance Rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = r.age / r.maxAge;
      const rad = 0.35 + u * r.maxRadius;
      r.mesh.scale.setScalar(rad);
      r.mat.opacity = (1 - u) * 0.88;
    }

    // 5. Advance Afterimage Ghosts
    for (let i = 0; i < this.ghosts.length; i++) {
      const g = this.ghosts[i];
      if (!g.active) continue;
      g.age += dt;
      if (g.age >= g.maxAge) {
        g.active = false;
        g.group.visible = false;
        continue;
      }
      const u = g.age / g.maxAge;
      g.mat.opacity = (1 - u) * 0.46;
    }

    // 6. Advance Speed Streaks / Explosion Sparks
    for (let i = 0; i < this.streaks.length; i++) {
      const st = this.streaks[i];
      if (!st.active) continue;
      st.age += dt;
      if (st.age >= st.maxAge) {
        st.active = false;
        st.mesh.visible = false;
        continue;
      }
      const u = st.age / st.maxAge;
      st.mesh.position.x += st.vx * dt;
      st.mesh.position.y += st.vy * dt;
      st.mesh.position.z += st.vz * dt;
      st.mat.opacity = (1 - u) * 0.9;
    }
  }

  public dispose() {
    this.scene.remove(this.basketballGroup, this.auraGroup, this.lightningGroup);
    this.rings.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    });
    this.ghosts.forEach((g) => {
      this.scene.remove(g.group);
      g.mat.dispose();
    });
    this.streaks.forEach((s) => {
      this.scene.remove(s.mesh);
      s.mat.dispose();
    });
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());
  }
}
