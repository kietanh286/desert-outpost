// ==========================================
// DESERT OUTPOST: AUDIO, METAGAME & RUN STATE
// ==========================================
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.8;
  }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
  playTone(freq, type, duration, startVol = 0.15) {
    if (!this.enabled || this.volume <= 0) return;
    this.init();
    if (!this.ctx) return;
    try {
      const actualVol = startVol * this.volume;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(actualVol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }
  shoot(type) {
    if (type === 'laser') this.playTone(850, 'sawtooth', 0.12, 0.1);
    else if (type === 'firearm') this.playTone(450, 'square', 0.05, 0.09);
    else if (type === 'molotov') this.playTone(200, 'triangle', 0.18, 0.12);
    else this.playTone(360, 'sine', 0.06, 0.08);
  }
  hit() { this.playTone(180, 'triangle', 0.04, 0.08); }
  explosion() { this.playTone(70, 'sawtooth', 0.32, 0.25); }
  merge() {
    this.playTone(523.25, 'triangle', 0.09, 0.18);
    setTimeout(() => this.playTone(659.25, 'triangle', 0.09, 0.18), 70);
    setTimeout(() => this.playTone(783.99, 'triangle', 0.15, 0.22), 140);
  }
  coin() {
    this.playTone(987.77, 'sine', 0.06, 0.12);
    setTimeout(() => this.playTone(1318.51, 'sine', 0.1, 0.18), 50);
  }
  victory() {
    [400, 520, 650, 780, 1040].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'sine', 0.15, 0.2), i * 80);
    });
  }
}

const sfx = new SoundFX();


// ==========================================
// METAGAME PERSISTENCE (LOBBY & ARSENAL)
// CHUẨN ĐÓNG GÓI PHÁT HÀNH WEB & YOUTUBE PLAYABLES
// ==========================================
class MetagameState {
  constructor() {
    this.RELEASE_VERSION = 'v1.0_factory_release';
    const storedVer = localStorage.getItem('mafia_release_version');

    // Tự động reset sạch về tài khoản người chơi mới cho lần đầu chạy bản phát hành này
    if (storedVer !== this.RELEASE_VERSION) {
      this.resetToFactoryRelease();
      localStorage.setItem('mafia_release_version', this.RELEASE_VERSION);
    } else {
      this.loadFromStorage();
    }

    // Tích hợp YouTube Playables SDK Cloud Load (Tải dữ liệu đồng bộ theo Account YouTube)
    this.initYouTubePlayables();
  }

  loadFromStorage() {
    this.cash = parseInt(localStorage.getItem('mafia_cash') || '150', 10);
    this.gems = parseInt(localStorage.getItem('mafia_gems') || '10', 10);
    this.energy = parseInt(localStorage.getItem('mafia_energy') || '30', 10);
    this.highScore = parseInt(localStorage.getItem('mafia_high_score') || '0', 10);
    this.maxWave = parseInt(localStorage.getItem('mafia_max_wave') || '1', 10);
    this.gameMode = localStorage.getItem('mafia_game_mode') || 'normal';

    this.lastAdEnergyTime = parseInt(localStorage.getItem('mafia_last_ad_energy') || '0', 10);
    this.lastAdGemTime = parseInt(localStorage.getItem('mafia_last_ad_gem') || '0', 10);
    this.unlockedStage = parseInt(localStorage.getItem('mafia_unlocked_stage') || '1', 10);
    this.selectedStage = parseInt(localStorage.getItem('mafia_selected_stage') || '1', 10);
    this.seasonPoints = parseInt(localStorage.getItem('mafia_season_points') || '0', 10);
    this.monsterKills = parseInt(localStorage.getItem('mafia_monster_kills') || '0', 10);
    this.bossKills = parseInt(localStorage.getItem('mafia_boss_kills') || '0', 10);
    this.claimedMilestones = JSON.parse(localStorage.getItem('mafia_claimed_milestones') || '[]');
    this.claimedWeeklyRank = localStorage.getItem('mafia_claimed_weekly_rank') === 'true';
    this.clearedStages = JSON.parse(localStorage.getItem('mafia_cleared_stages') || '[]');

    // Chỉ 3 vũ khí cơ bản ban đầu: Dao Găm, Súng Lục, Bom Xăng
    const defaultUnlocked = ['dagger', 'firearm', 'molotov'];
    const savedUnlocked = JSON.parse(localStorage.getItem('mafia_unlocked_gears') || 'null');
    this.unlockedGears = Array.isArray(savedUnlocked) && savedUnlocked.length > 0 ? savedUnlocked : [...defaultUnlocked];

    const savedLoadout = JSON.parse(localStorage.getItem('mafia_loadout') || 'null');
    if (Array.isArray(savedLoadout) && savedLoadout.length > 0) {
      this.equippedLoadout = savedLoadout.filter(t => this.unlockedGears.includes(t));
      if (this.equippedLoadout.length === 0) this.equippedLoadout = ['dagger', 'firearm', 'molotov'];
    } else {
      this.equippedLoadout = this.unlockedGears.slice(0, this.getMaxLoadoutSlots());
    }

    this.materials = JSON.parse(localStorage.getItem('mafia_materials') || '{}');
    this.weaponLevels = JSON.parse(localStorage.getItem('mafia_weapon_lvls') || '{}');
    Object.keys(ADMIN_GEAR_CONFIG).forEach(k => {
      if (this.materials[k] === undefined) this.materials[k] = 0;
      if (this.weaponLevels[k] === undefined) this.weaponLevels[k] = 1;
    });

    this.unlockedBossTraits = JSON.parse(localStorage.getItem('mafia_unlocked_bosses') || '[]');
    this.loadDailyState();
  }

  getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  loadDailyState() {
    let raw = {};
    try {
      raw = JSON.parse(localStorage.getItem('mafia_daily_state') || '{}') || {};
    } catch (e) {
      raw = {};
    }
    this.daily = {
      loginStreak: Math.max(0, Math.min(7, parseInt(raw.loginStreak, 10) || 0)),
      lastLoginDate: raw.lastLoginDate || '',
      dailyDate: raw.dailyDate || '',
      dailyProgress: raw.dailyProgress && typeof raw.dailyProgress === 'object' ? raw.dailyProgress : { merges: 0, kills: 0, waves: 0 },
      claimedDailyIds: Array.isArray(raw.claimedDailyIds) ? raw.claimedDailyIds : []
    };
    this.ensureDailyReset();
  }

  ensureDailyReset() {
    if (!this.daily) return;
    const today = this.getTodayKey();
    if (this.daily.dailyDate !== today) {
      this.daily.dailyDate = today;
      this.daily.dailyProgress = { merges: 0, kills: 0, waves: 0 };
      this.daily.claimedDailyIds = [];
      // Keep loginStreak up to 7; if 7 was already claimed on an earlier day, wrap to 0 for a fresh 7-day cycle
      if (this.daily.loginStreak >= 7 && this.daily.lastLoginDate && this.daily.lastLoginDate !== today) {
        this.daily.loginStreak = 0;
      }
      try {
        localStorage.setItem('mafia_daily_state', JSON.stringify(this.daily));
      } catch (e) {}
    }
  }

  getDailyLoginRewards() {
    return [
      { day: 1, type: 'cash', amount: 150 },
      { day: 2, type: 'gems', amount: 15 },
      { day: 3, type: 'energy', amount: 15 },
      { day: 4, type: 'cash', amount: 350 },
      { day: 5, type: 'gems', amount: 30 },
      { day: 6, type: 'frags', amount: 20 },
      { day: 7, type: 'gems', amount: 60 }
    ];
  }

