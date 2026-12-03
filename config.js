// ==========================================
// DESERT OUTPOST: GEAR, BOSSES & PERKS CONFIG
// ==========================================
// ==========================================
// ADMIN EQUIPMENT CONFIGURATION (BẢNG CẤU HÌNH TRANG BỊ)
// ==========================================
// Chỉnh sửa bảng này để thay đổi chỉ số tất cả trang bị trong game.
// - id: Mã định danh
// - name: Tên hiển thị  
// - w, h: Kích thước ô trong vali (width x height)
// - category: 'weapon' | 'support' | 'defense' | 'obstacle' | 'utility'
// - baseDmg: Sát thương cơ bản (tier 1, level 1)
// - rate: Thời gian hồi chiêu (giây) - số nhỏ = bắn nhanh
// - aoe: Bán kính nổ diện rộng (0 = không có AoE)
// - shieldBonus: Lượng khiên cộng thêm cho căn cứ
// - reflection: Hệ số phản sát thương (1.0 = 100%)
// - cashPerWave: Tiền thưởng mỗi wave (trang bị utility)
// - desc: Mô tả công dụng
// - sellPrice: Tiền thu về khi bán ở shop
// - rollWeight: Trọng số xác suất khi roll (cao = dễ ra hơn)
// - color: Màu UI accent
// HELPER: LẤY ĐÚNG ĐƯỜNG DẪN ASSET PIXEL + TIẾN HÓA THEO CẤP (Lv.1 -> Lv.10)
function getGearIconPath(type, tier = 1) {
  const t = Math.min(10, Math.max(1, parseInt(tier, 10) || 1));
  if (t >= 2 && typeof OutpostSprites !== 'undefined' && typeof OutpostSprites.renderGearDataURL === 'function') {
    const evolved = OutpostSprites.renderGearDataURL(type, t);
    if (evolved) return evolved;
  }
  return `assets/gears/${type}.png`;
}

/**
 * Returns the evolved display title for a gear item based on its merge tier (Lv.1..Lv.10).
 * For Lv.7+ Bow, evolves into "Nỏ Rồng" / "Dragon Crossbow" (fires Dragon Arrows!).
 */
function getGearEvolutionTitle(type, tier = 1, lang) {
  const t = Math.min(10, Math.max(1, parseInt(tier, 10) || 1));
  const activeLang = lang || (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : (typeof currentLang !== 'undefined' ? currentLang : 'vi'));
  const isEn = activeLang === 'en';
  const baseName = (typeof getGearName === 'function')
    ? getGearName(type)
    : ((GEAR_TYPES[type] && GEAR_TYPES[type].name) || type);

  if (t <= 1) return baseName;

  if (type === 'bow') {
    if (t >= 10) return isEn ? 'Dragon-King Arbalest' : 'Thần Nỏ Long Vương';
    if (t >= 9) return isEn ? 'Celestial Dragon Bow' : 'Thiên Long Nỏ';
    if (t >= 8) return isEn ? 'Void Dragon Crossbow' : 'Hắc Long Nỏ';
    if (t >= 7) return isEn ? 'Dragon Crossbow' : 'Nỏ Rồng';
    if (t >= 4) return isEn ? 'Blaze Crossbow' : 'Nỏ Lửa Tinh Anh';
  }
  if (t >= 7) {
    const dragonSpecials = {
      dagger:        { vi: 'Vuốt Hỏa Long', en: 'Dragonfang Claws' },
      firearm:       { vi: 'Hỏa Pháo Long Vương', en: 'Dragonfire Blaster' },
      gatling_vulcan:{ vi: 'Liên Thanh Hỏa Long', en: 'Wyrmfire Vulcan' },
      laser:         { vi: 'Tia Hủy Diệt Long Thần', en: 'Wyrmbeam Mega Laser' },
      sniper_amr:    { vi: 'Xạ Kích Thần Long', en: 'Dragonpiercer AMR' },
      molotov:       { vi: 'Bom Hơi Thở Rồng', en: 'Dragonbreath Flask' },
      tesla:         { vi: 'Tháp Lôi Long', en: 'Stormdragon Coil' },
      mortar:        { vi: 'Cối Hỏa Long', en: 'Wyrmshell Mortar' },
    };
    if (dragonSpecials[type]) {
      const sp = dragonSpecials[type][isEn ? 'en' : 'vi'];
      if (t >= 10) return (isEn ? 'Apex ' : 'Tối Thượng ') + sp;
      return sp;
    }
  }

  const prefixes = {
    2:  { vi: 'Gia Cố ', en: 'Reinforced ' },
    3:  { vi: 'Chiến Thuật ', en: 'Tactical ' },
    4:  { vi: 'Tiên Phong ', en: 'Vanguard ' },
    5:  { vi: 'Siêu Cấp ', en: 'Overclock ' },
    6:  { vi: 'Hỏa Ngục ', en: 'Hellfire ' },
    7:  { vi: 'Long Hồn ', en: 'Dragon-Forged ' },
    8:  { vi: 'Hư Không ', en: 'Void ' },
    9:  { vi: 'Thiên Giới ', en: 'Celestial ' },
    10: { vi: 'Thần Long ', en: 'Mythic ' },
  };
  const p = prefixes[t];
  return (p ? p[isEn ? 'en' : 'vi'] : '') + baseName;
}

