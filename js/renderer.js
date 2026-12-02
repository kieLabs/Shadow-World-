import { roundedRectPath } from './canvas-utils.js';
const W = 960;
const H = 540;

function polygon(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawTree(ctx, x, base, height, width, shade, branches = true) {
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.18, base);
  ctx.lineTo(x + width * 0.15, base);
  ctx.lineTo(x + width * 0.08, base - height * 0.72);
  ctx.lineTo(x + width * 0.42, base - height * 0.93);
  ctx.lineTo(x + width * 0.27, base - height * 0.99);
  ctx.lineTo(x - width * 0.08, base - height * 0.77);
  ctx.lineTo(x - width * 0.25, base - height);
  ctx.lineTo(x - width * 0.35, base - height * 0.78);
  ctx.lineTo(x - width * 0.12, base - height * 0.55);
  ctx.closePath();
  ctx.fill();
  if (branches) {
    ctx.strokeStyle = shade;
    ctx.lineWidth = Math.max(3, width * 0.055);
    ctx.beginPath();
    ctx.moveTo(x, base - height * 0.48);
    ctx.lineTo(x - width * 0.48, base - height * 0.68);
    ctx.moveTo(x + width * 0.02, base - height * 0.62);
    ctx.lineTo(x + width * 0.52, base - height * 0.81);
    ctx.stroke();
  }
}