  getDailyQuestsConfig() {
    return [
      { id: 'dq_merge', metric: 'merges', target: 15, rewardType: 'cash', rewardAmount: 200 },
      { id: 'dq_kills', metric: 'kills', target: 80, rewardType: 'gems', rewardAmount: 15 },
      { id: 'dq_waves', metric: 'waves', target: 8, rewardType: 'energy', rewardAmount: 12 }
    ];
  }

  canClaimLoginToday() {
    this.ensureDailyReset();
    return this.daily.lastLoginDate !== this.getTodayKey();
  }

  claimLoginDay() {
    this.ensureDailyReset();
    const today = this.getTodayKey();
    if (this.daily.lastLoginDate === today) return null;
    const nextDayIdx = (this.daily.loginStreak % 7);
    const rewards = this.getDailyLoginRewards();
    const reward = rewards[nextDayIdx] || rewards[0];
    this.daily.loginStreak = Math.min(7, nextDayIdx + 1);
    this.daily.lastLoginDate = today;
    if (reward.type === 'cash') this.cash += reward.amount;
    else if (reward.type === 'gems') this.gems += reward.amount;
    else if (reward.type === 'energy') this.energy = Math.min(50, this.energy + reward.amount);
    else if (reward.type === 'frags') {
      const pool = (this.unlockedGears && this.unlockedGears.length > 0) ? this.unlockedGears : ['dagger', 'firearm', 'molotov'];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      this.materials[pick] = (this.materials[pick] || 0) + reward.amount;
      reward.gearId = pick;
    }
    this.save();
    sfx.victory();
    return reward;
  }

  trackDaily(metric, delta = 1) {
    if (!metric || delta <= 0) return;
    this.ensureDailyReset();
    this.daily.dailyProgress[metric] = (this.daily.dailyProgress[metric] || 0) + delta;
  }

  claimDailyQuest(questId) {
    this.ensureDailyReset();
    const q = this.getDailyQuestsConfig().find(item => item.id === questId);
    if (!q) return null;
    if (this.daily.claimedDailyIds.includes(questId)) return null;
    const prog = this.daily.dailyProgress[q.metric] || 0;
    if (prog < q.target) return null;
    this.daily.claimedDailyIds.push(questId);
    if (q.rewardType === 'cash') this.cash += q.rewardAmount;
    else if (q.rewardType === 'gems') this.gems += q.rewardAmount;
    else if (q.rewardType === 'energy') this.energy = Math.min(50, this.energy + q.rewardAmount);
    this.save();
    sfx.coin();
    return q;
  }

  getUnclaimedDailyCount() {
    this.ensureDailyReset();
    let count = this.canClaimLoginToday() ? 1 : 0;
    this.getDailyQuestsConfig().forEach(q => {
      if (!this.daily.claimedDailyIds.includes(q.id) && (this.daily.dailyProgress[q.metric] || 0) >= q.target) {
        count++;
      }
    });
    return count;
  }

  // ĐÓNG GÓI PHÁT HÀNH: Đưa toàn bộ dữ liệu người chơi về trạng thái ban đầu sạch 100%
  resetToFactoryRelease() {
    const keysToRemove = [
      'mafia_cash', 'mafia_gems', 'mafia_energy', 'mafia_high_score', 'mafia_max_wave',
      'mafia_game_mode', 'mafia_last_ad_energy', 'mafia_last_ad_gem',
      'mafia_unlocked_stage', 'mafia_selected_stage', 'mafia_season_points',
      'mafia_monster_kills', 'mafia_boss_kills', 'mafia_claimed_milestones',
      'mafia_claimed_weekly_rank', 'mafia_materials', 'mafia_weapon_lvls',
      'mafia_unlocked_bosses', 'mafia_unlocked_gears', 'mafia_loadout',
      'mafia_cleared_stages', 'mafia_battle_save', 'mafia_is_factory_packaged', 'mafia_daily_state'
    ];
    keysToRemove.forEach(k => {
      try { localStorage.removeItem(k); } catch(e) {}
    });

    this.cash = 150; // Vàng Mafia khởi đầu
    this.gems = 10;  // Kim cương khởi đầu
    this.energy = 30; // Năng lượng khởi đầu
    this.highScore = 0;
    this.maxWave = 1;
    this.gameMode = 'normal';
    this.unlockedStage = 1; // Chỉ mở Màn 1! Màn 2..5 bị khóa
    this.selectedStage = 1;
    this.seasonPoints = 0;
    this.monsterKills = 0;
    this.bossKills = 0;
    this.claimedMilestones = [];
    this.claimedWeeklyRank = false;
    this.clearedStages = [];

    // Chỉ mở 3 vũ khí cơ bản ban đầu: Dao Găm, Súng Lục, Bom Xăng
    this.unlockedGears = ['dagger', 'firearm', 'molotov'];
    this.equippedLoadout = ['dagger', 'firearm', 'molotov'];

    this.materials = {};
    this.weaponLevels = {};
    Object.keys(ADMIN_GEAR_CONFIG).forEach(k => {
      this.materials[k] = 0;
      this.weaponLevels[k] = 1;
    });

    this.unlockedBossTraits = [];
    this.daily = {
      loginStreak: 0,
      lastLoginDate: '',
      dailyDate: this.getTodayKey(),
      dailyProgress: { merges: 0, kills: 0, waves: 0 },
      claimedDailyIds: []
    };

    this.save();
    return true;
  }

  // TÍCH HỢP YOUTUBE PLAYABLES SDK
  initYouTubePlayables() {
    if (typeof window === 'undefined' || !window.ytgame) return;

    // 1. Tải tiến trình đã lưu trên tài khoản YouTube (Cloud Save)
    if (window.ytgame.game && typeof window.ytgame.game.loadData === 'function') {
      window.ytgame.game.loadData().then(cloudData => {
        if (cloudData) {
          try {
            const parsed = typeof cloudData === 'string' ? JSON.parse(cloudData) : cloudData;
            if (parsed && parsed.cash !== undefined) {
              this.cash = parsed.cash;
              this.gems = parsed.gems !== undefined ? parsed.gems : this.gems;
              this.highScore = parsed.highScore || this.highScore;
              this.maxWave = parsed.maxWave || this.maxWave;
              this.unlockedStage = parsed.unlockedStage || this.unlockedStage;
              this.selectedStage = parsed.selectedStage || this.selectedStage;
              this.monsterKills = parsed.monsterKills || this.monsterKills;
              this.bossKills = parsed.bossKills || this.bossKills;
              this.claimedMilestones = parsed.claimedMilestones || this.claimedMilestones;
              this.clearedStages = parsed.clearedStages || this.clearedStages;
              this.unlockedGears = parsed.unlockedGears || this.unlockedGears;
              this.equippedLoadout = parsed.equippedLoadout || this.equippedLoadout;
              this.materials = parsed.materials || this.materials;
              this.weaponLevels = parsed.weaponLevels || this.weaponLevels;
              this.unlockedBossTraits = parsed.unlockedBossTraits || this.unlockedBossTraits;
              this.save();
              if (window.gameApp && typeof window.gameApp.renderLobby === 'function') {
                window.gameApp.renderLobby();
                if (window.gameApp.renderLobbyArsenal) window.gameApp.renderLobbyArsenal();
              }
            }
          } catch(e) {}
        }
      }).catch(() => {});
    }

    // 2. Lắng nghe thay đổi âm thanh từ giao diện YouTube
    if (window.ytgame.system && typeof window.ytgame.system.onAudioEnabledChange === 'function') {
      window.ytgame.system.onAudioEnabledChange(isEnabled => {
        sfx.enabled = isEnabled;
        const sndImg = document.getElementById('img-sound-icon');
        if (sndImg) sndImg.src = sfx.enabled ? 'assets/icons/sound_on.png' : 'assets/icons/sound_off.png';
      });
    }

    // 3. Tạm dừng khi chuyển tab / ẩn màn hình YouTube
    if (window.ytgame.system && typeof window.ytgame.system.onPause === 'function') {
      window.ytgame.system.onPause(() => {
        if (window.gameApp && window.gameApp.battle && window.gameApp.battle.state) {
          window.gameApp.battle.state.isPaused = true;
        }
      });
    }
    if (window.ytgame.system && typeof window.ytgame.system.onResume === 'function') {
      window.ytgame.system.onResume(() => {
        const pauseModal = document.getElementById('modal-battle-pause');
        if (window.gameApp && window.gameApp.battle && window.gameApp.battle.state && (!pauseModal || pauseModal.classList.contains('hidden'))) {
          window.gameApp.battle.state.isPaused = false;
        }
      });
    }
  }

