import * as THREE from 'three';

function makeCanvas(w = 512, h = 384): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function drawEmojiCombo(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  items: string[]
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const count = items.length;
  const cy = H / 2 + 6;
  const xs = count === 2 ? [164, 348] : [102, 256, 410];
  const plusXs = count === 2 ? [256] : [179, 333];
  const emojiPx = count === 2 ? 124 : 98;

  // Bright frosted-white medallion circles behind each emoji so full-color emojis stay ultra crisp
  xs.forEach((x) => {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.arc(x, cy, emojiPx * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.stroke();
  });

  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = '#0f172a';
  ctx.font = `${emojiPx}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  items.forEach((em, idx) => {
    ctx.fillText(em, xs[idx], cy + 2);
  });

  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#fde047';
  ctx.font = '900 58px sans-serif';
  plusXs.forEach((px) => {
    ctx.fillText('+', px, cy);
  });
  ctx.restore();
}

export function createEnergizerWallTexture(
  wallId: number,
  maxAniso = 4
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  const W = c.width;
  const H = c.height;

  // Background per wall item
  switch (wallId) {
    case 1: {
      // Wall #1 (Roblox): Dark slate (#1E2229) with classic tilted white square outline & square center cutout
      ctx.fillStyle = '#1E2229';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.24);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-108, -108, 216, 216, 12);
      ctx.fill();
      ctx.fillStyle = '#1E2229';
      ctx.beginPath();
      ctx.roundRect(-34, -34, 68, 68, 4);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 2: {
      // Wall #2 (Tralalelo Tralala): Full blue shark standing on sunny beach wearing chunky blue-and-white sneakers (no text)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 165);
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, 165);

      // Sunny ocean horizon strip
      const oceanGrad = ctx.createLinearGradient(0, 145, 0, 232);
      oceanGrad.addColorStop(0, '#0284c7');
      oceanGrad.addColorStop(1, '#0ea5e9');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 145, W, 86);

      // Shoreline foam
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, 224);
      ctx.quadraticCurveTo(130, 240, 265, 224);
      ctx.quadraticCurveTo(395, 210, W, 228);
      ctx.lineTo(W, 246);
      ctx.lineTo(0, 246);
      ctx.closePath();
      ctx.fill();

      // Golden sandy beach
      const sandGrad = ctx.createLinearGradient(0, 232, 0, H);
      sandGrad.addColorStop(0, '#fde68a');
      sandGrad.addColorStop(1, '#eab308');
      ctx.fillStyle = sandGrad;
      ctx.fillRect(0, 232, W, H - 232);

      // Shadows on sand beneath sneakers
      ctx.fillStyle = 'rgba(120, 53, 15, 0.25)';
      [172, 260, 352].forEach((sx) => {
        ctx.beginPath();
        ctx.ellipse(sx, 344, 42, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tail fin curving out behind on the right
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(324, 152);
      ctx.quadraticCurveTo(396, 126, 434, 86);
      ctx.quadraticCurveTo(420, 138, 398, 166);
      ctx.quadraticCurveTo(426, 186, 440, 218);
      ctx.quadraticCurveTo(392, 198, 326, 182);
      ctx.closePath();
      ctx.fill();

      // Tall dorsal fin on top
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.moveTo(222, 112);
      ctx.quadraticCurveTo(254, 34, 294, 46);
      ctx.quadraticCurveTo(286, 92, 296, 122);
      ctx.closePath();
      ctx.fill();

      // Three muscular blue shark legs going down to sneakers
      [
        { x: 168, y: 204, w: 28, h: 98 },
        { x: 244, y: 214, w: 30, h: 92 },
        { x: 326, y: 206, w: 28, h: 96 },
      ].forEach((leg) => {
        ctx.fillStyle = '#1e40af';
        ctx.beginPath();
        ctx.roundRect(leg.x, leg.y, leg.w, leg.h, 12);
        ctx.fill();
      });

      // Full blue-grey shark body
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.moveTo(86, 156); // snout tip
      ctx.quadraticCurveTo(132, 92, 246, 102);
      ctx.quadraticCurveTo(334, 110, 368, 168);
      ctx.quadraticCurveTo(328, 224, 236, 224);
      ctx.quadraticCurveTo(138, 222, 86, 174);
      ctx.closePath();
      ctx.fill();

      // Crisp white underbelly
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(96, 172);
      ctx.quadraticCurveTo(186, 218, 336, 186);
      ctx.quadraticCurveTo(256, 228, 158, 216);
      ctx.quadraticCurveTo(116, 206, 96, 172);
      ctx.closePath();
      ctx.fill();

      // Shark open mouth + zig-zag white teeth
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(106, 168);
      ctx.quadraticCurveTo(148, 164, 168, 182);
      ctx.quadraticCurveTo(134, 194, 106, 178);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let t = 0; t < 4; t++) {
        const tx = 116 + t * 12;
        ctx.beginPath();
        ctx.moveTo(tx, 168);
        ctx.lineTo(tx + 5, 178);
        ctx.lineTo(tx + 10, 168);
        ctx.fill();
      }

      // Shark gill slits & expressive eye
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 4;
      [204, 216, 228].forEach((gx) => {
        ctx.beginPath();
        ctx.moveTo(gx, 144);
        ctx.quadraticCurveTo(gx - 4, 162, gx, 178);
        ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(154, 134, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(152, 134, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(149, 131, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Pectoral side fin
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(212, 184);
      ctx.quadraticCurveTo(188, 224, 164, 232);
      ctx.quadraticCurveTo(212, 224, 238, 194);
      ctx.closePath();
      ctx.fill();

      // Three matching chunky blue-and-white sneakers on the feet!
      [
        { x: 138, y: 292 },
        { x: 226, y: 298 },
        { x: 316, y: 292 },
      ].forEach((sh) => {
        // Thick white outsole
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(sh.x, sh.y + 30, 82, 20, 9);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sh.x + 5, sh.y + 44, 72, 6);
        // Blue upper
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.roundRect(sh.x + 4, sh.y + 4, 64, 30, [10, 14, 4, 4]);
        ctx.fill();
        // White toe cap + swoosh stripe + laces
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(sh.x + 68, sh.y + 24, 14, 10, 0.1, -Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sh.x + 12, sh.y + 22);
        ctx.quadraticCurveTo(sh.x + 34, sh.y + 16, sh.x + 56, sh.y + 24);
        ctx.lineTo(sh.x + 54, sh.y + 29);
        ctx.quadraticCurveTo(sh.x + 32, sh.y + 22, sh.x + 12, sh.y + 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(sh.x + 40, sh.y + 8, 14, 4);
        ctx.fillRect(sh.x + 44, sh.y + 14, 14, 4);
      });
      break;
    }
    case 3: {
      // Wall #3 (Pinoy Meme — Spotibai): Dark-gray bg + #1ED760 Spotify-green circle + expressive portrait with half-black/half-red snapback, blank stitched bars, silver cross dangle earring, silver chain, wide intense eyes, clenched-teeth grin
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1ED760';
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 162, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.stroke();

      // Clip portrait neatly inside Spotify green circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 158, 0, Math.PI * 2);
      ctx.clip();

      // Shoulders / dark streetwear tee
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(W / 2, 378, 140, 82, 0, Math.PI, 0);
      ctx.fill();

      // Neck
      ctx.fillStyle = '#a96b3e';
      ctx.fillRect(W / 2 - 34, 258, 68, 56);

      // Metallic silver chain necklace
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(W / 2, 286, 56, 0.3, Math.PI - 0.3);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.setLineDash([]);

      // Right-side Ear (viewer's left side of head) + Silver Cross Dangle Earring!
      ctx.fillStyle = '#b97848';
      ctx.beginPath();
      ctx.ellipse(166, 206, 18, 28, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Left-side Ear
      ctx.beginPath();
      ctx.ellipse(346, 206, 18, 28, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Silver hoop + dangling cross on right-side ear
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(163, 232, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(160, 239, 6, 30); // vertical cross bar
      ctx.fillRect(152, 247, 22, 6); // horizontal cross bar

      // Face (round-oval warm brown skin)
      ctx.fillStyle = '#c88754';
      ctx.beginPath();
      ctx.ellipse(W / 2, 204, 86, 94, 0, 0, Math.PI * 2);
      ctx.fill();

      // Raised intense eyebrows
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(192, 166);
      ctx.quadraticCurveTo(214, 152, 234, 164);
      ctx.moveTo(278, 164);
      ctx.quadraticCurveTo(298, 152, 320, 166);
      ctx.stroke();

      // Wide intense eyes
      [214, 298].forEach((ex) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, 190, 22, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Dilated iris + intense stare pupil
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        ctx.arc(ex, 191, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 3, 187, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nose bridge & flared nostrils
      ctx.strokeStyle = '#9a5b32';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W / 2, 188);
      ctx.lineTo(W / 2 - 4, 220);
      ctx.quadraticCurveTo(W / 2, 228, W / 2 + 12, 222);
      ctx.stroke();

      // Big clenched-teeth grin!
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(212, 240, 88, 30, 14);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Tooth division lines (upper/lower clenched row)
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(216, 255);
      ctx.lineTo(296, 255);
      for (let tx = 228; tx <= 284; tx += 14) {
        ctx.moveTo(tx, 242);
        ctx.lineTo(tx, 268);
      }
      ctx.stroke();

      // Half-black (left) / half-red (right) flat-brim snapback cap!
      // Crown Left (Black)
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(164, 150);
      ctx.quadraticCurveTo(164, 70, W / 2, 68);
      ctx.lineTo(W / 2, 150);
      ctx.closePath();
      ctx.fill();
      // Crown Right (Crimson Red)
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(W / 2, 68);
      ctx.quadraticCurveTo(348, 70, 348, 150);
      ctx.lineTo(W / 2, 150);
      ctx.closePath();
      ctx.fill();
      // Center seam + top button
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W / 2, 68);
      ctx.lineTo(W / 2, 145);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(W / 2, 66, 7, 0, Math.PI * 2);
      ctx.fill();

      // Blank/unreadable stitched bars (zero readable text!) on front of cap
      ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.beginPath();
      ctx.roundRect(216, 98, 80, 12, 6);
      ctx.roundRect(228, 116, 56, 9, 4);
      ctx.fill();

      // Flat-brim visor (half black left, half red right)
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.roundRect(142, 138, W / 2 - 142, 22, [10, 0, 0, 10]);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.roundRect(W / 2, 138, 370 - W / 2, 22, [0, 10, 10, 0]);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 4: {
      // Wall #4 (Extreme Zoom-In — GCash): Solid #007DFE zoomed tightly into top-right corner showing ONLY two curved white signal-wave arcs (no "G")
      ctx.fillStyle = '#007DFE';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      // Inner white signal arc
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.arc(110, 340, 215, -Math.PI * 0.44, -Math.PI * 0.06);
      ctx.stroke();
      // Outer white signal arc
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.arc(110, 340, 305, -Math.PI * 0.44, -Math.PI * 0.05);
      ctx.stroke();
      break;
    }
    case 5: {
      // Wall #5 (Minimalist Top-Down — Tumbang Preso): Concrete street-gray + white chalk circle + dented silver tin can + blue rubber tsinelas flying diagonally
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 0, W, H);
      // Subtle concrete pavers / asphalt speckles
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      [
        [48, 62, 5], [140, 48, 4], [440, 88, 6], [96, 326, 5], [410, 318, 4], [320, 62, 3],
      ].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      // White chalk circle in the center
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.lineWidth = 9;
      ctx.setLineDash([22, 8]);
      ctx.beginPath();
      ctx.arc(W / 2 + 24, H / 2, 104, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Silver dented tin can inside circle (angled top-down)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(W / 2 + 30, H / 2 + 18, 36, 22, 0.15, 0, Math.PI * 2);
      ctx.fill();

      const canGrad = ctx.createLinearGradient(W / 2 - 4, H / 2 - 44, W / 2 + 54, H / 2 + 24);
      canGrad.addColorStop(0, '#e2e8f0');
      canGrad.addColorStop(0.5, '#94a3b8');
      canGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = canGrad;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 4, H / 2 - 42, 56, 68, 12);
      ctx.fill();
      // Dent highlight & open top rim
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(W / 2 + 24, H / 2 - 36, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Ridged ribs on tin can
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
      ctx.lineWidth = 2.5;
      [-12, 2, 14].forEach((ry) => {
        ctx.beginPath();
        ctx.moveTo(W / 2 - 2, H / 2 + ry);
        ctx.lineTo(W / 2 + 50, H / 2 + ry);
        ctx.stroke();
      });

      // Motion lines behind flying tsinelas
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      [
        [34, 296, 86, 264],
        [48, 324, 106, 288],
        [70, 344, 120, 314],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // Blue rubber slipper (tsinelas) flying diagonally toward the tin can
      ctx.save();
      ctx.translate(152, 250);
      ctx.rotate(-0.62);
      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(6, 14, 58, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      // Blue rubber sole
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.ellipse(0, 0, 58, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();
      // White V-strap of tsinelas
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-28, -16);
      ctx.lineTo(28, 0);
      ctx.lineTo(-28, 16);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 6: {
      // Wall #6 (Extreme Zoom-In — Valorant): Crimson-red (#FF4655) zoomed in tightly on just the sharp lower-left diagonal corner of the white geometric slash
      ctx.fillStyle = '#FF4655';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(118, 0);
      ctx.lineTo(426, 0);
      ctx.lineTo(W, 134);
      ctx.lineTo(W, 258);
      ctx.lineTo(298, 258);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 7: {
      // Wall #7 (Jeepney): Full colorful classic Philippine Jeepney with silver horse hood ornament, chrome grille, windshield & passenger cabin (no text)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#38bdf8');
      bgGrad.addColorStop(0.68, '#bae6fd');
      bgGrad.addColorStop(0.69, '#475569');
      bgGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Asphalt lane dashed markings
      ctx.fillStyle = '#facc15';
      for (let x = 24; x < W; x += 92) {
        ctx.fillRect(x, 342, 48, 8);
      }

      // Ground shadow under jeepney
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(262, 318, 202, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Elongated side passenger body (angled 3/4 view toward left)
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.roundRect(198, 126, 250, 152, [10, 18, 12, 6]);
      ctx.fill();
      // Yellow & blue pinoy stripe accents on side cabin
      ctx.fillStyle = '#facc15';
      ctx.fillRect(204, 204, 240, 24);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(204, 228, 240, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(204, 198, 240, 6);

      // White roof & chrome roof rack
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(172, 110, 272, 22, [12, 14, 4, 4]);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(216, 98, 202, 12);

      // Open-air side passenger windows + chrome vertical grab bars
      for (let wx = 228; wx <= 388; wx += 54) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(wx, 140, 44, 50, 6);
        ctx.fill();
        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.roundRect(wx + 4, 144, 36, 42, 4);
        ctx.fill();
        // Vertical chrome handrail
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(wx + 46, 138, 4, 54);
      }

      // Front windshield frame & tinted glass + sun visor
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(78, 124, 146, 76, 10);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(88, 134, 126, 56, 6);
      ctx.fill();
      // Windshield glare diagonal & center divider
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(96, 134);
      ctx.lineTo(132, 134);
      ctx.lineTo(108, 190);
      ctx.lineTo(88, 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(149, 134, 4, 56);
      // Colorful sun visor over windshield
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(72, 114, 158, 16, 8);
      ctx.fill();

      // Side mirrors (left & right chrome stalks)
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(54, 148, 22, 6);
      ctx.fillRect(50, 140, 12, 28);
      ctx.fillRect(222, 148, 20, 6);
      ctx.fillRect(236, 140, 12, 28);

      // Iconic Jeepney elongated front hood (red + yellow V-accent)
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(56, 192, 174, 86, [18, 8, 8, 12]);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(68, 240);
      ctx.lineTo(142, 194);
      ctx.lineTo(216, 240);
      ctx.lineTo(216, 258);
      ctx.lineTo(68, 258);
      ctx.closePath();
      ctx.fill();

      // Sleek silver rearing horse (kabayo) hood ornament on top of the front hood!
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(124, 184, 34, 10, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(134, 184);
      ctx.lineTo(130, 162);
      ctx.quadraticCurveTo(138, 148, 152, 144);
      ctx.lineTo(164, 148);
      ctx.lineTo(156, 158);
      ctx.lineTo(168, 162);
      ctx.lineTo(152, 172);
      ctx.lineTo(148, 184);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gleaming Chrome Grille + Twin Round Headlights + Chrome Bumper
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(96, 222, 90, 40, 8);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      for (let gy = 229; gy <= 254; gy += 8) {
        ctx.fillRect(104, gy, 74, 4);
      }

      // Twin glowing headlights + amber turn signals
      [76, 206].forEach((hx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(hx, 236, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(hx, 236, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(hx, 258, 7, 0, Math.PI * 2);
        ctx.fill();
      });

      // Heavy chrome front bumper
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(48, 268, 188, 20, 9);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Tires with shiny chrome hubcaps
      [102, 246, 396].forEach((wx) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(wx, 294, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(wx, 294, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(wx, 294, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 8: {
      // Wall #8 (Minimalist Object — Sipa): Sky-blue bg + round silver metal washer at bottom + bright red, yellow & blue shredded plastic strips fluttering upward
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, '#0ea5e9');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Fluttering shredded plastic strips (red, yellow, blue) fanning upward!
      const strips = [
        { col: '#ef4444', cx: -78, tipX: -124, h: 176 },
        { col: '#facc15', cx: -46, tipX: -72, h: 204 },
        { col: '#2563eb', cx: -16, tipX: -24, h: 220 },
        { col: '#ef4444', cx: 14, tipX: 20, h: 224 },
        { col: '#facc15', cx: 44, tipX: 74, h: 206 },
        { col: '#2563eb', cx: 76, tipX: 122, h: 174 },
      ];
      strips.forEach((s) => {
        ctx.fillStyle = s.col;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 12, 268);
        ctx.quadraticCurveTo(W / 2 + s.cx, 178, W / 2 + s.tipX, 268 - s.h);
        ctx.lineTo(W / 2 + s.tipX + 20, 268 - s.h + 10);
        ctx.quadraticCurveTo(W / 2 + s.cx + 16, 188, W / 2 + 12, 268);
        ctx.closePath();
        ctx.fill();
      });

      // Round silver metal washer (tingga) at the bottom
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(W / 2, 286, 62, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      const washerGrad = ctx.createLinearGradient(W / 2 - 60, 250, W / 2 + 60, 310);
      washerGrad.addColorStop(0, '#f8fafc');
      washerGrad.addColorStop(0.5, '#cbd5e1');
      washerGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = washerGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, 278, 60, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Center washer hole
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.ellipse(W / 2, 278, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 9: {
      // Wall #9 (Minimalist Silhouette — José Rizal / El Filibusterismo): Warm sepia parchment + clean dark-brown silhouettes of antique alcohol oil lamp, feather quill pen & gentleman's top hat
      const sepGrad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 320);
      sepGrad.addColorStop(0, '#faf0d7');
      sepGrad.addColorStop(1, '#d6b481');
      ctx.fillStyle = sepGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      ctx.fillStyle = '#3b2314';

      // Left: Antique Alcohol Oil Lamp (Lampara silhouette)
      ctx.beginPath();
      ctx.ellipse(118, 290, 44, 12, 0, 0, Math.PI * 2); // base
      ctx.fill();
      ctx.fillRect(110, 236, 16, 52); // stem
      ctx.beginPath();
      ctx.ellipse(118, 214, 38, 26, 0, 0, Math.PI * 2); // bowl
      ctx.fill();
      // Glass chimney silhouette
      ctx.beginPath();
      ctx.moveTo(98, 192);
      ctx.quadraticCurveTo(88, 152, 102, 118);
      ctx.lineTo(134, 118);
      ctx.quadraticCurveTo(148, 152, 138, 192);
      ctx.closePath();
      ctx.fill();
      // Tiny warm flame glow inside chimney
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(118, 166, 7, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Center: Classic Gentleman's Top Hat Silhouette
      ctx.fillStyle = '#3b2314';
      ctx.beginPath();
      ctx.roundRect(216, 114, 92, 102, 8); // crown
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(216, 196, 92, 14); // hatband
      ctx.fillStyle = '#3b2314';
      ctx.beginPath();
      ctx.roundRect(186, 214, 152, 18, 9); // wide brim
      ctx.fill();

      // Right: Feather Quill Pen Silhouette
      ctx.save();
      ctx.translate(402, 194);
      ctx.rotate(0.42);
      // Feather vane
      ctx.beginPath();
      ctx.moveTo(0, -108);
      ctx.quadraticCurveTo(36, -54, 18, 26);
      ctx.lineTo(0, 62);
      ctx.lineTo(-14, 24);
      ctx.quadraticCurveTo(-24, -44, 0, -108);
      ctx.closePath();
      ctx.fill();
      // Nib tip + spine highlight
      ctx.fillRect(-2, 58, 4, 36);
      ctx.strokeStyle = '#faf0d7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -86);
      ctx.lineTo(0, 52);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 10: {
      // Wall #10: 🕷️ + 👨 (Vibrant red-and-blue background) -> Spider-Man
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#dc2626');
      grad.addColorStop(0.5, '#7c3aed');
      grad.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Subtle web accent lines
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(W / 2, H / 2);
        ctx.lineTo(W / 2 + Math.cos(ang) * 320, H / 2 + Math.sin(ang) * 320);
        ctx.stroke();
      }
      drawEmojiCombo(ctx, W, H, ['🕷️', '👨']);
      break;
    }
    case 11: {
      // Wall #11: 👧 + 👦 + PBB (Bright blue-and-gold Pinoy Big Brother-style background) -> Jeolee
      const grad = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 320);
      grad.addColorStop(0, '#2563eb');
      grad.addColorStop(0.65, '#1e3a8a');
      grad.addColorStop(1, '#ca8a04');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Golden border frame
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 10;
      ctx.strokeRect(16, 16, W - 32, H - 32);

      // Left girl emoji + '+' + center boy emoji + '+' + right stylized PBB badge
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 12;
      ctx.font = '82px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.fillText('👧', 96, H / 2 + 4);
      ctx.font = 'bold 48px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText('+', 166, H / 2 + 4);
      ctx.font = '82px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.fillText('👦', 236, H / 2 + 4);
      ctx.font = 'bold 48px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText('+', 304, H / 2 + 4);

      // Stylized Pinoy Big Brother "PBB" house-crest badge
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(405, 118);
      ctx.lineTo(476, 168);
      ctx.lineTo(476, 268);
      ctx.lineTo(334, 268);
      ctx.lineTo(334, 168);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = '#1e3a8a';
      ctx.font = '900 44px sans-serif';
      ctx.fillText('PBB', 405, 212);
      break;
    }
    case 12: {
      // Wall #12: 🏀 + 🎉 + ⚡ (Neon purple-gold party background) -> Huss Huss Huss
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#581c87');
      grad.addColorStop(0.55, '#9333ea');
      grad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Neon party bursts
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      [
        [84, 74, 24],
        [432, 86, 20],
        [110, 318, 18],
        [414, 312, 26],
      ].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
      drawEmojiCombo(ctx, W, H, ['🏀', '🎉', '⚡']);
      break;
    }
    case 13: {
      // Wall #13: 🌊 + 🧱 + 🛑 (Ocean-teal and concrete-gray background) -> Flood Control
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0f766e');
      grad.addColorStop(0.5, '#0284c7');
      grad.addColorStop(1, '#475569');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, H - 56, W, 56);
      drawEmojiCombo(ctx, W, H, ['🌊', '🧱', '🛑']);
      break;
    }
    case 14: {
      // Wall #14: Buildings + AI + Agricultural (marked with red X) -> Paxilica
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#06b6d4');
      grad.addColorStop(0.5, '#0ea5e9');
      grad.addColorStop(1, '#f97316');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const cy = H / 2 + 6;
      const xs = [102, 256, 410];
      const plusXs = [179, 333];
      const r = 57;

      // Frosted white medallions
      xs.forEach((x) => {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.beginPath();
        ctx.arc(x, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      });

      // Plus signs
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#fde047';
      ctx.font = '900 58px sans-serif';
      plusXs.forEach((px) => ctx.fillText('+', px, cy));
      ctx.restore();

      // Medallion 1 (Left): Buildings Skyline
      ctx.save();
      ctx.beginPath();
      ctx.arc(xs[0], cy, r - 4, 0, Math.PI * 2);
      ctx.clip();
      // Left tall office tower
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(xs[0] - 34, cy - 34, 24, 80);
      // Center tall skyscraper
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(xs[0] - 12, cy - 46, 26, 92);
      ctx.fillRect(xs[0] - 2, cy - 54, 6, 10);
      // Right medium building
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(xs[0] + 12, cy - 22, 22, 68);
      // Lit golden office windows
      ctx.fillStyle = '#fde047';
      for (let wy = cy - 38; wy <= cy + 26; wy += 11) {
        ctx.fillRect(xs[0] - 8, wy, 7, 6);
        ctx.fillRect(xs[0] + 3, wy, 7, 6);
      }
      for (let wy = cy - 26; wy <= cy + 26; wy += 11) {
        ctx.fillRect(xs[0] - 29, wy, 6, 6);
        ctx.fillRect(xs[0] - 20, wy, 6, 6);
      }
      for (let wy = cy - 14; wy <= cy + 26; wy += 11) {
        ctx.fillRect(xs[0] + 16, wy, 6, 6);
        ctx.fillRect(xs[0] + 25, wy, 6, 6);
      }
      ctx.restore();

      // Medallion 2 (Center): AI Robot / Neural Processor
      ctx.save();
      ctx.beginPath();
      ctx.arc(xs[1], cy, r - 4, 0, Math.PI * 2);
      ctx.clip();
      // Glowing antenna
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(xs[1], cy - 24);
      ctx.lineTo(xs[1], cy - 42);
      ctx.stroke();
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(xs[1], cy - 44, 7, 0, Math.PI * 2);
      ctx.fill();
      // Ear pods
      ctx.fillStyle = '#64748b';
      ctx.fillRect(xs[1] - 42, cy - 8, 10, 22);
      ctx.fillRect(xs[1] + 32, cy - 8, 10, 22);
      // Robot head
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(xs[1] - 34, cy - 26, 68, 56, 14);
      ctx.fill();
      // Visor screen
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(xs[1] - 26, cy - 16, 52, 26, 8);
      ctx.fill();
      // Glowing cyan AI eyes + neural dots
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(xs[1] - 12, cy - 3, 6.5, 0, Math.PI * 2);
      ctx.arc(xs[1] + 12, cy - 3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(xs[1] - 16, cy + 16, 32, 6);
      ctx.restore();

      // Medallion 3 (Right): Agricultural Farm & Wheat — CROSSED OUT WITH BOLD RED X!
      ctx.save();
      ctx.beginPath();
      ctx.arc(xs[2], cy, r - 4, 0, Math.PI * 2);
      ctx.clip();
      // Sunny sky + green farm rolling hill
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(xs[2] - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(xs[2], cy + 36, 64, 34, 0, Math.PI, 0);
      ctx.fill();
      // Little red barn
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(xs[2] - 32, cy - 4, 28, 24);
      ctx.beginPath();
      ctx.moveTo(xs[2] - 36, cy - 4);
      ctx.lineTo(xs[2] - 18, cy - 20);
      ctx.lineTo(xs[2], cy - 4);
      ctx.closePath();
      ctx.fill();
      // Golden wheat stalks on the right
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 4;
      [xs[2] + 12, xs[2] + 24].forEach((wx) => {
        ctx.beginPath();
        ctx.moveTo(wx, cy + 28);
        ctx.lineTo(wx, cy - 24);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        for (let wy = cy - 24; wy <= cy + 2; wy += 9) {
          ctx.beginPath();
          ctx.ellipse(wx - 4, wy, 4.5, 3, -0.5, 0, Math.PI * 2);
          ctx.ellipse(wx + 4, wy, 4.5, 3, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();

      // Bold Red X cross-out stamped directly over Agricultural Medallion!
      ctx.save();
      ctx.lineCap = 'round';
      // Crisp white halo behind the red X
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(xs[2] - 36, cy - 36);
      ctx.lineTo(xs[2] + 36, cy + 36);
      ctx.moveTo(xs[2] + 36, cy - 36);
      ctx.lineTo(xs[2] - 36, cy + 36);
      ctx.stroke();
      // Bright crimson X
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(xs[2] - 36, cy - 36);
      ctx.lineTo(xs[2] + 36, cy + 36);
      ctx.moveTo(xs[2] + 36, cy - 36);
      ctx.lineTo(xs[2] - 36, cy + 36);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 15:
    default: {
      // Wall #15 (Final Boss Wall): Panukalang Proyekto — Royal-blue & gold + minimalist blueprint clipboard & concrete river dam icon
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#1e3a8a');
      grad.addColorStop(0.65, '#1d4ed8');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, W - 28, H - 28);

      // Left: Minimalist Blueprint Clipboard
      ctx.fillStyle = '#eff6ff';
      ctx.beginPath();
      ctx.roundRect(72, 76, 178, 240, 18);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.stroke();
      // Gold clip
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(126, 58, 70, 32, 8);
      ctx.fill();
      // Blueprint lines on clipboard
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(98, 120, 126, 14);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(98, 152, 96, 11);
      ctx.fillRect(98, 178, 114, 11);
      ctx.fillRect(98, 204, 88, 11);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(204, 266, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('₱', 204, 268);

      // Right: Concrete River Dam / Breakwater Icon
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(278, 96, 172, 200, 18);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.stroke();
      // Concrete river dam trapezoid across water
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(298, 242);
      ctx.lineTo(324, 148);
      ctx.lineTo(404, 148);
      ctx.lineTo(430, 242);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(318, 148, 92, 16);
      // Water waves in front & spillway
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(284, 238, 160, 52);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(354, 166, 20, 74);
      break;
    }
  }

  // Crisp Roblox Wall Number Corner Badge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.beginPath();
  ctx.roundRect(14, 14, 86, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${wallId}`, 57, 35);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createFinishBannerTexture(maxAniso = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH LINE · WORLD 2 PORTAL', c.width / 2, c.height / 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}