const ADMIN_GEAR_CONFIG = {
  bow: {
    id: 'bow',
    name: 'Nỏ Tác Chiến',
    w: 2, h: 2,
    category: 'weapon',
    baseDmg: 45,
    rate: 0.65,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Bắn mũi tên nỏ xuyên giáp và gây bạo kích cực lớn.',
    sellPrice: 4,
    rollWeight: 9,
    color: '#10b981'
  },
  dagger: {
    id: 'dagger',
    name: 'Mafia Dagger',
    w: 1, h: 1,
    category: 'weapon',
    baseDmg: 12,
    rate: 0.3,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fast close-range attacks targeting the nearest enemy.',
    sellPrice: 2,
    rollWeight: 15,
    color: '#38bdf8'
  },
  laser: {
    id: 'laser',
    name: 'Heavy Mega Laser',
    w: 2, h: 2,
    category: 'weapon',
    baseDmg: 26,
    rate: 0.85,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fires massive Mega Laser beams sweeping through enemies.',
    sellPrice: 4,
    rollWeight: 8,
    color: '#38bdf8'
  },
  firearm: {
    id: 'firearm',
    name: 'Súng Lục / Tiểu Liên',
    w: 2, h: 1,
    category: 'weapon',
    baseDmg: 60,
    rate: 1.0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Nã từng phát đạn công phá uy lực cao.',
    sellPrice: 3,
    rollWeight: 12,
    color: '#f97316'
  },
  belt: {
    id: 'belt',
    name: 'Ammo Belt',
    w: 2, h: 1,
    category: 'support',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isSupport: true,
    desc: '+12% Damage to all adjacent guns.',
    sellPrice: 2,
    rollWeight: 10,
    color: '#ef4444'
  },
  vest: {
    id: 'vest',
    name: 'Kevlar Vest',
    w: 2, h: 2,
    category: 'defense',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 60,
    reflection: 0.35,
    regenShield: 3.5,
    regenHp: 2.0,
    cashPerWave: 0,
    isDefense: true,
    desc: '+60 Base Shield, +3.5 Shield/s, +2 HP/s regen, 35% damage reflect.',
    sellPrice: 4,
    rollWeight: 7,
    color: '#3b82f6'
  },
  shield: {
    id: 'shield',
    name: 'Riot Shield',
    w: 2, h: 3,
    category: 'defense',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 100,
    reflection: 0,
    regenShield: 7.0,
    regenHp: 0,
    cashPerWave: 0,
    isDefense: true,
    desc: '+100 Massive Base Shield, quantum recharge +7.0 Shield/s.',
    sellPrice: 5,
    rollWeight: 4,
    color: '#64748b'
  },
  barrier: {
    id: 'barrier',
    name: 'Spike Barrier',
    w: 4, h: 1,
    category: 'obstacle',
    baseDmg: 8,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isObstacle: true,
    desc: 'Deploys obstacles slowing and damaging desert enemies.',
    sellPrice: 3,
    rollWeight: 5,
    color: '#f59e0b'
  },
  molotov: {
    id: 'molotov',
    name: 'Classic Molotov',
    w: 1, h: 2,
    category: 'weapon',
    baseDmg: 20,
    rate: 1.5,
    aoe: 55,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Spills flame zones dealing burning damage over time.',
    sellPrice: 3,
    rollWeight: 8,
    color: '#dc2626'
  },
  card: {
    id: 'card',
    name: 'Thẻ ATM / Tín Dụng',
    w: 1, h: 1,
    category: 'utility',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 15,
    isUtility: true,
    desc: 'Tự động rút tiền thưởng thêm khi vượt qua mỗi đợt Wave quái vật.',
    sellPrice: 2,
    rollWeight: 10,
    color: '#a855f7'
  },
  flamethrower: {
    id: 'flamethrower',
    name: 'Flamethrower',
    w: 2, h: 2,
    category: 'weapon',
    baseDmg: 35,
    rate: 0.16,
    aoe: 45,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Shoots cone of continuous fire, stacking heavy burn DoT.',
    sellPrice: 5,
    rollWeight: 8,
    color: '#ea580c'
  },
  cryo_grenade: {
    id: 'cryo_grenade',
    name: 'Cryo Grenade',
    w: 1, h: 2,
    category: 'weapon',
    baseDmg: 28,
    rate: 1.8,
    aoe: 40,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Freezes enemies for 1.5s and amplifies damage taken by +40%.',
    sellPrice: 4,
    rollWeight: 9,
    color: '#06b6d4'
  },
  landmine: {
    id: 'landmine',
    name: 'Auto Landmine',
    w: 1, h: 1,
    category: 'defense',
    baseDmg: 180,
    rate: 2.5,
    aoe: 55,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isDefense: true,
    desc: 'Deploys proximity mines that detonate on contact.',
    sellPrice: 3,
    rollWeight: 10,
    color: '#ef4444'
  },
  drone: {
    id: 'drone',
    name: 'Assault Drone',
    w: 2, h: 1,
    category: 'support',
    baseDmg: 22,
    rate: 0.6,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isSupport: true,
    desc: 'Patrols around base providing sniper support & +15% Crit Rate.',
    sellPrice: 5,
    rollWeight: 8,
    color: '#3b82f6'
  },
  scope: {
    id: 'scope',
    name: 'Precision Scope',
    w: 1, h: 1,
    category: 'support',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isSupport: true,
    desc: '+30% Crit Damage and +20% Range to adjacent guns & bows.',
    sellPrice: 3,
    rollWeight: 9,
    color: '#8b5cf6'
  },
  tesla: {
    id: 'tesla',
    name: 'Tesla Tower',
    w: 2, h: 2,
    category: 'weapon',
    baseDmg: 48,
    rate: 1.3,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Discharges chained lightning across 4-8 enemies, stunning 0.4s.',
    sellPrice: 6,
    rollWeight: 7,
    color: '#a855f7'
  },
  mortar: {
    id: 'mortar',
    name: 'Siege Mortar',
    w: 3, h: 2,
    category: 'weapon',
    baseDmg: 110,
    rate: 2.8,
    aoe: 70,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Lobs explosive long-range artillery shells (70px AoE).',
    sellPrice: 7,
    rollWeight: 6,
    color: '#f59e0b'
  },
  speed_loader: {
    id: 'speed_loader',
    name: 'Quick Loader',
    w: 1, h: 2,
    category: 'support',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isSupport: true,
    desc: '-25% Cooldown (faster fire rate) for all adjacent weapons.',
    sellPrice: 4,
    rollWeight: 9,
    color: '#eab308'
  },
  glaive_launcher: {
    id: 'glaive_launcher',
    name: 'Ricochet Glaive',
    w: 1, h: 1,
    category: 'weapon',
    baseDmg: 24,
    rate: 0.72,
    aoe: 0,
    bounces: 4,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Hurls spinning glaive discs that bounce across 4-7 enemies.',
    sellPrice: 4,
    rollWeight: 10,
    color: '#14b8a6'
  },
  saw_turret: {
    id: 'saw_turret',
    name: 'Frontline Saw',
    w: 2, h: 1,
    category: 'weapon',
    baseDmg: 28,
    rate: 0.85,
    aoe: 65,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Deploys sweeping buzzsaws at the defense line that shred & knock back enemies.',
    sellPrice: 4,
    rollWeight: 9,
    color: '#f97316'
  },
  acid_sprayer: {
    id: 'acid_sprayer',
    name: 'Acid Sprayer',
    w: 1, h: 2,
    category: 'weapon',
    baseDmg: 19,
    rate: 0.92,
    aoe: 80,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Creates corrosive acid pools that dissolve enemy armor and amplify damage.',
    sellPrice: 5,
    rollWeight: 8,
    color: '#84cc16'
  },
  sniper_amr: {
    id: 'sniper_amr',
    name: 'Heavy AMR Sniper',
    w: 1, h: 3,
    category: 'weapon',
    baseDmg: 82,
    rate: 1.95,
    aoe: 0,
    ignoreDodge: true,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Prioritizes Bosses/highest-HP beasts, ignores dodge & deals bonus % max-HP damage.',
    sellPrice: 6,
    rollWeight: 7,
    color: '#38bdf8'
  },
  radar_beacon: {
    id: 'radar_beacon',
    name: 'Axis Radar',
    w: 1, h: 2,
    category: 'support',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isSupport: true,
    desc: 'Buffs entire Column (vertical 1x2) or Row (rotated 2x1): +20% AoE & +1 pierce/bounce.',
    sellPrice: 5,
    rollWeight: 8,
    color: '#06b6d4'
  },
  overload_core: {
    id: 'overload_core',
    name: 'Overload Core',
    w: 1, h: 1,
    category: 'support',
    baseDmg: 0,
    rate: 0,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    isSupport: true,
    desc: 'Adjacent weapons fire +40% faster; every 10th shot triggers an EMP AoE burst before brief vent.',
    sellPrice: 5,
    rollWeight: 7,
    color: '#f43f5e'
  }
};

// Evolved Mythic Weapons (crafted via suitcase cross-gear fusion, excluded from random roll pools)
const EVOLVED_GEAR_CONFIG = {
  hellfire_launcher: {
    id: 'hellfire_launcher',
    name: 'Hellfire Launcher',
    w: 2, h: 2,
    category: 'weapon',
    isEvolved: true,
    baseDmg: 38,
    rate: 1.85,
    aoe: 135,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fuses Molotov + Flamethrower. Launches napalm warheads leaving searing inferno zones.',
    sellPrice: 18,
    rollWeight: 0,
    color: '#f97316'
  },
  rail_crossbow: {
    id: 'rail_crossbow',
    name: 'Rail Crossbow',
    w: 2, h: 2,
    category: 'weapon',
    isEvolved: true,
    baseDmg: 56,
    rate: 1.55,
    aoe: 0,
    pierce: 4,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fuses Crossbow + Scope. Fires hyper-velocity armor-piercing bolts through up to 5 targets.',
    sellPrice: 18,
    rollWeight: 0,
    color: '#38bdf8'
  },
  storm_coil: {
    id: 'storm_coil',
    name: 'Storm Coil',
    w: 1, h: 2,
    category: 'weapon',
    isEvolved: true,
    baseDmg: 30,
    rate: 1.45,
    aoe: 100,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fuses Tesla + Cryo. Unleashes cryo-lightning arcs that chain and freeze enemies.',
    sellPrice: 16,
    rollWeight: 0,
    color: '#22d3ee'
  },
  gatling_vulcan: {
    id: 'gatling_vulcan',
    name: 'Gatling Vulcan',
    w: 1, h: 2,
    category: 'weapon',
    isEvolved: true,
    baseDmg: 17,
    rate: 0.24,
    aoe: 0,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fuses Gun + Quick Loader. Rotary cannon with extreme fire rate.',
    sellPrice: 16,
    rollWeight: 0,
    color: '#fbbf24'
  },
  orbital_laser: {
    id: 'orbital_laser',
    name: 'Orbital Laser',
    w: 2, h: 2,
    category: 'weapon',
    isEvolved: true,
    baseDmg: 46,
    rate: 0.95,
    aoe: 95,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fuses Laser + Drone. Calls sweeping orbital ion beams that scorch packs of foes.',
    sellPrice: 18,
    rollWeight: 0,
    color: '#e879f9'
  },
  phantom_katana: {
    id: 'phantom_katana',
    name: 'Phantom Katana',
    w: 1, h: 1,
    category: 'weapon',
    isEvolved: true,
    baseDmg: 28,
    rate: 0.58,
    aoe: 65,
    shieldBonus: 0,
    reflection: 0,
    cashPerWave: 0,
    desc: 'Fuses Dagger + Ammo Belt. Projects twin crescent blade waves with high crit rate.',
    sellPrice: 15,
    rollWeight: 0,
    color: '#a855f7'
  }
};