  // DANH MỤC THỨ TỰ TOÀN BỘ VŨ KHÍ ĐỂ NÉN CHỈ MỤC SIÊU GỌN
  static get GEAR_KEYS() {
    return [
      'dagger', 'firearm', 'molotov', 'bow', 'barrier', 'vest', 'shield', 'laser',
      'belt', 'card', 'flamethrower', 'cryo_grenade', 'landmine', 'drone', 'scope',
      'tesla', 'mortar', 'speed_loader',
      'glaive_launcher', 'saw_turret', 'acid_sprayer', 'sniper_amr', 'radar_beacon', 'overload_core'
    ];
  }

  // XUẤT MÃ LƯU TOÀN BỘ TIẾN TRÌNH (LƯU 100% DỮ LIỆU NHƯNG ĐƯỢC NÉN CHỈ MỤC CỰC GỌN ~150 KÝ TỰ)
  generateSaveCode() {
    const keys = MetagameState.GEAR_KEYS;
    const uIdx = (this.unlockedGears || []).map(g => keys.indexOf(g)).filter(i => i >= 0);
    const lIdx = (this.equippedLoadout || []).map(g => keys.indexOf(g)).filter(i => i >= 0);

    const lvls = {};
    Object.keys(this.weaponLevels || {}).forEach(k => {
      const idx = keys.indexOf(k);
      if (idx >= 0 && this.weaponLevels[k] > 1) lvls[idx] = this.weaponLevels[k];
    });

    const mats = {};
    Object.keys(this.materials || {}).forEach(k => {
      const idx = keys.indexOf(k);
      if (idx >= 0 && this.materials[k] > 0) mats[idx] = this.materials[k];
    });

    // Mảng nén chứa TOÀN BỘ 100% dữ liệu game người chơi:
    // 0: cash, 1: gems, 2: energy, 3: highScore, 4: maxWave, 5: unlockedStage, 6: selectedStage,
    // 7: seasonPoints, 8: monsterKills, 9: bossKills, 10: claimedMilestones, 11: clearedStages,
    // 12: unlockedBossTraits, 13: uIdx, 14: lIdx, 15: lvls, 16: mats
    const packed = [
      this.cash,
      this.gems,
      this.energy,
      this.highScore,
      this.maxWave,
      this.unlockedStage,
      this.selectedStage,
      this.seasonPoints,
      this.monsterKills,
      this.bossKills,
      this.claimedMilestones || [],
      this.clearedStages || [],
      this.unlockedBossTraits || [],
      uIdx,
      lIdx,
      lvls,
      mats
    ];

    try {
      const jsonStr = JSON.stringify(packed);
      let b64 = '';
      if (typeof btoa === 'function') {
        b64 = btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (match, p1) => String.fromCharCode('0x' + p1)));
      } else if (typeof Buffer !== 'undefined') {
        b64 = Buffer.from(jsonStr, 'utf8').toString('base64');
      }
      return 'DS_' + b64.replace(/=+$/, '');
    } catch (e) {
      return '';
    }
  }

  // NẠP TOÀN BỘ TIẾN TRÌNH TỪ MÃ LƯU (100% KHÔI PHỤC TOÀN DIỆN MỌI DỮ LIỆU)
  loadFromSaveCode(codeStr) {
    if (!codeStr || typeof codeStr !== 'string') return { success: false, msg: typeof t === 'function' ? t('toast.save_invalid', 'Invalid save code!') : 'Invalid save code!' };
    let clean = codeStr.trim();
    if (clean.startsWith('DS_')) clean = clean.substring(3);
    else if (clean.startsWith('DESERT_')) clean = clean.substring(7);

    while (clean.length % 4 !== 0) {
      clean += '=';
    }

    try {
      let jsonStr = '';
      if (typeof atob === 'function') {
        jsonStr = decodeURIComponent(atob(clean).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
      } else if (typeof Buffer !== 'undefined') {
        jsonStr = Buffer.from(clean, 'base64').toString('utf8');
      }
      const d = JSON.parse(jsonStr);
      if (!d) return { success: false, msg: typeof t === 'function' ? t('toast.save_corrupt', 'Save data corrupted!') : 'Save data corrupted!' };

      const keys = MetagameState.GEAR_KEYS;

      // Định dạng mảng nén toàn bộ dữ liệu [0..16]
      if (Array.isArray(d)) {
        this.cash = parseInt(d[0], 10) || 0;
        this.gems = parseInt(d[1], 10) || 0;
        this.energy = Math.min(30, parseInt(d[2], 10) || 30);
        this.highScore = parseInt(d[3], 10) || 0;
        this.maxWave = parseInt(d[4], 10) || 1;
        this.unlockedStage = Math.max(1, Math.min(5, parseInt(d[5], 10) || 1));
        this.selectedStage = Math.max(1, Math.min(this.unlockedStage, parseInt(d[6], 10) || 1));
        this.seasonPoints = parseInt(d[7], 10) || 0;
        this.monsterKills = parseInt(d[8], 10) || 0;
        this.bossKills = parseInt(d[9], 10) || 0;
        this.claimedMilestones = Array.isArray(d[10]) ? d[10] : [];
        this.clearedStages = Array.isArray(d[11]) ? d[11] : [];
        this.unlockedBossTraits = Array.isArray(d[12]) ? d[12] : [];

        // Khôi phục vũ khí mở khóa
        const uIdxList = Array.isArray(d[13]) ? d[13] : [0, 1, 2];
        const restoredGears = uIdxList.map(i => keys[i]).filter(Boolean);
        this.unlockedGears = restoredGears.length > 0 ? restoredGears : ['dagger', 'firearm', 'molotov'];

        // Khôi phục bộ trang bị ra trận
        const lIdxList = Array.isArray(d[14]) ? d[14] : [0, 1, 2];
        const restoredLoadout = lIdxList.map(i => keys[i]).filter(g => this.unlockedGears.includes(g));
        this.equippedLoadout = restoredLoadout.length > 0 ? restoredLoadout : this.unlockedGears.slice(0, this.getMaxLoadoutSlots());

        // Khôi phục cấp độ 18 vũ khí
        this.weaponLevels = {};
        Object.keys(ADMIN_GEAR_CONFIG).forEach(k => { this.weaponLevels[k] = 1; });
        const rawLvls = d[15] || {};
        Object.keys(rawLvls).forEach(idx => {
          const k = keys[idx];
          if (k && this.weaponLevels[k] !== undefined) {
            this.weaponLevels[k] = Math.max(1, Math.min(10, parseInt(rawLvls[idx], 10) || 1));
          }
        });

        // Khôi phục mảnh nguyên liệu 18 vũ khí
        this.materials = {};
        Object.keys(ADMIN_GEAR_CONFIG).forEach(k => { this.materials[k] = 0; });
        const rawMats = d[16] || {};
        Object.keys(rawMats).forEach(idx => {
          const k = keys[idx];
          if (k && this.materials[k] !== undefined) {
            this.materials[k] = Math.max(0, parseInt(rawMats[idx], 10) || 0);
          }
        });
      } else {
        // Hỗ trợ backward compatible với object dictionary
        this.cash = parseInt(d.c !== undefined ? d.c : d.cash, 10) || 0;
        this.gems = parseInt(d.g !== undefined ? d.g : d.gems, 10) || 0;
        this.unlockedStage = Math.max(1, Math.min(5, parseInt(d.s !== undefined ? d.s : d.unlockedStage, 10) || 1));
        this.selectedStage = this.unlockedStage;
        this.maxWave = parseInt(d.w !== undefined ? d.w : d.maxWave, 10) || 1;
        this.highScore = parseInt(d.h !== undefined ? d.h : d.highScore, 10) || 0;
        this.unlockedGears = Array.isArray(d.u || d.unlockedGears) ? (d.u || d.unlockedGears) : ['dagger', 'firearm', 'molotov'];
        this.equippedLoadout = this.unlockedGears.slice(0, this.getMaxLoadoutSlots());
      }

      this.save();
      return { success: true, msg: typeof t === 'function' ? t('toast.save_loaded', 'Progress loaded successfully!') : 'Progress loaded successfully!' };
    } catch (err) {
      return { success: false, msg: typeof t === 'function' ? t('toast.save_decode_fail', 'Failed to decode save code!') : 'Failed to decode save code!' };
    }
  }

  getMaxLoadoutSlots() {
    let slots = 5;
    if (this.maxWave >= 5) slots = 6;
    if (this.maxWave >= 15) slots = 7;
    return slots;
  }

  isGearUnlocked(typeId) {
    return this.unlockedGears.includes(typeId);
  }

  unlockGear(typeId) {
    if (!this.unlockedGears.includes(typeId)) {
      this.unlockedGears.push(typeId);
      // Tự động mang vào nếu bộ trang bị chưa đầy
      if (this.equippedLoadout.length < this.getMaxLoadoutSlots()) {
        this.equippedLoadout.push(typeId);
      }
      this.save();
      return true;
    }
    return false;
  }

  toggleLoadoutGear(typeId) {
    const gName = GEAR_TYPES[typeId]?.name || typeId;
    if (!this.isGearUnlocked(typeId)) {
      const msg = typeof t === 'function' ? t('toast.not_unlocked', 'Gear locked! Clear the required Campaign Stage to unlock.') : 'Gear locked! Clear the required Campaign Stage to unlock.';
      return { success: false, msg };
    }
    
    const idx = this.equippedLoadout.indexOf(typeId);
    if (idx !== -1) {
      if (this.equippedLoadout.length <= 1) {
        const msg = typeof t === 'function' ? t('toast.keep_at_least_one', 'Cần giữ lại ít nhất 1 trang bị để mang vào trận!') : 'Cần giữ lại ít nhất 1 trang bị để mang vào trận!';
        return { success: false, msg };
      }
      this.equippedLoadout.splice(idx, 1);
      this.save();
      const msg = typeof t === 'function' ? t('toast.unequipped_gear', `Đã tháo ${gName} khỏi Bộ Trang Bị.`, { name: gName }) : `Đã tháo ${gName} khỏi Bộ Trang Bị.`;
      return { success: true, action: 'removed', msg };
    } else {
      const maxSlots = this.getMaxLoadoutSlots();
      if (this.equippedLoadout.length >= maxSlots) {
        const msg = typeof t === 'function' ? t('toast.loadout_full', `Bộ trang bị đã đầy (Tối đa ${maxSlots} món)! Hãy tháo bớt một món trước.`, { max: maxSlots }) : `Bộ trang bị đã đầy (Tối đa ${maxSlots} món)! Hãy tháo bớt một món trước.`;
        return { success: false, msg };
      }
      this.equippedLoadout.push(typeId);
      this.save();
      const msg = typeof t === 'function' ? t('toast.equipped_gear', `Đã trang bị ${gName} vào Bộ Trang Bị ra trận!`, { name: gName }) : `Đã trang bị ${gName} vào Bộ Trang Bị ra trận!`;
      return { success: true, action: 'added', msg };
    }
  }

  unlockBossTrait(bossId) {
    if (!this.unlockedBossTraits.includes(bossId)) {
      this.unlockedBossTraits.push(bossId);
      this.save();
      return true;
    }
    return false;
  }

  save() {
    localStorage.setItem('mafia_cash', this.cash);
    localStorage.setItem('mafia_gems', this.gems);
    localStorage.setItem('mafia_energy', this.energy);
    localStorage.setItem('mafia_high_score', this.highScore);
    localStorage.setItem('mafia_max_wave', this.maxWave);
    localStorage.setItem('mafia_game_mode', this.gameMode);
    localStorage.setItem('mafia_unlocked_stage', this.unlockedStage);
    localStorage.setItem('mafia_selected_stage', this.selectedStage);
    localStorage.setItem('mafia_season_points', this.seasonPoints);
    localStorage.setItem('mafia_monster_kills', this.monsterKills);
    localStorage.setItem('mafia_boss_kills', this.bossKills);
    localStorage.setItem('mafia_claimed_milestones', JSON.stringify(this.claimedMilestones));
    localStorage.setItem('mafia_claimed_weekly_rank', this.claimedWeeklyRank);
    localStorage.setItem('mafia_cleared_stages', JSON.stringify(this.clearedStages || []));
    localStorage.setItem('mafia_materials', JSON.stringify(this.materials));
    localStorage.setItem('mafia_weapon_lvls', JSON.stringify(this.weaponLevels));
    localStorage.setItem('mafia_unlocked_bosses', JSON.stringify(this.unlockedBossTraits));
    localStorage.setItem('mafia_unlocked_gears', JSON.stringify(this.unlockedGears));
    localStorage.setItem('mafia_loadout', JSON.stringify(this.equippedLoadout));
    if (this.daily) {
      localStorage.setItem('mafia_daily_state', JSON.stringify(this.daily));
    }

    // YouTube Playables SDK Cloud Save (Lưu đồng bộ vào tài khoản YouTube của người chơi)
    if (typeof window !== 'undefined' && window.ytgame && window.ytgame.game && typeof window.ytgame.game.saveData === 'function') {
      try {
        const payload = JSON.stringify({
          cash: this.cash,
          gems: this.gems,
          energy: this.energy,
          highScore: this.highScore,
          maxWave: this.maxWave,
          unlockedStage: this.unlockedStage,
          selectedStage: this.selectedStage,
          seasonPoints: this.seasonPoints,
          monsterKills: this.monsterKills,
          bossKills: this.bossKills,
          claimedMilestones: this.claimedMilestones,
          clearedStages: this.clearedStages || [],
          unlockedGears: this.unlockedGears,
          equippedLoadout: this.equippedLoadout,
          materials: this.materials,
          weaponLevels: this.weaponLevels,
          unlockedBossTraits: this.unlockedBossTraits
        });
        window.ytgame.game.saveData(payload).catch(() => {});
      } catch (err) {}
    }
  }

  // YÊU CẦU 5: 10 DẠNG TIẾN HÓA (LV 1 -> LV 10) & BẢNG NGUYÊN LIỆU + TIỀN
  getUpgradeCost(curLvl) {
    const costs = [
      { lvl: 1, frags: 15, cash: 200 },
      { lvl: 2, frags: 30, cash: 500 },
      { lvl: 3, frags: 50, cash: 1000 },
      { lvl: 4, frags: 80, cash: 2000 },
      { lvl: 5, frags: 120, cash: 3500 },
      { lvl: 6, frags: 170, cash: 5500 },
      { lvl: 7, frags: 240, cash: 8500 },
      { lvl: 8, frags: 350, cash: 13000 },
      { lvl: 9, frags: 500, cash: 20000 }
    ];
    return costs[curLvl - 1] || { lvl: curLvl, frags: 9999, cash: 99999 };
  }

  upgradeWeapon(typeId) {
    const curLvl = this.weaponLevels[typeId] || 1;
    if (curLvl >= 10) return false; // Cực hạn Lv10

    const cost = this.getUpgradeCost(curLvl);
    if ((this.materials[typeId] || 0) >= cost.frags && this.cash >= cost.cash) {
      this.materials[typeId] -= cost.frags;
      this.cash -= cost.cash;
      this.weaponLevels[typeId] = curLvl + 1;
      this.save();
      sfx.victory();
      return true;
    }
    return false;
  }
}

