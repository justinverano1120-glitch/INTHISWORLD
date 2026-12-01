import * as THREE from 'three';

export interface ProceduralTexturePack {
  studBump: THREE.CanvasTexture;
  grassTile: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  concreteWall: THREE.CanvasTexture;
  waterTexture: THREE.CanvasTexture;
  happyFace: THREE.CanvasTexture;
  barongShirt: THREE.CanvasTexture;
  phFlag: THREE.CanvasTexture;
  spawnDecal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  tntTexture: THREE.CanvasTexture;
  lavaTexture: THREE.CanvasTexture;
  sariSariSign: THREE.CanvasTexture;
  sariSariShelf: THREE.CanvasTexture;
  welcomeBanner: THREE.CanvasTexture;
  palengkeSign: THREE.CanvasTexture;
  heritageStone: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  angryFace: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const textures: THREE.Texture[] = [];

  const register = (
    tex: THREE.CanvasTexture,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1
  ) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  // 1. Classic Roblox Plastic Studs Bump Map (Linear space)
  const [studC, studCtx] = makeCanvas(128, 128);
  studCtx.fillStyle = '#808080';
  studCtx.fillRect(0, 0, 128, 128);
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const cx = gx * 64 + 32;
      const cy = gy * 64 + 32;
      const grad = studCtx.createRadialGradient(cx - 4, cy - 4, 4, cx, cy, 20);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, '#d8d8d8');
      grad.addColorStop(0.85, '#4a4a4a');
      grad.addColorStop(1, '#808080');
      studCtx.fillStyle = grad;
      studCtx.beginPath();
      studCtx.arc(cx, cy, 20, 0, Math.PI * 2);
      studCtx.fill();
    }
  }
  const studBump = register(new THREE.CanvasTexture(studC), false, 4, 4);

  // 2. Grass Baseplate Tile with subtle Roblox checkerboard & studs
  const [grassC, grassCtx] = makeCanvas(256, 256);
  const tileColors = ['#7fd48b', '#73c97f'];
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      grassCtx.fillStyle = tileColors[(gx + gy) % 2];
      grassCtx.fillRect(gx * 64, gy * 64, 64, 64);
      grassCtx.strokeStyle = 'rgba(34, 90, 50, 0.16)';
      grassCtx.lineWidth = 2;
      grassCtx.strokeRect(gx * 64, gy * 64, 64, 64);

      // subtle studs per tile
      for (let sx = 0; sx < 2; sx++) {
        for (let sy = 0; sy < 2; sy++) {
          const cx = gx * 64 + sx * 32 + 16;
          const cy = gy * 64 + sy * 32 + 16;
          grassCtx.fillStyle = 'rgba(255,255,255,0.12)';
          grassCtx.beginPath();
          grassCtx.arc(cx, cy, 7, 0, Math.PI * 2);
          grassCtx.fill();
          grassCtx.strokeStyle = 'rgba(0,0,0,0.08)';
          grassCtx.lineWidth = 1.2;
          grassCtx.stroke();
        }
      }
    }
  }
  const grassTile = register(new THREE.CanvasTexture(grassC), true, 40, 40);

  // 3. Studded Asphalt Road with Yellow Dashed Line
  const [roadC, roadCtx] = makeCanvas(256, 256);
  roadCtx.fillStyle = '#334155';
  roadCtx.fillRect(0, 0, 256, 256);
  // Subtle sidewalk curbs
  roadCtx.fillStyle = '#475569';
  roadCtx.fillRect(0, 0, 18, 256);
  roadCtx.fillRect(238, 0, 18, 256);
  // Center yellow dashed line
  roadCtx.fillStyle = '#facc15';
  roadCtx.fillRect(123, 18, 10, 86);
  roadCtx.fillRect(123, 146, 10, 86);
  // Subtle plastic studs
  for (let x = 32; x < 230; x += 32) {
    for (let y = 16; y < 256; y += 32) {
      roadCtx.fillStyle = 'rgba(255,255,255,0.05)';
      roadCtx.beginPath();
      roadCtx.arc(x, y, 5, 0, Math.PI * 2);
      roadCtx.fill();
    }
  }
  const asphaltRoad = register(new THREE.CanvasTexture(roadC), true, 1, 9);

  // 4. Concrete Breakwater Texture
  const [concC, concCtx] = makeCanvas(256, 256);
  concCtx.fillStyle = '#cbd5e1';
  concCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    concCtx.fillStyle = y % 128 === 0 ? '#cbd5e1' : '#bfd0e0';
    concCtx.fillRect(0, y, 256, 64);
    concCtx.strokeStyle = '#94a3b8';
    concCtx.lineWidth = 3;
    concCtx.strokeRect(0, y, 256, 64);
  }
  // Warning yellow/black stripe at top edge
  concCtx.fillStyle = '#f59e0b';
  concCtx.fillRect(0, 0, 256, 18);
  concCtx.fillStyle = '#1e293b';
  for (let x = -20; x < 280; x += 32) {
    concCtx.beginPath();
    concCtx.moveTo(x, 0);
    concCtx.lineTo(x + 14, 0);
    concCtx.lineTo(x + 4, 18);
    concCtx.lineTo(x - 10, 18);
    concCtx.closePath();
    concCtx.fill();
  }
  const concreteWall = register(new THREE.CanvasTexture(concC), true, 4, 1);

  // 5. Flowing River Water Texture
  const [watC, watCtx] = makeCanvas(256, 256);
  watCtx.fillStyle = '#2596be';
  watCtx.fillRect(0, 0, 256, 256);
  watCtx.fillStyle = '#38bdf8';
  for (let i = 0; i < 18; i++) {
    const rx = (i * 47) % 230;
    const ry = (i * 73) % 230;
    watCtx.fillRect(rx, ry, 28, 6);
  }
  watCtx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 12; i++) {
    const rx = (i * 61 + 17) % 220;
    const ry = (i * 89 + 11) % 230;
    watCtx.fillRect(rx, ry, 20, 4);
  }
  const waterTexture = register(new THREE.CanvasTexture(watC), true, 2, 34);

  // 6. Classic Roblox Happy Face Decal
  const [faceC, faceCtx] = makeCanvas(256, 256);
  faceCtx.fillStyle = '#f5cd30';
  faceCtx.fillRect(0, 0, 256, 256);
  faceCtx.fillStyle = '#18181b';
  // Classic oval eyes
  faceCtx.beginPath();
  faceCtx.ellipse(88, 104, 14, 22, 0, 0, Math.PI * 2);
  faceCtx.fill();
  faceCtx.beginPath();
  faceCtx.ellipse(168, 104, 14, 22, 0, 0, Math.PI * 2);
  faceCtx.fill();
  // White eye shine
  faceCtx.fillStyle = '#ffffff';
  faceCtx.beginPath();
  faceCtx.arc(92, 95, 4, 0, Math.PI * 2);
  faceCtx.arc(172, 95, 4, 0, Math.PI * 2);
  faceCtx.fill();
  // Classic curved smile
  faceCtx.strokeStyle = '#18181b';
  faceCtx.lineWidth = 11;
  faceCtx.lineCap = 'round';
  faceCtx.beginPath();
  faceCtx.arc(128, 128, 48, 0.22 * Math.PI, 0.78 * Math.PI);
  faceCtx.stroke();
  const happyFace = register(new THREE.CanvasTexture(faceC), true, 1, 1);
  happyFace.wrapS = THREE.ClampToEdgeWrapping;
  happyFace.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Filipino Barong-Inspired Shirt Texture
  const [barC, barCtx] = makeCanvas(256, 256);
  barCtx.fillStyle = '#f8f3e3';
  barCtx.fillRect(0, 0, 256, 256);
  // Subtle woven lines
  barCtx.strokeStyle = 'rgba(196, 174, 130, 0.35)';
  barCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 12) {
    barCtx.beginPath();
    barCtx.moveTo(0, y);
    barCtx.lineTo(256, y);
    barCtx.stroke();
  }
  // Center embroidered pechera panel
  barCtx.fillStyle = '#efe5ca';
  barCtx.fillRect(88, 20, 80, 190);
  barCtx.strokeStyle = '#b45309';
  barCtx.lineWidth = 4;
  barCtx.strokeRect(88, 20, 80, 190);
  // Geometric Filipino embroidery diamonds
  barCtx.fillStyle = '#d97706';
  for (let y = 42; y < 195; y += 28) {
    barCtx.beginPath();
    barCtx.moveTo(128, y - 9);
    barCtx.lineTo(138, y);
    barCtx.lineTo(128, y + 9);
    barCtx.lineTo(118, y);
    barCtx.closePath();
    barCtx.fill();
  }
  // Collar
  barCtx.fillStyle = '#ffffff';
  barCtx.fillRect(76, 0, 104, 22);
  const barongShirt = register(new THREE.CanvasTexture(barC), true, 1, 1);

  // 8. Philippine Flag Canvas Texture
  const [flagC, flagCtx] = makeCanvas(256, 128);
  // Royal blue top
  flagCtx.fillStyle = '#0038a8';
  flagCtx.fillRect(0, 0, 256, 64);
  // Scarlet red bottom
  flagCtx.fillStyle = '#ce1126';
  flagCtx.fillRect(0, 64, 256, 64);
  // White equilateral triangle on left
  flagCtx.fillStyle = '#ffffff';
  flagCtx.beginPath();
  flagCtx.moveTo(0, 0);
  flagCtx.lineTo(108, 64);
  flagCtx.lineTo(0, 128);
  flagCtx.closePath();
  flagCtx.fill();
  // Golden sun
  flagCtx.fillStyle = '#fcd116';
  flagCtx.beginPath();
  flagCtx.arc(40, 64, 15, 0, Math.PI * 2);
  flagCtx.fill();
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    flagCtx.beginPath();
    flagCtx.moveTo(40 + Math.cos(ang) * 14, 64 + Math.sin(ang) * 14);
    flagCtx.lineTo(40 + Math.cos(ang) * 24, 64 + Math.sin(ang) * 24);
    flagCtx.strokeStyle = '#fcd116';
    flagCtx.lineWidth = 3;
    flagCtx.stroke();
  }
  // 3 Stars
  const stars = [
    [14, 20],
    [14, 108],
    [82, 64],
  ];
  stars.forEach(([sx, sy]) => {
    flagCtx.beginPath();
    flagCtx.arc(sx, sy, 5, 0, Math.PI * 2);
    flagCtx.fill();
  });
  const phFlag = register(new THREE.CanvasTexture(flagC), true, 1, 1);

  // 9. Classic Roblox SpawnLocation Decal
  const [spC, spCtx] = makeCanvas(256, 256);
  spCtx.fillStyle = '#334155';
  spCtx.fillRect(0, 0, 256, 256);
  spCtx.strokeStyle = '#ffffff';
  spCtx.lineWidth = 14;
  spCtx.strokeRect(20, 20, 216, 216);
  spCtx.fillStyle = '#ffffff';
  spCtx.beginPath();
  spCtx.arc(128, 128, 56, 0, Math.PI * 2);
  spCtx.fill();
  spCtx.fillStyle = '#00b06f';
  spCtx.beginPath();
  spCtx.moveTo(128, 86);
  spCtx.lineTo(140, 114);
  spCtx.lineTo(170, 114);
  spCtx.lineTo(146, 132);
  spCtx.lineTo(154, 160);
  spCtx.lineTo(128, 142);
  spCtx.lineTo(102, 160);
  spCtx.lineTo(110, 132);
  spCtx.lineTo(86, 114);
  spCtx.lineTo(116, 114);
  spCtx.closePath();
  spCtx.fill();
  const spawnDecal = register(new THREE.CanvasTexture(spC), true, 1, 1);

  // 10. Soft Radial Contact Shadow Texture
  const [csC, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  csGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
  csGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = register(new THREE.CanvasTexture(csC), true, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 11. Classic Roblox Red & White TNT Crate Texture
  const [tntC, tntCtx] = makeCanvas(256, 256);
  tntCtx.fillStyle = '#dc2626';
  tntCtx.fillRect(0, 0, 256, 256);
  tntCtx.fillStyle = '#991b1b';
  tntCtx.fillRect(0, 0, 256, 28);
  tntCtx.fillRect(0, 228, 256, 28);
  tntCtx.fillStyle = '#f8fafc';
  tntCtx.fillRect(0, 82, 256, 92);
  tntCtx.fillStyle = '#18181b';
  tntCtx.font = 'bold 68px sans-serif';
  tntCtx.textAlign = 'center';
  tntCtx.textBaseline = 'middle';
  tntCtx.fillText('TNT', 128, 130);
  const tntTexture = register(new THREE.CanvasTexture(tntC), true, 1, 1);

  // 12. Glowing Volcano Lava Texture
  const [lavC, lavCtx] = makeCanvas(256, 256);
  lavCtx.fillStyle = '#c2410c';
  lavCtx.fillRect(0, 0, 256, 256);
  lavCtx.fillStyle = '#f97316';
  for (let i = 0; i < 20; i++) {
    lavCtx.beginPath();
    lavCtx.arc((i * 53) % 256, (i * 89) % 256, 26, 0, Math.PI * 2);
    lavCtx.fill();
  }
  lavCtx.fillStyle = '#fde047';
  for (let i = 0; i < 14; i++) {
    lavCtx.beginPath();
    lavCtx.arc((i * 79 + 18) % 256, (i * 41 + 12) % 256, 12, 0, Math.PI * 2);
    lavCtx.fill();
  }
  const lavaTexture = register(new THREE.CanvasTexture(lavC), true, 2, 2);

  // 13. Sari-Sari Store Colorful Signboard
  const [ssC, ssCtx] = makeCanvas(512, 128);
  ssCtx.fillStyle = '#fef08a';
  ssCtx.fillRect(0, 0, 512, 128);
  ssCtx.fillStyle = '#dc2626';
  ssCtx.fillRect(8, 8, 496, 112);
  ssCtx.strokeStyle = '#ffffff';
  ssCtx.lineWidth = 6;
  ssCtx.strokeRect(14, 14, 484, 100);
  ssCtx.fillStyle = '#fef08a';
  ssCtx.font = 'bold 44px sans-serif';
  ssCtx.textAlign = 'center';
  ssCtx.fillText('SARI-SARI STORE', 256, 72);
  ssCtx.fillStyle = '#ffffff';
  ssCtx.font = 'bold 20px sans-serif';
  ssCtx.fillText('LOAD · SNACKS · PALAMIG', 256, 104);
  const sariSariSign = register(new THREE.CanvasTexture(ssC), true, 1, 1);

  // 14. Stocked Sari-Sari Window Grille + Candy Jars
  const [shC, shCtx] = makeCanvas(256, 256);
  shCtx.fillStyle = '#1e293b';
  shCtx.fillRect(0, 0, 256, 256);
  const jarColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6', '#fb923c'];
  for (let row = 0; row < 3; row++) {
    shCtx.fillStyle = '#92400e';
    shCtx.fillRect(10, row * 78 + 64, 236, 10);
    for (let col = 0; col < 5; col++) {
      shCtx.fillStyle = jarColors[(row * 5 + col) % jarColors.length];
      shCtx.fillRect(20 + col * 44, row * 78 + 20, 32, 44);
      shCtx.fillStyle = '#f8fafc';
      shCtx.fillRect(22 + col * 44, row * 78 + 14, 28, 8);
    }
  }
  const sariSariShelf = register(new THREE.CanvasTexture(shC), true, 1, 1);

  // 15. Welcome to Barangay Bacao Archway Banner
  const [wbC, wbCtx] = makeCanvas(768, 128);
  wbCtx.fillStyle = '#065f46';
  wbCtx.fillRect(0, 0, 768, 128);
  wbCtx.strokeStyle = '#fcd116';
  wbCtx.lineWidth = 10;
  wbCtx.strokeRect(5, 5, 758, 118);
  wbCtx.fillStyle = '#ffffff';
  wbCtx.font = 'bold 34px sans-serif';
  wbCtx.textAlign = 'center';
  wbCtx.fillText('WELCOME TO BARANGAY BACAO', 384, 58);
  wbCtx.fillStyle = '#fde047';
  wbCtx.font = 'bold 24px sans-serif';
  wbCtx.fillText('GENERAL TRIAS, CAVITE · MABUHAY!', 384, 98);
  const welcomeBanner = register(new THREE.CanvasTexture(wbC), true, 1, 1);

  // 16. Palengke Public Market Sign
  const [pkC, pkCtx] = makeCanvas(512, 128);
  pkCtx.fillStyle = '#0284c7';
  pkCtx.fillRect(0, 0, 512, 128);
  pkCtx.strokeStyle = '#ffffff';
  pkCtx.lineWidth = 8;
  pkCtx.strokeRect(6, 6, 500, 116);
  pkCtx.fillStyle = '#ffffff';
  pkCtx.font = 'bold 38px sans-serif';
  pkCtx.textAlign = 'center';
  pkCtx.fillText('PALENGKE · PUBLIC MARKET', 256, 76);
  const palengkeSign = register(new THREE.CanvasTexture(pkC), true, 1, 1);

  // 17. Spanish-era Heritage Stone Wall (Vigan / Intramuros / Rizal Plinth)
  const [hsC, hsCtx] = makeCanvas(256, 256);
  hsCtx.fillStyle = '#9a8c7a';
  hsCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      hsCtx.fillStyle = (row + col) % 2 === 0 ? '#a89984' : '#8c7e6c';
      hsCtx.fillRect(col * 64 + offset + 2, row * 32 + 2, 60, 28);
    }
  }
  const heritageStone = register(new THREE.CanvasTexture(hsC), true, 2, 2);

  // 18. Concrete Sidewalk Paving Slab Texture
  const [swC, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#e2e8f0';
  swCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      swCtx.fillStyle = (row + col) % 2 === 0 ? '#dbe4ee' : '#cfd9e6';
      swCtx.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
      swCtx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      swCtx.lineWidth = 2;
      swCtx.strokeRect(col * 64 + 1, row * 64 + 1, 62, 62);
    }
  }
  const sidewalkTile = register(new THREE.CanvasTexture(swC), true, 1, 1);

  // 19. Angry Red-and-Black Attacker Face Decal
  const [angC, angCtx] = makeCanvas(256, 256);
  angCtx.fillStyle = '#991b1b';
  angCtx.fillRect(0, 0, 256, 256);
  // Furrowed black eyebrows
  angCtx.strokeStyle = '#09090b';
  angCtx.lineWidth = 14;
  angCtx.lineCap = 'round';
  angCtx.beginPath();
  angCtx.moveTo(64, 74);
  angCtx.lineTo(108, 92);
  angCtx.moveTo(192, 74);
  angCtx.lineTo(148, 92);
  angCtx.stroke();
  // Dark sockets + glowing red pupils
  angCtx.fillStyle = '#09090b';
  angCtx.fillRect(72, 96, 36, 24);
  angCtx.fillRect(148, 96, 36, 24);
  angCtx.fillStyle = '#ff3b3b';
  angCtx.fillRect(82, 102, 16, 12);
  angCtx.fillRect(158, 102, 16, 12);
  // Angry scowl mouth with gritted teeth line
  angCtx.strokeStyle = '#09090b';
  angCtx.lineWidth = 12;
  angCtx.beginPath();
  angCtx.arc(128, 198, 44, 1.2 * Math.PI, 1.8 * Math.PI);
  angCtx.stroke();
  const angryFace = register(new THREE.CanvasTexture(angC), true, 1, 1);
  angryFace.wrapS = THREE.ClampToEdgeWrapping;
  angryFace.wrapT = THREE.ClampToEdgeWrapping;

  // 20. Radial Warm Golden-White Streetlamp Ground Light Pool
  const [lpC, lpCtx] = makeCanvas(256, 256);
  const lpGrad = lpCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
  lpGrad.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
  lpGrad.addColorStop(0.32, 'rgba(253, 224, 130, 0.58)');
  lpGrad.addColorStop(0.68, 'rgba(251, 191, 36, 0.18)');
  lpGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  lpCtx.fillStyle = lpGrad;
  lpCtx.fillRect(0, 0, 256, 256);
  const lightPool = register(new THREE.CanvasTexture(lpC), true, 1, 1);
  lightPool.wrapS = THREE.ClampToEdgeWrapping;
  lightPool.wrapT = THREE.ClampToEdgeWrapping;

  return {
    studBump,
    grassTile,
    asphaltRoad,
    concreteWall,
    waterTexture,
    happyFace,
    barongShirt,
    phFlag,
    spawnDecal,
    contactShadow,
    tntTexture,
    lavaTexture,
    sariSariSign,
    sariSariShelf,
    welcomeBanner,
    palengkeSign,
    heritageStone,
    sidewalkTile,
    angryFace,
    lightPool,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