const FUSION_RECIPES = [
  { a: 'molotov', b: 'flamethrower', result: 'hellfire_launcher', minTier: 3 },
  { a: 'bow', b: 'scope', result: 'rail_crossbow', minTier: 3 },
  { a: 'tesla', b: 'cryo_grenade', result: 'storm_coil', minTier: 3 },
  { a: 'firearm', b: 'speed_loader', result: 'gatling_vulcan', minTier: 3 },
  { a: 'laser', b: 'drone', result: 'orbital_laser', minTier: 3 },
  { a: 'dagger', b: 'belt', result: 'phantom_katana', minTier: 3 }
];

function findFusionRecipe(typeA, tierA, typeB, tierB) {
  if (!typeA || !typeB || typeA === typeB) return null;
  for (const r of FUSION_RECIPES) {
    const matchPair = (r.a === typeA && r.b === typeB) || (r.b === typeA && r.a === typeB);
    if (matchPair && tierA >= r.minTier && tierB >= r.minTier) {
      return {
        ...r,
        resultTier: Math.max(tierA, tierB) + 1
      };
    }
  }
  return null;
}

// GEAR_TYPES được sinh ra từ ADMIN_GEAR_CONFIG + EVOLVED_GEAR_CONFIG (backwards compatible)
const GEAR_TYPES = {};
Object.keys(ADMIN_GEAR_CONFIG).forEach(key => {
  GEAR_TYPES[key] = { ...ADMIN_GEAR_CONFIG[key] };
});
Object.keys(EVOLVED_GEAR_CONFIG).forEach(key => {
  GEAR_TYPES[key] = { ...EVOLVED_GEAR_CONFIG[key] };
});

function updateGearTypesI18n() {
  if (typeof t !== 'function') return;
  Object.keys(GEAR_TYPES).forEach(key => {
    const cfg = ADMIN_GEAR_CONFIG[key] || EVOLVED_GEAR_CONFIG[key];
    const nameKey = 'gear.' + key + '.name';
    const descKey = 'gear.' + key + '.desc';
    const transName = t(nameKey);
    const transDesc = t(descKey);
    if (transName && transName !== nameKey) {
      if (cfg) cfg.name = transName;
      if (GEAR_TYPES[key]) GEAR_TYPES[key].name = transName;
    }
    if (transDesc && transDesc !== descKey) {
      if (cfg) cfg.desc = transDesc;
      if (GEAR_TYPES[key]) GEAR_TYPES[key].desc = transDesc;
    }
  });
}
// Initial sync
if (typeof t === 'function') updateGearTypesI18n();


const LAND_TILE_SHAPES = [
  { id: 'strip_h_1x2', name: 'Horizontal Strip 1x2', nameVi: 'Thanh Ngang 1x2', w: 2, h: 1 },
  { id: 'strip_v_2x1', name: 'Vertical Strip 2x1', nameVi: 'Thanh Dọc 2x1', w: 1, h: 2 },
  { id: 'strip_h_1x3', name: 'Horizontal Strip 1x3', nameVi: 'Thanh Ngang 1x3', w: 3, h: 1 },
  { id: 'strip_v_3x1', name: 'Vertical Strip 3x1', nameVi: 'Thanh Dọc 3x1', w: 1, h: 3 },
  { id: 'square_2x2',  name: 'Square 2x2', nameVi: 'Khối Vuông 2x2', w: 2, h: 2 },
  { id: 'strip_v_4x1', name: 'Vertical Strip 4x1', nameVi: 'Thanh Dọc 4x1', w: 1, h: 4 },
  { id: 'strip_h_1x4', name: 'Horizontal Strip 1x4', nameVi: 'Thanh Ngang 1x4', w: 4, h: 1 }
];

function getLandTileName(shape) {
  if (!shape) return typeof t === 'function' ? t('gear.land.name', 'Expansion Tile') : 'Expansion Tile';
  const isVi = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : (typeof currentLang !== 'undefined' ? currentLang : 'en')) === 'vi';
  const list = (typeof LAND_TILE_SHAPES !== 'undefined' && Array.isArray(LAND_TILE_SHAPES)) ? LAND_TILE_SHAPES : [];
  const found = list.find(s => s.id === shape.id || s.name === shape.name || s.nameVi === shape.name || (s.w === shape.w && s.h === shape.h));
  if (found) {
    return isVi
      ? (typeof t === 'function' ? t('land.' + found.id, found.nameVi) : found.nameVi)
      : (typeof t === 'function' ? t('land.' + found.id, found.name) : found.name);
  }
  return isVi ? 'Mảnh Đất' : 'Expansion Tile';
}

// ==========================================
// PIXEL-ART ASSETS (HUGGING FACE DATASET & CRISP FALLBACK)
// ==========================================
function getGearSVG(type, tier = 1, isLand = false) {
  if (isLand) {
    return `
      <div class="pixel-gear-card-wrapper">
        <img src="assets/environment/desert_tile.png" alt="Expansion Tile" class="pixel-asset-img pixel-land-img">
      </div>
    `;
  }

  const clampedTier = Math.min(10, Math.max(1, tier || 1));
  const pngPath = getGearIconPath(type, clampedTier);
  const evoClass = clampedTier >= 7 ? 'evo-dragon' : clampedTier >= 4 ? 'evo-rare' : clampedTier >= 2 ? 'evo-uncommon' : '';

  return `
    <div class="pixel-gear-card-wrapper ${evoClass}" data-evo-tier="${clampedTier}">
      <img src="${pngPath}" alt="${type} Lv.${clampedTier}" class="gear-img-sprite pixel-asset-img" onerror="this.onerror=null;if(typeof OutpostSprites!=='undefined'){this.src=OutpostSprites.renderGearDataURL('${type}',${clampedTier});}">
    </div>
  `;
}


// 5 MÀN CHIẾN DỊCH MAFIA DESERT OUTPOST
// MAPPING MÁU TỐI ĐA CỦA TRÙM THEO MÀN (THEO YÊU CẦU CÂN BẰNG: Màn 1: 70k, Màn 2: 90k, Màn 3: 120k, Màn 4: 150k, Màn 5: 200k)
const STAGE_BOSS_MAX_HP = {
  1: 70000,
  2: 90000,
  3: 120000,
  4: 150000,
  5: 200000
};