// ==========================================
// IN-RUN STATE
// ==========================================


function areItemsAdjacent(a, b) {
  if (!a || !b) return false;
  const w1 = a.w || 1, h1 = a.h || 1;
  const w2 = b.w || 1, h2 = b.h || 1;
  const rowDist = Math.max(0, Math.max(a.r - (b.r + h2 - 1), b.r - (a.r + h1 - 1)));
  const colDist = Math.max(0, Math.max(a.c - (b.c + w2 - 1), b.c - (a.c + w1 - 1)));
  return rowDist <= 1 && colDist <= 1;
}

class InRunState {
  constructor(meta) {
    this.meta = meta;
    this.wave = 1;
    this.currentScore = 0;
    this.speed = 1;
    this.runCash = 30;
    this.refreshCost = 5;

    this.maxHp = 100;
    this.hp = 100;
    this.maxShield = 100;
    this.shield = 100;

    // IN-WAVE EXP & LEVEL UP SYSTEM (ẢNH 3 & 4)
    this.inWaveLevel = 1;
    this.inWaveExp = 0;
    this.expToNextLevel = 60;
    this.perks = [];
    this.perkMultipliers = {
      laserDmg: 1,
      firearmRate: 1,
      firearmDmg: 1,
      firearmMultishot: 0,
      allCrit: 0,
      daggerDmg: 1,
      molotovDmg: 1,
      barrierSlow: 0,
      barrierThornDmg: 0,
      vestReflection: 1,
      armorRegenHp: 0,
      shieldRegenBonus: 0,
      cardIncome: 1,
      beltBuffBonus: 0,
      beltRateBonus: 0
    };

    this.isPaused = false;
    this.isGameOver = false;
    this.reviveUsed = false;
    this.damageByGear = {};

    // 7x7 Grid: rows 0..6, cols 0..6 (49 cells)
    // EXACT CENTER 3x3: Rows 2..4, Cols 2..4 (Mặc định ở giữa)
    this.gridUnlocked = new Array(49).fill(false);
    for (let r = 2; r <= 4; r++) {
      for (let c = 2; c <= 4; c++) {
        this.gridUnlocked[r * 7 + c] = true;
      }
    }

    // Weapons deployed inside backpack suitcase
    this.backpackItems = [];

    // 5-SLOT STASH BENCH (YÊU CẦU 3: Ô 1 Free, Ô 2 25$, Ô 3 15 Gems, Ô 4 1-QC, Ô 5 2-QC)
    this.stashSlots = [null, null, null, null, null];
    this.stashUnlocked = [true, false, false, false, false]; // Slot 0 miễn phí
    this.stashAdWatched = [0, 0, 0, 0, 0];
    this.unlockedSpeedX3 = false;
    this.unlockedSpeedX5 = false;

    // 3-ITEM SHOP SLOTS (Chuẩn Idle Mafia)
    this.shopSlots = [null, null, null];
    this.refreshCost = 10;
    this.hardcoreMode = (meta && meta.gameMode === 'hardcore');

    // Initial Starter: Lấy vũ khí đầu tiên trong Bộ Trang Bị (Loadout) tại trung tâm 3x3 (r:3, c:3)
    let starterType = 'dagger';
    if (this.meta && this.meta.equippedLoadout && this.meta.equippedLoadout.length > 0) {
      const wFound = this.meta.equippedLoadout.find(t => ADMIN_GEAR_CONFIG[t]?.category === 'weapon');
      starterType = wFound || this.meta.equippedLoadout[0];
    }
    const starterGInfo = GEAR_TYPES[starterType] || { w: 1, h: 1 };
    this.backpackItems.push({
      uid: 'bp_' + Math.random().toString(36).substr(2, 9),
      type: starterType,
      tier: 1,
      r: 3,
      c: 3,
      w: starterGInfo.w || 1,
      h: starterGInfo.h || 1,
      lastShotTime: 0
    });

    // Initial Roll (3 items ready in shop)
    this.rollShop(false);
    this.recalculateStats();
  }