export class Renderer {
  constructor(canvas) {
    if (!canvas) throw new Error('Game canvas #gameCanvas was not found.');
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    if (!this.ctx) throw new Error('This browser could not create a 2D canvas context. Update Chrome and reload the game.');
    this.cameraX = 0;
    this.lastWidth = 0;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width * Math.min(window.devicePixelRatio || 1, 1.5)));
    const height = Math.max(1, Math.round(rect.height * Math.min(window.devicePixelRatio || 1, 1.5)));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  render(game) {
    this.resize();
    const ctx = this.ctx;
    const sx = this.canvas.width / W;
    const sy = this.canvas.height / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    const world = game.world;
    const player = game.player;
    const targetCamera = Math.max(0, Math.min(world.width - W, player.x + player.w / 2 - W * 0.43));
    this.cameraX += (targetCamera - this.cameraX) * Math.min(1, game.dt * 4.2);

    this.drawSky(ctx, world.time, this.cameraX, world.worldIndex);
    this.drawForest(ctx, world.time, this.cameraX, world.worldIndex);
    ctx.save();
    ctx.translate(-this.cameraX, 0);
    this.drawGround(ctx, world);
    this.drawClimbStructures(ctx, world);
    this.drawWater(ctx, world);
    this.drawObjects(ctx, world);
    for (const vent of world.vents) this.drawVent(ctx, vent, world.time);
    for (const saw of world.saws) this.drawSaw(ctx, saw);
    for (const spider of world.spiders) this.drawSpider(ctx, spider);
    for (const stalker of world.stalkers) this.drawStalker(ctx, stalker);
    if (!game.player.dead) this.drawPlayer(ctx, player);
    this.drawAtmosphereParticles(ctx, world);
    ctx.restore();
    this.drawForegroundDepth(ctx, world, world.time, this.cameraX);
    this.drawVignette(ctx);
    if (game.toastTimer > 0 && game.toast) this.drawToast(ctx, game.toast, game.toastTimer);
  }

  drawSky(ctx, time, cameraX, biome = 0) {
    const skies = [['#080b10','#20262d','#111619'],['#09090d','#282027','#100e13'],['#071014','#173033','#071013'],['#030609','#14191d','#05080b'],['#100a08','#302019','#0d0908'],['#100308','#321018','#080509'],['#08090e','#24202a','#080a10'],['#120207','#3a0a12','#080408']];
    const palette = skies[biome] || skies[0];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, palette[0]);
    g.addColorStop(0.54, palette[1]);
    g.addColorStop(1, palette[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const moonX = 720 - cameraX * 0.045;
    const moonGlow = ctx.createRadialGradient(moonX, 125, 5, moonX, 125, 210);
    moonGlow.addColorStop(0, 'rgba(213,222,224,.20)');
    moonGlow.addColorStop(1, 'rgba(180,195,205,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - 220, -90, 440, 430);
    ctx.fillStyle = 'rgba(207,218,220,.48)';
    ctx.beginPath(); ctx.arc(moonX, 125, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,11,16,.34)';
    ctx.beginPath(); ctx.arc(moonX + 10, 119, 28, 0, Math.PI * 2); ctx.fill();
    // A pale shaft of moonlight breaks through the canopy.
    ctx.save();
    ctx.translate(500, 120);
    ctx.rotate(0.22 + Math.sin(time * 0.1) * 0.025);
    const beam = ctx.createLinearGradient(0, 0, 0, 430);
    beam.addColorStop(0, 'rgba(202,215,218,.07)');
    beam.addColorStop(1, 'rgba(202,215,218,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-70, 0, 150, 450);
    ctx.restore();
    ctx.save();
    ctx.translate(170, 105);
    ctx.rotate(-0.16 + Math.sin(time * 0.08) * 0.018);
    const thinBeam = ctx.createLinearGradient(0, 0, 0, 390);
    thinBeam.addColorStop(0, 'rgba(196,211,209,.055)');
    thinBeam.addColorStop(1, 'rgba(196,211,209,0)');
    ctx.fillStyle = thinBeam;
    ctx.fillRect(-22, 0, 48, 400);
    ctx.restore();
  }

  drawForest(ctx, time, cameraX, biome = 0) {
    // Distant ridge and layered silhouettes create parallax depth.
    ctx.fillStyle = '#171e23';
    ctx.beginPath(); ctx.moveTo(0, 365);
    for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, 300 + Math.sin((x + cameraX * .08) * .008) * 23 + Math.sin(x * .021) * 9);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    if (biome <= 2) {
      for (let i = -2; i < 15; i++) {
        const x = i * 105 - (cameraX * 0.13 % 105);
        drawTree(ctx, x, 448, 210 + (i % 3) * 38, 88, '#131a1e', false);
      }
      for (let i = -2; i < 13; i++) {
        const x = i * 142 - (cameraX * 0.23 % 142) + 40;
        drawTree(ctx, x, 478, 260 + (i % 4) * 40, 110, '#0e1418', true);
      }
    } else {
      // Broken industrial ribs and distant arches replace the forest canopy.
      for (let i = -2; i < 12; i++) {
        const x = i * 150 - (cameraX * .16 % 150);
        ctx.fillStyle = biome >= 5 ? '#120d12' : '#0b1115';
        ctx.fillRect(x, 205 + (i % 3) * 18, 22, 275);
        ctx.fillRect(x - 15, 205 + (i % 3) * 18, 52, 13);
        ctx.strokeStyle = 'rgba(150,164,164,.09)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 11, 220); ctx.lineTo(x + 11 + (i % 2 ? 32 : -25), 470); ctx.stroke();
      }
    }
    // World-specific silhouettes make every chapter feel distinct.
    if (biome === 1 || biome === 6) {
      ctx.fillStyle = biome === 1 ? '#0c0a0e' : '#101018';
      for (let i = 0; i < 9; i++) { const x = (i * 137 - cameraX * .18 % 137); ctx.fillRect(x, 285 + (i % 3) * 20, 48, 190); ctx.fillRect(x + 8, 265 + (i % 3) * 20, 30, 24); }
    } else if (biome === 2) {
      ctx.strokeStyle = 'rgba(94,145,132,.18)'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = i * 145 - cameraX * .2 % 145; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 30, 90, x - 12, 190); ctx.stroke(); }
    } else if (biome === 3 || biome === 4 || biome === 5 || biome === 6) {
      ctx.fillStyle = biome >= 5 ? '#260b13' : '#0a1014'; for (let i = 0; i < 8; i++) { const x = i * 150 - cameraX * .15 % 150; ctx.fillRect(x, 185 + (i % 3) * 24, 18, 280); ctx.fillRect(x - 14, 185 + (i % 3) * 24, 46, 12); }
    } else if (biome === 7) {
      const pulse = .08 + (Math.sin(time * 1.4) + 1) * .035; const red = ctx.createRadialGradient(740, 130, 8, 740, 130, 260); red.addColorStop(0, `rgba(180,10,25,${pulse})`); red.addColorStop(1, 'rgba(180,10,25,0)'); ctx.fillStyle = red; ctx.fillRect(450, -120, 540, 500);
    }
    // Foreground branches frame the playable space.
    ctx.fillStyle = '#090e12';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(135, 0); ctx.lineTo(90, 24); ctx.lineTo(60, 73); ctx.lineTo(30, 39); ctx.lineTo(0, 52); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(820, 0); ctx.lineTo(865, 28); ctx.lineTo(915, 65); ctx.lineTo(W, 43); ctx.closePath(); ctx.fill();
    const fog = ctx.createLinearGradient(0, 320 + Math.sin(time * .2) * 8, 0, 488);
    fog.addColorStop(0, 'rgba(183,198,202,0)');
    fog.addColorStop(.48, 'rgba(176,190,194,.07)');
    fog.addColorStop(1, 'rgba(176,190,194,0)');
    ctx.fillStyle = fog; ctx.fillRect(0, 300, W, 210);
  }

  drawGround(ctx, world) {
    for (const p of world.platforms) {
      if (p.kind === 'gate') continue;
      if (p.kind === 'crate') continue;
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, '#343b3c'); grad.addColorStop(.12, '#202729'); grad.addColorStop(1, '#0b1114');
      ctx.fillStyle = grad; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(192,201,197,.22)'; ctx.fillRect(p.x, p.y, p.w, 2);
      for (let x = p.x + 14; x < p.x + p.w; x += 64) {
        const n = Math.sin(x * 7.31) * 5;
        ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, p.y + 10); ctx.lineTo(x + n, p.y + 22 + Math.abs(n)); ctx.stroke();
      }
    }
    for (const pit of world.pits) {
      const pitGlow = ctx.createLinearGradient(0, pit.y, 0, pit.y + pit.h); pitGlow.addColorStop(0, '#020406'); pitGlow.addColorStop(1, 'rgba(90,0,10,.42)'); ctx.fillStyle = pitGlow; ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
      ctx.strokeStyle = 'rgba(145,20,28,.28)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pit.x, pit.y); ctx.lineTo(pit.x + pit.w, pit.y); ctx.stroke();
    }
    // Roots and scattered stones.
    ctx.strokeStyle = 'rgba(5,9,11,.78)'; ctx.lineWidth = 5;
    for (let x = 65; x < world.width; x += 170) {
      ctx.beginPath(); ctx.moveTo(x, world.floorY + 2); ctx.quadraticCurveTo(x + 28, world.floorY - 10, x + 52, world.floorY + 17); ctx.stroke();
    }
    for (let x = 25; x < world.width; x += 97) {
      ctx.fillStyle = 'rgba(120,132,132,.19)';
      ctx.beginPath(); ctx.ellipse(x + (x % 17), world.floorY - 5, 3 + (x % 4), 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const tunnel of world.tunnels) {
      const beam = ctx.createLinearGradient(0, tunnel.y - 14, 0, tunnel.y + tunnel.h);
      beam.addColorStop(0, '#394145'); beam.addColorStop(.28, '#171e22'); beam.addColorStop(1, '#080c0f');
      ctx.fillStyle = beam; ctx.fillRect(tunnel.x - 8, tunnel.y - 12, tunnel.w + 16, tunnel.h + 12);
      ctx.fillStyle = 'rgba(188,199,196,.24)'; ctx.fillRect(tunnel.x - 5, tunnel.y - 11, tunnel.w + 10, 2);
      for (let bolt = tunnel.x + 14; bolt < tunnel.x + tunnel.w; bolt += 34) {
        ctx.fillStyle = '#87918f'; ctx.beginPath(); ctx.arc(bolt, tunnel.y - 4, 2.1, 0, Math.PI * 2); ctx.fill();
        polygon(ctx, [[bolt - 5, tunnel.y + tunnel.h], [bolt, tunnel.y + tunnel.h + 12], [bolt + 5, tunnel.y + tunnel.h]], '#1c2225');
      }
    }
    for (const spike of world.spikes) {
      for (let x = spike.x; x < spike.x + spike.w; x += 19) {
        polygon(ctx, [[x, spike.y + 20], [x + 9, spike.y], [x + 19, spike.y + 20]], '#151a1d');
        ctx.strokeStyle = 'rgba(190,198,197,.22)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + 9, spike.y + 2); ctx.lineTo(x + 11, spike.y + 13); ctx.stroke();
      }
    }
  }

  drawWater(ctx, world) {
    const w = world.water;
    const grad = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    grad.addColorStop(0, 'rgba(183,202,207,.31)');
    grad.addColorStop(.15, 'rgba(71,94,102,.55)');
    grad.addColorStop(1, 'rgba(8,19,25,.96)');
    ctx.fillStyle = grad; ctx.fillRect(w.x, w.y, w.w, w.h + 34);
    ctx.strokeStyle = 'rgba(218,228,227,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w.x, w.y);
    for (let x = 0; x <= w.w; x += 8) ctx.lineTo(w.x + x, w.y + Math.sin((x + world.time * 42) * .07) * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const x = w.x + ((i * 37 + world.time * 21) % w.w);
      ctx.strokeStyle = 'rgba(210,222,222,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, w.y + 20 + i * 10, 8 + i * 2, 1.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawClimbStructures(ctx, world) {
    for (const ladder of world.ladders) {
      const top = ladder.topY - 5;
      const bottom = ladder.bottomY + 4;
      const metal = ctx.createLinearGradient(ladder.x - 18, 0, ladder.x + 18, 0);
      metal.addColorStop(0, '#111719'); metal.addColorStop(.48, '#77817e'); metal.addColorStop(1, '#151b1e');
      ctx.lineWidth = 5; ctx.strokeStyle = metal;
      ctx.beginPath(); ctx.moveTo(ladder.x - 15, top); ctx.lineTo(ladder.x - 15, bottom); ctx.moveTo(ladder.x + 15, top); ctx.lineTo(ladder.x + 15, bottom); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(174,188,184,.42)';
      for (let y = top + 10; y < bottom; y += 18) {
        ctx.beginPath(); ctx.moveTo(ladder.x - 14, y); ctx.lineTo(ladder.x + 14, y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.fillRect(ladder.x - 22, bottom - 2, 44, 5);
    }
    for (const relay of world.switches) {
      const cx = relay.x + relay.w / 2; const cy = relay.y + relay.h / 2;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, relay.activated ? 42 : 30);
      glow.addColorStop(0, relay.activated ? 'rgba(211,226,218,.44)' : 'rgba(165,25,35,.34)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.fillRect(cx - 45, cy - 45, 90, 90);
      ctx.fillStyle = relay.activated ? '#c4d2c9' : '#321116';
      ctx.fillRect(relay.x, relay.y, relay.w, relay.h);
      ctx.strokeStyle = relay.activated ? 'rgba(235,245,238,.7)' : 'rgba(209,72,80,.65)';
      ctx.lineWidth = 2; ctx.strokeRect(relay.x + 3, relay.y + 3, relay.w - 6, relay.h - 6);
      ctx.fillStyle = relay.activated ? '#eff5ef' : '#c13b43';
      ctx.beginPath(); ctx.arc(cx, cy, 4.5 + Math.sin(world.time * 5 + relay.id) * 1.1, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawSaw(ctx, saw) {
    const cx = saw.x + saw.w / 2; const cy = saw.y + saw.h / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(saw.angle);
    const metal = ctx.createLinearGradient(-24, -24, 24, 24);
    metal.addColorStop(0, '#d2d5cf'); metal.addColorStop(.42, '#465052'); metal.addColorStop(1, '#111719');
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12;
      const radius = i % 2 === 0 ? 26 : 18;
      const x = Math.cos(angle) * radius; const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = metal; ctx.fill();
    ctx.strokeStyle = 'rgba(225,232,224,.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#090e11'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#aeb9b2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fillRect(saw.minX, saw.y + saw.h + 2, saw.maxX - saw.minX + saw.w, 3);
  }

  drawObjects(ctx, world) {
    const crate = world.crate;
    ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(crate.x + crate.w / 2, crate.y + 50, 31, 5, 0, 0, Math.PI * 2); ctx.fill();
    const wood = ctx.createLinearGradient(crate.x, crate.y, crate.x + crate.w, crate.y + crate.h);
    wood.addColorStop(0, '#4b4d49'); wood.addColorStop(.5, '#252d2d'); wood.addColorStop(1, '#11191b');
    ctx.fillStyle = wood; ctx.fillRect(crate.x, crate.y, crate.w, crate.h);
    ctx.strokeStyle = 'rgba(193,196,185,.36)'; ctx.lineWidth = 2; ctx.strokeRect(crate.x + 2, crate.y + 2, crate.w - 4, crate.h - 4);
    ctx.beginPath(); ctx.moveTo(crate.x + 7, crate.y + 7); ctx.lineTo(crate.x + crate.w - 7, crate.y + crate.h - 7); ctx.moveTo(crate.x + crate.w - 7, crate.y + 7); ctx.lineTo(crate.x + 7, crate.y + crate.h - 7); ctx.stroke();

    // Pressure plate and gate.
    const plate = world.plate;
    ctx.fillStyle = plate.active ? '#b7c4bd' : '#555e5e'; ctx.fillRect(plate.x, plate.y, plate.w, plate.h);
    ctx.fillStyle = plate.active ? 'rgba(219,231,221,.55)' : 'rgba(0,0,0,.3)'; ctx.fillRect(plate.x + 4, plate.y + 2, plate.w - 8, 2);
    const gate = world.gate;
    if (!gate.open) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(gate.x - 4, gate.y, gate.w + 8, gate.h);
      for (let x = gate.x + 3; x < gate.x + gate.w; x += 10) {
        ctx.fillStyle = '#42494a'; ctx.fillRect(x, gate.y, 4, gate.h);
        ctx.fillStyle = 'rgba(221,227,220,.18)'; ctx.fillRect(x, gate.y, 1, gate.h);
      }
      ctx.fillStyle = '#111719'; ctx.fillRect(gate.x - 3, gate.y - 5, gate.w + 6, 7);
    } else {
      ctx.fillStyle = 'rgba(214,225,220,.13)'; ctx.fillRect(gate.x, gate.y, gate.w, 3);
    }

    // Checkpoint marker.
    for (const cp of world.checkpoints) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cp + 10, world.floorY + 1, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(183,197,197,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cp, world.floorY); ctx.lineTo(cp, world.floorY - 52); ctx.stroke();
      const glow = ctx.createRadialGradient(cp, world.floorY - 50, 2, cp, world.floorY - 50, 28);
      glow.addColorStop(0, 'rgba(226,236,227,.42)'); glow.addColorStop(1, 'rgba(226,236,227,0)');
      ctx.fillStyle = glow; ctx.fillRect(cp - 30, world.floorY - 80, 60, 60);
      ctx.fillStyle = '#c3d0c7'; ctx.beginPath(); ctx.arc(cp, world.floorY - 51, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Exit arch.
    const ex = world.exit;
    ctx.fillStyle = '#080d10';
    ctx.beginPath(); ctx.moveTo(ex.x, world.floorY); ctx.lineTo(ex.x, ex.y + 20); ctx.quadraticCurveTo(ex.x + ex.w / 2, ex.y - 14, ex.x + ex.w, ex.y + 20); ctx.lineTo(ex.x + ex.w, world.floorY); ctx.closePath(); ctx.fill();
    const exitGlow = ctx.createRadialGradient(ex.x + ex.w / 2, ex.y + 24, 2, ex.x + ex.w / 2, ex.y + 35, 70);
    exitGlow.addColorStop(0, 'rgba(202,218,215,.37)'); exitGlow.addColorStop(1, 'rgba(202,218,215,0)');
    ctx.fillStyle = exitGlow; ctx.fillRect(ex.x - 38, ex.y - 25, ex.w + 76, ex.h + 55);

    // Falling dead branches: a short warning pulse precedes each lethal drop.
    for (const branch of world.branches) {
      if (branch.triggered && branch.warning > 0) { ctx.fillStyle = `rgba(170,25,25,${.12 + Math.sin(world.time * 28) * .09})`; ctx.beginPath(); ctx.ellipse(branch.x + 45, world.floorY - 5, 64, 12, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.save(); ctx.translate(branch.x + 45, branch.y + 8); ctx.rotate(branch.angle + (branch.y - branch.baseY) * .001);
      ctx.fillStyle = '#121a1d'; ctx.beginPath(); roundedRectPath(ctx, -52, -8, 105, 18, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(190,197,188,.27)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-38, -4); ctx.lineTo(42, -4); ctx.stroke(); ctx.restore();
    }
  }

  drawVent(ctx, vent, time) {
    const cx = vent.x + vent.w / 2;
    const baseY = vent.y;
    ctx.fillStyle = 'rgba(0,0,0,.52)';
    ctx.beginPath(); ctx.ellipse(cx, baseY + 2, 34, 5, 0, 0, Math.PI * 2); ctx.fill();
    const metal = ctx.createLinearGradient(vent.x, 0, vent.x + vent.w, 0);
    metal.addColorStop(0, '#111719'); metal.addColorStop(.5, '#727b79'); metal.addColorStop(1, '#141a1c');
    ctx.fillStyle = metal; ctx.fillRect(vent.x, baseY - 8, vent.w, 9);
    ctx.fillStyle = '#080d10'; ctx.fillRect(vent.x + 4, baseY - 13, vent.w - 8, 5);
    ctx.strokeStyle = 'rgba(195,205,199,.42)'; ctx.lineWidth = 2;
    for (let x = vent.x + 7; x < vent.x + vent.w - 3; x += 7) {
      ctx.beginPath(); ctx.moveTo(x, baseY - 12); ctx.lineTo(x + 3, baseY - 7); ctx.stroke();
    }
    const warningGlow = vent.warning ? .45 + (Math.sin(time * 18) + 1) * .12 : .06;
    const glow = ctx.createRadialGradient(cx, baseY - 16, 1, cx, baseY - 16, vent.active ? 72 : 38);
    glow.addColorStop(0, vent.active ? 'rgba(222,226,217,.28)' : `rgba(194,83,54,${warningGlow})`);
    glow.addColorStop(1, 'rgba(170,70,45,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx - 76, baseY - 132, 152, 132);
    if (vent.active) {
      const plume = ctx.createLinearGradient(cx, baseY - vent.height, cx, baseY - 9);
      plume.addColorStop(0, 'rgba(215,224,220,0)');
      plume.addColorStop(.24, 'rgba(202,213,209,.18)');
      plume.addColorStop(.72, 'rgba(177,190,187,.42)');
      plume.addColorStop(1, 'rgba(214,222,216,.08)');
      ctx.fillStyle = plume;
      ctx.beginPath();
      ctx.moveTo(cx - 17, baseY - 8);
      ctx.bezierCurveTo(cx - 42, baseY - 46, cx + 31, baseY - 76, cx - 10, baseY - vent.height);
      ctx.lineTo(cx + 17, baseY - vent.height);
      ctx.bezierCurveTo(cx + 47, baseY - 73, cx - 20, baseY - 47, cx + 17, baseY - 8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(225,232,226,.22)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const drift = Math.sin(time * 3.2 + i * 1.8) * 10;
        ctx.beginPath(); ctx.ellipse(cx + drift, baseY - 35 - i * 23, 10 + i * 4, 3, -.12, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (vent.warning) {
      ctx.strokeStyle = 'rgba(204,105,75,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, baseY - 15, 8 + Math.sin(time * 16) * 2, 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawSpider(ctx, spider) {
    const cx = spider.x + spider.w / 2;
    const cy = spider.y + 18 + Math.sin(spider.phase) * 2;
    ctx.save();
    ctx.strokeStyle = '#080b0d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      const n = i % 2;
      const sway = Math.sin(spider.phase + i * 1.4) * 5;
      const kneeX = cx + side * (17 + n * 4);
      const footX = cx + side * (30 + n * 6 + sway);
      const footY = spider.y + 34 + (n ? 1 : 5);
      ctx.beginPath(); ctx.moveTo(cx + side * 8, cy); ctx.lineTo(kneeX, cy + 8 + n * 4); ctx.lineTo(footX, footY); ctx.stroke();
    }
    ctx.fillStyle = '#090d0f'; ctx.beginPath(); ctx.ellipse(cx, cy, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 18, cy - 3, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = spider.alert ? '#d6d9d1' : '#98a3a1';
    ctx.beginPath(); ctx.arc(cx - 21, cy - 5, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 14, cy - 5, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawStalker(ctx, stalker) {
    const x = stalker.x; const y = stalker.y;
    const bob = Math.sin(stalker.phase) * (stalker.alert ? 2.5 : 1.5);
    ctx.save();
    ctx.translate(x + stalker.w / 2, y + stalker.h);
    ctx.scale(stalker.dir || 1, 1);
    ctx.shadowColor = stalker.alert ? 'rgba(142,12,22,.55)' : 'rgba(0,0,0,.4)';
    ctx.shadowBlur = stalker.alert ? 20 : 8;
    ctx.fillStyle = '#050709';
    // Low, elongated body with a hunched shoulder mass.
    ctx.beginPath(); ctx.moveTo(-40, -21 + bob); ctx.quadraticCurveTo(-34, -61, 4, -55 + bob); ctx.quadraticCurveTo(35, -57, 42, -23); ctx.lineTo(32, -7); ctx.lineTo(-35, -7); ctx.closePath(); ctx.fill();
    // Jaw and skull silhouette.
    ctx.beginPath(); ctx.ellipse(28, -49 + bob, 19, 15, -.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(34, -42 + bob); ctx.lineTo(51, -30); ctx.lineTo(37, -28); ctx.closePath(); ctx.fill();
    // Four long limbs and hooked claws.
    ctx.strokeStyle = '#06090b'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const offset = -28 + i * 18;
      const stride = Math.sin(stalker.phase + i * 1.8) * 5;
      ctx.beginPath(); ctx.moveTo(offset, -24 + bob); ctx.lineTo(offset + stride, -8); ctx.lineTo(offset + stride + 5, 0); ctx.stroke();
    }
    // A pair of dim eyes becomes visible as it notices the player.
    ctx.shadowColor = '#c5222d'; ctx.shadowBlur = stalker.alert ? 18 : 5;
    ctx.fillStyle = stalker.alert ? '#f04b50' : '#7c2328';
    ctx.beginPath(); ctx.ellipse(38, -52 + bob, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(28, -54 + bob, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, p) {
    const cx = p.x + p.w / 2;
    const climbing = !!p.climbing;
    const crouched = !!p.crouching;
    const run = Math.abs(p.vx) > 15 && p.grounded && !crouched;
    const stride = run ? Math.sin(p.anim) * 10 : 0;
    const bob = run ? Math.abs(Math.sin(p.anim * 2)) * 2 : 0;
    ctx.save();
    ctx.translate(cx, p.y + p.h);
    ctx.scale(p.facing, 1);
    ctx.globalAlpha = p.invulnerable > 0 && Math.floor(p.invulnerable * 12) % 2 ? .35 : 1;
    ctx.fillStyle = 'rgba(0,0,0,.48)'; ctx.beginPath(); ctx.ellipse(0, 2, crouched ? 15 : 21, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = 'rgba(203,215,213,.25)'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#070a0c'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#080b0d'; ctx.lineWidth = crouched ? 7 : 8;
    if (crouched) {
      ctx.beginPath(); ctx.moveTo(-2, -15); ctx.lineTo(-11, -4); ctx.lineTo(-13, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5, -15); ctx.lineTo(10, -5); ctx.lineTo(13, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -31); ctx.quadraticCurveTo(-13, -22, -7, -14); ctx.lineTo(10, -14); ctx.quadraticCurveTo(15, -22, 8, -32); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -35, 8, 0, Math.PI * 2); ctx.fill();
    } else if (climbing) {
      ctx.beginPath(); ctx.moveTo(-4, -19); ctx.lineTo(-13, -8); ctx.lineTo(-8, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -19); ctx.lineTo(12, -9); ctx.lineTo(8, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -47); ctx.quadraticCurveTo(-13, -36, -8, -22); ctx.lineTo(9, -22); ctx.quadraticCurveTo(12, -37, 7, -48); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -54, 9.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#080b0d'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-7, -42); ctx.lineTo(-17, -55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7, -42); ctx.lineTo(16, -64); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-3, -21 - bob); ctx.lineTo(-5 + stride, -5); ctx.lineTo(-8 + stride, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -21 - bob); ctx.lineTo(6 - stride, -6); ctx.lineTo(9 - stride, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -48 - bob); ctx.quadraticCurveTo(-13, -37, -8, -23); ctx.lineTo(9, -22); ctx.quadraticCurveTo(12, -38, 7, -49); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -55 - bob, 9.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#202729'; ctx.beginPath(); ctx.moveTo(-8, -47 - bob); ctx.lineTo(8, -47 - bob); ctx.lineTo(4, -42 - bob); ctx.lineTo(-6, -43 - bob); ctx.fill();
      ctx.strokeStyle = '#080b0d'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-7, -43 - bob); ctx.lineTo(-12 - stride * .45, -29); ctx.lineTo(-9 - stride * .8, -21); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7, -43 - bob); ctx.lineTo(12 + stride * .45, -31); ctx.lineTo(14 + stride * .8, -25); ctx.stroke();
    }
    ctx.restore();
  }

  drawAtmosphereParticles(ctx, world) {
    const tints = ['204,216,211', '177,194,205', '142,190,157', '176,187,190', '226,155,101', '216,114,116', '183,177,202', '228,104,109'];
    const tint = tints[world.worldIndex] || tints[0];
    for (const p of world.particles) {
      const driftY = Math.sin(world.time * .7 + p.phase) * 5;
      const alpha = 0.055 + (Math.sin(world.time * 1.4 + p.phase) + 1) * .045;
      ctx.fillStyle = `rgba(${tint},${alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y + driftY, p.size, 0, Math.PI * 2); ctx.fill();
      if (world.worldIndex === 1 || world.worldIndex === 4) {
        ctx.strokeStyle = `rgba(${tint},${alpha * .8})`; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y + driftY); ctx.lineTo(p.x - 3, p.y + driftY + 10); ctx.stroke();
      }
    }
    // Slow drifting mist ribbons in the world plane.
    for (let i = 0; i < 3; i++) {
      const y = 365 + i * 31 + Math.sin(world.time * .22 + i) * 7;
      const g = ctx.createLinearGradient(0, y, 0, y + 34);
      g.addColorStop(0, 'rgba(194,207,207,0)'); g.addColorStop(.5, `rgba(${tint},.055)`); g.addColorStop(1, 'rgba(194,207,207,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y, world.width, 34);
    }
  }

  drawForegroundDepth(ctx, world, time, cameraX) {
    const tint = world.worldIndex === 2 ? '111,43,38' : world.worldIndex >= 4 ? '8,10,14' : '7,12,15';
    ctx.save();
    // Close, softly shifting fog makes the foreground feel separated from the playable plane.
    for (let i = 0; i < 3; i++) {
      const y = 356 + i * 42 + Math.sin(time * .18 + i * 1.7) * 9;
      const x = ((time * (7 + i * 3) + i * 280) % (W + 360)) - 180;
      const fog = ctx.createRadialGradient(x, y, 8, x, y, 260 + i * 45);
      fog.addColorStop(0, `rgba(180,195,192,${.045 - i * .008})`);
      fog.addColorStop(1, 'rgba(180,195,192,0)');
      ctx.fillStyle = fog; ctx.fillRect(0, y - 150, W, 300);
    }
    // Near-camera roots and hanging silhouettes move faster than the distant forest.
    ctx.fillStyle = `rgba(${tint},.62)`;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 181 - cameraX * .38) % (W + 220) + (W + 220)) % (W + 220) - 90;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 24, 38, x + 7, 82 + (i % 3) * 24);
      ctx.quadraticCurveTo(x - 4, 42, x - 28, 19); ctx.lineTo(x - 15, 0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(3,7,9,.54)';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H - 28);
    for (let x = 0; x <= W + 24; x += 24) ctx.lineTo(x, H - 20 - Math.sin(x * .041 + time * .2) * 7);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawVignette(ctx) {
    const g = ctx.createRadialGradient(W / 2, H / 2, 170, W / 2, H / 2, 590);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(0, 0, W, 24); ctx.fillRect(0, H - 24, W, 24);
  }

  drawToast(ctx, text, timer) {
    const alpha = Math.min(1, timer * 1.5);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(5,8,10,.72)'; ctx.fillRect(250, 35, 460, 40);
    ctx.strokeStyle = 'rgba(210,222,217,.22)'; ctx.strokeRect(250, 35, 460, 40);
    ctx.fillStyle = '#d3dcd7'; ctx.font = '600 12px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.letterSpacing = '2px';
    ctx.fillText(text.toUpperCase(), 480, 60);
    ctx.restore();
  }
}
