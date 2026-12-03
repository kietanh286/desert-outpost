// ==========================================
// DESERT OUTPOST: 2D BATTLE ENGINE
// ==========================================
class DesertBattleEngine {
  constructor(canvas, runState, onWaveClear, onDefeat, onLevelUp) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = runState;
    this.meta = runState ? runState.meta : null;
    this.onWaveClear = onWaveClear;
    this.onDefeat = onDefeat;
    this.onLevelUp = onLevelUp;

    this.enemies = [];
    this.projectiles = [];
    this.laserBeams = [];
    this.bossBullets = [];
    this.molotovLobs = [];
    this.cryoGrenadeLobs = [];
    this.mortarShells = [];
    this.teslaBolts = [];
    this.placedMines = [];
    this.fireZones = [];
    this.acidZones = [];
    this.sawBlades = [];
    this.particles = [];
    this.vfxEffects = [];
    this.damageTexts = [];
    this.dronePulseTimer = 0;

    this.spawnTimer = 0;
    this.enemiesRemaining = 0;
    this.totalWaveEnemies = 0;
    this.enemiesSpawned = 0;

    this.sprites = {};
    this.loadSprites();

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  loadSprites() {
    this.sprites = {};
    this.heroRecoil = 0;
  }

  /**
   * Queues a short PixelFX burst/impact/melee effect on the battle canvas.
   * Respects a tight 65-instance cap so x3/x5 battle speeds stay 60 FPS smooth.
   */
  spawnVfx(fxId, x, y, opts = {}) {
    if (typeof PixelFX === 'undefined' || !PixelFX.effects || !PixelFX.effects[fxId]) return;
    this.vfxEffects = this.vfxEffects || [];
    if (this.vfxEffects.length >= 65) {
      this.vfxEffects.shift();
    }
    const meta = PixelFX.effects[fxId].meta || {};
    this.vfxEffects.push({
      fxId,
      cacheKey: opts.cacheKey || 'def',
      x,
      y,
      elapsed: 0,
      duration: opts.duration || meta.duration || 0.45,
      scale: opts.scale || 1,
      angle: opts.angle || 0,
      alpha: opts.alpha != null ? opts.alpha : 1,
      fxOpts: opts.fxOpts || {},
      numFrames: opts.numFrames || 8,
    });
  }

  getGearSpriteImg(type, tier = 1) {
    if (typeof OutpostSprites !== 'undefined' && typeof OutpostSprites.getGearImage === 'function') {
      return OutpostSprites.getGearImage(type, tier);
    }
    return null;
  }

  resize() {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: 380, height: 600 };
    const w = Math.round(rect.width) || 380;
    const h = Math.round(rect.height) || 600;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';