// MAPPING MỞ KHÓA TRANG BỊ MỚI THEO CHIẾN CÔNG MỖI MÀN
const STAGE_GEAR_UNLOCKS = {
  1: [
    { id: 'bow', name: 'Tactical Crossbow', category: 'weapon', desc: 'Fires high-tech piercing bolts with massive critical hits.' },
    { id: 'barrier', name: 'Spike Barrier', category: 'obstacle', desc: 'Deploys road hazards that obstruct and slow down desert beasts.' },
    { id: 'glaive_launcher', name: 'Ricochet Glaive', category: 'weapon', desc: 'Hurls spinning glaive discs that bounce across multiple enemies.' }
  ],
  2: [
    { id: 'vest', name: 'Kevlar Vest', category: 'defense', desc: 'Boosts Base Shield, passive HP regeneration and reflects damage.' },
    { id: 'shield', name: 'Riot Shield', category: 'defense', desc: 'Provides heavy aegis barrier, stopping ranged enemy firepower.' },
    { id: 'card', name: 'Black Card', category: 'utility', desc: 'Generates steady bonus cash after clearing each wave.' },
    { id: 'saw_turret', name: 'Frontline Saw', category: 'weapon', desc: 'Sweeps spinning buzzsaws along the defense line, shredding and knocking enemies back.' }
  ],
  3: [
    { id: 'laser', name: 'Heavy Mega Laser', category: 'weapon', desc: 'Fires massive laser beams sweeping through enemy hordes.' },
    { id: 'belt', name: 'Ammo Belt', category: 'support', desc: '+12% Damage and firepower boost to all adjacent guns.' },
    { id: 'acid_sprayer', name: 'Acid Sprayer', category: 'weapon', desc: 'Corrodes enemy armor permanently in acid pools.' },
    { id: 'radar_beacon', name: 'Axis Radar', category: 'support', desc: 'Buffs entire column (1x2) or row (2x1): +20% AoE & +1 pierce/bounce.' }
  ],
  4: [
    { id: 'flamethrower', name: 'Flamethrower', category: 'weapon', desc: 'Spews continuous cone of flames burning area targets.' },
    { id: 'cryo_grenade', name: 'Cryo Grenade', category: 'weapon', desc: 'Freezes enemies and amplifies damage taken.' },
    { id: 'tesla', name: 'Tesla Tower', category: 'weapon', desc: 'Arcs lightning across multiple targets, inflicting stun.' },
    { id: 'mortar', name: 'Siege Mortar', category: 'weapon', desc: 'Long-range artillery bombardment shattering monster ranks.' },
    { id: 'sniper_amr', name: 'Heavy AMR Sniper', category: 'weapon', desc: 'Targets Bosses/highest-HP beasts, ignores dodge & deals % HP damage.' }
  ],
  5: [
    { id: 'landmine', name: 'Desert Mine', category: 'defense', desc: 'Plants destructive proximity mines when stepped on.' },
    { id: 'drone', name: 'Scout Drone', category: 'support', desc: 'Autonomous combat drone patrolling and covering the outpost.' },
    { id: 'scope', name: 'Laser Scope', category: 'support', desc: 'Massively boosts range and critical strike chance.' },
    { id: 'speed_loader', name: 'Twin Mag', category: 'support', desc: 'Accelerates reload speed and fire rate for adjacent guns.' },
    { id: 'overload_core', name: 'Overload Core', category: 'support', desc: 'Boosts adjacent fire rate +40% and triggers EMP blasts every 10th shot.' }
  ]
};

function getGearUnlockStage(typeId) {
  for (const st of Object.keys(STAGE_GEAR_UNLOCKS)) {
    const list = STAGE_GEAR_UNLOCKS[st] || [];
    if (list.some(g => g.id === typeId)) return parseInt(st, 10);
  }
  return 0;
}

const BOSS_LIST = [
  {
    id: 'chizuru',
    stage: 1,
    name: 'CAPO CHIZURU YAMAMOTO',
    areaName: 'DESERT OUTPOST',
    level: 15,
    totalWaves: 15,
    unlockWave: 5,
    bossWave: 15,
    maxHp: 75000,
    diamondReward: 10,
    trait: 'Fires scorching Mega Lasers & Summons armored scorpions to assault the outpost!',
    maxWave: 15,
    maxScore: '750.000'
  },
  {
    id: 'mech_titan',
    stage: 2,
    name: 'CHÚA TỂ CƠ GIỚI MECH GM-X',
    areaName: 'THÀNH PHỐ NGẦM MECH',
    level: 30,
    totalWaves: 20,
    unlockWave: 10,
    bossWave: 20,
    maxHp: 110000,
    diamondReward: 20,
    trait: 'Quantum deflection shield & Launches massive cluster missile barrages!',
    maxWave: 20,
    maxScore: '1.250.000'
  },
  {
    id: 'golden_scorpion',
    stage: 3,
    name: 'GOLDEN TOXIC EMPEROR SCORPION',
    areaName: 'GOLDEN VENOM OASIS',
    level: 50,
    totalWaves: 25,
    unlockWave: 15,
    bossWave: 25,
    maxHp: 160000,
    diamondReward: 35,
    trait: 'Spews paralyzing venom disabling barriers & Crushes outpost with steel pincers!',
    maxWave: 25,
    maxScore: '1.850.000'
  },
  {
    id: 'cyber_dragon',
    stage: 4,
    name: 'RỒNG MÁY CYBER SHENRON',
    areaName: 'ORBITAL DREADNOUGHT',
    level: 75,
    totalWaves: 30,
    unlockWave: 20,
    bossWave: 30,
    maxHp: 220000,
    diamondReward: 50,
    trait: 'Full-screen Plasma Breath & Phantom mirage evasion!',
    maxWave: 30,
    maxScore: '2.600.000'
  },
  {
    id: 'don_corleone',
    stage: 5,
    name: 'DON CORLEONE DESERT OUTPOST',
    areaName: 'SUPREME MAFIA HQ',
    level: 100,
    totalWaves: 35,
    unlockWave: 25,
    bossWave: 35,
    maxHp: 300000,
    diamondReward: 100,
    trait: 'Supreme Godfather: Summons Capo guards, Atomic airstrike & Obsidian shield!',
    maxWave: 35,
    maxScore: '3.800.000'
  }
];

const STAGES_LIST = BOSS_LIST;

