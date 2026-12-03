/**
 * DESERT OUTPOST: COHESIVE SPRITE, GEAR & CHARACTER ANIMATION ENGINE
 * Replaces mismatched static dataset PNGs with unified Desert-Mafia visuals
 * and smooth procedural canvas animations.
 */
(function (global) {
  const TIER_PALETTES = {
    1:  { primary: '#94a3b8', dark: '#475569', accent: '#cbd5e1', glow: '#64748b' },
    2:  { primary: '#4ade80', dark: '#15803d', accent: '#bbf7d0', glow: '#22c55e' },
    3:  { primary: '#60a5fa', dark: '#1d4ed8', accent: '#bfdbfe', glow: '#3b82f6' },
    4:  { primary: '#c084fc', dark: '#6b21a8', accent: '#e9d5ff', glow: '#a855f7' },
    5:  { primary: '#fb923c', dark: '#9a3412', accent: '#fed7aa', glow: '#f97316' },
    6:  { primary: '#f87171', dark: '#991b1b', accent: '#fecaca', glow: '#ef4444' },
    7:  { primary: '#fbbf24', dark: '#92400e', accent: '#fef08a', glow: '#f59e0b' },
    8:  { primary: '#e879f9', dark: '#701a75', accent: '#f5d0fe', glow: '#d946ef' },
    9:  { primary: '#fb7185', dark: '#881337', accent: '#ffe4e6', glow: '#f43f5e' },
    10: { primary: '#fde047', dark: '#450a0a', accent: '#ffffff', glow: '#e11d48' }
  };

  function getTierPalette(tier) {
    const t = Math.min(10, Math.max(1, parseInt(tier, 10) || 1));
    return TIER_PALETTES[t] || TIER_PALETTES[1];
  }

  const gearUrlCache = new Map();
  const gearImgCache = new Map();
  const baseGearImgMap = new Map();
  let _preloadTimer = null;

  function pxBlock(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * Draws progressive crisp-pixel visual evolution embellishments for Lv.2..Lv.10
   * onto a 64x64 gear canvas so every merge visibly evolves the equipment!
   */
  function drawTierEvolutionOverlay(ctx, type, tier) {
    const t = Math.min(10, Math.max(1, parseInt(tier, 10) || 1));
    if (t <= 1) return;
    const pal = getTierPalette(t);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Pixel-framed corner brackets / evolution border accents scaling by tier
    const cornerLen = Math.min(14, 4 + t);
    const cMain = pal.primary;
    const cHi = pal.accent;
    const cDark = pal.dark;

    // Corner evolution brackets (top-left, top-right, bottom-left, bottom-right)
    pxBlock(ctx, 2, 2, cornerLen, 2, cMain);
    pxBlock(ctx, 2, 2, 2, cornerLen, cMain);
    pxBlock(ctx, 62 - cornerLen, 2, cornerLen, 2, cMain);
    pxBlock(ctx, 60, 2, 2, cornerLen, cMain);
    pxBlock(ctx, 2, 60, cornerLen, 2, cMain);
    pxBlock(ctx, 2, 62 - cornerLen, 2, cornerLen, cMain);
    pxBlock(ctx, 62 - cornerLen, 60, cornerLen, 2, cMain);
    pxBlock(ctx, 60, 62 - cornerLen, 2, cornerLen, cMain);

    // Corner rivet sparks at Lv.2+
    pxBlock(ctx, 3, 3, 2, 2, cHi);
    pxBlock(ctx, 59, 3, 2, 2, cHi);

    // Lv.3+: Tactical azure/gold crest pip at top center
    if (t >= 3) {
      pxBlock(ctx, 29, 2, 6, 3, cDark);
      pxBlock(ctx, 30, 3, 4, 2, cHi);
    }

    // Lv.4+: Side winglet fins (violet -> crimson -> mythic gold)
    if (t >= 4 && t < 7) {
      const wingY = 26;
      const wSpan = t >= 6 ? 8 : t >= 5 ? 6 : 4;
      pxBlock(ctx, 2, wingY, wSpan, 3, cMain);
      pxBlock(ctx, 2, wingY + 4, Math.max(2, wSpan - 2), 2, cHi);
      pxBlock(ctx, 62 - wSpan, wingY, wSpan, 3, cMain);
      pxBlock(ctx, 62 - Math.max(2, wSpan - 2), wingY + 4, Math.max(2, wSpan - 2), 2, cHi);
    }

    // Lv.5+: Molten shoulder pauldrons & orbiting sparks
    if (t >= 5) {
      pxBlock(ctx, 8, 56, 8, 3, cDark);
      pxBlock(ctx, 10, 56, 4, 2, cHi);
      pxBlock(ctx, 48, 56, 8, 3, cDark);
      pxBlock(ctx, 50, 56, 4, 2, cHi);
      pxBlock(ctx, 12, 12, 2, 2, cHi);
      pxBlock(ctx, 50, 48, 2, 2, cHi);
    }

    // Lv.7+: DRAGON-FORGED EVOLUTION (Horns + Swept Dragon Wings + Weapon Enchant)
    if (t >= 7) {
      const hornC = t >= 10 ? '#fde047' : t >= 8 ? '#f5d0fe' : '#fbbf24';
      const wingEdge = t >= 9 ? '#fde047' : t === 8 ? '#e879f9' : '#ef4444';
      const wingFill = t >= 9 ? '#be123c' : t === 8 ? '#701a75' : '#991b1b';

      // Curved Dragon Horns at upper flanks
      // Left horn
      pxBlock(ctx, 11, 6, 4, 4, hornC);
      pxBlock(ctx, 8, 3, 4, 4, hornC);
      pxBlock(ctx, 6, 1, 3, 3, '#fffbeb');
      // Right horn
      pxBlock(ctx, 49, 6, 4, 4, hornC);
      pxBlock(ctx, 52, 3, 4, 4, hornC);
      pxBlock(ctx, 55, 1, 3, 3, '#fffbeb');

      // Swept Dragon Wings along left & right edges
      const wingSteps = [
        [2, 18, 9, 4], [2, 23, 11, 4], [2, 28, 8, 4], [3, 33, 6, 3]
      ];
      for (const [wx, wy, ww, wh] of wingSteps) {
        pxBlock(ctx, wx, wy, ww, wh, wingFill);
        pxBlock(ctx, wx, wy, ww, 2, wingEdge);
        pxBlock(ctx, 64 - wx - ww, wy, ww, wh, wingFill);
        pxBlock(ctx, 64 - wx - ww, wy, ww, 2, wingEdge);
      }

      // Special iconic weapon evolution accents for bow ("Nỏ Rồng"), blades & heavy firearms
      if (type === 'bow') {
        // Golden dragon-head prows + blazing ember bowstring accent
        pxBlock(ctx, 44, 15, 10, 6, '#b91c1c');
        pxBlock(ctx, 46, 13, 8, 4, '#facc15');
        pxBlock(ctx, 52, 15, 4, 2, '#ffffff');
        pxBlock(ctx, 18, 42, 18, 2, '#f97316');
        pxBlock(ctx, 20, 40, 14, 2, '#fef08a');
      } else if (type === 'dagger' || type === 'glaive_launcher' || type === 'saw_turret') {
        // Blazing dragon-fang edge gleam
        pxBlock(ctx, 42, 14, 8, 3, wingEdge);
        pxBlock(ctx, 46, 11, 5, 3, '#ffffff');
      } else if (type === 'laser' || type === 'sniper_amr' || type === 'orbital_laser' || type === 'tesla' || type === 'storm_coil') {
        // Overcharged mythic reactor muzzle
        pxBlock(ctx, 46, 26, 7, 7, wingEdge);
        pxBlock(ctx, 48, 28, 3, 3, '#ffffff');
      }
    }

    // Lv.9+: Celestial Halo Crown & orbiting solar gems
    if (t >= 9) {
      pxBlock(ctx, 22, 1, 20, 2, '#fde047');
      pxBlock(ctx, 26, 0, 12, 2, '#ffffff');
      pxBlock(ctx, 18, 2, 2, 2, '#fb7185');
      pxBlock(ctx, 44, 2, 2, 2, '#fb7185');
    }

    // Lv.10: APEX DRAGON-KING CROWN & COSMIC EMBERS
    if (t >= 10) {
      // Three-pronged royal dragon crown at top-center
      pxBlock(ctx, 24, 3, 16, 4, '#b91c1c');
      pxBlock(ctx, 25, 1, 3, 5, '#fde047');
      pxBlock(ctx, 30, 0, 4, 6, '#ffffff');
      pxBlock(ctx, 36, 1, 3, 5, '#fde047');
      // Corner cosmic sparks
      pxBlock(ctx, 5, 50, 3, 3, '#fde047');
      pxBlock(ctx, 56, 50, 3, 3, '#fde047');
      pxBlock(ctx, 31, 59, 4, 4, '#fde047');
    }

    // Crisp bottom-right tier pip bar (micro pixel diamonds for quick visual tier check)
    const pipCount = Math.min(5, Math.ceil(t / 2));
    for (let i = 0; i < pipCount; i++) {
      const px = 22 + i * 5;
      pxBlock(ctx, px, 59, 3, 3, '#090d16');
      pxBlock(ctx, px + 1, 60, 2, 2, t >= 7 ? '#fde047' : cHi);
    }

    ctx.restore();
  }

  function drawGearShape(ctx, type, tier, size = 64) {
    const pal = getTierPalette(tier);
    const s = size / 64;
    ctx.save();
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const outline = '#090d16';

    // Subtle tier aura for high tiers
    if (tier >= 5) {
      const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
      grad.addColorStop(0, pal.glow + '55');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    switch (type) {
      case 'dagger': {
        ctx.translate(32, 32);
        ctx.rotate(-Math.PI / 4);
        // Blade
        ctx.fillStyle = pal.primary;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(7, 4);
        ctx.lineTo(0, 8);
        ctx.lineTo(-7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Fuller highlight
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(0, -21);
        ctx.lineTo(2, 2);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();
        // Crossguard
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-10, 4, 20, 4);
        ctx.strokeRect(-10, 4, 20, 4);
        // Handle
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-3.5, 8, 7, 13);
        ctx.strokeRect(-3.5, 8, 7, 13);
        // Pommel
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(0, 22, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'bow': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Bow limbs
        ctx.strokeStyle = pal.dark;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(10, 22);
        ctx.quadraticCurveTo(32, 10, 54, 22);
        ctx.stroke();
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, 22);
        ctx.quadraticCurveTo(32, 10, 54, 22);
        ctx.stroke();
        // Bowstring
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(10, 22);
        ctx.lineTo(32, 34);
        ctx.lineTo(54, 22);
        ctx.stroke();
        // Stock / rail
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.fillRect(28, 12, 8, 40);
        ctx.strokeRect(28, 12, 8, 40);
        // Loaded Glowing Bolt
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(32, 36);
        ctx.lineTo(32, 8);
        ctx.stroke();
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.moveTo(32, 4);
        ctx.lineTo(37, 13);
        ctx.lineTo(27, 13);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'firearm': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Receiver & Barrel
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(8, 22, 42, 12);
        ctx.strokeRect(8, 22, 42, 12);
        // Accent Slide
        ctx.fillStyle = pal.primary;
        ctx.fillRect(10, 22, 36, 5);
        // Extended barrel
        ctx.fillStyle = '#475569';
        ctx.fillRect(50, 24, 9, 6);
        ctx.strokeRect(50, 24, 9, 6);
        // Grip
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(14, 34);
        ctx.lineTo(24, 34);
        ctx.lineTo(20, 50);
        ctx.lineTo(10, 50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Magazine
        ctx.fillStyle = pal.dark;
        ctx.fillRect(30, 34, 7, 15);
        ctx.strokeRect(30, 34, 7, 15);
        // Sight dot
        ctx.fillStyle = pal.accent;
        ctx.fillRect(20, 18, 10, 4);
        break;
      }

      case 'laser': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Chassis
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(10, 20, 36, 24);
        ctx.strokeRect(10, 20, 36, 24);
        // Cooling fins
        ctx.fillStyle = pal.dark;
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(14 + i * 9, 16, 6, 32);
          ctx.strokeRect(14 + i * 9, 16, 6, 32);
        }
        // Emitter barrel
        ctx.fillStyle = pal.primary;
        ctx.fillRect(46, 24, 10, 16);
        ctx.strokeRect(46, 24, 10, 16);
        // Glowing beam core
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(54, 32, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(54, 32, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'molotov': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Flame wick
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(32, 6);
        ctx.quadraticCurveTo(42, 12, 36, 20);
        ctx.quadraticCurveTo(24, 18, 32, 6);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(33, 14, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // Bottle neck & body
        ctx.fillStyle = pal.dark;
        ctx.beginPath();
        ctx.moveTo(27, 18);
        ctx.lineTo(37, 18);
        ctx.lineTo(38, 28);
        ctx.lineTo(44, 35);
        ctx.lineTo(44, 54);
        ctx.lineTo(20, 54);
        ctx.lineTo(20, 35);
        ctx.lineTo(26, 28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Fuel liquid inside
        ctx.fillStyle = pal.primary;
        ctx.fillRect(23, 37, 18, 14);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(26, 20, 12, 4);
        break;
      }

      case 'flamethrower': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Fuel tank
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(10, 26, 16, 24);
        ctx.strokeRect(10, 26, 16, 24);
        ctx.fillStyle = pal.primary;
        ctx.fillRect(13, 30, 10, 6);
        // Main barrel
        ctx.fillStyle = '#334155';
        ctx.fillRect(24, 24, 26, 10);
        ctx.strokeRect(24, 24, 26, 10);
        // Nozzle + flame
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(50, 28);
        ctx.lineTo(60, 21);
        ctx.lineTo(56, 29);
        ctx.lineTo(61, 35);
        ctx.lineTo(50, 31);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'cryo_grenade': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Pin & Cap
        ctx.fillStyle = '#64748b';
        ctx.fillRect(24, 10, 16, 7);
        ctx.strokeRect(24, 10, 16, 7);
        ctx.beginPath();
        ctx.arc(43, 14, 4, 0, Math.PI * 2);
        ctx.stroke();
        // Canister body
        ctx.fillStyle = '#0e7490';
        ctx.beginPath();
        ctx.roundRect(18, 17, 28, 37, 8);
        ctx.fill();
        ctx.stroke();
        // Cryo core band
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(19, 28, 26, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(29, 24, 6, 20);
        ctx.fillRect(22, 31, 20, 6);
        break;
      }

      case 'tesla': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Base
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(16, 46, 32, 10);
        ctx.strokeRect(16, 46, 32, 10);
        // Coil pillar
        ctx.fillStyle = '#b45309';
        ctx.fillRect(26, 22, 12, 24);
        ctx.strokeRect(26, 22, 12, 24);
        // Copper rings
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(22, 28, 20, 3.5);
        ctx.fillRect(22, 36, 20, 3.5);
        // Plasma dome
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(32, 16, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Spark
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, 10);
        ctx.lineTo(23, 15);
        ctx.moveTo(49, 10);
        ctx.lineTo(41, 15);
        ctx.stroke();
        break;
      }

      case 'mortar': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Baseplate
        ctx.fillStyle = '#334155';
        ctx.fillRect(14, 46, 36, 9);
        ctx.strokeRect(14, 46, 36, 9);
        // Angled mortar tube
        ctx.save();
        ctx.translate(32, 42);
        ctx.rotate(-0.45);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-9, -32, 18, 34);
        ctx.strokeRect(-9, -32, 18, 34);
        ctx.fillStyle = pal.primary;
        ctx.fillRect(-10, -34, 20, 7);
        ctx.strokeRect(-10, -34, 20, 7);
        ctx.restore();
        // Bipod leg
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(28, 28);
        ctx.lineTo(44, 46);
        ctx.stroke();
        break;
      }

      case 'belt': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        // Leather strap
        ctx.fillStyle = '#451a03';
        ctx.fillRect(8, 23, 48, 18);
        ctx.strokeRect(8, 23, 48, 18);
        // Brass bullets
        for (let i = 0; i < 5; i++) {
          const x = 12 + i * 9;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(x, 19, 6, 22);
          ctx.strokeRect(x, 19, 6, 22);
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.moveTo(x, 19);
          ctx.lineTo(x + 3, 13);
          ctx.lineTo(x + 6, 19);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'scope': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Tube
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(10, 26, 36, 12);
        ctx.strokeRect(10, 26, 36, 12);
        // Front lens bell
        ctx.fillStyle = '#334155';
        ctx.fillRect(42, 22, 12, 20);
        ctx.strokeRect(42, 22, 12, 20);
        // Glowing lens
        ctx.fillStyle = pal.primary;
        ctx.fillRect(51, 24, 4, 16);
        // Turret dial
        ctx.fillStyle = pal.glow;
        ctx.fillRect(26, 20, 8, 6);
        ctx.strokeRect(26, 20, 8, 6);
        break;
      }

      case 'speed_loader': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Mag 1
        ctx.fillStyle = '#334155';
        ctx.fillRect(14, 14, 14, 36);
        ctx.strokeRect(14, 14, 14, 36);
        // Mag 2
        ctx.fillStyle = '#475569';
        ctx.fillRect(34, 18, 14, 34);
        ctx.strokeRect(34, 18, 14, 34);
        // Coupler band + speed chevron
        ctx.fillStyle = pal.primary;
        ctx.fillRect(12, 28, 38, 9);
        ctx.strokeRect(12, 28, 38, 9);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(33, 21);
        ctx.lineTo(26, 32);
        ctx.lineTo(31, 32);
        ctx.lineTo(28, 43);
        ctx.lineTo(38, 30);
        ctx.lineTo(32, 30);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'drone': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.3;
        // Arms
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(14, 18);
        ctx.lineTo(50, 46);
        ctx.moveTo(50, 18);
        ctx.lineTo(14, 46);
        ctx.stroke();
        // Rotors
        [[14, 18], [50, 18], [14, 46], [50, 46]].forEach(([rx, ry]) => {
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(rx, ry, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = outline;
          ctx.lineWidth = 2;
          ctx.stroke();
        });
        // Body core
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(32, 32, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(32, 32, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'vest': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(18, 12);
        ctx.lineTo(26, 12);
        ctx.lineTo(32, 20);
        ctx.lineTo(38, 12);
        ctx.lineTo(46, 12);
        ctx.lineTo(50, 26);
        ctx.lineTo(46, 52);
        ctx.lineTo(18, 52);
        ctx.lineTo(14, 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Kevlar plate
        ctx.fillStyle = pal.primary;
        ctx.fillRect(22, 25, 20, 19);
        ctx.strokeRect(22, 25, 20, 19);
        ctx.fillStyle = pal.accent;
        ctx.fillRect(25, 31, 14, 4);
        break;
      }

      case 'shield': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(14, 10);
        ctx.lineTo(50, 10);
        ctx.lineTo(50, 34);
        ctx.quadraticCurveTo(50, 50, 32, 56);
        ctx.quadraticCurveTo(14, 50, 14, 34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner trim + viewport
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 3;
        ctx.strokeRect(19, 15, 26, 22);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(22, 18, 20, 6);
        break;
      }

      case 'landmine': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = '#3f3f46';
        ctx.beginPath();
        ctx.arc(32, 34, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#71717a';
        ctx.beginPath();
        ctx.arc(32, 34, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Armed center LED
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(32, 34, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(30.5, 32.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'barrier': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        // Posts
        ctx.fillStyle = '#475569';
        ctx.fillRect(12, 18, 8, 34);
        ctx.strokeRect(12, 18, 8, 34);
        ctx.fillRect(44, 18, 8, 34);
        ctx.strokeRect(44, 18, 8, 34);
        // Main crossbar
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(8, 26, 48, 12);
        ctx.strokeRect(8, 26, 48, 12);
        // Hazard diagonal stripes
        ctx.fillStyle = '#090d16';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(12 + i * 11, 26);
          ctx.lineTo(17 + i * 11, 26);
          ctx.lineTo(13 + i * 11, 38);
          ctx.lineTo(8 + i * 11, 38);
          ctx.closePath();
          ctx.fill();
        }
        // Top steel spikes
        ctx.fillStyle = pal.primary;
        [16, 32, 48].forEach(sx => {
          ctx.beginPath();
          ctx.moveTo(sx - 4, 26);
          ctx.lineTo(sx, 14);
          ctx.lineTo(sx + 4, 26);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
        break;
      }

      case 'hellfire_launcher': {
        // Quad-chamber napalm rocket pod with glowing magma warheads
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(10, 14, 44, 34, 6);
        ctx.fill();
        ctx.stroke();
        // Warning hazard stripe + sight
        ctx.fillStyle = '#f97316';
        ctx.fillRect(14, 18, 36, 6);
        // 2x2 launcher barrels with glowing warhead tips
        [21, 43].forEach(bx => {
          [28, 41].forEach(by => {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(bx, by, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
            ctx.fill();
          });
        });
        // Flame crown crest
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(28, 12); ctx.lineTo(32, 4); ctx.lineTo(36, 12);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'rail_crossbow': {
        // High-tech twin-rail electromagnetic crossbow
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Bowed carbon limbs
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(14, 12);
        ctx.quadraticCurveTo(32, 30, 50, 12);
        ctx.stroke();
        // Central rail body
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(26, 10, 12, 44, 4);
        ctx.fill();
        ctx.stroke();
        // Glowing rail bolt & coils
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(30, 6, 4, 34);
        ctx.fillStyle = '#0ea5e9';
        [20, 28, 36].forEach(ry => ctx.fillRect(24, ry, 16, 3));
        break;
      }

      case 'storm_coil': {
        // Cryo-plasma Tesla spire with frost rings & arc crown
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.3;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(20, 42, 24, 12, 4);
        ctx.fill();
        ctx.stroke();
        // Central spire
        ctx.fillStyle = '#0891b2';
        ctx.beginPath();
        ctx.roundRect(26, 18, 12, 26, 3);
        ctx.fill();
        ctx.stroke();
        // Frost rings
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(32, 27, 13, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(32, 35, 11, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Plasma crown orb
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.arc(32, 13, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.stroke();
        break;
      }

      case 'gatling_vulcan': {
        // Multi-barrel rotary Vulcan minigun with ammo drum
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        // Ammo drum
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.arc(22, 42, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Receiver housing
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(14, 22, 22, 16, 4);
        ctx.fill();
        ctx.stroke();
        // Tri-barrel cluster
        ctx.fillStyle = '#94a3b8';
        [22, 28, 34].forEach(by => {
          ctx.beginPath();
          ctx.roundRect(34, by, 22, 4, 1.5);
          ctx.fill();
          ctx.stroke();
        });
        // Gold cooling collar
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(42, 20, 6, 20);
        break;
      }

      case 'orbital_laser': {
        // Orbital satellite prism dish + magenta focus beam
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        // Solar wings
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(6, 20, 14, 20);
        ctx.strokeRect(6, 20, 14, 20);
        ctx.fillRect(44, 20, 14, 20);
        ctx.strokeRect(44, 20, 14, 20);
        // Core emitter pod
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(32, 26, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Crystal lens + beam
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(32, 26, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e879f9';
        ctx.fillRect(29, 36, 6, 20);
        break;
      }

      case 'phantom_katana': {
        // Twin-edge obsidian & amethyst spirit katana
        ctx.save();
        ctx.translate(32, 32);
        ctx.rotate(-Math.PI / 4);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        // Curved blade
        ctx.fillStyle = '#e9d5ff';
        ctx.beginPath();
        ctx.moveTo(-24, -4);
        ctx.quadraticCurveTo(6, -8, 26, 0);
        ctx.lineTo(18, 4);
        ctx.quadraticCurveTo(0, 1, -24, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glow spine
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-16, -2, 32, 2.5);
        // Guard & hilt
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-16, -7, 4, 14);
        ctx.fillStyle = '#312e81';
        ctx.fillRect(-26, -3, 10, 6);
        ctx.restore();
        break;
      }

      case 'glaive_launcher': {
        // Spinning tri-blade teal tactical glaive disc
        ctx.save();
        ctx.translate(32, 32);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        for (let b = 0; b < 3; b++) {
          ctx.save();
          ctx.rotate((b * Math.PI * 2) / 3);
          ctx.fillStyle = '#14b8a6';
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.quadraticCurveTo(18, -14, 24, 0);
          ctx.quadraticCurveTo(12, 6, 0, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#ccfbf1';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'saw_turret': {
        // Heavy circular steel sawblade turret on mount
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(14, 42, 36, 12, 4);
        ctx.fill();
        ctx.stroke();
        // Toothed blade disc
        ctx.save();
        ctx.translate(32, 28);
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        const teeth = 10;
        for (let i = 0; i < teeth * 2; i++) {
          const rad = i % 2 === 0 ? 19 : 13;
          const ang = (i * Math.PI) / teeth;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'acid_sprayer': {
        // Neon-lime pressurized bio-acid canister gun
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        // Acid glass tank
        ctx.fillStyle = '#365314';
        ctx.beginPath();
        ctx.roundRect(12, 16, 18, 32, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(15, 24, 12, 20);
        // Nozzle barrel
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.roundRect(28, 22, 24, 10, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#84cc16';
        ctx.beginPath();
        ctx.arc(54, 27, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'sniper_amr': {
        // Long anti-materiel sniper rifle with blue optic scope
        ctx.save();
        ctx.translate(32, 34);
        ctx.rotate(-Math.PI / 2);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        // Long barrel
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-10, -3, 38, 6);
        ctx.strokeRect(-10, -3, 38, 6);
        // Muzzle brake
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(24, -5, 6, 10);
        ctx.strokeRect(24, -5, 6, 10);
        // Stock & grip
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(-28, -4, 20, 9, 2);
        ctx.fill();
        ctx.stroke();
        // Optic scope
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.roundRect(-8, -11, 20, 6, 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'radar_beacon': {
        // Directional tactical axis beacon with vertical signal wave
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(22, 34, 20, 20, 4);
        ctx.fill();
        ctx.stroke();
        // Vertical mast & cyan wave rings
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(30, 14, 4, 22);
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(32, 16, 10, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(32, 16, 16, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.arc(32, 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'overload_core': {
        // High-voltage crimson-gold overload reactor core
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.fillStyle = '#27121b';
        ctx.beginPath();
        ctx.roundRect(12, 12, 40, 40, 8);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(32, 32, 13, 0, Math.PI * 2);
        ctx.stroke();
        // Lightning core
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(34, 20);
        ctx.lineTo(25, 33);
        ctx.lineTo(32, 33);
        ctx.lineTo(29, 44);
        ctx.lineTo(39, 31);
        ctx.lineTo(32, 31);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'card':
      default: {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.roundRect(8, 16, 48, 32, 5);
        ctx.fill();
        ctx.stroke();
        // Gold stripe & chip
        ctx.fillStyle = pal.primary;
        ctx.fillRect(10, 22, 44, 6);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(14, 33, 10, 8);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 10px sans-serif';
        ctx.fillText('$', 42, 42);
        break;
      }
    }

    // Small tier pips at bottom edge for Tier >= 4
    if (tier >= 4) {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(54, 54, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function renderGearDataURL(type, tier = 1) {
    const t = Math.min(10, Math.max(1, parseInt(tier, 10) || 1));
    const key = `${type}_${t}`;
    if (gearUrlCache.has(key)) return gearUrlCache.get(key);
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const pal = getTierPalette(t);
      if (t >= 2) {
        // Progressive tier halo backdrop behind evolved gear
        const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
        grad.addColorStop(0, pal.glow + (t >= 7 ? '88' : '44'));
        grad.addColorStop(0.65, pal.dark + (t >= 7 ? '44' : '22'));
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }

      // Draw PixelFX aura ring behind mythic Lv.7+ evolved gears when PixelFX is ready
      if (t >= 7 && global.PixelFX && typeof global.PixelFX.renderFrameCanvas === 'function') {
        try {
          const auraId = t >= 9 ? 'fire/fire-ring' : 'impacts/crit-hit';
          const fxFrame = global.PixelFX.renderFrameCanvas(auraId, {
            palette: t >= 9 ? global.PixelFX.PAL.fire : [pal.dark, pal.primary, pal.accent, '#ffffff']
          }, 0.35);
          if (fxFrame && fxFrame.canvas && typeof ctx.drawImage === 'function') {
            ctx.save();
            ctx.globalAlpha = t >= 10 ? 0.85 : 0.65;
            if (ctx.imageSmoothingEnabled !== undefined) ctx.imageSmoothingEnabled = false;
            ctx.drawImage(fxFrame.canvas, 0, 0, fxFrame.w, fxFrame.h, 2, 2, 60, 60);
            ctx.restore();
          }
        } catch (_) { /* ignore in stripped test DOMs */ }
      }

      const baseImg = baseGearImgMap.get(type);
      const hasLoadedBase = baseImg && baseImg.complete && baseImg.naturalWidth > 0;
      if (hasLoadedBase && typeof ctx.drawImage === 'function') {
        ctx.save();
        if (ctx.imageSmoothingEnabled !== undefined) ctx.imageSmoothingEnabled = false;
        const pad = t >= 7 ? 7 : t >= 4 ? 5 : 4;
        ctx.drawImage(baseImg, pad, pad, 64 - pad * 2, 64 - pad * 2);
        ctx.restore();
      } else {
        drawGearShape(ctx, type, t, 64);
      }

      drawTierEvolutionOverlay(ctx, type, t);
    }
    const url = canvas.toDataURL('image/png');
    gearUrlCache.set(key, url);
    return url;
  }

  function preloadBaseGears(types = [], onUpdate) {
    if (typeof Image === 'undefined' || !Array.isArray(types)) return;
    let dirty = false;
    const scheduleRefresh = () => {
      if (_preloadTimer) clearTimeout(_preloadTimer);
      _preloadTimer = setTimeout(() => {
        if (dirty && typeof onUpdate === 'function') {
          dirty = false;
          onUpdate();
        }
      }, 60);
    };

    for (const type of types) {
      if (baseGearImgMap.has(type)) continue;
      const img = new Image();
      img.onload = () => {
        // Invalidate composite caches so Lv.2..10 sprites immediately re-composite over the real HF asset
        for (const k of Array.from(gearUrlCache.keys())) {
          if (k.startsWith(`${type}_`)) gearUrlCache.delete(k);
        }
        for (const k of Array.from(gearImgCache.keys())) {
          if (k.startsWith(`${type}_`)) gearImgCache.delete(k);
        }
        dirty = true;
        scheduleRefresh();
      };
      img.onerror = () => {
        // Fallback drawGearShape handles missing base PNGs gracefully
      };
      img.src = `assets/gears/${type}.png`;
      baseGearImgMap.set(type, img);
    }
  }

  function getGearImage(type, tier = 1) {
    const t = Math.min(10, Math.max(1, parseInt(tier, 10) || 1));
    const key = `${type}_${t}`;
    if (gearImgCache.has(key)) return gearImgCache.get(key);
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    if (t <= 1) {
      img.onerror = () => {
        img.onerror = null;
        img.src = renderGearDataURL(type, 1);
      };
      img.src = `assets/gears/${type}.png`;
    } else {
      img.src = renderGearDataURL(type, t);
    }
    gearImgCache.set(key, img);
    return img;
  }

  // ==========================================
  // UNIFIED ANIMATED CANVAS BATTLEFIELD RENDERER
  // ==========================================
  function drawDesertBackdrop(ctx, w, h, gameTime) {
    // Rich warm canyon sand gradient (zero jarring white grid lines)
    const sandGrad = ctx.createLinearGradient(0, 0, 0, h);
    sandGrad.addColorStop(0, '#5c2d12');
    sandGrad.addColorStop(0.45, '#8c4920');
    sandGrad.addColorStop(1, '#3b1c0b');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle canyon road convoy lane down the middle
    const roadW = Math.min(w * 0.56, 220);
    const roadX = (w - roadW) / 2;
    ctx.fillStyle = 'rgba(41, 20, 8, 0.35)';
    ctx.fillRect(roadX, 0, roadW, h);

    // Subtle scrolling tire tracks / wind lines
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 20]);
    ctx.lineDashOffset = -(gameTime * 18) % 36;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 32, 0);
    ctx.lineTo(w * 0.5 - 32, h);
    ctx.moveTo(w * 0.5 + 32, 0);
    ctx.lineTo(w * 0.5 + 32, h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Stylized Desert Cacti & Rocks on the outer flanks
    const props = [
      { kind: 'cactus', x: 24, y: h * 0.22 },
      { kind: 'rock',   x: w - 34, y: h * 0.18 },
      { kind: 'rock',   x: 28, y: h * 0.54 },
      { kind: 'cactus', x: w - 26, y: h * 0.48 }
    ];
    props.forEach(pr => {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pr.kind === 'cactus') {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(-4, -14, 8, 24);
        ctx.fillRect(-12, -8, 8, 5);
        ctx.fillRect(-12, -14, 5, 11);
        ctx.fillRect(4, -4, 8, 5);
        ctx.fillRect(7, -11, 5, 11);
      } else {
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.moveTo(-12, 8);
        ctx.lineTo(-8, -6);
        ctx.lineTo(4, -9);
        ctx.lineTo(13, 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });

    // Outpost defensive perimeter line
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(12, h - 42);
    ctx.lineTo(w - 12, h - 42);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawHeroAndBunker(ctx, heroX, heroY, gameTime, recoil = 0) {
    ctx.save();
    // Reinforced Steel & Sandbag Bunker
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(heroX, heroY + 20, 42, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(heroX - 36, heroY - 2, 72, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Hazard stripe trim
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(heroX - 30, heroY + 14, 60, 4);

    // Twin Turret Barrels with recoil kick
    const kick = Math.max(0, recoil) * 5;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(heroX - 24, heroY - 12 + kick, 7, 14);
    ctx.strokeRect(heroX - 24, heroY - 12 + kick, 7, 14);
    ctx.fillRect(heroX + 17, heroY - 12 + kick, 7, 14);
    ctx.strokeRect(heroX + 17, heroY - 12 + kick, 7, 14);

    if (recoil > 0.4) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(heroX - 20.5, heroY - 14 + kick, 4, 0, Math.PI * 2);
      ctx.arc(heroX + 20.5, heroY - 14 + kick, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Mafia Commander
    const bob = Math.sin(gameTime * 4.5) * 1.6;
    ctx.translate(heroX, heroY - 8 + bob);
    // Trench coat shoulders
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.lineTo(-12, -4);
    ctx.lineTo(12, -4);
    ctx.lineTo(16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crimson Tie
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-2, -3, 4, 11);
    // Head
    ctx.fillStyle = '#fcd34d';
    ctx.fillRect(-7, -14, 14, 11);
    // Shades
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-6, -11, 5, 3.5);
    ctx.fillRect(1, -11, 5, 3.5);
    // Cigar ember glow
    ctx.fillStyle = '#78350f';
    ctx.fillRect(3, -6, 6, 2);
    ctx.fillStyle = (Math.sin(gameTime * 8) > 0) ? '#f97316' : '#ef4444';
    ctx.fillRect(8, -6, 2.5, 2.5);
    // Fedora Hat
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-14, -15, 28, 3.5);
    ctx.fillRect(-9, -23, 18, 8);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-9, -17, 18, 2);
    ctx.restore();
  }

  function getBossImage(bossId) {
    if (!bossId || typeof Image === 'undefined') return null;
    if (gearImgCache.has('boss_' + bossId)) return gearImgCache.get('boss_' + bossId);
    const img = new Image();
    img.src = `assets/bosses/${bossId}.png`;
    gearImgCache.set('boss_' + bossId, img);
    return img;
  }

  function drawBossGraphic(ctx, bossId, x, y, r, gameTime, isLocked = false) {
    ctx.save();
    ctx.translate(x, y);
    if (isLocked) {
      ctx.filter = 'brightness(0.10) drop-shadow(0 0 8px #a855f7)';
    }
    const hover = Math.sin(gameTime * 3.5) * 3;
    ctx.translate(0, hover);

    const bossSpr = getBossImage(bossId);
    if (bossSpr && bossSpr.complete && bossSpr.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      const sz = r * 2.15;
      ctx.drawImage(bossSpr, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
      return;
    }

    const s = r / 42;
    ctx.scale(s, s);

    if (bossId === 'chizuru') {
      // Capo Chizuru Yamamoto
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-30, 32);
      ctx.lineTo(-22, -6);
      ctx.lineTo(22, -6);
      ctx.lineTo(30, 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crimson inner lapel + gold chain
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(10, -6);
      ctx.lineTo(4, 24);
      ctx.lineTo(-4, 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 6, 12, 0.2, Math.PI - 0.2);
      ctx.stroke();
      // Head + cyber visor
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-11, -24, 22, 18);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-13, -29, 26, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-9, -19, 18, 5);
      // Dual plasma pistols
      const gunOsc = Math.sin(gameTime * 6) * 2;
      ctx.fillStyle = '#27272a';
      ctx.fillRect(-36, 4 + gunOsc, 16, 8);
      ctx.fillRect(20, 4 - gunOsc, 16, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-38, 6 + gunOsc, 5, 4);
      ctx.fillRect(33, 6 - gunOsc, 5, 4);
    } else if (bossId === 'mech_titan') {
      // Mech Titan GM-X
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-26, -16, 52, 46);
      ctx.strokeRect(-26, -16, 52, 46);
      // Shoulder missile pods
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#f59e0b';
      ctx.fillRect(-38, -22, 14, 20);
      ctx.strokeRect(-38, -22, 14, 20);
      ctx.fillRect(24, -22, 14, 20);
      ctx.strokeRect(24, -22, 14, 20);
      // Glowing cyan chest core
      const pulse = 0.75 + Math.sin(gameTime * 7) * 0.25;
      ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 6, 4, 0, Math.PI * 2);
      ctx.fill();
      // Visor head
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-14, -28, 28, 12);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-10, -24, 20, 4);
    } else if (bossId === 'golden_scorpion') {
      // Golden Venom Emperor Scorpion
      const tailWag = Math.sin(gameTime * 5) * 6;
      // Curved stinger tail
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(18 + tailWag, -36, 4 + tailWag, -40);
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(4 + tailWag, -40, 6, 0, Math.PI * 2);
      ctx.fill();
      // Carapace
      ctx.fillStyle = '#854d0e';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Giant Pincers
      const snap = Math.sin(gameTime * 7) * 3;
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(-26, 20 + snap, 10, 0, Math.PI * 2);
      ctx.arc(26, 20 - snap, 10, 0, Math.PI * 2);
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-7, 14, 4, 4);
      ctx.fillRect(3, 14, 4, 4);
    } else if (bossId === 'cyber_dragon') {
      // Cyber Dragon Shenron
      const sway = Math.sin(gameTime * 4) * 5;
      // Wings / Dorsal fins
      ctx.fillStyle = '#4f46e5';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(-40, -24 + sway);
      ctx.lineTo(-32, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.lineTo(40, -24 - sway);
      ctx.lineTo(32, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Dragon Head & Horns
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(-18, -14);
      ctx.lineTo(18, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(-22, -34);
      ctx.moveTo(10, -14);
      ctx.lineTo(22, -34);
      ctx.stroke();
      // Glowing plasma eyes & maw
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-9, 2, 5, 4);
      ctx.fillRect(4, 2, 5, 4);
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.arc(0, 22, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Stage 5: Don Corleone
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-32, 34);
      ctx.lineTo(-20, -8);
      ctx.lineTo(20, -8);
      ctx.lineTo(32, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold tie & obsidian aura
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-4, -8, 8, 28);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-10, -24, 20, 16);
      ctx.fillStyle = '#000000';
      ctx.fillRect(-9, -19, 7, 4);
      ctx.fillRect(2, -19, 7, 4);
      // Fedora
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-20, -26, 40, 5);
      ctx.fillRect(-13, -38, 26, 12);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-13, -30, 26, 3);
    }

    ctx.restore();
  }

  function drawEnemy(ctx, e, gameTime, curStage = 1) {
    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + e.radius * 0.85, e.radius * 0.85, e.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hit squash & stretch
    const hitScale = (e.hitFlash > 0) ? 1.12 : 1.0;

    if (e.type === 'boss') {
      const pulse = (Math.sin((gameTime || 0) * 6) + 1) * 0.5;
      ctx.fillStyle = `rgba(168, 85, 247, ${0.18 + pulse * 0.22})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 14 + pulse * 8, 0, Math.PI * 2);
      ctx.fill();

      if (e.shieldHp > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (e.bossRole === 'healer') {
        // Wave 5 Mini Boss Cyber Medic
        ctx.save();
        ctx.translate(e.x, e.y + Math.sin(gameTime * 4) * 3);
        ctx.scale(hitScale, hitScale);
        ctx.fillStyle = '#064e3b';
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.fillRect(-4, -12, 8, 24);
        ctx.fillRect(-12, -4, 24, 8);
        ctx.restore();
      } else {
        const stageIds = ['chizuru', 'mech_titan', 'golden_scorpion', 'cyber_dragon', 'don_corleone'];
        const bossId = stageIds[(curStage - 1) % stageIds.length] || 'chizuru';
        drawBossGraphic(ctx, bossId, e.x, e.y, e.radius * hitScale, gameTime, false);
      }
    } else {
      const phase = (gameTime * 10) + (e.x * 0.1);
      const stepBob = Math.abs(Math.sin(phase)) * 2.5;
      const tilt = Math.sin(phase) * 0.08;
      ctx.save();
      ctx.translate(e.x, e.y - stepBob);
      ctx.rotate(tilt);
      ctx.scale(hitScale, hitScale);

      if (e.type === 'scorpion') {
        // Animated Sand Scorpion
        const tailSway = Math.sin(gameTime * 8 + e.y * 0.1) * 3;
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(6 + tailSway, -14, 0 + tailSway, -15);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(tailSway, -15, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9a3412';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 2, 9, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(-11, 5, 4, 5);
        ctx.fillRect(7, 5, 4, 5);
      } else if (e.type === 'mech_tank') {
        // Armored Desert Tank with animated treads
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.fillRect(-17, -14, 7, 28);
        ctx.strokeRect(-17, -14, 7, 28);
        ctx.fillRect(10, -14, 7, 28);
        ctx.strokeRect(10, -14, 7, 28);
        // Hull
        ctx.fillStyle = '#475569';
        ctx.fillRect(-11, -12, 22, 24);
        ctx.strokeRect(-11, -12, 22, 24);
        // Turret & Cannon barrel pointing down
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(0, -1, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-2.5, 4, 5, 14);
      } else if (e.type === 'gunner') {
        // Syndicate Rifleman
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-6, -2, 12, 4);
        // Rifle
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(5, 2, 4, 12);
      } else {
        // Desert Thug Marauder
        ctx.fillStyle = '#7f1d1d';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Bandana + Eyes
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-9, -6, 18, 5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-5, 1, 3, 3);
        ctx.fillRect(2, 1, 3, 3);
      }
      ctx.restore();
    }

    if (e.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp HP bar
    const barW = e.radius * 2.2;
    const hpPct = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(e.x - barW / 2, e.y - e.radius - 9, barW, 4);
    ctx.fillStyle = (e.type === 'boss') ? '#a855f7' : '#22c55e';
    ctx.fillRect(e.x - barW / 2, e.y - e.radius - 9, barW * hpPct, 4);
    ctx.restore();
  }

  function renderBossShowcaseDataURL(bossId, isLocked = false) {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawBossGraphic(ctx, bossId, 90, 96, 66, 0.5, isLocked);
    }
    return canvas.toDataURL('image/png');
  }

  global.OutpostSprites = {
    getTierPalette,
    renderGearDataURL,
    preloadBaseGears,
    getGearImage,
    drawDesertBackdrop,
    drawHeroAndBunker,
    drawBossGraphic,
    drawEnemy,
    renderBossShowcaseDataURL
  };
})(typeof window !== 'undefined' ? window : globalThis);