    if (this.ctx && this.ctx.setTransform) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // TRÁNH LỖI NHÂN ĐÔI GHOST HERO: Xóa sạch toàn bộ pixel vật lý trên Canvas
  clearCanvas() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }

  resetArenaEntities() {
    this.enemies = [];
    this.projectiles = [];
    this.laserBeams = [];
    this.bossBullets = [];
    this.molotovLobs = [];
    this.cryoGrenadeLobs = [];
    this.mortarShells = [];
    this.teslaBolts = [];
    this.placedMines = [];
    this.fireZones = [];
    this.acidZones = [];
    this.sawBlades = [];
    this.particles = [];
    this.vfxEffects = [];
    this.damageTexts = [];
    this.bossSpawnedThisWave = false;
    this.waveCleared = false;
  }

  startWave() {
    this.resize();
    this.resetArenaEntities();

    // FIX LỖI HIỂN THỊ MÁU BOSS: Luôn ẩn thanh máu Boss khi bắt đầu wave mới
    const raidBar = document.getElementById('boss-raid-bar');
    if (raidBar) raidBar.classList.add('hidden');

    this.totalWaveEnemies = 12 + this.state.wave * 4;
    this.enemiesRemaining = this.totalWaveEnemies;
    this.enemiesSpawned = 0;
    this.spawnInterval = Math.max(0.25, 1.1 - this.state.wave * 0.05);
    this.spawnTimer = 0.35;
    this.gameTime = 0;

    // YÊU CẦU 3: RÀO CHẮN CÓ GIÁP ẢO, CÓ THỂ BỊ VỠ & HỒI PHỤC THEO THỜI GIAN
    const barrierItems = (this.state && this.state.backpackItems) ? this.state.backpackItems.filter(i => i.type === 'barrier') : [];
    if (barrierItems.length > 0) {
      const sorted = [...barrierItems].sort((a, b) => (b.tier || 1) - (a.tier || 1));
      const maxTier = sorted[0].tier || 1;
      // Lượng giáp ảo theo cấp độ: Lv1: 80, Lv2: 130, Lv3: 190, Lv4: 260, Lv5: 350, Lv6: 460, Lv7: 600
      let totalShield = 80 + (maxTier - 1) * 50 + (maxTier >= 4 ? (maxTier - 3) * 30 : 0);
      for (let b = 1; b < sorted.length; b++) {
        totalShield += (60 + (sorted[b].tier - 1) * 35) * 0.5;
      }
      this.barrierMaxShield = Math.round(totalShield);
      this.barrierShield = this.barrierMaxShield;
      this.barrierBroken = false;
      this.barrierRechargeTimer = 0;
      // Thời gian hồi phục khi rào sập: Lv1: 25s -> Lv4: 16s -> Lv7: 8s
      this.barrierRechargeTime = Math.max(8, 25 - (maxTier - 1) * 2.8);
    } else {
      this.barrierMaxShield = 0;
      this.barrierShield = 0;
      this.barrierBroken = false;
    }

    // CRITICAL: Reset lastShotTime so weapons fire immediately when enemies appear in the new wave!
    if (this.state && this.state.backpackItems) {
      this.state.backpackItems.forEach(w => {
        w.lastShotTime = -999;
      });
    }

    // Utility Card passive
    const cardCount = this.state.backpackItems.filter(i => i.type === 'card').length;
    if (cardCount > 0) {
      this.state.runCash += cardCount * 15;
    }
  }

  spawnEnemy() {
    // PHÂN CẤP BOSS & MINI BOSS:
    // Wave 5, 20, 35... (wave % 15 === 5): Mini Boss Dược Sĩ (Buff Máu & Tăng tốc)
    // Wave 10, 25, 40... (wave % 15 === 10): Mini Boss Ảo Ảnh (Buff Né Đòn)
    // Wave 15, 30, 45... (wave >= 15 && wave % 15 === 0): Siêu Trùm Cuối (Song Buff: Cả máu + né đòn, Giáp 50%, Khiên 50%)
    const wave = this.state.wave;
    const curStage = (this.meta && this.meta.selectedStage ? this.meta.selectedStage : 1);
    const stageConfig = BOSS_LIST.find(b => b.stage === curStage) || BOSS_LIST[0];
    const isFinalBossWave = (wave >= stageConfig.bossWave);
    const isMiniBossWave5 = (!isFinalBossWave && wave % 5 === 0);
    const isBossWave = isFinalBossWave || isMiniBossWave5;

    const isBoss = isBossWave && !this.bossSpawnedThisWave && (this.enemiesSpawned >= this.totalWaveEnemies - 1);
    const rand = Math.random();
    let type = 'thug';
    let hp = 220 * Math.pow(1.28, wave - 1);
    let speed = 38 + Math.min(35, wave * 2.2);
    let radius = 14;
    let color = '#ef4444';
    let icon = '🥷';

    let isFinalBoss = false;
    let isMiniBoss = false;
    let bossRole = null;
    let dodgeChance = 0;
    let armorReduction = 0;
    let buffAuraRadius = 0;
    let buffSpeedAura = 1.0;
    let buffHealAura = 0;
    let buffDodgeAura = 0;
    let canShoot = false;
    let shootCooldown = 0;
    let bulletSpeed = 0;
    let bulletDamage = 0;

    if (isBoss) {
      this.bossSpawnedThisWave = true;
      type = 'boss';
      let bossTitle = '';
      canShoot = true;
      shootCooldown = 3.0;
      bulletSpeed = 170;

      if (isMiniBossWave5) {
        // MINI BOSS WAVE 5: CYBER HEALER (Buff Hồi Máu cho quái nhỏ)
        isMiniBoss = true;
        bossRole = 'healer';
        // Cân bằng máu: Wave 5 quái thường ~590 HP -> Mini-boss ~4,800 HP
        hp = Math.round(220 * Math.pow(1.28, 4) * 8.0);
        speed = 18;
        radius = 32;
        color = '#10b981';
        icon = '🧬';
        dodgeChance = 0;
        armorReduction = 0.15;
        buffAuraRadius = 130;
        buffSpeedAura = 1.20;
        buffHealAura = 8; // Hồi +8 HP/giây (vừa sức với DPS tân thủ)
        bossTitle = typeof t === 'function' ? t('boss.title_healer_w5', `MINI BOSS HEALER (WAVE ${wave})`, { wave: wave }) : `MINI BOSS HEALER (WAVE ${wave})`;
      } else {
        // SIÊU TRÙM CUỐI WAVE 15+: ROBOT DESERT OUTPOST (SONG BUFF CẢ MÁU & NÉ ĐÒN)
        isFinalBoss = true;
        bossRole = 'final';
        hp = stageConfig.maxHp || (STAGE_BOSS_MAX_HP[curStage] || 70000);
        speed = 8;
        radius = 44;
        color = '#7e22ce';
        icon = '🤖';
        dodgeChance = 0.30; // 30% né đòn
        armorReduction = 0.50; // Giảm 50% non-crit dmg
        buffAuraRadius = 180;
        buffSpeedAura = 1.60; // +60% tốc độ chạy quái nhỏ
        buffHealAura = 80; // +80 HP/giây cho quái nhỏ
        buffDodgeAura = 0.20; // +20% né cho quái nhỏ
        const stageBossName = typeof t === 'function' ? t(`boss.${stageConfig.id}.name`, stageConfig.name) : stageConfig.name;
        bossTitle = `${stageBossName} (BOSS WAVE ${wave})`;
      }
      bulletDamage = isFinalBoss ? 20 : 12;

      // Kích hoạt Boss Raid Bar trên đỉnh màn hình
      const raidBar = document.getElementById('boss-raid-bar');
      if (raidBar) {
        raidBar.classList.remove('hidden');
        const nameEl = document.getElementById('boss-raid-name');
        const hpTextEl = document.getElementById('boss-raid-hp-text');
        const fillEl = document.getElementById('boss-raid-fill');
        const shieldEl = document.getElementById('boss-raid-shield-fill');
        if (nameEl) nameEl.textContent = bossTitle;
        if (hpTextEl) hpTextEl.textContent = '100%'; // Hiển thị dạng % theo yêu cầu
        if (fillEl) fillEl.style.width = '100%';
        if (shieldEl) shieldEl.style.width = '0%';
      }
    } else if (wave >= 4 && rand < (wave <= 5 ? 0.08 : 0.25)) {
      // Yêu cầu 4: Wave 1-3 HOÀN TOÀN KHÔNG có quái bắn xa (0%)! Wave 4-5 rất ít (<8%) và đạn sát thương bé
      type = 'gunner';
      hp = hp * 0.85;
      speed = speed * 0.72; // Đi chậm để căn nhắm
      radius = 13;
      color = '#38bdf8';
      icon = '🔫';
      canShoot = true;
      shootCooldown = 2.4;
      bulletSpeed = 165;
      bulletDamage = 10 + wave * 1.8;
    } else if (rand < 0.52) {
      // 2. BỌ CẠP SA MẠC: Chạy nhanh, cận chiến
      type = 'scorpion';
      hp = hp * 0.6;
      speed = speed * 1.5;
      radius = 11;
      color = '#f97316';
      icon = '🦂';
    } else if (rand < 0.78) {
      // 3. XE TĂNG BỌC THÉP: Máu trâu + bắn pháo hạng nặng tầm xa
      type = 'mech_tank';
      hp = hp * 2.8;
      speed = speed * 0.58;
      radius = 20;
      color = '#64748b';
      icon = '🦏';
      canShoot = true;
      shootCooldown = 3.6;
      bulletSpeed = 130;
      bulletDamage = 18 + wave * 2.5;
    } else {
      // 4. CÔN ĐỒ SA MẠC: Cận chiến
      type = 'thug';
      hp = hp * 1.0;
      speed = speed * 1.0;
      radius = 14;
      color = '#ef4444';
      icon = '🥷';
    }

    const enemy = {
      x: 35 + Math.random() * (this.width - 70),
      y: -radius - 8,
      radius: radius,
      hp: hp,
      maxHp: hp,
      speed: speed,
      baseSpeed: speed,
      type: type,
      color: color,
      icon: icon,
      hitFlash: 0,
      isBoss: isBoss,
      isFinalBoss: isFinalBoss,
      isMiniBoss: isMiniBoss,
      bossRole: bossRole,
      dodgeChance: dodgeChance,
      armorReduction: armorReduction,
      canShoot: canShoot,
      shootCooldown: shootCooldown,
      shootTimer: 0.8 + Math.random() * 1.5,
      bulletSpeed: bulletSpeed,
      bulletDamage: bulletDamage,
      buffAuraRadius: buffAuraRadius,
      buffSpeedAura: buffSpeedAura,
      buffHealAura: buffHealAura,
      buffDodgeAura: buffDodgeAura,
      hasShield: false,
      shieldHp: 0,
      maxShieldHp: 0,
      summonedPhase1: false,
      summonedPhase2: false,
      summonCooldown: 1.5 // Chuẩn bị 1.5s trước lần triệu hồi quái đầu tiên nếu vắng bóng lính
    };

    this.enemies.push(enemy);
    this.enemiesSpawned++;
  }

  // AUTO-TARGETING AI: Target nearest monster to the base line (highest Y) until dead
  fireWeapons(dt) {
    const now = this.gameTime || 0;
    // CRITICAL FIX: Only actual weapons (category === 'weapon' & rate > 0) can fire!
    // Non-weapons (belt, vest, shield, barrier, card) can NEVER shoot!
    const weapons = this.state.backpackItems.filter(i => {
      const cfg = GEAR_TYPES[i.type] || ADMIN_GEAR_CONFIG[i.type];
      return cfg && cfg.category === 'weapon' && cfg.rate > 0;
    });
    if (weapons.length === 0 || this.enemies.length === 0) return;

    // Nearest enemy to player baseline (highest y)
    const sortedEnemies = [...this.enemies].sort((a, b) => b.y - a.y);
    const nearestEnemy = sortedEnemies[0];
    if (!nearestEnemy || nearestEnemy.hp <= 0) return;

    weapons.forEach(w => {
      const gInfo = GEAR_TYPES[w.type] || ADMIN_GEAR_CONFIG[w.type];
      if (!gInfo || !gInfo.rate) return;
      if (w._overheatUntil && now < w._overheatUntil) return;

      const lvl = this.state.meta.weaponLevels[w.type] || 1;
      // Yêu cầu 5: Giảm 50% tốc độ bắn của người chơi (Tăng gấp đôi cooldown) để người chơi kiên nhẫn hoặc mở x3/x5
      let cooldown = Math.max(0.22, (gInfo.rate * 2.0) / (1 + (w.tier - 1) * 0.15 + (lvl - 1) * 0.08));
      if (w.type === 'firearm') {
        cooldown /= (this.state.perkMultipliers.firearmRate || 1);
        cooldown = Math.max(0.8, cooldown);
      } else if (w.type === 'gatling_vulcan') {
        cooldown /= (this.state.perkMultipliers.firearmRate || 1);
        cooldown = Math.max(0.24, cooldown);
      }

      let hasOverload = false;
      this.state.backpackItems.forEach(other => {
        const isAdj = typeof areItemsAdjacent === 'function'
          ? areItemsAdjacent(other, w)
          : (Math.abs(other.r - w.r) <= 1 && Math.abs(other.c - w.c) <= 1);
        if (isAdj && other.type === 'speed_loader') cooldown *= 0.75;
        if (isAdj && other.type === 'overload_core') {
          cooldown *= 0.714;
          hasOverload = true;
        }
      });

      if (now - w.lastShotTime >= cooldown) {
        w.lastShotTime = now;
        let chosenTarget = nearestEnemy;
        if (w.type === 'sniper_amr') {
          const priorityList = [...this.enemies].filter(e => e.hp > 0).sort((a, b) => {
            const aBoss = (a.isBoss || a.type === 'boss') ? 1 : 0;
            const bBoss = (b.isBoss || b.type === 'boss') ? 1 : 0;
            if (bBoss !== aBoss) return bBoss - aBoss;
            return (b.hp || 0) - (a.hp || 0);
          });
          if (priorityList[0]) chosenTarget = priorityList[0];
        }
        this.shootWeapon(w, chosenTarget);

        if (hasOverload) {
          w._overloadCount = (w._overloadCount || 0) + 1;
          if (w._overloadCount % 10 === 0 && chosenTarget) {
            const empDmg = (gInfo.baseDmg * 2.4) * Math.pow(1.45, (w.tier || 1) - 1);
            this.enemies.forEach(e => {
              if (e.hp > 0 && Math.hypot(e.x - chosenTarget.x, e.y - chosenTarget.y) <= 95) {
                this.damageEnemy(e, empDmg, true, 'overload_core');
                e.stunTimer = Math.max(e.stunTimer || 0, 0.7);
              }
            });
            this.teslaBolts = this.teslaBolts || [];
            this.teslaBolts.push({
              points: [{ x: this.width / 2, y: this.height - 53 }, { x: chosenTarget.x, y: chosenTarget.y }],
              life: 0.25, maxLife: 0.25, tier: 5, color: '#fb7185'
            });
            w._overheatUntil = now + 1.2;
          }
        }
      }
    });
  }

  shootWeapon(weapon, target) {
    if (!target || target.hp <= 0) return;
    const gInfo = GEAR_TYPES[weapon.type] || ADMIN_GEAR_CONFIG[weapon.type];
    if (!gInfo) return;
    const lvl = this.state.meta.weaponLevels[weapon.type] || 1;

    // Adjacent support buffs: belt, drone, scope + Axis Radar (radar_beacon)
    let beltBuff = 1;
    let extraCritRate = 0;
    let critDmgMult = 2.5;
    let radarAoeMult = 1;
    let radarExtraChain = 0;

    const ww = weapon.w || gInfo.w || 1;
    const wh = weapon.h || gInfo.h || 1;
    this.state.backpackItems.forEach(other => {
      const isAdj = typeof areItemsAdjacent === 'function'
        ? areItemsAdjacent(other, weapon)
        : (Math.abs(other.r - weapon.r) <= 1 && Math.abs(other.c - weapon.c) <= 1);
      if (isAdj) {
        if (other.type === 'belt') beltBuff += 0.12;
        if (other.type === 'drone') extraCritRate += 0.15;
        if (other.type === 'scope' && (weapon.type === 'firearm' || weapon.type === 'bow' || weapon.type === 'gatling_vulcan' || weapon.type === 'rail_crossbow' || weapon.type === 'sniper_amr')) {
          extraCritRate += 0.20;
          critDmgMult += 0.50;
        }
      }
      if (other.type === 'radar_beacon') {
        const rw = other.w || 1;
        const rh = other.h || 2;
        const aligned = (rw <= rh)
          ? !(other.c + rw <= weapon.c || weapon.c + ww <= other.c)
          : !(other.r + rh <= weapon.r || weapon.r + wh <= other.r);
        if (aligned) {
          radarAoeMult += 0.20;
          radarExtraChain += 1;
        }
      }
    });

    if (weapon.type === 'phantom_katana') extraCritRate += 0.25;
    if (weapon.type === 'rail_crossbow') extraCritRate += 0.15;

    let dmg = (gInfo.baseDmg * 1.85) * Math.pow(1.65, weapon.tier - 1) * (1 + (lvl - 1) * 0.25) * beltBuff;

    // Apply Roguelike Perk Multipliers
    if (weapon.type === 'laser' || weapon.type === 'orbital_laser') dmg *= this.state.perkMultipliers.laserDmg;
    if (weapon.type === 'dagger' || weapon.type === 'phantom_katana') dmg *= this.state.perkMultipliers.daggerDmg;
    if (weapon.type === 'molotov' || weapon.type === 'hellfire_launcher') dmg *= this.state.perkMultipliers.molotovDmg;
    if (weapon.type === 'firearm' || weapon.type === 'gatling_vulcan') dmg *= (this.state.perkMultipliers.firearmDmg || 1);

    // Critical Hit calculation
    let isCrit = false;
    const totalCritChance = (this.state.perkMultipliers.allCrit || 0) + extraCritRate;
    if (totalCritChance > 0 && Math.random() < totalCritChance) {
      dmg *= critDmgMult;
      isCrit = true;
    }

    sfx.shoot(weapon.type);
    this.lastShotVisualTime = this.gameTime || 0;
    this.heroRecoil = 1.0;

    // Hero Base Center Origin
    const heroX = this.width / 2;
    const heroY = this.height - 35;

    if (weapon.type === 'sniper_amr') {
      // SÚNG BẮN TỈA AMR: Xuyên né tránh + cộng sát thương % máu tối đa mục tiêu
      const bonusHpDmg = Math.min(dmg * 3.0, (target.maxHp || 100) * (0.04 + (weapon.tier || 1) * 0.012));
      const sniperTotal = dmg + bonusHpDmg;
      this.laserBeams.push({
        fromX: heroX,
        fromY: heroY - 18,
        toX: target.x,
        toY: target.y,
        life: 0.22,
        maxLife: 0.22,
        damage: sniperTotal,
        isCrit,
        tier: Math.max(4, weapon.tier || 1)
      });
      this.damageEnemy(target, sniperTotal, isCrit, 'sniper_amr', true);
      this.spawnVfx((weapon.tier || 1) >= 6 ? 'explosions/plasma-explosion' : 'impacts/crit-hit', target.x, target.y, {
        cacheKey: `sniper_${weapon.tier || 1}`,
        scale: (weapon.tier || 1) >= 7 ? 0.55 : 0.42,
        duration: 0.35
      });
      for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 90;
        this.particles.push({
          x: target.x, y: target.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          color: '#38bdf8', radius: 2.6, life: 0.25, maxLife: 0.25
        });
      }
      sfx.playTone(900, 'sawtooth', 0.1, 0.16);
      return;
    } else if (weapon.type === 'acid_sprayer') {
      // SÚNG PHÓNG ĐỘC AXIT: Tạo vũng axit ăn mòn giáp vĩnh viễn + khuếch đại sát thương
      const acidR = Math.round((70 + (weapon.tier || 1) * 9) * radarAoeMult);
      this.acidZones = this.acidZones || [];
      this.acidZones.push({
        x: target.x,
        y: target.y,
        radius: acidR,
        life: 4.5,
        maxLife: 4.5,
        damagePerSec: dmg * 0.65,
        tickTimer: 0,
        tier: weapon.tier || 1,
        sourceType: 'acid_sprayer'
      });
      this.damageEnemy(target, dmg * 0.85, isCrit, 'acid_sprayer');
      this.spawnVfx('nature/acid-splash', target.x, target.y, {
        cacheKey: `acid_${Math.min(10, weapon.tier || 1)}`,
        scale: 0.52,
        duration: 0.4
      });
      sfx.playTone(260, 'triangle', 0.1, 0.12);
      return;
    } else if (weapon.type === 'saw_turret') {
      // CƯA XÍCH TIỀN TUYẾN: Triển khai đĩa cưa xoay quét ngang đẩy lùi quái
      this.sawBlades = this.sawBlades || [];
      if (this.sawBlades.length < 4 + (weapon.tier || 1)) {
        const sawY = Math.max(120, Math.min(this.height * 0.55, target.y));
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.sawBlades.push({
          x: heroX,
          y: sawY,
          vx: dir * (195 + (weapon.tier || 1) * 18),
          vy: 0,
          radius: Math.round((22 + (weapon.tier || 1) * 2) * radarAoeMult),
          damage: dmg * 0.72,
          isCrit,
          tier: weapon.tier || 1,
          life: 3.6,
          spin: 0,
          hitTimers: new Map(),
          sourceType: 'saw_turret'
        });
      }
      sfx.playTone(210, 'sawtooth', 0.08, 0.1);
      return;
    } else if (weapon.type === 'flamethrower') {
      // SÚNG PHUN LỬA: Phun luồng lửa nón thiêu đốt quét qua kẻ địch
      const startX = heroX;
      const startY = heroY - 18;
      const dx = target.x - startX;
      const dy = target.y - startY;
      const angle = Math.atan2(dy, dx);

      for (let i = 0; i < 8; i++) {
        const spread = (Math.random() - 0.5) * 0.5;
        const speed = 200 + Math.random() * 140;
        this.particles.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle + spread) * speed,
          vy: Math.sin(angle + spread) * speed,
          color: Math.random() < 0.6 ? '#f97316' : (Math.random() < 0.5 ? '#ef4444' : '#fbbf24'),
          radius: 3 + Math.random() * 3,
          life: 0.35,
          maxLife: 0.35
        });
      }

      const maxDist = 250;
      this.enemies.forEach(e => {
        if (e.hp <= 0) return;
        const edx = e.x - startX;
        const edy = e.y - startY;
        const dist = Math.hypot(edx, edy);
        if (dist <= maxDist) {
          const eAngle = Math.atan2(edy, edx);
          if (Math.abs(eAngle - angle) < 0.42) {
            this.damageEnemy(e, dmg, isCrit, 'flamethrower');
            e.burnTimer = 2.0;
            e.burnDmg = dmg * 0.22;
            e.burnSource = 'flamethrower';
          }
        }
      });
      sfx.playTone(160, 'sawtooth', 0.08, 0.1);
      return;
    } else if (weapon.type === 'hellfire_launcher') {
      // HỎA NGỤC BÙNG NỔ (Molotov + Phun Lửa): Phóng tên lửa Napalm tạo vùng lửa diện rộng & thiêu đốt
      const startX = heroX;
      const startY = heroY - 18;
      const aoeRadius = Math.round(105 + (weapon.tier - 1) * 14);
      this.mortarShells = this.mortarShells || [];
      this.mortarShells.push({
        startX, startY, currentX: startX, currentY: startY,
        targetX: target.x, targetY: target.y,
        flightDuration: 0.65,
        elapsedTime: 0,
        arcHeight: 80,
        damage: dmg,
        isCrit,
        tier: weapon.tier || 1,
        aoeRadius,
        rotation: 0,
        isHellfire: true,
        sourceType: 'hellfire_launcher'
      });
      sfx.playTone(130, 'sawtooth', 0.14, 0.22);
      return;
    } else if (weapon.type === 'storm_coil') {
      // CUỘN BÃO TỐ (Tesla + Băng): Sét băng giá giật 5-10 mục tiêu, làm chậm & đóng băng
      const maxChains = Math.min(10, 4 + (weapon.tier || 1));
      const chained = [target];
      this.damageEnemy(target, dmg, isCrit, 'storm_coil');
      target.stunTimer = 0.45;
      target.freezeTimer = 1.6;
      target.freezeVulnerability = 1.4;

      let prev = target;
      for (let c = 1; c < maxChains; c++) {
        let closest = null;
        let closestDist = 155;
        this.enemies.forEach(e => {
          if (e.hp > 0 && !chained.includes(e)) {
            const d = Math.hypot(e.x - prev.x, e.y - prev.y);
            if (d < closestDist) {
              closestDist = d;
              closest = e;
            }
          }
        });
        if (closest) {
          chained.push(closest);
          const chainDmg = dmg * Math.pow(0.88, c);
          this.damageEnemy(closest, chainDmg, isCrit, 'storm_coil');
          closest.stunTimer = 0.45;
          closest.freezeTimer = 1.5;
          closest.freezeVulnerability = 1.4;
          prev = closest;
        } else {
          break;
        }
      }

      this.teslaBolts = this.teslaBolts || [];
      this.teslaBolts.push({
        points: [{ x: heroX, y: heroY - 18 }, ...chained.map(e => ({ x: e.x, y: e.y }))],
        life: 0.26,
        maxLife: 0.26,
        tier: weapon.tier || 1,
        color: '#22d3ee'
      });
      sfx.playTone(620, 'square', 0.11, 0.16);
      return;
    } else if (weapon.type === 'orbital_laser') {
      // VỆ TINH LASER (Laser + Drone): Giáng chùm tia hủy diệt từ quỹ đạo gây nổ AoE
      const strikeX = target.x;
      const strikeY = target.y;
      const aoeRadius = 90 + (weapon.tier - 1) * 10;
      this.laserBeams.push({
        fromX: strikeX,
        fromY: 0,
        toX: strikeX,
        toY: strikeY,
        life: 0.26,
        maxLife: 0.26,
        damage: dmg,
        isCrit,
        tier: Math.max(7, weapon.tier || 1),
        isOrbital: true
      });
      this.laserBeams.push({
        fromX: heroX,
        fromY: heroY - 18,
        toX: strikeX,
        toY: strikeY,
        life: 0.18,
        maxLife: 0.18,
        damage: dmg,
        isCrit,
        tier: weapon.tier || 1
      });
      this.enemies.forEach(e => {
        if (e.hp > 0 && Math.hypot(e.x - strikeX, e.y - strikeY) <= (aoeRadius + e.radius)) {
          this.damageEnemy(e, e === target ? dmg : dmg * 0.72, isCrit, 'orbital_laser');
        }
      });
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 110;
        this.particles.push({
          x: strikeX,
          y: strikeY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: i % 2 === 0 ? '#e879f9' : '#f0abfc',
          radius: 3.2,
          life: 0.3,
          maxLife: 0.3
        });
      }
      sfx.playTone(960, 'sawtooth', 0.16, 0.16);
      return;
    } else if (weapon.type === 'cryo_grenade') {
      // LỰU ĐẠN BĂNG: Nổ làm chậm & đóng băng kẻ địch, tăng +40% sát thương nhận vào
      const startX = heroX;
      const startY = heroY - 18;
      const aoeRadius = Math.round(40 + (weapon.tier - 1) * 8 + (lvl - 1) * 4);
      this.cryoGrenadeLobs = this.cryoGrenadeLobs || [];
      this.cryoGrenadeLobs.push({
        startX, startY, currentX: startX, currentY: startY,
        targetX: target.x, targetY: target.y,
        flightDuration: 0.7,
        elapsedTime: 0,
        arcHeight: 70,
        damage: dmg,
        isCrit,
        tier: weapon.tier || 1,
        aoeRadius,
        rotation: 0
      });
      return;
    } else if (weapon.type === 'tesla') {
      // THÁP SẤM SÉT TESLA: Sét giật chuỗi qua 4-8 quái vật, làm choáng 0.4s
      const maxChains = Math.min(8, 3 + (weapon.tier || 1));
      const chained = [target];
      this.damageEnemy(target, dmg, isCrit, 'tesla');
      target.stunTimer = 0.4;

      let prev = target;
      for (let c = 1; c < maxChains; c++) {
        let closest = null;
        let closestDist = 130;
        this.enemies.forEach(e => {
          if (e.hp > 0 && !chained.includes(e)) {
            const d = Math.hypot(e.x - prev.x, e.y - prev.y);
            if (d < closestDist) {
              closestDist = d;
              closest = e;
            }
          }
        });
        if (closest) {
          chained.push(closest);
          const chainDmg = dmg * Math.pow(0.85, c);
          this.damageEnemy(closest, chainDmg, isCrit, 'tesla');
          closest.stunTimer = 0.4;
          prev = closest;
        } else {
          break;
        }
      }

      this.teslaBolts = this.teslaBolts || [];
      this.teslaBolts.push({
        points: [{ x: heroX, y: heroY - 18 }, ...chained.map(e => ({ x: e.x, y: e.y }))],
        life: 0.22,
        maxLife: 0.22,
        tier: weapon.tier || 1
      });
      sfx.playTone(520, 'square', 0.1, 0.15);
      return;
    } else if (weapon.type === 'mortar') {
      // SÚNG CỐI HẠNG NẶNG: Nổ hủy diệt bán kính 70px
      const startX = heroX;
      const startY = heroY - 18;
      const aoeRadius = Math.round(65 + (weapon.tier - 1) * 10);
      this.mortarShells = this.mortarShells || [];
      this.mortarShells.push({
        startX, startY, currentX: startX, currentY: startY,
        targetX: target.x, targetY: target.y,
        flightDuration: 1.0,
        elapsedTime: 0,
        arcHeight: 110,
        damage: dmg,
        isCrit,
        tier: weapon.tier || 1,
        aoeRadius,
        rotation: 0
      });
      sfx.playTone(110, 'sawtooth', 0.15, 0.25);
      return;
    } else if (weapon.type === 'landmine') {
      // MÌN TỰ ĐỘNG: Cài bẫy dọc đường tiến của quái vật
      this.placedMines = this.placedMines || [];
      if (this.placedMines.length < 6) {
        this.placedMines.push({
          x: target.x + (Math.random() * 40 - 20),
          y: Math.min(this.height - 90, Math.max(100, target.y + 70)),
          damage: dmg,
          tier: weapon.tier || 1,
          radius: 26,
          life: 30
        });
        sfx.playTone(320, 'sine', 0.05, 0.06);
      }
      return;
    }

    if (weapon.type === 'laser') {
      // Pháo Laser: Shoots DIRECTLY from Hero to Target Enemy
      this.laserBeams.push({
        fromX: heroX,
        fromY: heroY - 18,
        toX: target.x,
        toY: target.y,
        life: 0.18,
        maxLife: 0.18,
        damage: dmg,
        isCrit: isCrit,
        tier: weapon.tier || 1
      });

      this.damageEnemy(target, dmg, isCrit, 'laser');
      this.spawnVfx((weapon.tier || 1) >= 5 ? 'explosions/plasma-explosion' : 'impacts/hit-spark', target.x, target.y, {
        cacheKey: `laser_${Math.min(10, weapon.tier || 1)}`,
        scale: (weapon.tier || 1) >= 5 ? 0.36 : 0.45,
        duration: 0.28
      });

      // Energy sparks on target
      for (let i = 0; i < 7; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 80;
        this.particles.push({
          x: target.x,
          y: target.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: '#38bdf8',
          radius: 2.5,
          life: 0.2,
          maxLife: 0.2
        });
      }
    } else if (weapon.type === 'molotov') {
      // YÊU CẦU: VŨ KHÍ BOOM LỬA (MOLOTOV)
      // Không bay như phi tiêu, mà quăng trái boom lửa bay chậm hình vòng cung, chạm đất nổ lan ra 1 vùng
      // Lv1 vùng nhỏ sát thương thấp, lv càng cao sát thương càng to, vùng càng rộng thêm
      const startX = heroX;
      const startY = heroY - 18;
      const targetX = target.x;
      const targetY = target.y;

      // Yêu cầu 4: Bán kính nổ lan (AoE Radius) MỞ RỘNG RÕ RỆT theo Tier, Level và Buff Roguelike
      const aoeMult = (this.state.perkMultipliers.molotovAoE || 1) * (this.state.perkMultipliers.molotovDmg ? Math.sqrt(this.state.perkMultipliers.molotovDmg) : 1);
      // Lv1: 36px (~đường kính 72px) -> Lv4: 96px (~192px) -> Lv7: 156px (~312px khổng lồ)
      const aoeRadius = Math.round((36 + (weapon.tier - 1) * 20 + (lvl - 1) * 8) * aoeMult);

      this.molotovLobs.push({
        startX: startX,
        startY: startY,
        currentX: startX,
        currentY: startY,
        targetX: targetX,
        targetY: targetY,
        flightDuration: 0.75, // Bay chậm hình cầu vồng (0.75 giây)
        elapsedTime: 0,
        arcHeight: 75, // Bổng lên cao tạo góc quăng đẹp mắt
        damage: dmg,
        isCrit: isCrit,
        tier: weapon.tier || 1,
        lvl: lvl,
        aoeRadius: aoeRadius,
        rotation: 0
      });
    } else {
      // Other weapons (dagger, firearm, bow, rail_crossbow, gatling_vulcan, phantom_katana)
      const startX = heroX;
      const startY = heroY - 18;
      const dx = target.x - startX;
      const dy = target.y - startY;
      const dist = Math.hypot(dx, dy) || 1;
      let speed = 720;
      if (weapon.type === 'firearm' || weapon.type === 'gatling_vulcan') speed = 1040;
      else if (weapon.type === 'bow') speed = 1050;
      else if (weapon.type === 'rail_crossbow') speed = 1320;
      else if (weapon.type === 'phantom_katana') speed = 820;

      const vx = (dx / dist) * speed;
      const vy = (dy / dist) * speed;

      const wTier = weapon.tier || 1;
      const isDragonBow = weapon.type === 'bow' && wTier >= 7;
      const pushProj = (px, py, pvx, pvy, pDmg, pPierce = 0, pBounces = 0) => {
        this.projectiles.push({
          type: weapon.type,
          sourceType: weapon.type,
          x: px,
          y: py,
          vx: pvx,
          vy: pvy,
          damage: pDmg,
          color: gInfo.color,
          target: target,
          tier: wTier,
          isDragonArrow: isDragonBow,
          dragonAoe: isDragonBow ? (58 + (wTier - 7) * 14) : 0,
          age: 0,
          isCrit: isCrit,
          pierceLeft: pPierce,
          bouncesLeft: pBounces,
          hitSet: []
        });
      };

      if (weapon.type === 'glaive_launcher') {
        pushProj(startX, startY, vx, vy, dmg, 0, 3 + wTier + radarExtraChain);
      } else if (weapon.type === 'rail_crossbow') {
        pushProj(startX, startY, vx, vy, dmg, 4 + radarExtraChain, 0);
      } else if (weapon.type === 'bow') {
        // Nỏ Tiến Hóa: Lv.4-6 +1 xuyên thấu; Lv.7-10 Nỏ Rồng bắn Mũi Tên Rồng nổ Hỏa Long (+2 xuyên ở Lv.10 & bắn 2 mũi)
        const bowPierce = (isDragonBow ? 1 : (wTier >= 4 ? 1 : 0)) + radarExtraChain;
        if (wTier >= 10) {
          [-0.08, 0.08].forEach((ang, idx) => {
            const cosA = Math.cos(ang), sinA = Math.sin(ang);
            pushProj(startX + (idx === 0 ? -7 : 7), startY, vx * cosA - vy * sinA, vx * sinA + vy * cosA, dmg * 0.72, bowPierce + 1, 0);
          });
        } else {
          pushProj(startX, startY, vx, vy, dmg, bowPierce, 0);
        }
      } else if (weapon.type === 'gatling_vulcan') {
        [-0.08, 0.08].forEach((ang, idx) => {
          const cosA = Math.cos(ang), sinA = Math.sin(ang);
          pushProj(startX + (idx === 0 ? -6 : 6), startY, vx * cosA - vy * sinA, vx * sinA + vy * cosA, dmg, radarExtraChain, 0);
        });
      } else if (weapon.type === 'phantom_katana') {
        [-0.14, 0.14].forEach((ang, idx) => {
          const cosA = Math.cos(ang), sinA = Math.sin(ang);
          pushProj(startX + (idx === 0 ? -10 : 10), startY, vx * cosA - vy * sinA, vx * sinA + vy * cosA, dmg, 2 + radarExtraChain, 0);
        });
      } else {
        pushProj(startX, startY, vx, vy, dmg, radarExtraChain, 0);
      }

      // Firearm Multishot perk
      if ((weapon.type === 'firearm' || weapon.type === 'gatling_vulcan') && this.state.perkMultipliers.firearmMultishot > 0) {
        for (let m = 0; m < this.state.perkMultipliers.firearmMultishot; m++) {
          const spreadAngle = (m % 2 === 0 ? 1 : -1) * (0.12 * Math.ceil((m + 1) / 2));
          const cosA = Math.cos(spreadAngle);
          const sinA = Math.sin(spreadAngle);
          const svx = vx * cosA - vy * sinA;
          const svy = vx * sinA + vy * cosA;
          pushProj(startX + (m % 2 === 0 ? 8 : -8), startY, svx, svy, dmg, 0);
        }
      }
    }
  }

  damageEnemy(enemy, dmg, isCrit = false, sourceType = null, ignoreDodge = false) {
    if (!enemy || enemy.hp <= 0) return;

    // TỈ LỆ NÉ ĐÒN CỦA BOSS & QUÁI ĐƯỢC BUFF NÉ ĐÒN
    const effectiveDodge = ignoreDodge ? 0 : (enemy.dodgeChance || (enemy.isBuffedDodge ? 0.20 : 0));
    if (effectiveDodge > 0 && Math.random() < effectiveDodge) {
      this.damageTexts.push({
        x: enemy.x + (Math.random() * 20 - 10),
        y: enemy.y - 14,
        text: typeof t === 'function' ? t('combat.dodged', 'NÉ ĐÒN!') : 'NÉ ĐÒN!',
        isCrit: false,
        isDodge: true,
        life: 0.7,
        maxLife: 0.7
      });
      sfx.playTone(480, 'triangle', 0.05, 0.08);
      return;
    }

    let finalDmg = dmg;
    // Khuếch đại sát thương nếu kẻ địch đang bị ĐÓNG BĂNG hoặc ĂN MÒN AXIT
    if (enemy.freezeTimer > 0 && enemy.freezeVulnerability) {
      finalDmg *= enemy.freezeVulnerability;
    }
    if (enemy.acidVuln && enemy.acidVuln > 1) {
      finalDmg *= enemy.acidVuln;
    }
    // Giáp giảm sát thương trừ khi là đòn chí mạng (Crit)
    if (enemy.armorReduction > 0 && !isCrit) {
      finalDmg *= (1 - enemy.armorReduction);
    }

    // Hộ Thuẫn Lượng Tử hấp thụ trước
    let totalDealt = 0;
    if (enemy.shieldHp > 0) {
      const absorbed = Math.min(enemy.shieldHp, finalDmg);
      enemy.shieldHp -= absorbed;
      finalDmg -= absorbed;
      totalDealt += absorbed;
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: enemy.x + (Math.random() - 0.5) * 35,
          y: enemy.y + (Math.random() - 0.5) * 35,
          vx: (Math.random() - 0.5) * 120,
          vy: (Math.random() - 0.5) * 120,
          color: '#38bdf8',
          radius: 2.5,
          life: 0.25,
          maxLife: 0.25
        });
      }
    }

    const hpLost = Math.min(Math.max(0, enemy.hp), finalDmg);
    totalDealt += hpLost;
    enemy.hp -= finalDmg;
    // Cập nhật điểm Score theo sát thương gây ra và tiêu diệt
    if (this.state) {
      this.state.currentScore = (this.state.currentScore || 0) + Math.round(finalDmg * 2);
      if (sourceType && totalDealt > 0 && typeof this.state.recordGearDamage === 'function') {
        this.state.recordGearDamage(sourceType, totalDealt);
      }
    }
    enemy.hitFlash = 0.12;

    // YÊU CẦU 4: Nổi bật số Sát thương Chí Mạng (Crit) với màu Đỏ - Cam rực cháy
    this.damageTexts.push({
      x: enemy.x + (Math.random() * 20 - 10),
      y: enemy.y - 12,
      text: Math.round(finalDmg),
      isCrit: isCrit,
      life: isCrit ? 0.75 : 0.55,
      maxLife: isCrit ? 0.75 : 0.55
    });

    if (isCrit) {
      // Bung thêm các hạt lửa cam đỏ khi Crit
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 90;
        this.particles.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: '#ff4500',
          radius: 3,
          life: 0.3,
          maxLife: 0.3
        });
      }
    }

    sfx.hit();

    // CẬP NHẬT BOSS RAID BAR (HỖ TRỢ CẢ MINI BOSS & FINAL BOSS)
    if (enemy.isBoss || enemy.type === 'boss') {
      const raidBar = document.getElementById('boss-raid-bar');
      if (raidBar) {
        raidBar.classList.remove('hidden');
        const hpPct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
        const shieldPct = enemy.maxShieldHp ? Math.max(0, (enemy.shieldHp / enemy.maxShieldHp) * 100) : 0;
        const fillEl = document.getElementById('boss-raid-fill');
        const shieldEl = document.getElementById('boss-raid-shield-fill');
        const textEl = document.getElementById('boss-raid-hp-text');
        if (fillEl) fillEl.style.width = `${hpPct}%`;
        if (shieldEl) shieldEl.style.width = `${shieldPct}%`;
        if (textEl) {
          const displayPct = Math.ceil(hpPct);
          textEl.textContent = `${displayPct}%`; // Hiển thị máu trùm dạng % thay vì số
        }
      }

      // Pha 1: Triệu hồi Bọ Cạp ở 75% Máu
      if (enemy.hp <= enemy.maxHp * 0.75 && !enemy.summonedPhase1) {
        enemy.summonedPhase1 = true;
        this.spawnMinion('scorpion', enemy.x - 40, enemy.y + 15);
        this.spawnMinion('scorpion', enemy.x + 40, enemy.y + 15);
        sfx.explosion();
      }

      // Pha 2: Kích hoạt Hộ Thuẫn Lượng Tử ở 50% Máu (Cho Siêu Trùm Cuối)
      if (enemy.isFinalBoss && enemy.hp <= enemy.maxHp * 0.5 && !enemy.hasShield) {
        enemy.hasShield = true;
        enemy.shieldHp = Math.round(enemy.maxHp * 0.50);
        enemy.maxShieldHp = enemy.shieldHp;
        sfx.playTone(720, 'sawtooth', 0.35, 0.25);
      }

      // Pha 3: Triệu hồi Xe Tăng Thiết Giáp ở 35% Máu
      if (enemy.hp <= enemy.maxHp * 0.35 && !enemy.summonedPhase2) {
        enemy.summonedPhase2 = true;
        this.spawnMinion('mech_tank', enemy.x - 50, enemy.y + 20);
        this.spawnMinion('mech_tank', enemy.x + 50, enemy.y + 20);
        sfx.explosion();
      }
    }

    if (enemy.hp <= 0) {
      if (enemy.isBoss || enemy.type === 'boss') {
        const raidBar = document.getElementById('boss-raid-bar');
        if (raidBar) raidBar.classList.add('hidden');
      }
      this.killEnemy(enemy);
    }
  }

  spawnMinion(type, x, y, customSpeed = null) {
    const wave = this.state.wave || 1;
    const hp = 65 * Math.pow(1.26, wave - 1) * (type === 'mech_tank' ? 2.0 : 0.65);
    // Tốc độ quái triệu hồi được cân chỉnh vừa phải (22..34 px/s), di chuyển nhịp nhàng, không lao vun vút vào căn cứ
    const speed = customSpeed || (type === 'mech_tank' ? 22 : 32);
    const canShoot = (type === 'mech_tank');
    const enemy = {
      x: Math.max(30, Math.min(this.width - 30, x)),
      y: y,
      radius: type === 'mech_tank' ? 17 : 12,
      hp: hp,
      maxHp: hp,
      speed: speed,
      baseSpeed: speed,
      type: type,
      isSummoned: true,
      color: type === 'mech_tank' ? '#64748b' : (type === 'scorpion' ? '#f97316' : '#ef4444'),
      icon: type === 'mech_tank' ? '🦏' : (type === 'scorpion' ? '🦂' : '🥷'),
      hitFlash: 0,
      canShoot: canShoot,
      shootCooldown: 3.5,
      shootTimer: 1.5 + Math.random() * 1.5,
      bulletSpeed: 130,
      bulletDamage: 12 + wave * 1.5
    };
    this.enemies.push(enemy);
    this.enemiesRemaining = Math.max(0, (this.totalWaveEnemies - this.enemiesSpawned) + this.enemies.length);
  }

  killEnemy(enemy) {
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
      this.enemiesRemaining = Math.max(0, (this.totalWaveEnemies - this.enemiesSpawned) + this.enemies.length);
            this.state.currentScore += enemy.type === 'boss' ? 5000 : 800;
      // YÊU CẦU 3: Giết quái rơi tiền cố định đúng 1$/quái, boss rơi 5$
      const killCash = (enemy.type === 'boss') ? 5 : 1;
      if (this.state) {
        this.state.runCash += killCash;
      }
      this.damageTexts.push({
        x: enemy.x + (Math.random() * 16 - 8),
        y: enemy.y - 18,
        text: `+${killCash}$`,
        color: '#a7f3d0',
        life: 0.55,
        maxLife: 0.55
      });
      if (this.meta) {
        this.meta.monsterKills = (this.meta.monsterKills || 0) + 1;
        if (enemy.type === 'boss') {
          this.meta.bossKills = (this.meta.bossKills || 0) + 1;
        }
        if (typeof this.meta.trackDaily === 'function') {
          this.meta.trackDaily('kills', 1);
        }
        this.meta.save();
      }

      // THƯỞNG KIM CƯƠNG KHI TIÊU DIỆT BOSS THEO ĐỘ KHÓ MÀN CHƠI & ĐIỂM MỐC MÙA
      if (enemy.type === 'boss') {
        const curStageIdx = (this.meta && this.meta.selectedStage ? this.meta.selectedStage - 1 : 0);
        const curStage = BOSS_LIST[curStageIdx] || BOSS_LIST[0];
        const bossGems = curStage.diamondReward || 5;
        if (this.meta) {
          this.meta.gems += bossGems;
          this.meta.seasonPoints = (this.meta.seasonPoints || 0) + 150;
          this.meta.save();
        }
        if (this.onToast) {
          const bossDispName = typeof t === 'function' ? t(`boss.${curStage.id}.name`, curStage.name) : curStage.name;
          const bossMsg = typeof t === 'function'
            ? t('toast.boss_slain_reward', `Slain Boss ${bossDispName}! +${bossGems} Gems & +150 Season Pts!`, { name: bossDispName, gems: bossGems, pts: 150 })
            : `Slain Boss ${bossDispName}! +${bossGems} Gems & +150 Season Pts!`;
          this.onToast(bossMsg);
        }
      }

      // EXP DROPS & IN-WAVE LEVEL UP (Ảnh 3 & 4)
      let expGain = 20;
      if (enemy.type === 'scorpion') expGain = 15;
      else if (enemy.type === 'mech_tank') expGain = 35;
      else if (enemy.type === 'boss') expGain = 120;

      this.state.inWaveExp += expGain;
      if (this.state.inWaveExp >= this.state.expToNextLevel) {
        this.state.inWaveExp -= this.state.expToNextLevel;
        this.state.inWaveLevel++;
        this.state.expToNextLevel = Math.round(this.state.expToNextLevel * 1.35);
        if (this.onLevelUp) {
          this.onLevelUp();
        }
      }

      for (let i = 0; i < 9; i++) {
        this.particles.push({
          x: enemy.x,
          y: enemy.y,
          vx: (Math.random() - 0.5) * 180,
          vy: (Math.random() - 0.5) * 180,
          color: enemy.color,
          radius: 3,
          life: 0.35,
          maxLife: 0.35
        });
      }

      if (this.enemiesSpawned >= this.totalWaveEnemies && this.enemies.length === 0) {
        if (!this.waveCleared) {
          this.waveCleared = true;
          this.onWaveClear();
        }
      }
    }
  }

  update(rawDt) {
    if (this.state.isPaused || this.state.isGameOver) return;
    const speedMultiplier = this.state.speed === 1 ? 1 : (this.state.speed === 2 ? 3 : 5);
    const dt = rawDt * speedMultiplier;
    this.gameTime = (this.gameTime || 0) + dt;

    // Yêu cầu 3: Đếm ngược hồi phục Rào Chắn khi bị sập
    if (this.barrierBroken && this.barrierRechargeTimer > 0) {
      this.barrierRechargeTimer -= dt;
      if (this.barrierRechargeTimer <= 0) {
        this.barrierBroken = false;
        this.barrierShield = this.barrierMaxShield;
        this.damageTexts.push({
          x: this.width / 2,
          y: (this.height * 0.42) - 14,
          text: typeof t === 'function' ? t('combat.barrier_rebuilt', 'BARRIER REBUILT!') : 'BARRIER REBUILT!',
          color: '#38bdf8',
          life: 1.3,
          maxLife: 1.3
        });
        sfx.playTone(550, 'triangle', 0.08, 0.12);
      }
    }

    if (this.enemiesSpawned < this.totalWaveEnemies) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy();
        this.spawnTimer = this.spawnInterval;
      }
    }

    this.fireWeapons(dt);

    // Update laser beams
    for (let i = this.laserBeams.length - 1; i >= 0; i--) {
      const b = this.laserBeams[i];
      b.life -= dt;
      if (b.life <= 0) this.laserBeams.splice(i, 1);
    }

    // Barrier check & Multiplicative Compounding Slow (YÊU CẦU: Vị trí cao hơn h * 0.42, 2 cây rào giảm cộng dồn: 100 -> 80 -> 64)
    const barrierItems = this.state.backpackItems.filter(i => i.type === 'barrier');
    const hasBarrier = barrierItems.length > 0;
    const barrierY = this.height * 0.42;
    let barrierCompoundSlow = 1.0;
    if (hasBarrier) {
      // Yêu cầu 4: Áp dụng thanh lv cao hơn trước, thanh lv thấp hơn trừ thêm chỉ số tuần tự dựa trên chỉ số đã neft
      const sortedBarriers = [...barrierItems].sort((a, b) => (b.tier || 1) - (a.tier || 1));
      sortedBarriers.forEach((b) => {
        const bSlow = Math.min(0.85, 0.20 + ((b.tier || 1) - 1) * 0.10 + (this.state.perkMultipliers.barrierSlow || 0));
        barrierCompoundSlow *= (1.0 - bSlow);
      });
      barrierCompoundSlow = Math.max(0.05, barrierCompoundSlow);
    }

    // ARMOR PASSIVE: Vest/Shield hồi HP + Shield mỗi giây (kèm bonus từ buff kỹ năng)
    const armorItems = this.state.backpackItems.filter(i => {
      const cfg = GEAR_TYPES[i.type] || ADMIN_GEAR_CONFIG[i.type];
      return cfg && cfg.category === 'defense';
    });
    let regenHp = this.state.perkMultipliers.armorRegenHp || 0;
    let regenShield = this.state.perkMultipliers.shieldRegenBonus || 0;
    armorItems.forEach(ar => {
      const tier = ar.tier || 1;
      const lvl = (this.state.meta && this.state.meta.weaponLevels[ar.type]) || 1;
      const tierMult = 1 + (tier - 1) * 0.40;
      const lvlMult = 1 + (lvl - 1) * 0.10;
      const cfg = ADMIN_GEAR_CONFIG[ar.type];
      if (cfg) {
        if (cfg.regenShield) regenShield += cfg.regenShield * tierMult * lvlMult;
        if (cfg.regenHp) regenHp += cfg.regenHp * tierMult * lvlMult;
      }
    });

    if (regenHp > 0 && this.state.hp < this.state.maxHp) {
      this.state.hp = Math.min(this.state.maxHp, this.state.hp + regenHp * dt);
    }
    if (regenShield > 0 && this.state.shield < this.state.maxShield) {
      this.state.shield = Math.min(this.state.maxShield, this.state.shield + regenShield * dt);
    }

    // Hiển thị chỉ số hồi phục khiên & máu bay lên định kỳ mỗi 1.5s
    this._regenIndicatorTimer = (this._regenIndicatorTimer || 0) + dt;
    if (this._regenIndicatorTimer >= 1.5) {
      this._regenIndicatorTimer = 0;
      if (regenShield > 0 && this.state.shield < this.state.maxShield) {
        this.damageTexts.push({
          x: (this.width / 2) - 45,
          y: this.height - 48,
          text: `+${Math.round(regenShield * 1.5)} 🛡️`,
          color: '#38bdf8',
          life: 0.8,
          maxLife: 0.8
        });
      }
      if (regenHp > 0 && this.state.hp < this.state.maxHp) {
        this.damageTexts.push({
          x: (this.width / 2) + 45,
          y: this.height - 48,
          text: `+${Math.round(regenHp * 1.5)} ❤️`,
          color: '#22c55e',
          life: 0.8,
          maxLife: 0.8
        });
      }
    }

    // CARD PASSIVE: Thẻ ATM tự động rút tiền mỗi 1 giây (Lv1 +1$/s, Lv2 +2$/s, Lv3 +3$/s...)
    const cardItems = this.state.backpackItems.filter(i => i.type === 'card');
    if (cardItems.length > 0) {
      this._cardCashTimer = (this._cardCashTimer || 0) + dt;
      if (this._cardCashTimer >= 1.0) {
        this._cardCashTimer -= 1.0;
        let totalGain = 0;
        const metaCardLvl = (this.state.meta && this.state.meta.weaponLevels['card']) || 1;
        const cardMult = this.state.perkMultipliers.cardIncome || 1;
        cardItems.forEach(c => {
          const tier = c.tier || 1;
          // Thẻ ATM không cộng tiền mỗi giây nữa để chống lạm phát
          totalGain = 0;
        });
        if (false && totalGain > 0) {
          this.state.runCash += totalGain;
          this.damageTexts.push({
            x: (this.width / 2) + (Math.random() * 40 - 20),
            y: this.height - 40,
            text: `+${totalGain} $`,
            isCrit: false,
            isCashText: true,
            life: 0.65,
            maxLife: 0.65
          });
        }
      }
    }

    // SKILL BOSS & MINI BOSS: HÀO QUANG CUỒNG NỘ / HỒI MÁU / NÉ ĐÒN
    const activeBoss = this.enemies.find(e => e.type === 'boss' || e.isBoss);
    if (activeBoss && activeBoss.buffAuraRadius > 0) {
      for (const other of this.enemies) {
        if (other === activeBoss) continue;
        const d = Math.hypot(other.x - activeBoss.x, other.y - activeBoss.y);
        if (d <= activeBoss.buffAuraRadius) {
          other.isBuffedByBoss = true;
          other.speed = (other.baseSpeed || other.speed) * (activeBoss.buffSpeedAura || 1.3);
          if (activeBoss.buffHealAura > 0) {
            other.hp = Math.min(other.maxHp, other.hp + activeBoss.buffHealAura * dt);
          }
          if (activeBoss.buffDodgeAura > 0) {
            other.isBuffedDodge = true;
          }
        } else if (other.isBuffedByBoss) {
          other.isBuffedByBoss = false;
          other.isBuffedDodge = false;
          other.speed = other.baseSpeed || other.speed;
        }
      }
    }

    // KỸ NĂNG: NẾU BOSS KHÔNG CÓ QUÁI NHỎ ĐI KÈM -> TỰ ĐỘNG TRIỆU HỒI 5-10 QUÁI NHỎ / TRUNG BÌNH ĐỂ BUFF
    if (activeBoss) {
      const minions = this.enemies.filter(e => e !== activeBoss && !e.isBoss);
      if (minions.length === 0) {
        activeBoss.summonCooldown = (activeBoss.summonCooldown || 0) - dt;
        if (activeBoss.summonCooldown <= 0) {
          activeBoss.summonCooldown = 9.0; // Cooldown 9 giây trước đợt triệu hồi kế tiếp
          const countToSpawn = 5 + Math.floor(Math.random() * 6); // 5..10 quái ngẫu nhiên
          for (let k = 0; k < countToSpawn; k++) {
            const isMedium = Math.random() < 0.30; // 30% trung bình (mech_tank), 70% nhỏ (thug/scorpion)
            const mType = isMedium ? 'mech_tank' : (Math.random() < 0.5 ? 'scorpion' : 'thug');
            const spreadX = (k - (countToSpawn - 1) / 2) * 28 + (Math.random() * 10 - 5);
            const posX = Math.max(25, Math.min(this.width - 25, activeBoss.x + spreadX));
            // ĐẶT VỊ TRÍ TRIỆU HỒI Ở PHÍA TRÊN MÀN HÌNH / PHÍA SAU BOSS (để quái hành quân xuống từ từ, không spawn sát căn cứ)
            const posY = Math.max(10, Math.min(activeBoss.y - 120, 25 + (k % 3) * 18));
            this.spawnMinion(mType, posX, posY, isMedium ? 22 : 32);
          }
          this.damageTexts.push({
            x: activeBoss.x,
            y: activeBoss.y - 28,
            text: typeof t === 'function' ? t('combat.summon_minions', `SUMMONED ${countToSpawn} BEASTS!`, { n: countToSpawn }) : `SUMMONED ${countToSpawn} BEASTS!`,
            isCrit: false,
            isDodge: false,
            life: 1.2,
            maxLife: 1.2
          });
          sfx.explosion();
        }
      }

      // KỸ NĂNG: BOSS BẮN TIA NĂNG LƯỢNG VÀO CĂN CỨ (NHÂN VẬT HOÀN TOÀN CHỊU ĐƯỢC DAMAGE BẰNG KHIÊN & MÁU)
      activeBoss.shootTimer = (activeBoss.shootTimer || 7.0) - dt;
      if (activeBoss.shootTimer <= 0) {
        // Yêu cầu 5: Giảm 50% tốc độ bắn của quái/boss (Tăng thời gian giữa các loạt bắn)
        activeBoss.shootTimer = activeBoss.isFinalBoss ? 6.0 : 8.0;
        const heroX = this.width / 2;
        const heroY = this.height - 35;
        const bdx = heroX - activeBoss.x;
        const bdy = heroY - (activeBoss.y + activeBoss.radius);
        const bdist = Math.hypot(bdx, bdy) || 1;
        const bspd = 170;
        this.bossBullets.push({
          x: activeBoss.x,
          y: activeBoss.y + activeBoss.radius,
          vx: (bdx / bdist) * bspd,
          vy: (bdy / bdist) * bspd,
          radius: 6,
          damage: activeBoss.isFinalBoss ? 15 : 10,
          color: activeBoss.isFinalBoss ? '#a855f7' : (activeBoss.bossRole === 'healer' ? '#10b981' : '#06b6d4')
        });
        sfx.playTone(300, 'sawtooth', 0.1, 0.12);
      }
    }

    // KỸ NĂNG: QUÁI TẦM XA (GUNNER / MECH TANK) BẮN VÀO CĂN CỨ NHÂN VẬT
    for (const e of this.enemies) {
      if (e.canShoot && !e.isBoss && e.y >= 25 && e.y <= this.height - 75) {
        e.shootTimer = (e.shootTimer || 4.0) - dt;
        if (e.shootTimer <= 0) {
          // Yêu cầu 5: Giảm 50% tốc độ bắn của quái tầm xa (Cooldown bắn tăng gấp đôi)
          e.shootTimer = (e.shootCooldown || 5.0) + Math.random() * 1.2;
          const heroX = this.width / 2;
          const heroY = this.height - 35;
          const edx = (heroX + (Math.random() * 30 - 15)) - e.x;
          const edy = heroY - (e.y + e.radius);
          const edist = Math.hypot(edx, edy) || 1;
          const espd = e.bulletSpeed || 160;
          this.bossBullets.push({
            x: e.x,
            y: e.y + e.radius,
            vx: (edx / edist) * espd,
            vy: (edy / edist) * espd,
            radius: e.type === 'mech_tank' ? 6 : 4.5,
            damage: e.bulletDamage || 12,
            color: e.type === 'mech_tank' ? '#f59e0b' : '#38bdf8',
            shooterType: e.type,
            isEnemyBullet: true
          });
          sfx.playTone(420, 'square', 0.04, 0.06);
        }
      }
    }

    // Cập nhật Đạn của Boss & Quái tầm xa bắn xuống căn cứ
    for (let i = this.bossBullets.length - 1; i >= 0; i--) {
      const bb = this.bossBullets[i];
      bb.x += bb.vx * dt;
      bb.y += bb.vy * dt;

      // YÊU CẦU 3: RÀO CHẮN CHẶN ĐẠN BẰNG GIÁP ẢO -> TRỪ HẾT GIÁP THÌ SẬP (KHÔNG CHẶN ĐẠN NỮA, CHỈ LÀM CHẬM)
      if (hasBarrier && Math.abs(bb.y - barrierY) <= 18) {
        if (!this.barrierBroken && this.barrierShield > 0) {
          const bDmg = bb.damage || 8;
          this.barrierShield -= bDmg;
          this.bossBullets.splice(i, 1);
          sfx.hit();

          for (let k = 0; k < 5; k++) {
            this.particles.push({
              x: bb.x,
              y: bb.y,
              vx: (Math.random() - 0.5) * 90,
              vy: (Math.random() - 0.5) * 90,
              color: '#38bdf8',
              radius: 2.5,
              life: 0.25,
              maxLife: 0.25
            });
          }

          if (this.barrierShield <= 0) {
            this.barrierShield = 0;
            this.barrierBroken = true;
            this.barrierRechargeTimer = this.barrierRechargeTime || 15;
            sfx.explosion();
            this.damageTexts.push({
              x: this.width / 2,
              y: barrierY - 14,
              text: typeof t === 'function' ? t('combat.barrier_broken_popup', `BARRIER BROKEN! (${Math.round(this.barrierRechargeTime)}s)`, { s: Math.round(this.barrierRechargeTime) }) : `BARRIER BROKEN! (${Math.round(this.barrierRechargeTime)}s)`,
              color: '#ef4444',
              life: 1.6,
              maxLife: 1.6
            });
            for (let k = 0; k < 14; k++) {
              this.particles.push({
                x: bb.x + (Math.random() - 0.5) * 50,
                y: barrierY + (Math.random() - 0.5) * 12,
                vx: (Math.random() - 0.5) * 120,
                vy: (Math.random() - 0.5) * 120,
                color: k % 2 === 0 ? '#ea580c' : '#71717a',
                radius: 3,
                life: 0.45,
                maxLife: 0.45
              });
            }
          }
          continue;
        }
        // Nếu rào chắn đã vỡ (barrierBroken = true): Đạn bay xuyên qua bình thường!
      }

      // Đạn chạm căn cứ nhân vật -> Gây sát thương vào Khiên trước, hết khiên trừ vào Máu
      if (bb.y >= this.height - 35) {
        const bDmg = bb.damage || 12;
        let absorbed = 0;
        if (this.state.shield > 0) {
          absorbed = Math.min(this.state.shield, bDmg);
          this.state.shield -= absorbed;
          this.state.hp -= (bDmg - absorbed);
        } else {
          this.state.hp -= bDmg;
        }
        sfx.hit();
        this.damageTexts.push({
          x: bb.x + (Math.random() * 20 - 10),
          y: this.height - 45,
          text: `-${Math.round(bDmg)} ${absorbed > 0 ? '🛡️' : '❤️'}`,
          isCrit: false,
          color: absorbed > 0 ? '#38bdf8' : '#ef4444',
          life: 0.65,
          maxLife: 0.65
        });
        for (let k = 0; k < 5; k++) {
          this.particles.push({
            x: bb.x,
            y: this.height - 35,
            vx: (Math.random() - 0.5) * 80,
            vy: -Math.random() * 80,
            color: bb.color,
            radius: 2.5,
            life: 0.25,
            maxLife: 0.25
          });
        }
        this.bossBullets.splice(i, 1);
        if (this.state.hp <= 0) {
          this.state.hp = 0;
          this.state.isGameOver = true;
          this.state.isPaused = true;
          this.enemies = [];
          this.bossBullets = [];
          this.onDefeat(false);
          return;
        }
        continue;
      }

      if (bb.y < -20 || bb.x < -20 || bb.x > this.width + 20) {
        this.bossBullets.splice(i, 1);
      }
    }

    // TỰ ĐỘNG ĐỒNG BỘ BOSS RAID BAR: Khi không có Boss sống thì LUÔN ẨN thanh Boss ngay lập tức
    const raidBar = document.getElementById('boss-raid-bar');
    if (raidBar) {
      if (!activeBoss) {
        if (!raidBar.classList.contains('hidden')) raidBar.classList.add('hidden');
      } else {
        raidBar.classList.remove('hidden');
      }
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      let curSpeed = e.speed;

      // Xử lý hiệu ứng Choáng (Tesla) & Đóng Băng (Cryo Grenade)
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        curSpeed = 0;
      } else if (e.freezeTimer > 0) {
        e.freezeTimer -= dt;
        curSpeed *= 0.35; // Làm chậm 65% khi bị đông cứng
      }

      // Xử lý hiệu ứng Cháy DoT (Flamethrower / Hellfire)
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        this.damageEnemy(e, (e.burnDmg || 12) * dt, false, e.burnSource || 'flamethrower');
      }

      // ÁP DỤNG LÀM CHẬM CỘNG DỒN TỪ THANH CHẮN GAI (1 CÂY -> 80, 2 CÂY -> 64)
      if (hasBarrier && e.y >= barrierY && Math.abs(e.y - barrierY) <= 35) {
        curSpeed *= barrierCompoundSlow;
        if (this.state.perkMultipliers.barrierThornDmg > 0) {
          this.damageEnemy(e, this.state.perkMultipliers.barrierThornDmg * dt, false, 'barrier');
        }
      }

      e.y += curSpeed * dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // Base reached
      if (e.y >= this.height - 35) {
        // YÊU CẦU QUAN TRỌNG:
        // CHỈ DUY NHẤT BOSS CHÍNH (SIÊU TRÙM CUỐI) CHẠM VÀO MAIN -> LÚC ĐÓ MỚI THUA LUÔN!
        if (e.isFinalBoss) {
          this.state.hp = 0;
          this.state.isGameOver = true;
          this.state.isPaused = true;
          this.enemies = [];
          this.bossBullets = [];
          sfx.explosion();
          if (raidBar) raidBar.classList.add('hidden');
          this.onDefeat(true); // isBossBreach = true -> Thua luôn!
          return;
        }

        // CÁC QUÁI CÒN LẠI: Quái triệu hồi, quái thường hoặc mini-boss đều chỉ gây sát thương bình thường!
        // Nhân vật hoàn toàn chịu được sát thương bằng Khiên và Máu!
        let hitDmg = 10;
        if (e.isSummoned) {
          hitDmg = (e.type === 'mech_tank') ? 8 : 5; // Quái triệu hồi chỉ gây 5 - 8 damage nhẹ
        } else if (e.isMiniBoss) {
          hitDmg = 30; // Mini-boss chỉ gây 30 damage (nhân vật có 100 máu + 100 khiên vẫn chịu tốt)
        } else if (e.type === 'mech_tank') {
          hitDmg = 16;
        } else {
          hitDmg = 10;
        }

        // Bulletproof Vest DMG Reflection
        const vestCount = this.state.backpackItems.filter(x => x.type === 'vest').length;
        if (vestCount > 0) {
          this.damageEnemy(e, hitDmg * vestCount * this.state.perkMultipliers.vestReflection, false, 'vest');
        }

        if (this.enemies.includes(e)) {
          if (this.state.shield > 0) {
            const absorbed = Math.min(this.state.shield, hitDmg);
            this.state.shield -= absorbed;
            const leftOver = hitDmg - absorbed;
            this.state.hp -= leftOver;
          } else {
            this.state.hp -= hitDmg;
          }

          sfx.explosion();
          const remIdx = this.enemies.indexOf(e);
          if (remIdx !== -1) this.enemies.splice(remIdx, 1);
          this.enemiesRemaining = Math.max(0, (this.totalWaveEnemies - this.enemiesSpawned) + this.enemies.length);
        }

        if (this.state.hp <= 0) {
          this.state.hp = 0;
          this.state.isGameOver = true;
          this.state.isPaused = true;
          this.enemies = [];
          this.bossBullets = [];
          this.onDefeat(false);
          return;
        }

        if (this.enemiesSpawned >= this.totalWaveEnemies && this.enemies.length === 0) {
          if (!this.waveCleared) {
            this.waveCleared = true;
            this.onWaveClear();
          }
        }
      }
    }

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age = (p.age || 0) + dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let removed = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (p.hitSet && p.hitSet.includes(e)) continue;
        if (Math.hypot(p.x - e.x, p.y - e.y) <= e.radius + (p.isDragonArrow ? 13 : 9)) {
          if (p.hitSet) p.hitSet.push(e);
          this.damageEnemy(e, p.damage, p.isCrit, p.sourceType || p.type);

          // Special tier-evolved combat effects powered by PixelFX
          if (p.isDragonArrow) {
            const aoer = p.dragonAoe || 62;
            for (const other of this.enemies) {
              if (other !== e && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= aoer + other.radius) {
                this.damageEnemy(other, p.damage * 0.48, false, 'bow');
                other.burnTimer = Math.max(other.burnTimer || 0, 1.4);
                other.burnDmg = Math.max(other.burnDmg || 0, p.damage * 0.16);
              }
            }
            this.spawnVfx('fire/fire-ring', e.x, e.y, {
              cacheKey: `dragon_bow_${p.tier || 7}`,
              scale: 0.42 + ((p.tier || 7) - 7) * 0.05,
              duration: 0.42
            });
            this.spawnVfx('impacts/crit-hit', e.x, e.y, { cacheKey: 'dragon_crit', scale: 0.36, duration: 0.25 });
          } else if (p.isCrit) {
            this.spawnVfx('impacts/crit-hit', e.x, e.y, { cacheKey: `crit_${p.tier || 1}`, scale: 0.34, duration: 0.24 });
          } else if ((p.type === 'dagger' || p.type === 'phantom_katana') && (p.tier || 1) >= 7) {
            this.spawnVfx((p.tier || 1) >= 9 ? 'melee/spin-slash' : 'melee/claw-swipe', e.x, e.y, {
              cacheKey: `melee_${p.tier || 7}`,
              scale: 0.46,
              duration: 0.28,
              angle: Math.atan2(p.vy, p.vx)
            });
          } else if (p.type === 'firearm' || p.type === 'gatling_vulcan') {
            this.spawnVfx('impacts/bullet-impact', e.x, e.y, { cacheKey: 'bullet', scale: 0.35, duration: 0.2 });
          } else if (p.type === 'bow' && (p.tier || 1) >= 4) {
            this.spawnVfx('impacts/hit-spark', e.x, e.y, { cacheKey: 'bow_spark', scale: 0.38, duration: 0.22 });
          }
          if ((p.bouncesLeft || 0) > 0) {
            p.bouncesLeft -= 1;
            p.damage *= 0.90;
            let bestNext = null;
            let bestDist = 210;
            for (const cand of this.enemies) {
              if (cand.hp <= 0 || (p.hitSet && p.hitSet.includes(cand))) continue;
              const d = Math.hypot(cand.x - p.x, cand.y - p.y);
              if (d < bestDist) { bestDist = d; bestNext = cand; }
            }
            if (bestNext) {
              const spd = Math.hypot(p.vx, p.vy) || 680;
              const bdx = bestNext.x - p.x;
              const bdy = bestNext.y - p.y;
              const bd = Math.hypot(bdx, bdy) || 1;
              p.vx = (bdx / bd) * spd;
              p.vy = (bdy / bd) * spd;
              break;
            } else {
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else if ((p.pierceLeft || 0) > 0) {
            p.pierceLeft -= 1;
            p.damage *= 0.88;
          } else {
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }

      if (!removed && (p.y < -20 || p.x < -20 || p.x > this.width + 20)) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update Drone pulse laser helper
    const droneGears = this.state.backpackItems.filter(i => i.type === 'drone');
    if (droneGears.length > 0 && this.enemies.length > 0) {
      this.dronePulseTimer = (this.dronePulseTimer || 0) + dt;
      if (this.dronePulseTimer >= 0.65) {
        this.dronePulseTimer = 0;
        const sorted = [...this.enemies].sort((a, b) => b.y - a.y);
        const dTarget = sorted[0];
        if (dTarget && dTarget.hp > 0) {
          const dTier = droneGears[0].tier || 1;
          const dDmg = 24 * Math.pow(1.5, dTier - 1);
          this.laserBeams.push({
            fromX: this.width / 2 + Math.cos(this.gameTime * 2.5) * 55,
            fromY: this.height - 75 + Math.sin(this.gameTime * 2.5) * 20,
            toX: dTarget.x,
            toY: dTarget.y,
            life: 0.12,
            maxLife: 0.12,
            damage: dDmg,
            isCrit: false,
            tier: dTier
          });
          this.damageEnemy(dTarget, dDmg, false, 'drone');
          sfx.playTone(680, 'sine', 0.05, 0.08);
        }
      }
    }

    // Update Placed Mines (Mìn Tự Động)
    if (this.placedMines) {
      for (let i = this.placedMines.length - 1; i >= 0; i--) {
        const mine = this.placedMines[i];
        let triggered = false;
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - mine.x, e.y - mine.y) <= (mine.radius + e.radius)) {
            triggered = true;
            break;
          }
        }
        if (triggered) {
          this.enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - mine.x, e.y - mine.y) <= 55) {
              this.damageEnemy(e, mine.damage, false, 'landmine');
            }
          });
          this.screenShake = 8;
          sfx.explosion();
          this.spawnVfx((mine.tier || 1) >= 7 ? 'explosions/big-explosion' : 'explosions/small-explosion', mine.x, mine.y, {
            cacheKey: `mine_${mine.tier || 1}`,
            scale: 0.34,
            duration: 0.42
          });
          for (let p = 0; p < 16; p++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 40 + Math.random() * 80;
            this.particles.push({
              x: mine.x,
              y: mine.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: p % 2 === 0 ? '#ef4444' : '#f59e0b',
              radius: 3 + Math.random() * 3,
              life: 0.3,
              maxLife: 0.3
            });
          }
          this.placedMines.splice(i, 1);
        }
      }
    }

    // Update Cryo Grenade Lobs (Lựu Đạn Băng)
    if (this.cryoGrenadeLobs) {
      for (let i = this.cryoGrenadeLobs.length - 1; i >= 0; i--) {
        const c = this.cryoGrenadeLobs[i];
        c.elapsedTime += dt;
        const progress = Math.min(1.0, c.elapsedTime / c.flightDuration);
        c.currentX = c.startX + (c.targetX - c.startX) * progress;
        c.currentY = c.startY + (c.targetY - c.startY) * progress - Math.sin(progress * Math.PI) * c.arcHeight;
        c.rotation += 8 * dt;

        if (progress >= 1.0) {
          this.enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - c.targetX, e.y - c.targetY) <= (c.aoeRadius + e.radius)) {
              this.damageEnemy(e, c.damage, c.isCrit, 'cryo_grenade');
              e.freezeTimer = 1.5;           // Đóng băng 1.5 giây
              e.freezeVulnerability = 1.4;  // +40% sát thương nhận vào
            }
          });
          sfx.playTone(720, 'sine', 0.1, 0.15);
          this.spawnVfx((c.tier || 1) >= 5 ? 'ice/ice-shatter' : 'ice/frost-nova', c.targetX, c.targetY, {
            cacheKey: `cryo_${c.tier || 1}`,
            scale: 0.45 + Math.min(0.25, (c.tier || 1) * 0.03),
            duration: 0.55
          });
          for (let p = 0; p < 18; p++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 30 + Math.random() * 90;
            this.particles.push({
              x: c.targetX,
              y: c.targetY,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: p % 2 === 0 ? '#06b6d4' : '#e0f2fe',
              radius: 3 + Math.random() * 3,
              life: 0.35,
              maxLife: 0.35
            });
          }
          this.cryoGrenadeLobs.splice(i, 1);
        }
      }
    }

    // Update Mortar Shells (Súng Cối Hạng Nặng)
    if (this.mortarShells) {
      for (let i = this.mortarShells.length - 1; i >= 0; i--) {
        const ms = this.mortarShells[i];
        ms.elapsedTime += dt;
        const progress = Math.min(1.0, ms.elapsedTime / ms.flightDuration);
        ms.currentX = ms.startX + (ms.targetX - ms.startX) * progress;
        ms.currentY = ms.startY + (ms.targetY - ms.startY) * progress - Math.sin(progress * Math.PI) * ms.arcHeight;
        ms.rotation += 5 * dt;

        if (progress >= 1.0) {
          const srcType = ms.sourceType || 'mortar';
          this.enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - ms.targetX, e.y - ms.targetY) <= (ms.aoeRadius + e.radius)) {
              this.damageEnemy(e, ms.damage, ms.isCrit, srcType);
              if (ms.isHellfire) {
                e.burnTimer = 2.8;
                e.burnDmg = ms.damage * 0.28;
                e.burnSource = 'hellfire_launcher';
              }
            }
          });
          if (ms.isHellfire) {
            this.fireZones.push({
              x: ms.targetX,
              y: ms.targetY,
              radius: ms.aoeRadius,
              life: 3.2,
              maxLife: 3.2,
              damagePerSec: ms.damage * 0.52,
              tickTimer: 0,
              tier: ms.tier,
              sourceType: 'hellfire_launcher'
            });
          }
          this.screenShake = 12;
          sfx.explosion();
          this.spawnVfx((ms.tier || 1) >= 5 ? 'explosions/big-explosion' : 'explosions/small-explosion', ms.targetX, ms.targetY, {
            cacheKey: `mortar_${ms.tier || 1}`,
            scale: 0.42 + Math.min(0.3, (ms.tier || 1) * 0.03),
            duration: 0.52
          });
          for (let p = 0; p < 24; p++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 40 + Math.random() * 120;
            this.particles.push({
              x: ms.targetX,
              y: ms.targetY,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: p % 3 === 0 ? '#ea580c' : (p % 2 === 0 ? '#facc15' : '#334155'),
              radius: 4 + Math.random() * 4,
              life: 0.45,
              maxLife: 0.45
            });
          }
          this.mortarShells.splice(i, 1);
        }
      }
    }

    // Update Tesla Lightning Bolts
    if (this.teslaBolts) {
      for (let i = this.teslaBolts.length - 1; i >= 0; i--) {
        this.teslaBolts[i].life -= dt;
        if (this.teslaBolts[i].life <= 0) this.teslaBolts.splice(i, 1);
      }
    }

    // Update Molotov Lobs (YÊU CẦU: Quăng boom bay chậm hình cầu vồng, va chạm vùng chỉ định nổ lan ra 1 vùng)
    for (let i = this.molotovLobs.length - 1; i >= 0; i--) {
      const m = this.molotovLobs[i];
      m.elapsedTime += dt;
      const progress = Math.min(1.0, m.elapsedTime / m.flightDuration);

      m.currentX = m.startX + (m.targetX - m.startX) * progress;
      const linearY = m.startY + (m.targetY - m.startY) * progress;
      m.currentY = linearY - m.arcHeight * Math.sin(progress * Math.PI);
      m.rotation += dt * 10;

      // Tia lửa khói khi chai bay trên không
      if (Math.random() < 0.6) {
        this.particles.push({
          x: m.currentX + (Math.random() - 0.5) * 6,
          y: m.currentY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 20,
          vy: -15 - Math.random() * 25,
          color: Math.random() < 0.5 ? '#f97316' : '#ef4444',
          radius: 2,
          life: 0.25,
          maxLife: 0.25
        });
      }

      if (progress >= 1.0) {
        sfx.explosion();
        this.spawnVfx((m.tier || 1) >= 5 ? 'fire/fire-ring' : 'explosions/small-explosion', m.targetX, m.targetY, {
          cacheKey: `molotov_${m.tier || 1}`,
          scale: Math.max(0.38, Math.min(0.95, (m.aoeRadius || 60) / 110)),
          duration: 0.5
        });
        // Sát thương nổ lan AoE: Bán kính nổ lớn dần theo Tier và Lv
        this.enemies.forEach(e => {
          const d = Math.hypot(e.x - m.targetX, e.y - m.targetY);
          if (d <= m.aoeRadius + e.radius) {
            this.damageEnemy(e, m.damage, m.isCrit, 'molotov');
          }
        });

        // Hiệu ứng bùng nổ lửa lan tỏa
        for (let p = 0; p < 18; p++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 30 + Math.random() * 90;
          this.particles.push({
            x: m.targetX,
            y: m.targetY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: p % 2 === 0 ? '#ff4500' : '#f59e0b',
            radius: 3 + Math.random() * 3,
            life: 0.35,
            maxLife: 0.35
          });
        }

        // Tạo vũng lửa thiêu đốt dưới đất (Fire Zone kéo dài 2.5 giây)
        this.fireZones.push({
          x: m.targetX,
          y: m.targetY,
          radius: m.aoeRadius,
          life: 2.5,
          maxLife: 2.5,
          damagePerSec: m.damage * 0.45,
          tickTimer: 0,
          tier: m.tier,
          sourceType: 'molotov'
        });

        this.molotovLobs.splice(i, 1);
      }
    }

    // Update Ground Fire Zones (Vũng lửa thiêu đốt quái đi qua)
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      fz.life -= dt;
      fz.tickTimer -= dt;

      if (fz.tickTimer <= 0) {
        fz.tickTimer = 0.28;
        const tickDmg = fz.damagePerSec * 0.28;
        this.enemies.forEach(e => {
          const d = Math.hypot(e.x - fz.x, e.y - fz.y);
          if (d <= fz.radius + e.radius) {
            this.damageEnemy(e, tickDmg, false, fz.sourceType || 'molotov');
          }
        });
      }

      if (Math.random() < 0.4) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * (fz.radius * 0.8);
        this.particles.push({
          x: fz.x + Math.cos(ang) * rad,
          y: fz.y + Math.sin(ang) * rad * 0.45,
          vx: (Math.random() - 0.5) * 15,
          vy: -20 - Math.random() * 30,
          color: '#f97316',
          radius: 2.2,
          life: 0.3,
          maxLife: 0.3
        });
      }

      if (fz.life <= 0) {
        this.fireZones.splice(i, 1);
      }
    }

    // Update Acid Pools (Súng Phóng Độc Axit)
    if (this.acidZones) {
      for (let i = this.acidZones.length - 1; i >= 0; i--) {
        const az = this.acidZones[i];
        az.life -= dt;
        az.tickTimer -= dt;
        if (az.tickTimer <= 0) {
          az.tickTimer = 0.35;
          const tickDmg = az.damagePerSec * 0.35;
          this.enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - az.x, e.y - az.y) <= (az.radius + e.radius)) {
              e.armorReduction = Math.max(0, (e.armorReduction || 0) - 0.12);
              e.acidVuln = 1.25;
              this.damageEnemy(e, tickDmg, false, az.sourceType || 'acid_sprayer');
            }
          });
        }
        if (az.life <= 0) this.acidZones.splice(i, 1);
      }
    }

    // Update Saw Blades (Cưa Xích Tiền Tuyến)
    if (this.sawBlades) {
      for (let i = this.sawBlades.length - 1; i >= 0; i--) {
        const sb = this.sawBlades[i];
        sb.life -= dt;
        sb.x += sb.vx * dt;
        sb.spin = (sb.spin || 0) + dt * 16;
        if (sb.x <= sb.radius + 10) {
          sb.x = sb.radius + 10;
          sb.vx = Math.abs(sb.vx);
        } else if (sb.x >= this.width - sb.radius - 10) {
          sb.x = this.width - sb.radius - 10;
          sb.vx = -Math.abs(sb.vx);
        }
        const nowSaw = this.gameTime || 0;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - sb.x, e.y - sb.y) <= (sb.radius + e.radius)) {
            const nextAllowed = sb.hitTimers.get(e) || 0;
            if (nowSaw >= nextAllowed) {
              sb.hitTimers.set(e, nowSaw + 0.25);
              this.damageEnemy(e, sb.damage, sb.isCrit, sb.sourceType || 'saw_turret');
              if (!e.isBoss && !e.isFinalBoss) {
                e.y = Math.max(20, e.y - 12);
              }
            }
          }
        }
        if (sb.life <= 0) this.sawBlades.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Active PixelFX VFX
    if (this.vfxEffects) {
      for (let i = this.vfxEffects.length - 1; i >= 0; i--) {
        const v = this.vfxEffects[i];
        v.elapsed += dt;
        if (v.elapsed >= v.duration) this.vfxEffects.splice(i, 1);
      }
    }

    // Damage texts
    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      const t = this.damageTexts[i];
      t.y -= 30 * dt;
      t.life -= dt;
      if (t.life <= 0) this.damageTexts.splice(i, 1);
    }
  }

  render() {
    this.clearCanvas();
    this.renderCanvas(this.ctx);
  }

  // 2D CANVAS PIPELINE (PIXEL ART WEAPONS, PROJECTILES, MONSTERS & EFFECTS)
  renderCanvas(ctx) {
    if (typeof OutpostSprites !== 'undefined' && typeof OutpostSprites.drawDesertBackdrop === 'function') {
      OutpostSprites.drawDesertBackdrop(ctx, this.width, this.height, this.gameTime || 0);
    } else {
      this.clearCanvas();
    }
    if (this.heroRecoil > 0) {
      this.heroRecoil = Math.max(0, this.heroRecoil - 0.08);
    }

    // Defense Barrier (Spike Barricade with Virtual Shield & Recharge Bar)
    const barrierItems = this.state.backpackItems.filter(i => i.type === 'barrier');
    if (barrierItems.length > 0) {
      const sortedBarriers = [...barrierItems].sort((a, b) => (b.tier || 1) - (a.tier || 1));
      const maxTier = sortedBarriers[0].tier || 1;
      const barY = this.height * 0.42;
      const barW = this.width - 24;
      const startX = 12;

      ctx.save();
      const isBroken = (this.barrierBroken === true);
      const pal = typeof OutpostSprites !== 'undefined' ? OutpostSprites.getTierPalette(maxTier) : { primary: '#f59e0b', dark: '#78350f' };
      const segW = 28;
      const segCount = Math.ceil(barW / segW);
      for (let s = 0; s < segCount; s++) {
        const segX = startX + s * segW;
        if (isBroken) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(segX + 2, barY - 2, segW - 8, 5);
        } else {
          ctx.fillStyle = '#334155';
          ctx.fillRect(segX, barY - 3, segW - 2, 7);
          ctx.fillStyle = pal.primary;
          ctx.fillRect(segX + 2, barY - 1, segW - 6, 3);
          ctx.beginPath();
          ctx.moveTo(segX + segW * 0.5 - 3, barY - 3);
          ctx.lineTo(segX + segW * 0.5, barY - 9);
          ctx.lineTo(segX + segW * 0.5 + 3, barY - 3);
          ctx.closePath();
          ctx.fill();
        }
      }

      const meterW = 130;
      const meterX = (this.width - meterW) / 2;
      const meterY = barY - 20;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(meterX, meterY, meterW, 6);

      if (!isBroken && this.barrierMaxShield > 0) {
        const shieldPct = Math.max(0, Math.min(1.0, this.barrierShield / this.barrierMaxShield));
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(meterX + 1, meterY + 1, (meterW - 2) * shieldPct, 4);

        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'center';
        const armorLbl = typeof t === 'function'
          ? t('battle.barrier_armor', `[BARRIER] ${Math.ceil(this.barrierShield)}/${this.barrierMaxShield}`, { cur: Math.ceil(this.barrierShield), max: this.barrierMaxShield })
          : `[BARRIER] ${Math.ceil(this.barrierShield)}/${this.barrierMaxShield}`;
        ctx.fillText(armorLbl, this.width / 2, meterY - 3);
      } else if (isBroken) {
        const rechargePct = Math.max(0, Math.min(1.0, (this.barrierRechargeTime - this.barrierRechargeTimer) / (this.barrierRechargeTime || 1)));
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(meterX + 1, meterY + 1, (meterW - 2) * rechargePct, 4);

        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'center';
        const secLeft = Math.ceil(this.barrierRechargeTimer);
        const brokenLbl = typeof t === 'function'
          ? t('battle.barrier_broken', `[BROKEN] Rebuilds in ${secLeft}s (Still slows)`, { sec: secLeft })
          : `[BROKEN] Rebuilds in ${secLeft}s (Still slows)`;
        ctx.fillText(brokenLbl, this.width / 2, meterY - 3);
      }
      ctx.restore();
    }

    // Ground Fire Zones
    if (this.fireZones) {
      this.fireZones.forEach(fz => {
        const fAlpha = Math.min(1.0, fz.life / fz.maxLife);
        ctx.save();
        ctx.globalAlpha = fAlpha;

        const radX = fz.radius;
        const radY = fz.radius * 0.65;
        const flicker = Math.sin((this.gameTime || 0) * 14 + fz.x) * 0.08;

        const fireGrad = ctx.createRadialGradient(fz.x, fz.y, radX * 0.15, fz.x, fz.y, radX);
        fireGrad.addColorStop(0, `rgba(254, 240, 138, ${0.55 + flicker})`);
        fireGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.42)');
        fireGrad.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.ellipse(fz.x, fz.y, radX, radY, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });
    }

    // Ground Acid Zones
    if (this.acidZones) {
      this.acidZones.forEach(az => {
        const aAlpha = Math.min(1.0, az.life / az.maxLife);
        ctx.save();
        ctx.globalAlpha = aAlpha;
        const radX = az.radius;
        const radY = az.radius * 0.62;
        const grad = ctx.createRadialGradient(az.x, az.y, radX * 0.15, az.x, az.y, radX);
        grad.addColorStop(0, 'rgba(190, 242, 100, 0.55)');
        grad.addColorStop(0.65, 'rgba(132, 204, 22, 0.35)');
        grad.addColorStop(1, 'rgba(77, 124, 15, 0.05)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(az.x, az.y, radX, radY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.6)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      });
    }

    // Patrolling Frontline Saw Blades
    if (this.sawBlades) {
      this.sawBlades.forEach(sb => {
        ctx.save();
        ctx.translate(sb.x, sb.y);
        ctx.rotate(sb.spin || 0);
        const spr = this.getGearSpriteImg('saw_turret', sb.tier || 1);
        if (spr && spr.complete && spr.naturalWidth > 0) {
          ctx.drawImage(spr, -sb.radius, -sb.radius, sb.radius * 2, sb.radius * 2);
        } else {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(0, 0, sb.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    // Animated Hero Commander & Steel Bunker
    const heroX = this.width / 2;
    const heroY = this.height - 35;
    if (typeof OutpostSprites !== 'undefined' && typeof OutpostSprites.drawHeroAndBunker === 'function') {
      OutpostSprites.drawHeroAndBunker(ctx, heroX, heroY, this.gameTime || 0, this.heroRecoil || 0);
    }

    // RENDER LASER BEAMS: MÀU SẮC & KÍCH THƯỚC THAY ĐỔI THEO TIER (YÊU CẦU 5)
    this.laserBeams.forEach(b => {
      const alpha = Math.max(0.1, b.life / b.maxLife);
      const bTier = b.tier || 1;
      ctx.save();
      ctx.lineCap = 'round';

      let outerRgb = '56, 189, 248';
      let midRgb = '14, 165, 233';
      let coreHex = '#ffffff';

      if (bTier >= 7) {
        outerRgb = '251, 191, 36';
        midRgb = '245, 158, 11';
        coreHex = '#fef08a';
      } else if (bTier >= 5) {
        outerRgb = '239, 68, 68';
        midRgb = '220, 38, 38';
        coreHex = '#fecaca';
      } else if (bTier >= 3) {
        outerRgb = '168, 85, 247';
        midRgb = '147, 51, 234';
        coreHex = '#f3e8ff';
      }

      const outerW = Math.min(32, 12 + (bTier - 1) * 2.8);
      const midW = Math.min(16, 5 + (bTier - 1) * 1.5);
      const coreW = Math.min(8, 2 + (bTier - 1) * 0.8);

      ctx.strokeStyle = `rgba(${outerRgb}, ${alpha * 0.45})`;
      ctx.lineWidth = outerW;
      ctx.beginPath();
      ctx.moveTo(b.fromX, b.fromY);
      ctx.lineTo(b.toX, b.toY);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${midRgb}, ${alpha * 0.9})`;
      ctx.lineWidth = midW;
      ctx.beginPath();
      ctx.moveTo(b.fromX, b.fromY);
      ctx.lineTo(b.toX, b.toY);
      ctx.stroke();

      ctx.strokeStyle = coreHex;
      ctx.lineWidth = coreW;
      ctx.beginPath();
      ctx.moveTo(b.fromX, b.fromY);
      ctx.lineTo(b.toX, b.toY);
      ctx.stroke();

      ctx.restore();
    });

    // Render Projectiles (Clean Tier-Colored Bolts, Spinning Daggers & Tracers)
    this.projectiles.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      const tier = p.tier || 1;
      const pal = typeof OutpostSprites !== 'undefined' ? OutpostSprites.getTierPalette(tier) : { primary: '#fbbf24', accent: '#ffffff', glow: '#f59e0b' };

      const hasPixelFx = typeof PixelFX !== 'undefined' && typeof PixelFX.drawEffectFrame === 'function';
      const aimAngle = Math.atan2(p.vy, p.vx);
      const loopProg = ((p.age || 0) * 2.2) % 1;

      if (p.type === 'bow') {
        const isDragon = !!(p.isDragonArrow || tier >= 7);
        if (hasPixelFx && PixelFX.drawEffectFrame(
          ctx,
          isDragon ? 'projectiles/dragon-arrow' : 'projectiles/arrow',
          `bow_t${tier}`,
          loopProg,
          0, 0,
          {
            angle: aimAngle,
            scale: isDragon ? (0.58 + Math.min(0.18, (tier - 7) * 0.05)) : (0.48 + Math.min(0.1, tier * 0.02)),
            fxOpts: (!isDragon && tier >= 4) ? { palette: ['#92400e', '#f59e0b', '#fef08a', '#ffffff'], wind: '#fbbf24' } : {}
          }
        )) {
          // Drawn via PixelFX
        } else {
          const angle = aimAngle + Math.PI / 2;
          ctx.rotate(angle);
          ctx.strokeStyle = isDragon ? '#facc15' : pal.accent;
          ctx.lineWidth = isDragon ? 3.2 : 2.5;
          ctx.beginPath();
          ctx.moveTo(0, 10);
          ctx.lineTo(0, -10);
          ctx.stroke();
          ctx.fillStyle = isDragon ? '#ef4444' : pal.primary;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(4, -7);
          ctx.lineTo(-4, -7);
          ctx.closePath();
          ctx.fill();
        }
      } else if (p.type === 'glaive_launcher') {
        if (tier >= 4 && hasPixelFx && PixelFX.drawEffectFrame(
          ctx, 'projectiles/energy-disc', `glaive_t${tier}`, loopProg, 0, 0,
          { angle: aimAngle, scale: 0.44 + Math.min(0.16, (tier - 4) * 0.025) }
        )) {
          // Drawn via PixelFX
        } else {
          const spr = this.getGearSpriteImg('glaive_launcher', tier);
          p.spinAngle = (p.spinAngle || 0) + 0.45;
          ctx.rotate(p.spinAngle);
          if (spr && spr.complete && spr.naturalWidth > 0) {
            ctx.drawImage(spr, -14, -14, 28, 28);
          } else {
            ctx.fillStyle = '#14b8a6';
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (p.type === 'dagger') {
        const spr = this.getGearSpriteImg('dagger', tier);
        p.spinAngle = (p.spinAngle || 0) + 0.38;
        ctx.rotate(p.spinAngle);
        if (spr && spr.complete && spr.naturalWidth > 0) {
          ctx.drawImage(spr, -13, -13, 26, 26);
        } else {
          ctx.fillStyle = pal.primary;
          ctx.fillRect(-3, -10, 6, 20);
        }
      } else if (p.type === 'rail_crossbow') {
        if (hasPixelFx && PixelFX.drawEffectFrame(
          ctx, 'projectiles/laser-bolt', `rail_t${tier}`, loopProg, 0, 0,
          { angle: aimAngle, scale: 0.46 + Math.min(0.14, tier * 0.02) }
        )) {
          // Drawn via PixelFX
        } else {
          const angle = aimAngle + Math.PI / 2;
          ctx.rotate(angle);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, 18);
          ctx.lineTo(0, -14);
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(5, -8);
          ctx.lineTo(-5, -8);
          ctx.closePath();
          ctx.fill();
        }
      } else if (p.type === 'phantom_katana') {
        const angle = aimAngle + Math.PI / 2;
        ctx.rotate(angle);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 4, 13, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 2, 11, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
      } else if (p.type === 'firearm' || p.type === 'gatling_vulcan') {
        const fxProj = (p.type === 'gatling_vulcan' && tier >= 7) ? 'projectiles/plasma-shot' : 'projectiles/bullet-tracer';
        if (tier >= 3 && hasPixelFx && PixelFX.drawEffectFrame(
          ctx, fxProj, `${p.type}_t${tier}`, loopProg, 0, 0,
          { angle: aimAngle, scale: (p.type === 'gatling_vulcan' && tier >= 7) ? 0.36 : 0.32 }
        )) {
          // Drawn via PixelFX
        } else {
          const angle = aimAngle + Math.PI / 2;
          ctx.rotate(angle);
          ctx.strokeStyle = p.type === 'gatling_vulcan' ? '#fbbf24' : pal.glow;
          ctx.lineWidth = (p.type === 'gatling_vulcan' ? 3 : 2) + Math.min(2, tier * 0.2);
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(0, 16);
          ctx.stroke();
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.ellipse(0, -3, 2.8, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = pal.primary;
        ctx.fillRect(-4, -4, 8, 8);
      }
      ctx.restore();
    });

    // Render Placed Landmines
    if (this.placedMines) {
      this.placedMines.forEach(mine => {
        ctx.save();
        const mSpr = this.getGearSpriteImg('landmine', mine.tier || 1);
        if (mSpr && mSpr.complete && mSpr.naturalWidth > 0) {
          ctx.drawImage(mSpr, mine.x - 12, mine.y - 12, 24, 24);
        } else {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(mine.x, mine.y, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    // Render Tesla Bolts
    if (this.teslaBolts) {
      this.teslaBolts.forEach(tb => {
        if (!tb.points || tb.points.length < 2) return;
        ctx.save();
        ctx.strokeStyle = tb.color || '#c084fc';
        ctx.lineWidth = tb.color ? 3.5 : 3;
        ctx.shadowColor = tb.color || '#a855f7';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(tb.points[0].x, tb.points[0].y);
        for (let p = 1; p < tb.points.length; p++) {
          const p1 = tb.points[p - 1];
          const p2 = tb.points[p];
          const midX = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * 20;
          const midY = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * 20;
          ctx.lineTo(midX, midY);
          ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
        ctx.restore();
      });
    }

    // Render Cryo Grenade Lobs
    if (this.cryoGrenadeLobs) {
      this.cryoGrenadeLobs.forEach(c => {
        ctx.save();
        ctx.translate(c.currentX, c.currentY);
        ctx.rotate(c.rotation);
        const cSpr = this.getGearSpriteImg('cryo_grenade', c.tier || 1);
        if (cSpr && cSpr.complete && cSpr.naturalWidth > 0) {
          ctx.drawImage(cSpr, -14, -14, 28, 28);
        } else {
          ctx.fillStyle = '#06b6d4';
          ctx.fillRect(-8, -8, 16, 16);
        }
        ctx.restore();
      });
    }

    // Render Mortar Shells
    if (this.mortarShells) {
      this.mortarShells.forEach(ms => {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(ms.currentX, ms.targetY, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(ms.currentX, ms.currentY);
        ctx.rotate(ms.rotation);
        const msSpr = this.getGearSpriteImg('mortar', ms.tier || 1);
        if (msSpr && msSpr.complete && msSpr.naturalWidth > 0) {
          ctx.drawImage(msSpr, -15, -15, 30, 30);
        } else {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-10, -10, 20, 20);
        }
        ctx.restore();
      });
    }

    // Render Orbiting Drones
    const activeDrones = this.state.backpackItems.filter(i => i.type === 'drone');
    if (activeDrones.length > 0) {
      activeDrones.forEach((dr, idx) => {
        const droneAngle = (this.gameTime || 0) * 2.5 + (idx * Math.PI);
        const drX = this.width / 2 + Math.cos(droneAngle) * 55;
        const drY = this.height - 75 + Math.sin(droneAngle) * 20;
        ctx.save();
        const drSpr = this.getGearSpriteImg('drone', dr.tier || 1);
        if (drSpr && drSpr.complete && drSpr.naturalWidth > 0) {
          ctx.drawImage(drSpr, drX - 16, drY - 16, 32, 32);
        } else {
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(drX - 10, drY - 10, 20, 20);
        }
        ctx.restore();
      });
    }

    // Molotov Arc Lobs
    if (this.molotovLobs) {
      this.molotovLobs.forEach(m => {
        ctx.save();
        ctx.translate(m.currentX, m.currentY);
        ctx.rotate(m.rotation);
        const mTier = m.tier || 1;
        const mSpr = this.getGearSpriteImg('molotov', mTier);
        if (mSpr && mSpr.complete && mSpr.naturalWidth > 0) {
          ctx.drawImage(mSpr, -14, -14, 28, 28);
        }
        ctx.restore();
      });
    }

    // Render Animated Enemies & Stage Bosses
    const curStage = (this.meta && this.meta.selectedStage ? this.meta.selectedStage : 1);
    this.enemies.forEach(e => {
      if (typeof OutpostSprites !== 'undefined' && typeof OutpostSprites.drawEnemy === 'function') {
        OutpostSprites.drawEnemy(ctx, e, this.gameTime || 0, curStage);
      }
    });

    // Render Enemy Projectiles
    if (this.bossBullets) {
      this.bossBullets.forEach(bb => {
        ctx.save();
        ctx.translate(bb.x, bb.y);
        ctx.fillStyle = bb.color || '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, bb.radius || 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, (bb.radius || 6) * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Particles
    this.particles.forEach(pt => {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius || 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Render Active PixelFX Bursts / Dragon Breath / Slash / Frost Nova
    if (this.vfxEffects && typeof PixelFX !== 'undefined' && typeof PixelFX.drawEffectFrame === 'function') {
      this.vfxEffects.forEach(v => {
        const prog = Math.max(0, Math.min(0.999, v.elapsed / (v.duration || 0.4)));
        PixelFX.drawEffectFrame(ctx, v.fxId, v.cacheKey, prog, v.x, v.y, {
          scale: v.scale,
          angle: v.angle,
          alpha: v.alpha,
          fxOpts: v.fxOpts,
          numFrames: v.numFrames
        });
      });
    }

    this.renderDamageTexts(ctx);
  }

  // FLOATING COMBAT DAMAGE TEXT RENDERER (HỖ TRỢ CRIT RỰC LỬA ĐỎ - CAM)
  renderDamageTexts(ctx) {
    if (!ctx) return;
    this.damageTexts.forEach(t => {
      ctx.save();
      if (t.isDodge) {
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.5;
        ctx.textAlign = 'center';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillText(t.text, t.x, t.y);
      } else if (t.isCashText) {
        ctx.font = '900 16px sans-serif';
        ctx.fillStyle = '#22c55e'; // Xanh lá tiền tệ
        ctx.strokeStyle = '#022c22';
        ctx.lineWidth = 2.5;
        ctx.textAlign = 'center';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillText(t.text, t.x, t.y);
      } else if (t.isCrit) {
        // Yêu cầu 3: Không dùng chữ CRIT to đùng, chỉ đổi màu vàng cam rực & gắn icon nhỏ ✦
        ctx.font = '900 15px sans-serif';
        ctx.fillStyle = '#f59e0b'; // Vàng cam rực rỡ
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.0;
        ctx.textAlign = 'center';
        ctx.strokeText('✦ ' + t.text, t.x, t.y);
        ctx.fillText('✦ ' + t.text, t.x, t.y);
      } else if (t.color) {
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = t.color;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.0;
        ctx.textAlign = 'center';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillText(t.text, t.x, t.y);
      } else {
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#f1f5f9'; // Trắng sáng dịu mắt
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.0;
        ctx.textAlign = 'center';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    });
  }
}

// ==========================================
// MAIN CONTROLLER & BACKPACK SYSTEM
// ==========================================
// ==========================================
// WEAPON PROGRESSION BILINGUAL METADATA
// ==========================================