const WEAPON_PROGRESSION = {
  bow: {
    stat1Label: 'Sát Thương Mũi Tên',
    stat2Label: 'Tốc Độ Giương Cung',
    milestones: {
      2: 'Mũi tên tích điện gây choáng nhẹ mục tiêu',
      3: 'Tăng +25% tỉ lệ Bạo Kích xuyên giáp',
      4: 'Bắn tỏa 3 mũi tên chùm cùng lúc',
      5: 'Nỏ Thần Cyber Shenron (Max DMG)'
    },
    getStats: (lvl) => {
      const dmg = Math.round(45 * (1 + (lvl - 1) * 0.35));
      const spd = Math.max(0.35, (0.65 - (lvl - 1) * 0.05)).toFixed(2);
      const nextDmg = Math.round(45 * (1 + lvl * 0.35));
      const nextSpd = Math.max(0.35, (0.65 - lvl * 0.05)).toFixed(2);
      return {
        val1: dmg,
        diff1: nextDmg - dmg,
        val2: `${spd}s`,
        diff2: `-${(parseFloat(spd) - parseFloat(nextSpd)).toFixed(2)}s`
      };
    }
  },
  laser: {
    stat1Label: 'Sát Thương Chùm Tia',
    stat2Label: 'Tần Suất Bắn',
    milestones: {
      2: 'Chùm tia siêu nhiệt xuyên giáp quái vật',
      3: 'Tụ năng lượng xung kích bạo kích +18%',
      4: 'Chùm Mega Laser kép quét 2 mục tiêu cùng lúc',
      5: 'Pháo đài hạt nhân diệt thế (Max DMG)'
    },
    getStats: (lvl) => {
      const dmg = Math.round(26 * (1 + (lvl - 1) * 0.35));
      const spd = Math.max(0.4, (0.85 - (lvl - 1) * 0.06)).toFixed(2);
      const nextDmg = Math.round(26 * (1 + lvl * 0.35));
      const nextSpd = Math.max(0.4, (0.85 - lvl * 0.06)).toFixed(2);
      return {
        val1: dmg,
        diff1: nextDmg - dmg,
        val2: `${spd}s`,
        diff2: `-${(parseFloat(spd) - parseFloat(nextSpd)).toFixed(2)}s`
      };
    }
  },
  firearm: {
    stat1Label: 'Sát Thương Đạn',
    stat2Label: 'Tốc Độ Xả Đạn',
    milestones: {
      2: 'Loạt bắn 3 viên (Burst Fire) dồn sát thương',
      3: 'Đạn xuyên thấu nhiều mục tiêu cùng hàng',
      4: 'Nòng đôi liên thanh (Twin Barrels +1 đạn)',
      5: 'Súng máy Vulcan hủy diệt chiến trường'
    },
    getStats: (lvl) => {
      const dmg = Math.round(48 * (1 + (lvl - 1) * 0.3));
      const spd = Math.max(0.4, (1.0 - (lvl - 1) * 0.08)).toFixed(2);
      const nextDmg = Math.round(48 * (1 + lvl * 0.3));
      const nextSpd = Math.max(0.4, (1.0 - lvl * 0.08)).toFixed(2);
      return {
        val1: dmg,
        diff1: nextDmg - dmg,
        val2: `${spd}s`,
        diff2: `-${(parseFloat(spd) - parseFloat(nextSpd)).toFixed(2)}s`
      };
    }
  },
  dagger: {
    stat1Label: 'Sát Thương Dao',
    stat2Label: 'Tốc Độ Vung Dao',
    milestones: {
      2: 'Đâm hiểm chí mạng x1.8 sát thương',
      3: 'Vết cắt sâu gây xuất huyết liên tục',
      4: 'Bão dao xoay 360° phản ứng tức thì',
      5: 'Lưỡi hái sát thủ vô ảnh'
    },
    getStats: (lvl) => {
      const dmg = Math.round(12 * (1 + (lvl - 1) * 0.3));
      const spd = Math.max(0.12, (0.3 - (lvl - 1) * 0.025)).toFixed(2);
      const nextDmg = Math.round(12 * (1 + lvl * 0.3));
      const nextSpd = Math.max(0.12, (0.3 - lvl * 0.025)).toFixed(2);
      return {
        val1: dmg,
        diff1: nextDmg - dmg,
        val2: `${spd}s`,
        diff2: `-${(parseFloat(spd) - parseFloat(nextSpd)).toFixed(2)}s`
      };
    }
  },
  belt: {
    stat1Label: 'Tăng Uy Lực Ô Kế',
    stat2Label: 'Phạm Vi Hiệu Ứng',
    milestones: {
      2: 'Kích hoạt thêm +6% sát thương lân cận',
      3: 'Tiếp đạn thần tốc giảm 10% hồi chiêu',
      4: 'Đạn bọc thép phá giáp quái vật',
      5: 'Hộp tiếp đạn vô tận huyền thoại'
    },
    getStats: (lvl) => {
      const buff = 12 + (lvl - 1) * 5;
      const isEn = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'en') === 'en';
      return {
        val1: `+${buff}% ATK`,
        diff1: `5%`,
        val2: isEn ? `1 Adj. Slot` : `1 Ô Kề`,
        diff2: isEn ? `+Power` : `+Uy Lực`
      };
    }
  },
  vest: {
    stat1Label: 'Phản Sát Thương',
    stat2Label: 'Giảm Đòn Đánh',
    milestones: {
      2: 'Giảm 12% sát thương va chạm căn cứ',
      3: 'Sóng xung kích đẩy lùi quái khi bị tấn công',
      4: 'Khiên chấn động điện từ làm choáng',
      5: 'Giáp phản lực Titan bất hoại'
    },
    getStats: (lvl) => {
      const ref = 35 + (lvl - 1) * 15;
      const red = Math.min(45, 10 + (lvl - 1) * 4);
      return {
        val1: `${ref}%`,
        diff1: `15%`,
        val2: `-${red}%`,
        diff2: `-4%`
      };
    }
  },
  shield: {
    stat1Label: 'Dung Lượng Khiên',
    stat2Label: 'Tốc Độ Tự Hồi',
    milestones: {
      2: 'Tốc độ hồi khiên nhanh hơn 20%',
      3: 'Lớp phủ nano chống tia laser quái',
      4: 'Hồi ngay 15% khiên mỗi khi diệt Boss',
      5: 'Trường lực phòng hộ tuyệt đối'
    },
    getStats: (lvl) => {
      const hp = 80 + (lvl - 1) * 35;
      const nextHp = 80 + lvl * 35;
      const reg = 1.5 + (lvl - 1) * 0.8;
      return {
        val1: `${hp} HP`,
        diff1: `${nextHp - hp}`,
        val2: `+${reg.toFixed(1)}/s`,
        diff2: `+0.8/s`
      };
    }
  },
  molotov: {
    stat1Label: 'Sát Thương Cháy',
    stat2Label: 'Thời Gian Đốt',
    milestones: {
      2: 'Biển lửa lan rộng thêm 20% diện tích',
      3: 'Lửa napalm xanh thiêu rụi giáp sắt',
      4: 'Vụ nổ kép hai giai đoạn uy lực x1.8',
      5: 'Hỏa ngục vĩnh cửu thiêu rụi bầy quái'
    },
    getStats: (lvl) => {
      const dmg = Math.round(20 * (1 + (lvl - 1) * 0.3));
      const nextDmg = Math.round(20 * (1 + lvl * 0.3));
      const dur = (2.2 + (lvl - 1) * 0.25).toFixed(1);
      return {
        val1: dmg,
        diff1: nextDmg - dmg,
        val2: `${dur}s`,
        diff2: `+0.25s`
      };
    }
  },
  card: {
    stat1Label: 'Rút Tiền Mỗi Giây',
    stat2Label: 'Thưởng Bắt Đầu Wave',
    milestones: {
      2: 'Thẻ ATM Bạch Kim: Tự động rút tiền nhanh hơn',
      3: 'Lãi suất ngầm Mafia: +25% tiền sinh ra',
      4: 'Thẻ Đen Black Card: Nhân đôi lượng tiền',
      5: 'Đế chế tài chính bố già vô tận'
    },
    getStats: (lvl) => {
      const cashWave = 15 + (lvl - 1) * 5;
      const nextCashWave = 15 + lvl * 5;
      return {
        val1: `+${lvl} $/s`,
        diff1: `+1 $/s`,
        val2: `+${cashWave} $`,
        diff2: `+5 $`
      };
    }
  },
  barrier: {
    stat1Label: 'Lực Cản Làm Chậm',
    stat2Label: 'Sát Thương Gai Đâm',
    milestones: {
      2: 'Gai thép bọc điện làm choáng quái',
      3: 'Hàng rào kép hai tầng gai kiên cố',
      4: 'Dây kẽm gai quân sự chống tăng',
      5: 'Pháo đài lũy thép bất khả xâm phạm'
    },
    getStats: (lvl) => {
      const slow = Math.min(50, 20 + (lvl - 1) * 5);
      const nextSlow = Math.min(50, 20 + lvl * 5);
      const dmg = 8 + (lvl - 1) * 6;
      const nextDmg = 8 + lvl * 6;
      return {
        val1: `-${slow}% SPD`,
        diff1: `-${nextSlow - slow}%`,
        val2: `${dmg} DMG`,
        diff2: `+6`
      };
    }
  }
};

function getWeaponProgression(typeId, langKey = 'en') {
  if (WEAPON_PROGRESSION[typeId]) return WEAPON_PROGRESSION[typeId];
  const cfg = ADMIN_GEAR_CONFIG[typeId] || GEAR_TYPES[typeId];
  if (!cfg) return null;
  const isEn = langKey === 'en';
  if (cfg.category === 'weapon' && cfg.baseDmg > 0) {
    return {
      stat1Label: isEn ? 'Base Damage' : 'Sát Thương Gốc',
      stat2Label: isEn ? 'Fire Interval' : 'Nhịp Tấn Công',
      milestones: {
        2: isEn ? '+25% Base Damage & faster fire rate' : '+25% Sát thương gốc & bắn nhanh hơn',
        3: isEn ? 'Enhanced elemental/tactical effect' : 'Cường hóa hiệu ứng chiến thuật đặc biệt',
        4: isEn ? 'Expanded AoE & critical potency' : 'Mở rộng tầm ảnh hưởng & sát thương bạo kích',
        5: isEn ? 'Awakened Mythic Mastery' : 'Cảnh giới tối thượng bậc Thần Thoại'
      },
      getStats: (lvl) => {
        const dmg = Math.round(cfg.baseDmg * (1 + (lvl - 1) * 0.25));
        const nextDmg = Math.round(cfg.baseDmg * (1 + lvl * 0.25));
        const spd = Math.max(0.22, (cfg.rate || 1) / (1 + (lvl - 1) * 0.08)).toFixed(2);
        const nextSpd = Math.max(0.22, (cfg.rate || 1) / (1 + lvl * 0.08)).toFixed(2);
        return {
          val1: dmg,
          diff1: nextDmg - dmg,
          val2: `${spd}s`,
          diff2: `-${Math.max(0, parseFloat(spd) - parseFloat(nextSpd)).toFixed(2)}s`
        };
      }
    };
  }
  return {
    stat1Label: isEn ? 'Effect Power' : 'Hiệu Lực Hỗ Trợ',
    stat2Label: isEn ? 'Tier Scaling' : 'Hệ Số Cấp Độ',
    milestones: {
      2: isEn ? '+15% Tactical Aura potency' : '+15% Uy lực hào quang chiến thuật',
      3: isEn ? 'Synergy amplification unlocked' : 'Mở khóa khuếch đại cộng hưởng Vali',
      4: isEn ? 'Wide battlefield support resonance' : 'Cộng hưởng hỗ trợ toàn mặt trận',
      5: isEn ? 'Supreme Commander Module' : 'Mô-đun Chỉ Huy Tối Cao'
    },
    getStats: (lvl) => {
      const pwr = Math.round(100 * (1 + (lvl - 1) * 0.15));
      const nextPwr = Math.round(100 * (1 + lvl * 0.15));
      return {
        val1: `${pwr}%`,
        diff1: `+${nextPwr - pwr}%`,
        val2: `Lv.${lvl}`,
        diff2: `+1 Lv`
      };
    }
  };
}