  recordGearDamage(gearType, amount) {
    if (!gearType || !amount || amount <= 0) return;
    if (!this.damageByGear) this.damageByGear = {};
    this.damageByGear[gearType] = (this.damageByGear[gearType] || 0) + amount;
  }

  // ĐỒNG BỘ CHỈ SỐ MÁU & KHIÊN CĂN CỨ TỪ TRANG BỊ GIÁP (VEST, SHIELD)
  recalculateStats() {
    let bonusShield = 0;
    let bonusHp = 0;
    this.backpackItems.forEach(item => {
      const cfg = GEAR_TYPES[item.type] || ADMIN_GEAR_CONFIG[item.type];
      if (!cfg) return;
      const tier = item.tier || 1;
      const lvl = (this.meta && this.meta.weaponLevels && this.meta.weaponLevels[item.type]) || 1;
      const tierMult = 1 + (tier - 1) * 0.45;
      const lvlMult = 1 + (lvl - 1) * 0.12;
      if (cfg.shieldBonus) {
        bonusShield += cfg.shieldBonus * tierMult * lvlMult;
      }
      if (cfg.hpBonus) {
        bonusHp += cfg.hpBonus * tierMult * lvlMult;
      }
    });

    const baseShield = 100;
    const baseHp = 100;
    const oldMaxShield = this.maxShield;
    this.maxShield = Math.round(baseShield + bonusShield);
    this.maxHp = Math.round(baseHp + bonusHp);

    if (this.maxShield > oldMaxShield) {
      this.shield = Math.min(this.maxShield, this.shield + (this.maxShield - oldMaxShield));
    } else if (this.shield > this.maxShield) {
      this.shield = this.maxShield;
    }
    if (this.hp > this.maxHp) {
      this.hp = this.maxHp;
    }
  }

  // TÍNH GIÁ BÁN THEO BẬC TIER: Tier 1: basePrice, Tier 2: +1$, Tier 3: +2$, Tier 4: +3$...
  calculateSellPrice(item) {
    if (!item) return 0;
    // ĐỒNG GIÁ BÁN 2$ CHO MỌI TRANG BỊ & MẢNH ĐẤT (CHỐNG LẠM PHÁT)
    return 2;
  }