const PERK_RARITIES = {
  common: {
    name: 'Phổ Thông',
    color: '#38bdf8',
    bgColor: 'rgba(14, 116, 144, 0.25)',
    borderColor: '#06b6d4',
    badge: 'Phổ Thông',
    rate: 60
  },
  rare: {
    name: 'Hiếm',
    color: '#c084fc',
    bgColor: 'rgba(88, 28, 135, 0.35)',
    borderColor: '#a855f7',
    badge: '★ Hiếm',
    rate: 25
  },
  epic: {
    name: 'Sử Thi',
    color: '#fbbf24',
    bgColor: 'rgba(120, 53, 15, 0.45)',
    borderColor: '#f59e0b',
    badge: '★★ Sử Thi',
    rate: 11
  },
  legendary: {
    name: 'Huyền Thoại',
    color: '#ef4444',
    bgColor: 'rgba(127, 29, 29, 0.55)',
    borderColor: '#dc2626',
    badge: '👑 HUYỀN THOẠI',
    rate: 4
  }
};

const ROGUELIKE_PERKS = [
  // --- 1. PHỔ THÔNG (COMMON - 80% TỈ LỆ) ---
  // Tăng 10% - 20% chỉ số gốc, cân bằng mượt mà
  {
    id: 'laser_boost_1',
    gear: 'laser',
    rarity: 'common',
    title: "Laser Boost I (+18%)",
    desc: 'Tăng +18% Sát thương chùm tia Mega Laser.',
    icon: '★',
    apply: (state) => { state.perkMultipliers.laserDmg += 0.18; }
  },
  {
    id: 'firearm_rapid_1',
    gear: 'firearm',
    rarity: 'common',
    title: "Firearm Rapid I (+16%)",
    desc: 'Tăng +16% Tốc độ xả đạn liên thanh cho Súng Lục / Tiểu Liên.',
    icon: '🔫',
    apply: (state) => { state.perkMultipliers.firearmRate += 0.16; }
  },
  {
    id: 'dagger_frenzy_1',
    gear: 'dagger',
    rarity: 'common',
    title: "Dagger Slash I (+18%)",
    desc: 'Dao găm tăng +18% Sát thương và tốc độ vung đâm.',
    icon: '🗡️',
    apply: (state) => { state.perkMultipliers.daggerDmg += 0.18; }
  },
  {
    id: 'molotov_flame_1',
    gear: 'molotov',
    rarity: 'common',
    title: "Molotov Flame I (+18%)",
    desc: 'Chai xăng cháy lan tăng +18% Sát thương và bán kính thiêu đốt.',
    icon: '🍾',
    apply: (state) => { state.perkMultipliers.molotovDmg = (state.perkMultipliers.molotovDmg || 1) + 0.18; }
  },
  {
    id: 'barrier_slow_1',
    gear: 'barrier',
    rarity: 'common',
    title: "Spike Barrier I (+15%)",
    desc: 'Thanh chắn làm chậm quái thêm +15% tốc độ di chuyển.',
    icon: '🚧',
    apply: (state) => { state.perkMultipliers.barrierSlow += 0.15; }
  },
  {
    id: 'vest_reflect_1',
    gear: 'vest',
    rarity: 'common',
    title: "Vest Plating I (+20%)",
    desc: 'Áo giáp chống đạn phản lại thêm +20% Sát thương quái va chạm.',
    icon: '🦺',
    apply: (state) => { state.perkMultipliers.vestReflection += 0.20; }
  },
  {
    id: 'vest_regen_1',
    gear: 'vest',
    rarity: 'common',
    title: "Nano Armor Regen I (+1.5 HP/s)",
    desc: 'Áo giáp kích hoạt nano sinh học tự hồi phục +1.5 HP mỗi giây.',
    icon: '💖',
    apply: (state) => { state.perkMultipliers.armorRegenHp = (state.perkMultipliers.armorRegenHp || 0) + 1.5; }
  },
  {
    id: 'shield_regen_1',
    gear: 'shield',
    rarity: 'common',
    title: "Shield Capacitor I (+2.0 Khiên/s)",
    desc: 'Tụ điện lượng tử sạc khiên bạo động nhanh hơn +2.0 điểm/giây.',
    icon: '🔋',
    apply: (state) => { state.perkMultipliers.shieldRegenBonus = (state.perkMultipliers.shieldRegenBonus || 0) + 2.0; }
  },
  {
    id: 'atm_crypto_1',
    gear: 'card',
    maxPicks: 1,
    rarity: 'common',
    title: "ATM Quick Cash I (+20% Tiền Rút [1/1])",
    desc: 'Thẻ ATM tối ưu mạch thanh toán, tăng +20% tiền rút mỗi giây (Tối đa 1 lần duy nhất).',
    icon: '💳',
    apply: (state) => {
      state.perkMultipliers.cardIncome = Math.max(state.perkMultipliers.cardIncome || 1, 1.2);
    }
  },
  {
    id: 'belt_ammo_supply_1',
    gear: 'belt',
    maxPicks: 1,
    rarity: 'common',
    title: "Ammo Belt Feed I (+15% ATK Kề [1/1])",
    desc: 'Thắt lưng đạn tiếp thêm uy lực +15% sát thương cho mọi vũ khí kế bên.',
    icon: '🎒',
    apply: (state) => { state.perkMultipliers.beltBuffBonus = (state.perkMultipliers.beltBuffBonus || 0) + 0.15; }
  },
  {
    id: 'bounty_cash_1',
    gear: 'universal',
    maxPicks: 99,
    rarity: 'common',
    title: "Bounty Cash (+15 $)",
    desc: 'Lập tức nhận ngay 15 $ trong ván để Roll trang bị.',
    icon: '$',
    apply: (state) => { state.runCash += 15; }
  },

  // --- 2. HIẾM (RARE - 14% TỈ LỆ - DUY NHẤT 1 LẦN [1/1]) ---
  {
    id: 'laser_plasma_2',
    gear: 'laser',
    maxPicks: 1,
    rarity: 'rare',
    title: "Mega Laser Plasma II (+35% [1/1])",
    desc: 'Tia Laser cường hóa plasma tăng +35% Sát thương và mở rộng đường kính.',
    icon: '★',
    apply: (state) => { state.perkMultipliers.laserDmg += 0.35; }
  },
  {
    id: 'firearm_heavy_2',
    gear: 'firearm',
    maxPicks: 1,
    rarity: 'rare',
    title: "Heavy Magnum II (+35% [1/1])",
    desc: 'Súng lục nã đạn công phá nặng tăng +35% Sát thương.',
    icon: '🔫',
    apply: (state) => { state.perkMultipliers.firearmDmg = (state.perkMultipliers.firearmDmg || 1) + 0.35; }
  },
  {
    id: 'crit_precision_2',
    gear: 'universal',
    maxPicks: 1,
    rarity: 'rare',
    title: "Mafia Critical Strike II (+15% Crit [1/1])",
    desc: 'Tăng +15% Tỉ lệ đòn đánh chí mạng (Bạo kích gây x2.5 Sát thương).',
    icon: '🎯',
    apply: (state) => { state.perkMultipliers.allCrit += 0.15; }
  },
  {
    id: 'molotov_inferno_2',
    gear: 'molotov',
    maxPicks: 1,
    rarity: 'rare',
    title: "Molotov Inferno II (+35% [1/1])",
    desc: 'Bom xăng tạo biển lửa thiêu đốt diện rộng và gây thêm +35% Sát thương.',
    icon: '🍾',
    apply: (state) => { state.perkMultipliers.molotovDmg += 0.35; }
  },
  {
    id: 'shield_overcharge_2',
    gear: 'shield',
    maxPicks: 1,
    rarity: 'rare',
    title: "Shield Overcharge II (+45 🛡️ [1/1])",
    desc: 'Tăng +45 Khiên tối đa và nạp đầy 100% khiên căn cứ ngay lập tức.',
    icon: '🛡️',
    apply: (state) => {
      state.maxShield += 45;
      state.shield = state.maxShield;
    }
  },
  {
    id: 'vest_thorn_2',
    gear: 'vest',
    maxPicks: 1,
    rarity: 'rare',
    title: "Titan Thorn Vest II (+35% Phản Đòn [1/1])",
    desc: 'Áo giáp titan phản lại thêm +35% sát thương khi quái va chạm vào căn cứ.',
    icon: '🦺',
    apply: (state) => { state.perkMultipliers.vestReflection += 0.35; }
  },
  {
    id: 'barrier_electric_2',
    gear: 'barrier',
    maxPicks: 1,
    rarity: 'rare',
    title: "Electric Barricade II (+25 DMG Sét [1/1])",
    desc: 'Rào chắn bọc dây điện cao thế: quái đi qua chịu 25 DMG sét/giây và chậm +15%.',
    icon: '★',
    apply: (state) => {
      state.perkMultipliers.barrierSlow += 0.15;
      state.perkMultipliers.barrierThornDmg = (state.perkMultipliers.barrierThornDmg || 0) + 25;
    }
  },
  {
    id: 'atm_jackpot_2',
    gear: 'card',
    maxPicks: 1, // GIỚI HẠN 1/1 DUY NHẤT
    rarity: 'rare',
    title: "ATM Jackpot II (+100% Tiền Rút [1/1])",
    desc: 'Thẻ ATM nhân đôi lượng tiền rút mỗi giây (+100%) và nhận ngay +25 $ (Tối đa 1 lần duy nhất).',
    icon: '$',
    apply: (state) => {
      state.runCash += 25;
      state.perkMultipliers.cardIncome = 2.0; // Đặt chuẩn x2, không cộng dồn cấp số nhân
    }
  },

  // --- 3. SỬ THI (EPIC - 5% TỈ LỆ - DUY NHẤT 1 LẦN [1/1]) ---
  {
    id: 'firearm_multishot_3',
    gear: 'firearm',
    maxPicks: 1,
    rarity: 'epic',
    title: "Twin Barrels (Multishot +1 [1/1])",
    desc: 'Súng lục bắn thêm 1 phát đạn song song quét diện rộng.',
    icon: '💥',
    apply: (state) => { state.perkMultipliers.firearmMultishot += 1; }
  },
  {
    id: 'all_weapons_surge_3',
    gear: 'universal',
    maxPicks: 1,
    rarity: 'epic',
    title: "Arsenal Overdrive III (+45% [1/1])",
    desc: 'Tăng +45% Sát thương cho TẤT CẢ mọi vũ khí và bẫy trong vali.',
    icon: '🔥',
    apply: (state) => {
      state.perkMultipliers.laserDmg += 0.45;
      state.perkMultipliers.daggerDmg += 0.45;
      state.perkMultipliers.molotovDmg += 0.45;
      state.perkMultipliers.firearmRate += 0.20;
    }
  },
  {
    id: 'deadly_assassin_3',
    gear: 'universal',
    maxPicks: 1,
    rarity: 'epic',
    title: "Deadly Assassin III (+25% Crit [1/1])",
    desc: 'Tăng +25% Tỉ lệ Bạo kích & Sát thương Chí Mạng tăng vọt lên x3.0!',
    icon: '🎯',
    apply: (state) => { state.perkMultipliers.allCrit += 0.25; }
  },
  {
    id: 'iron_fortress_3',
    gear: 'defense',
    maxPicks: 1,
    rarity: 'epic',
    title: "Iron Fortress III (+60 HP & +70 Khiên [1/1])",
    desc: 'Pháo đài thép gia cố: +60 HP, +70 Khiên tối đa và nạp đầy sinh lực căn cứ!',
    icon: '🏰',
    apply: (state) => {
      state.maxHp += 60;
      state.hp = state.maxHp;
      state.maxShield += 70;
      state.shield = state.maxShield;
    }
  },
  {
    id: 'bounty_empire_3',
    gear: 'card',
    maxPicks: 1, // GIỚI HẠN 1/1 DUY NHẤT
    rarity: 'epic',
    title: "Đế Chế Mafia III (+40 $ & +20 $/Wave [1/1])",
    desc: 'Lập tức nhận ngay +40 $ và mỗi khi hoàn thành wave được thưởng thêm +20 $ vĩnh viễn (Tối đa 1 lần).',
    icon: '👑',
    apply: (state) => {
      state.runCash += 40;
      state.perkMultipliers.cardWaveBonus = (state.perkMultipliers.cardWaveBonus || 0) + 20;
    }
  },

  // --- 4. HUYỀN THOẠI (LEGENDARY - 1% SIÊU HIẾM - DUY NHẤT 1 LẦN [1/1]) ---
  {
    id: 'godfather_arsenal_4',
    gear: 'universal',
    maxPicks: 1,
    rarity: 'legendary',
    title: "👑 Kho Vũ Khí Bố Già (+80% [1/1])",
    desc: 'Tăng cực mạnh (+80%) Sát thương toàn bộ trang bị & +30% Tốc đánh!',
    icon: '👑',
    apply: (state) => {
      state.perkMultipliers.laserDmg += 0.80;
      state.perkMultipliers.daggerDmg += 0.80;
      state.perkMultipliers.molotovDmg += 0.80;
      state.perkMultipliers.firearmRate += 0.30;
    }
  },
  {
    id: 'triple_barrels_4',
    gear: 'firearm',
    maxPicks: 1,
    rarity: 'legendary',
    title: "🔱 Đại Bác Ba Nòng (+2 Multishot [1/1])",
    desc: 'Súng lục nã 3 viên đạn song song quét sạch mọi kẻ thù trên bản đồ!',
    icon: '🔱',
    apply: (state) => { state.perkMultipliers.firearmMultishot += 2; }
  },
  {
    id: 'undying_aegis_4',
    gear: 'defense',
    maxPicks: 1,
    rarity: 'legendary',
    title: "🛡️ Hộ Thuẫn Bất Tử (Cực Phẩm [1/1])",
    desc: 'Khiên +100, hồi phục 40% HP mỗi wave và giảm 25% sát thương quái!',
    icon: '🛡️',
    apply: (state) => {
      state.maxShield += 100;
      state.shield = state.maxShield;
      state.maxHp += 40;
      state.hp = state.maxHp;
    }
  }
];