  // DỜI VÙNG VALI (3x3 TRÁI, PHẢI, LÊN, XUỐNG - YÊU CẦU 5)
  shiftSuitcase(dRow, dCol) {
    // 1. Kiểm tra toàn bộ ô đã mở có nằm trong phạm vi 0..6 khi dời không
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (this.gridUnlocked[r * 7 + c]) {
          const nr = r + dRow;
          const nc = c + dCol;
          if (nr < 0 || nr >= 7 || nc < 0 || nc >= 7) {
            return false;
          }
        }
      }
    }

    // 2. Kiểm tra toàn bộ trang bị có nằm trong 0..6 khi dời không
    for (const it of this.backpackItems) {
      const gDef = GEAR_TYPES[it.type];
      const w = it.w || (gDef ? gDef.w : 1);
      const h = it.h || (gDef ? gDef.h : 1);
      const nr = it.r + dRow;
      const nc = it.c + dCol;
      if (nr < 0 || nr + h > 7 || nc < 0 || nc + w > 7) {
        return false;
      }
    }

    // 3. Thực hiện dời mảng ô đã mở
    const newGrid = new Array(49).fill(false);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (this.gridUnlocked[r * 7 + c]) {
          newGrid[(r + dRow) * 7 + (c + dCol)] = true;
        }
      }
    }
    this.gridUnlocked = newGrid;

    // 4. Dời vị trí toàn bộ trang bị
    this.backpackItems.forEach(it => {
      it.r += dRow;
      it.c += dCol;
    });

    return true;
  }

  unlockStashSlot(slotIdx) {
    if (this.stashUnlocked[slotIdx]) return false;
    const cost = this.stashUnlockCosts[slotIdx] || 10;
    if (this.runCash < cost) return false;
    this.runCash -= cost;
    this.stashUnlocked[slotIdx] = true;
    return true;
  }


  
  getBackpackSynergies() {
    const items = this.backpackItems || [];
    const activeSynergies = [];
    const activeItemUids = new Set();
    const synergyStats = {
      ammoChainWeapons: new Map(),
      deadlyFocusWeapons: new Map(),
      hyperReloadWeapons: new Map(),
      droneLinkWeapons: new Map(),
      aegisFortress: false,
      infernoFirestorm: false,
      superconductor: false,
      perimeterTrap: false
    };

    const isWeapon = (it) => {
      const cfg = GEAR_TYPES[it.type] || ADMIN_GEAR_CONFIG[it.type];
      return cfg && cfg.category === 'weapon';
    };

    // 1. Ammo Chain (Belt + Weapon)
    const belts = items.filter(it => it.type === 'belt');
    const weapons = items.filter(isWeapon);
    let ammoChainPairs = [];
    belts.forEach(belt => {
      weapons.forEach(w => {
        if (areItemsAdjacent(belt, w)) {
          ammoChainPairs.push({ belt, weapon: w });
          activeItemUids.add(belt.uid);
          activeItemUids.add(w.uid);
          const cur = synergyStats.ammoChainWeapons.get(w.uid) || 0;
          synergyStats.ammoChainWeapons.set(w.uid, cur + 1);
        }
      });
    });
    if (ammoChainPairs.length > 0) {
      const weaponNames = [...new Set(ammoChainPairs.map(p => typeof t === 'function' ? t('gear.' + p.weapon.type + '.name', GEAR_TYPES[p.weapon.type]?.name || p.weapon.type) : (GEAR_TYPES[p.weapon.type]?.name || p.weapon.type)))];
      activeSynergies.push({
        id: 'ammo_chain',
        icon: '💥',
        nameKey: 'synergy.ammo_chain.name',
        descKey: 'synergy.ammo_chain.desc',
        count: ammoChainPairs.length,
        targets: weaponNames
      });
    }

    // 2. Deadly Focus (Scope + Bow / Guns / Laser)
    const scopes = items.filter(it => it.type === 'scope');
    const rangedGears = items.filter(it => it.type === 'bow' || it.type === 'firearm' || it.type === 'laser');
    let scopePairs = [];
    scopes.forEach(scope => {
      rangedGears.forEach(w => {
        if (areItemsAdjacent(scope, w)) {
          scopePairs.push({ scope, weapon: w });
          activeItemUids.add(scope.uid);
          activeItemUids.add(w.uid);
          const cur = synergyStats.deadlyFocusWeapons.get(w.uid) || 0;
          synergyStats.deadlyFocusWeapons.set(w.uid, cur + 1);
        }
      });
    });
    if (scopePairs.length > 0) {
      const targetNames = [...new Set(scopePairs.map(p => typeof t === 'function' ? t('gear.' + p.weapon.type + '.name', GEAR_TYPES[p.weapon.type]?.name || p.weapon.type) : (GEAR_TYPES[p.weapon.type]?.name || p.weapon.type)))];
      activeSynergies.push({
        id: 'deadly_focus',
        icon: '🎯',
        nameKey: 'synergy.deadly_focus.name',
        descKey: 'synergy.deadly_focus.desc',
        count: scopePairs.length,
        targets: targetNames
      });
    }

    // 3. Hyper Reload (Speed Loader + Weapon)
    const speedLoaders = items.filter(it => it.type === 'speed_loader');
    let speedPairs = [];
    speedLoaders.forEach(loader => {
      weapons.forEach(w => {
        if (areItemsAdjacent(loader, w)) {
          speedPairs.push({ loader, weapon: w });
          activeItemUids.add(loader.uid);
          activeItemUids.add(w.uid);
          const cur = synergyStats.hyperReloadWeapons.get(w.uid) || 0;
          synergyStats.hyperReloadWeapons.set(w.uid, cur + 1);
        }
      });
    });
    if (speedPairs.length > 0) {
      const targetNames = [...new Set(speedPairs.map(p => typeof t === 'function' ? t('gear.' + p.weapon.type + '.name', GEAR_TYPES[p.weapon.type]?.name || p.weapon.type) : (GEAR_TYPES[p.weapon.type]?.name || p.weapon.type)))];
      activeSynergies.push({
        id: 'hyper_reload',
        icon: '⚡',
        nameKey: 'synergy.hyper_reload.name',
        descKey: 'synergy.hyper_reload.desc',
        count: speedPairs.length,
        targets: targetNames
      });
    }

    // 4. Drone Tactical Link (Drone + Weapon)
    const drones = items.filter(it => it.type === 'drone');
    let dronePairs = [];
    drones.forEach(drone => {
      weapons.forEach(w => {
        if (areItemsAdjacent(drone, w)) {
          dronePairs.push({ drone, weapon: w });
          activeItemUids.add(drone.uid);
          activeItemUids.add(w.uid);
          const cur = synergyStats.droneLinkWeapons.get(w.uid) || 0;
          synergyStats.droneLinkWeapons.set(w.uid, cur + 1);
        }
      });
    });
    if (dronePairs.length > 0) {
      const targetNames = [...new Set(dronePairs.map(p => typeof t === 'function' ? t('gear.' + p.weapon.type + '.name', GEAR_TYPES[p.weapon.type]?.name || p.weapon.type) : (GEAR_TYPES[p.weapon.type]?.name || p.weapon.type)))];
      activeSynergies.push({
        id: 'drone_link',
        icon: '🤖',
        nameKey: 'synergy.drone_link.name',
        descKey: 'synergy.drone_link.desc',
        count: dronePairs.length,
        targets: targetNames
      });
    }

    // 5. Aegis Fortress (Vest + Shield)
    const vests = items.filter(it => it.type === 'vest');
    const shields = items.filter(it => it.type === 'shield');
    let hasAegis = false;
    vests.forEach(v => {
      shields.forEach(s => {
        if (areItemsAdjacent(v, s)) {
          hasAegis = true;
          activeItemUids.add(v.uid);
          activeItemUids.add(s.uid);
        }
      });
    });
    if (hasAegis) {
      synergyStats.aegisFortress = true;
      activeSynergies.push({
        id: 'aegis_fortress',
        icon: '🛡️',
        nameKey: 'synergy.aegis_fortress.name',
        descKey: 'synergy.aegis_fortress.desc',
        count: 1,
        targets: [typeof t === 'function' ? t('gear.vest.name', 'Vest') : 'Vest', typeof t === 'function' ? t('gear.shield.name', 'Shield') : 'Shield']
      });
    }

    // 6. Inferno Firestorm (Molotov + Flamethrower)
    const molotovs = items.filter(it => it.type === 'molotov');
    const flamethrowers = items.filter(it => it.type === 'flamethrower');
    let hasInferno = false;
    molotovs.forEach(m => {
      flamethrowers.forEach(f => {
        if (areItemsAdjacent(m, f)) {
          hasInferno = true;
          activeItemUids.add(m.uid);
          activeItemUids.add(f.uid);
        }
      });
    });
    if (hasInferno) {
      synergyStats.infernoFirestorm = true;
      activeSynergies.push({
        id: 'inferno_firestorm',
        icon: '🔥',
        nameKey: 'synergy.inferno_firestorm.name',
        descKey: 'synergy.inferno_firestorm.desc',
        count: 1,
        targets: [typeof t === 'function' ? t('gear.molotov.name', 'Molotov') : 'Molotov', typeof t === 'function' ? t('gear.flamethrower.name', 'Flamethrower') : 'Flamethrower']
      });
    }

    // 7. Absolute Zero Superconductor (Cryo Grenade + Laser)
    const cryos = items.filter(it => it.type === 'cryo_grenade');
    const lasers = items.filter(it => it.type === 'laser');
    let hasSuper = false;
    cryos.forEach(c => {
      lasers.forEach(l => {
        if (areItemsAdjacent(c, l)) {
          hasSuper = true;
          activeItemUids.add(c.uid);
          activeItemUids.add(l.uid);
        }
      });
    });
    if (hasSuper) {
      synergyStats.superconductor = true;
      activeSynergies.push({
        id: 'superconductor',
        icon: '❄️',
        nameKey: 'synergy.superconductor.name',
        descKey: 'synergy.superconductor.desc',
        count: 1,
        targets: [typeof t === 'function' ? t('gear.cryo_grenade.name', 'Cryo Grenade') : 'Cryo Grenade', typeof t === 'function' ? t('gear.laser.name', 'Laser') : 'Laser']
      });
    }

    // 8. Perimeter Trapfield (Barrier + Landmine)
    const barriers = items.filter(it => it.type === 'barrier');
    const landmines = items.filter(it => it.type === 'landmine');
    let hasTrap = false;
    barriers.forEach(b => {
      landmines.forEach(lm => {
        if (areItemsAdjacent(b, lm)) {
          hasTrap = true;
          activeItemUids.add(b.uid);
          activeItemUids.add(lm.uid);
        }
      });
    });
    if (hasTrap) {
      synergyStats.perimeterTrap = true;
      activeSynergies.push({
        id: 'perimeter_trap',
        icon: '💣',
        nameKey: 'synergy.perimeter_trap.name',
        descKey: 'synergy.perimeter_trap.desc',
        count: 1,
        targets: [typeof t === 'function' ? t('gear.barrier.name', 'Barrier') : 'Barrier', typeof t === 'function' ? t('gear.landmine.name', 'Landmine') : 'Landmine']
      });
    }

    return { activeSynergies, activeItemUids, synergyStats };
  }

  isGridMaxed() {
    if (!this.gridUnlocked || !Array.isArray(this.gridUnlocked)) return false;
    return this.gridUnlocked.filter(Boolean).length >= 49;
  }

  rollShop(deduct = true) {
    // 1. TỰ ĐỘNG BÁN: Thu hồi và hoàn tiền toàn bộ các trang bị còn lại trong 3 ô shop
    let autoSoldCash = 0;
    let autoSoldCount = 0;
    this.shopSlots.forEach(it => {
      if (it) {
        autoSoldCash += this.calculateSellPrice(it);
        autoSoldCount++;
      }
    });

    // Tính khả năng chi trả trước khi thực hiện giao dịch (tiền hiện có + tiền thu hồi shop cũ)
    const availableCash = Number(this.runCash || 0) + autoSoldCash;
    const cost = Number(this.refreshCost || 10);
    if (deduct && availableCash < cost) {
      return false;
    }

    // Hoàn tất thu hồi và trừ phí
    if (autoSoldCount > 0) {
      this.runCash = Number(this.runCash || 0) + autoSoldCash;
      this._lastAutoSoldInfo = { count: autoSoldCount, cash: autoSoldCash };
    } else {
      this._lastAutoSoldInfo = null;
    }

    if (deduct) {
      this.runCash = Math.max(0, Number(this.runCash || 0) - cost);
    }

    // 2. TIERED ROLL: Chỉ roll ra các trang bị nằm trong Bộ Trang Bị (Loadout) đã chọn trước trận
    const allowedTypes = (this.meta && this.meta.equippedLoadout && this.meta.equippedLoadout.length > 0)
      ? this.meta.equippedLoadout.filter(t => GEAR_TYPES[t])
      : Object.keys(GEAR_TYPES);

    const bpTiers = this.backpackItems.map(it => it.tier || 1);
    const minTierInBp = bpTiers.length > 0 ? Math.min(...bpTiers) : 1;
    const maxTierInBp = bpTiers.length > 0 ? Math.min(10, Math.max(...bpTiers)) : 1;

    // Loại trừ trang bị đã max Lv10 khỏi lượt roll
    const maxedTypes = this.backpackItems.filter(it => (it.tier || 1) >= 10).map(it => it.type);
    let effectiveAllowedTypes = allowedTypes.filter(t => !maxedTypes.includes(t));
    if (effectiveAllowedTypes.length === 0) effectiveAllowedTypes = allowedTypes;

    let candidatePool = effectiveAllowedTypes.length > 0 ? effectiveAllowedTypes : allowedTypes;
    if (!candidatePool || candidatePool.length === 0) {
      candidatePool = Object.keys(GEAR_TYPES);
    }

    for (let slotIdx = 0; slotIdx < 3; slotIdx++) {
      // YÊU CẦU: Khi người chơi đã mở khóa tối đa ô vali (49/49) -> BỎ HOÀN TOÀN khả năng roll ra ô đất
      const gridMaxed = this.isGridMaxed();
      const unlockedCount = this.gridUnlocked.filter(Boolean).length;
      let landChance = 0;
      if (!gridMaxed) {
        if (unlockedCount <= 16) {
          landChance = 0.35; // Giai đoạn đầu mở rộng nhanh
        } else if (unlockedCount < 30) {
          landChance = 0.22;
        } else {
          landChance = 0.14;
        }
      }
      // Đảm bảo ở Wave 1 khi vali mới 9 ô, slot thứ 3 chắc chắn có 1 ô đất để người chơi mở rộng
      const isInitialWave1NeedLand = (this.wave === 1 && unlockedCount <= 9 && slotIdx === 2);
      const isLand = !gridMaxed && (isInitialWave1NeedLand || Math.random() < landChance);

      if (isLand) {
        const shapeList = (typeof LAND_TILE_SHAPES !== 'undefined' && Array.isArray(LAND_TILE_SHAPES)) ? LAND_TILE_SHAPES : [];
        const shape = shapeList[Math.floor(Math.random() * shapeList.length)] || { id: 'square_2x2', name: 'Square 2x2', w: 2, h: 2 };
        this.shopSlots[slotIdx] = {
          isLand: true,
          uid: 'land_' + Math.random().toString(36).substr(2, 9),
          id: shape.id,
          name: shape.name,
          w: shape.w,
          h: shape.h,
          slotIndex: slotIdx
        };
      } else {
        // Chọn loại trang bị từ candidatePool dựa theo trọng số ADMIN_GEAR_CONFIG
        let totalRollWeight = 0;
        const weightedTypes = candidatePool.map(t => {
          const rw = ADMIN_GEAR_CONFIG[t]?.rollWeight || 10;
          totalRollWeight += rw;
          return { type: t, weight: rw };
        });
        let rollW = Math.random() * (totalRollWeight || 1);
        let randType = candidatePool[0] || 'dagger';
        for (const wt of weightedTypes) {
          rollW -= wt.weight;
          if (rollW <= 0) { randType = wt.type; break; }
        }

        // TÍNH TOÁN CẤP ĐỘ (TIER) RIÊNG BIỆT CHO TỪNG LOẠI TRANG BỊ (CHỐNG NHẢY CẤP / SKIPPING):
        // Cấp roll ra phải bám sát cấp độ hiện tại của chính món trang bị đó trong vali và hàng dự bị,
        // tuyệt đối không dùng maxTier chung của toàn bộ balo khiến dao găm lv6 bị nhảy cóc lên lv10.
        const existingGears = [
          ...this.backpackItems,
          ...(this.stashSlots ? this.stashSlots.filter(Boolean) : [])
        ].filter(it => it && it.type === randType);

        let rolledTier = 1;
        if (existingGears.length === 0) {
          // Chưa sở hữu món này: 90% ra Cấp 1, 10% ra Cấp 2
          rolledTier = Math.random() < 0.1 ? 2 : 1;
        } else {
          const curTypeTier = Math.max(...existingGears.map(it => it.tier || 1));
          if (curTypeTier >= 10) {
            rolledTier = 10;
          } else {
            // Trọng số roll hợp lý để người chơi ghép sao:
            // - Cấp hiện tại (curTypeTier): 58% (ghép trực tiếp lên curTypeTier + 1)
            // - Cấp - 1: 24%
            // - Cấp - 2: 10%
            // - Cấp + 1 (Lucky roll): 5% (tối đa chỉ được +1 so với hiện có)
            // - Cấp 1: 3%
            const tierWeights = [];
            let totalW = 0;
            tierWeights.push({ tier: curTypeTier, weight: 58 });
            totalW += 58;
            if (curTypeTier > 1) {
              tierWeights.push({ tier: curTypeTier - 1, weight: 24 });
              totalW += 24;
            }
            if (curTypeTier > 2) {
              tierWeights.push({ tier: curTypeTier - 2, weight: 10 });
              totalW += 10;
            }
            if (curTypeTier < 10) {
              tierWeights.push({ tier: curTypeTier + 1, weight: 5 });
              totalW += 5;
            }
            if (curTypeTier > 3) {
              tierWeights.push({ tier: 1, weight: 3 });
              totalW += 3;
            }

            const randVal = Math.random() * totalW;
            let cumulative = 0;
            for (const tw of tierWeights) {
              cumulative += tw.weight;
              if (randVal <= cumulative) {
                rolledTier = tw.tier;
                break;
              }
            }
            // Khống chế trần an toàn tuyệt đối: không bao giờ vượt quá curTypeTier + 1
            rolledTier = Math.min(10, Math.min(curTypeTier + 1, Math.max(1, rolledTier)));
          }
        }

        const gInfo = GEAR_TYPES[randType] || { w: 1, h: 1, name: randType };
        this.shopSlots[slotIdx] = {
          isLand: false,
          uid: 'gear_' + Math.random().toString(36).substr(2, 9),
          type: randType,
          tier: rolledTier,
          w: gInfo.w || 1,
          h: gInfo.h || 1,
          slotIndex: slotIdx,
          lastShotTime: 0
        };
      }
    }
    return true;
  }

  calculateBuffs() {
    const isEn = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'en') === 'en';
    const buffs = [];
    let beltCount = 0;
    let vestCount = 0;
    let firearmCount = 0;
    let laserCount = 0;

    this.backpackItems.forEach(item => {
      if (item.type === 'belt') beltCount++;
      if (item.type === 'vest') vestCount++;
      if (item.type === 'firearm' || item.type === 'dagger') firearmCount++;
      if (item.type === 'laser') laserCount++;
    });

    if (beltCount > 0) {
      buffs.push({
        icon: '🥋',
        text: isEn ? ('Adjacent Weapon ATK +' + (beltCount * 12) + '%') : ('Vũ khí tiếp giáp Thắt Lưng: ATK +' + (beltCount * 12) + '%')
      });
    }
    if (laserCount > 0) {
      buffs.push({
        icon: '★',
        text: isEn ? ('Laser Cannons ATK +' + (laserCount * 15) + '%') : ('Pháo Laser: ATK +' + (laserCount * 15) + '%')
      });
    }
    if (vestCount > 0) {
      buffs.push({
        icon: '🦺',
        text: isEn
          ? ('Bulletproof Vest DMG Reflection +' + Math.round(vestCount * 35 * this.perkMultipliers.vestReflection) + '%')
          : ('Áo Giáp Chống Đạn: Phản đòn +' + Math.round(vestCount * 35 * this.perkMultipliers.vestReflection) + '%')
      });
    }
    if (firearmCount > 0) {
      buffs.push({
        icon: '🔫',
        text: isEn
          ? ('Firearm ATK +' + (firearmCount * 4) + '% (Fire rate x' + this.perkMultipliers.firearmRate.toFixed(2) + ')')
          : ('Súng Lục / Tiểu Liên: ATK +' + (firearmCount * 4) + '% (Tốc độ bắn x' + this.perkMultipliers.firearmRate.toFixed(2) + ')')
      });
    }

    // Tích hợp toàn bộ Nội Tại Ẩn / Tiếp Giáp (Hidden Synergies)
    if (typeof this.getBackpackSynergies === 'function') {
      const synData = this.getBackpackSynergies();
      if (synData && synData.activeSynergies) {
        synData.activeSynergies.forEach(syn => {
          const synName = typeof t === 'function' ? t(syn.nameKey, syn.id) : syn.id;
          const synDesc = typeof t === 'function' ? t(syn.descKey, '') : '';
          buffs.push({
            icon: syn.icon || '✨',
            text: '<b>' + synName + '</b>: ' + synDesc
          });
        });
      }
    }

    // Tích hợp toàn bộ Roguelike Perks đã chọn trong ván đấu
    (this.perks || []).forEach(p => {
      const pI18n = (typeof getPerkI18n === 'function') ? getPerkI18n(p) : { title: p.title, desc: p.desc };
      buffs.push({
        icon: p.icon || '★',
        text: '<b>' + pI18n.title + '</b>: ' + pI18n.desc
      });
    });

    return buffs;
  }
}

// ==========================================
// DESERT BATTLE ENGINE (DIRECT HERO-BEAM & NEAREST LOCK AI)
// ==========================================