function getPerkI18n(perk) {
  if (!perk) return { title: '', desc: '', rarityBadge: '', rMeta: PERK_RARITIES.common };
  const rMeta = PERK_RARITIES[perk.rarity] || PERK_RARITIES.common;
  const title = typeof t === 'function' ? t('perk.' + perk.id + '.title', perk.title) : perk.title;
  const desc = typeof t === 'function' ? t('perk.' + perk.id + '.desc', perk.desc) : perk.desc;
  const rarityBadge = typeof t === 'function' ? t('perk.rarity_' + perk.rarity, rMeta.badge) : rMeta.badge;
  return { title, desc, rarityBadge, rMeta };
}


const WEAPON_PROGRESSION_I18N = {
  vi: {
    bow: {
      stat1: 'Sát Thương Mũi Tên', stat2: 'Tốc Độ Giương Cung',
      milestones: {
        2: 'Mũi tên tích điện gây choáng nhẹ mục tiêu',
        3: 'Tăng +25% tỉ lệ Bạo Kích xuyên giáp',
        4: 'Bắn tỏa 3 mũi tên chùm cùng lúc',
        5: 'Nỏ Thần Cyber Shenron (Max DMG)'
      }
    },
    laser: {
      stat1: 'Sát Thương Chùm Tia', stat2: 'Tần Suất Bắn',
      milestones: {
        2: 'Chùm tia siêu nhiệt xuyên giáp quái vật',
        3: 'Tụ năng lượng xung kích bạo kích +18%',
        4: 'Chùm Mega Laser kép quét 2 mục tiêu cùng lúc',
        5: 'Pháo đài hạt nhân diệt thế (Max DMG)'
      }
    },
    firearm: {
      stat1: 'Sát Thương Đạn', stat2: 'Tốc Độ Xả Đạn',
      milestones: {
        2: 'Loạt bắn 3 viên (Burst Fire) dồn sát thương',
        3: 'Đạn xuyên thấu nhiều mục tiêu cùng hàng',
        4: 'Nòng đôi liên thanh (Twin Barrels +1 đạn)',
        5: 'Súng máy Vulcan hủy diệt chiến trường'
      }
    },
    dagger: {
      stat1: 'Sát Thương Dao', stat2: 'Tốc Độ Vung Dao',
      milestones: {
        2: 'Đâm hiểm chí mạng x1.8 sát thương',
        3: 'Vết cắt sâu gây xuất huyết liên tục',
        4: 'Bão dao xoay 360° phản ứng tức thì',
        5: 'Lưỡi hái sát thủ vô ảnh'
      }
    },
    belt: {
      stat1: 'Tăng Uy Lực Ô Kế', stat2: 'Phạm Vi Hiệu Ứng',
      milestones: {
        2: 'Kích hoạt thêm +6% sát thương lân cận',
        3: 'Tiếp đạn thần tốc giảm 10% hồi chiêu',
        4: 'Đạn bọc thép phá giáp quái vật',
        5: 'Hộp tiếp đạn vô tận huyền thoại'
      }
    },
    vest: {
      stat1: 'Phản Sát Thương', stat2: 'Giảm Đòn Đánh',
      milestones: {
        2: 'Giảm 12% sát thương va chạm căn cứ',
        3: 'Sóng xung kích đẩy lùi quái khi bị tấn công',
        4: 'Khiên chấn động điện từ làm choáng',
        5: 'Giáp phản lực Titan bất hoại'
      }
    },
    shield: {
      stat1: 'Dung Lượng Khiên', stat2: 'Tốc Độ Tự Hồi',
      milestones: {
        2: 'Tốc độ hồi khiên nhanh hơn 20%',
        3: 'Lớp phủ nano chống tia laser quái',
        4: 'Hồi ngay 15% khiên mỗi khi diệt Boss',
        5: 'Trường lực phòng hộ tuyệt đối'
      }
    },
    barrier: {
      stat1: 'Máu Rào Chắn Gai', stat2: 'Sát Thương Phản Đòn',
      milestones: {
        2: 'Rào chắn gai thép tăng +30% HP',
        3: 'Bẫy điện từ giật tê liệt quái vật chạm vào',
        4: 'Gai titan xuyên thấu giáp quái vật',
        5: 'Pháo đài rào chắn bất khả xâm phạm'
      }
    },
    molotov: {
      stat1: 'Sát Thương Vệt Lửa', stat2: 'Thời Gian Thiêu Đốt',
      milestones: {
        2: 'Vệt lửa cháy lan rộng thêm +1 ô',
        3: 'Lửa địa ngục giảm 30% tốc độ chạy quái',
        4: 'Nổ chùm 3 bình cocktail thiêu rụi màn hình',
        5: 'Bão lửa hủy diệt tro tàn'
      }
    },
    card: {
      stat1: 'Tỉ Lệ Rớt Tiền', stat2: 'Kinh Nghiệm Thưởng',
      milestones: {
        2: 'Tăng +10% tiền vàng khi hạ quái',
        3: 'Rút bài vận may nhận thêm 1 mảnh vũ khí',
        4: 'Gấp đôi kinh nghiệm nhận được mỗi wave',
        5: 'Lá bài quyền năng tối thượng'
      }
    }
  },
  en: {
    bow: {
      stat1: 'Arrow Damage', stat2: 'Draw Speed',
      milestones: {
        2: 'Electrified arrows briefly stun targets',
        3: '+25% Armor-piercing Critical Strike chance',
        4: 'Triple arrow spread burst barrage',
        5: 'Cyber Shenron Crossbow (Max DMG)'
      }
    },
    laser: {
      stat1: 'Laser Beam Damage', stat2: 'Firing Frequency',
      milestones: {
        2: 'Thermal beam pierces through beast armor',
        3: 'Kinetic charge increases critical chance +18%',
        4: 'Twin Mega Laser sweeps 2 targets simultaneously',
        5: 'Doomsday Nuclear Citadel (Max DMG)'
      }
    },
    firearm: {
      stat1: 'Bullet Damage', stat2: 'Rate of Fire',
      milestones: {
        2: 'Burst Fire (3 rounds) focused burst damage',
        3: 'Penetrating rounds pierce through enemy row',
        4: 'Twin Barrels (+1 extra projectile)',
        5: 'Vulcan Gatling battlefield annihilator'
      }
    },
    dagger: {
      stat1: 'Dagger Damage', stat2: 'Swing Speed',
      milestones: {
        2: 'Fatal stab deals x1.8 critical damage',
        3: 'Deep laceration inflicts stacking bleed',
        4: '360° Whirlwind Blades instant counterattack',
        5: 'Phantom Assassin Scythe'
      }
    },
    belt: {
      stat1: 'Adjacent ATK Boost', stat2: 'Effect Range',
      milestones: {
        2: 'Extra +6% damage to adjacent weapons',
        3: 'Rapid reloader reduces cooldown by 10%',
        4: 'Armor-piercing rounds shatter enemy defenses',
        5: 'Legendary Infinite Ammo Box'
      }
    },
    vest: {
      stat1: 'Damage Reflection', stat2: 'Damage Reduction',
      milestones: {
        2: 'Reduces base collision damage by 12%',
        3: 'Kinetic shockwave repels assaulting beasts',
        4: 'Electromagnetic pulse stuns attacking beasts',
        5: 'Invulnerable Titan Reactive Armor'
      }
    },
    shield: {
      stat1: 'Shield Capacity', stat2: 'Recharge Rate',
      milestones: {
        2: 'Shield recharge rate increased by 20%',
        3: 'Nano coating defuses enemy plasma beams',
        4: 'Instantly restores 15% shield on Boss kill',
        5: 'Absolute Aegis Forcefield'
      }
    },
    barrier: {
      stat1: 'Spiked Barrier HP', stat2: 'Retaliation Damage',
      milestones: {
        2: 'Reinforced steel spikes increase HP by +30%',
        3: 'Electromagnetic field shocks touching beasts',
        4: 'Titanium thorns pierce monster armor',
        5: 'Impenetrable Bastion Wall'
      }
    },
    molotov: {
      stat1: 'Flame Patch Damage', stat2: 'Burn Duration',
      milestones: {
        2: 'Fire trail spreads +1 tile wider',
        3: 'Hellfire slows beast movement speed by 30%',
        4: 'Cluster cocktail explosion blankets combat area',
        5: 'Ashen Cataclysm Firestorm'
      }
    },
    card: {
      stat1: 'Gold Drop Rate', stat2: 'Bonus EXP',
      milestones: {
        2: '+10% gold coins earned from beast kills',
        3: 'Lucky draw grants +1 bonus weapon shard',
        4: 'Doubles match EXP earned per wave',
        5: 'Omnipotent Ace of Destiny'
      }
    }
  }
};

