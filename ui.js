// ==========================================
// DESERT OUTPOST: UI CONTROLLER & BOOTSTRAP
// ==========================================

class AppController {
  constructor() {
    this.meta = new MetagameState();
    this.run = new InRunState(this.meta);

    this.currentBossIndex = 0;
    this.canvas = document.getElementById('battle-canvas');
    this.battle = new DesertBattleEngine(
      this.canvas,
      this.run,
      () => this.onWaveClear(),
      (isBreach) => this.onDefeat(isBreach),
      () => this.showLevelUpModal()
    );

    this.dragItem = null;
    this.ghostAvatar = null;
    this.selectedItem = null;
    this.toastTimer = null;
    this.isAdjustingMidWave = false;

    this.initDOM();
    this.bindEvents();
    this.initYouTubeSDK();
    this.initLanguage();
    this.initTutorial();
    if (typeof OutpostSprites !== 'undefined' && typeof OutpostSprites.preloadBaseGears === 'function' && typeof GEAR_TYPES !== 'undefined') {
      OutpostSprites.preloadBaseGears(Object.keys(GEAR_TYPES), () => {
        if (this.battleScreen && !this.battleScreen.classList.contains('hidden')) {
          this.renderBackpack();
        }
        if (typeof this.renderLobbyArsenal === 'function') this.renderLobbyArsenal();
      });
    }
    this.renderLobby();
  }


  // --- LANGUAGE / i18n SYSTEM ---
  initLanguage() {
    if (typeof applyLanguageToDOM === 'function') {
      applyLanguageToDOM();
    }
    if (typeof updateGearTypesI18n === 'function') {
      updateGearTypesI18n();
    }

    const btnLang = document.getElementById('btn-lang-toggle');
    if (btnLang) {
      btnLang.onclick = () => {
        const nextLang = toggleLanguage();
        updateGearTypesI18n();
        this.refreshAllText();
        const msg = nextLang === 'en' ? '🌐 Switched to English language!' : '🌐 Đã chuyển sang Tiếng Việt!';
        this.showToast(msg);
        sfx.playTone(440, 'sine', 0.08, 0.1);
      };
    }
  }

  refreshAllText() {
    if (typeof applyLanguageToDOM === 'function') {
      applyLanguageToDOM();
    }
    if (typeof updateGearTypesI18n === 'function') {
      updateGearTypesI18n();
    }
    this.renderLobby();
    this.renderLobbyArsenal();
    this.renderBattleTabLoadout();
    this.renderMilestoneProgress();
    this.renderBackpack();
    this.renderRankTab();
    if (this.modalPause && !this.modalPause.classList.contains('hidden')) {
      this.renderPauseMenu();
    }
    if (this.renderTutorialStep && !document.getElementById('modal-tutorial')?.classList.contains('hidden')) {
      this.renderTutorialStep();
    }
  }

  // --- TUTORIAL / ONBOARDING SYSTEM ---
  initTutorial() {
    this.tutCurrentStep = 0;
    this.tutSteps = [
      {
        icon: '🎒',
        titleKey: 'tut.step1_title',
        descKey: 'tut.step1_desc'
      },
      {
        icon: '⭐',
        titleKey: 'tut.step2_title',
        descKey: 'tut.step2_desc'
      },
      {
        icon: '🛒',
        titleKey: 'tut.step3_title',
        descKey: 'tut.step3_desc'
      },
      {
        icon: '⚔️',
        titleKey: 'tut.step4_title',
        descKey: 'tut.step4_desc'
      }
    ];

    const btnOpenTut = document.getElementById('btn-tutorial-open');
    const btnCloseTut = document.getElementById('btn-close-tutorial-x');
    const btnSkip = document.getElementById('btn-tut-skip');
    const btnNext = document.getElementById('btn-tut-next');
    const btnPrev = document.getElementById('btn-tut-prev');
    const btnStart = document.getElementById('btn-tut-start');

    if (btnOpenTut) {
      btnOpenTut.onclick = () => this.startGameplayTutorial(true);
    }
    if (btnCloseTut) {
      btnCloseTut.onclick = () => this.closeTutorial();
    }
    if (btnSkip) {
      btnSkip.onclick = () => this.closeTutorial();
    }
    if (btnStart) {
      btnStart.onclick = () => this.closeTutorial();
    }
    if (btnNext) {
      btnNext.onclick = () => {
        if (this.tutCurrentStep < this.tutSteps.length - 1) {
          this.tutCurrentStep++;
          this.renderTutorialStep();
          sfx.playTone(320, 'sine', 0.05, 0.08);
        }
      };
    }
    if (btnPrev) {
      btnPrev.onclick = () => {
        if (this.tutCurrentStep > 0) {
          this.tutCurrentStep--;
          this.renderTutorialStep();
          sfx.playTone(280, 'sine', 0.05, 0.08);
        }
      };
    }

    document.querySelectorAll('.tut-dot').forEach(dot => {
      dot.onclick = () => {
        const step = parseInt(dot.getAttribute('data-step') || '0', 10);
        this.tutCurrentStep = step;
        this.renderTutorialStep();
      };
    });

    // Auto open interactive gameplay walkthrough on first launch
    try {
      const done = localStorage.getItem('desert_outpost_gameplay_tut_done');
      if (!done) {
        setTimeout(() => this.startGameplayTutorial(false), 700);
      }
    } catch(e) {}
  }

  closeTutorial() {
    document.getElementById('modal-tutorial')?.classList.add('hidden');
    try {
      localStorage.setItem('desert_outpost_tutorial_done', 'true');
    } catch(e) {}
    sfx.playTone(300, 'sine', 0.08, 0.1);
  }

  renderTutorialStep() {
    const stepData = this.tutSteps[this.tutCurrentStep];
    if (!stepData) return;

    const iconEl = document.getElementById('tut-slide-icon');
    const titleEl = document.getElementById('tut-slide-title');
    const descEl = document.getElementById('tut-slide-desc');
    const btnPrev = document.getElementById('btn-tut-prev');
    const btnNext = document.getElementById('btn-tut-next');
    const btnStart = document.getElementById('btn-tut-start');

    if (iconEl) iconEl.textContent = stepData.icon;
    if (titleEl) titleEl.textContent = typeof t === 'function' ? t(stepData.titleKey) : stepData.titleKey;
    if (descEl) descEl.textContent = typeof t === 'function' ? t(stepData.descKey) : stepData.descKey;

    // Dots indicator
    document.querySelectorAll('.tut-dot').forEach((dot, idx) => {
      if (idx === this.tutCurrentStep) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });

    // Prev button visibility
    if (btnPrev) {
      if (this.tutCurrentStep > 0) {
        btnPrev.classList.remove('hidden');
      } else {
        btnPrev.classList.add('hidden');
      }
    }

    // Next vs Start button
    if (this.tutCurrentStep === this.tutSteps.length - 1) {
      if (btnNext) btnNext.classList.add('hidden');
      if (btnStart) btnStart.classList.remove('hidden');
    } else {
      if (btnNext) btnNext.classList.remove('hidden');
      if (btnStart) btnStart.classList.add('hidden');
    }
  }

  // --- YOUTUBE PLAYABLES CLOUD SAVE & SDK LIFECYCLE ---
  initYouTubeSDK() {
    try {
      // 1. YouTube Playables gameReady()
      if (typeof window !== 'undefined' && window.ytgame && window.ytgame.game && typeof window.ytgame.game.firstFrameReady === 'function') {
        try { window.ytgame.game.firstFrameReady(); } catch(e){}
      }
      if (typeof window !== 'undefined' && window.YT && window.YT.playable && typeof window.YT.playable.gameReady === 'function') {
        window.YT.playable.gameReady();
        console.log('[YouTube Playables] gameReady() active');
      }

      // 2. Audio Mute Sync
      if (typeof window !== 'undefined' && window.YT && window.YT.playable && typeof window.YT.playable.onAudioMuted === 'function') {
        window.YT.playable.onAudioMuted((isMuted) => {
          sfx.enabled = !isMuted;
          const sndImg = document.getElementById('img-sound-icon');
          if (sndImg) sndImg.src = sfx.enabled ? 'assets/icons/sound_on.png' : 'assets/icons/sound_off.png';
        });
      }

      // 3. YouTube Cloud Save: loadData()
      if (typeof window !== 'undefined' && window.YT && window.YT.playable && typeof window.YT.playable.loadData === 'function') {
        window.YT.playable.loadData().then((savedStr) => {
          if (savedStr && typeof savedStr === 'string' && savedStr.startsWith('DS_')) {
            console.log('[YouTube Playables] Đã tìm thấy dữ liệu Cloud Save của Account YouTube, tự động nạp...');
            this.loadFromSaveCode(savedStr, true);
          }
        }).catch(err => {
          console.log('[YouTube Playables] No cloud save found or standalone mode:', err);
        });
      }
    } catch (e) {
      console.warn('[YouTube Playables SDK init]', e);
    }
  }

  saveToYouTubeCloud() {
    try {
      if (typeof window !== 'undefined' && window.YT && window.YT.playable && typeof window.YT.playable.saveData === 'function') {
        const code = this.meta ? this.meta.generateSaveCode() : '';
        if (!code) return;
        window.YT.playable.saveData(code).then(() => {
          console.log('[YouTube Playables] Cloud Save synced');
        }).catch(err => {
          console.warn('[YouTube Playables] saveData error:', err);
        });
      }
    } catch (e) {
      console.warn('[YouTube Playables saveData]', e);
    }
  }

  initDOM() {
    this.viewLobby = document.getElementById('view-lobby');
    this.viewBackpack = document.getElementById('view-backpack');
    this.viewBattle = document.getElementById('view-battle');

    this.backpackGridBoard = document.getElementById('backpack-grid-board');
    this.gridCellsLayer = document.getElementById('grid-cells-layer');
    this.gridItemsLayer = document.getElementById('grid-items-layer');

    // Lobby mode selector
    this.btnLobbyMode = document.getElementById('btn-lobby-mode');
    this.lobbyModeBadge = document.getElementById('lobby-mode-badge');
    this.backpackModeIndicator = document.getElementById('backpack-mode-indicator');

    // 4 Shift buttons
    this.btnShiftLeft = document.getElementById('btn-shift-left');
    this.btnShiftUp = document.getElementById('btn-shift-up');
    this.btnShiftDown = document.getElementById('btn-shift-down');
    this.btnShiftRight = document.getElementById('btn-shift-right');

    // Stash bench slots (5 slots)
    this.stashSlotsEls = [
      document.getElementById('stash-slot-0'),
      document.getElementById('stash-slot-1'),
      document.getElementById('stash-slot-2'),
      document.getElementById('stash-slot-3'),
      document.getElementById('stash-slot-4')
    ];

    this.shopSlotsEls = [
      document.getElementById('shop-slot-0'),
      document.getElementById('shop-slot-1'),
      document.getElementById('shop-slot-2')
    ];
    this.sellZoneEl = document.getElementById('sell-drop-zone');
    this.modalBuffs = document.getElementById('modal-buff-list');
    this.modalPause = document.getElementById('modal-battle-pause');
    this.modalVictory = document.getElementById('modal-victory');
    this.modalDefeat = document.getElementById('modal-defeat');
    this.modalRevive = document.getElementById('modal-revive');
    this.modalAd = document.getElementById('ad-simulator');
    this.modalLevelup = document.getElementById('modal-levelup');
    this.levelupChoicesContainer = document.getElementById('levelup-choices-container');

    // Lobby Elements
    this.arsenalDetailedList = document.getElementById('arsenal-detailed-list');
    this.giantBossAvatarWrapper = document.getElementById('giant-boss-avatar-wrapper');
    this.bossNameHeading = document.getElementById('boss-name-heading');
    this.bossLvlBadge = document.getElementById('boss-lvl-badge');
    this.bossSubtitleTag = document.getElementById('boss-subtitle-tag');
    this.bossTraitDesc = document.getElementById('boss-trait-desc');
    this.lobbyMaxWave = document.getElementById('lobby-max-wave');
    this.lobbyMaxScore = document.getElementById('lobby-max-score');
    this.navTabBtns = document.querySelectorAll('.nav-tab-btn');
    this.tabPanes = document.querySelectorAll('.lobby-tab-pane');

    // Setup touch/mouse drag to shift suitcase freely
    this.setupSuitcaseTouchDrag();
  }

  showToast(msg) {
    let toast = document.getElementById('game-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'game-toast';
      document.body.appendChild(toast);
    }
    const actualCost = (this.run && this.run.refreshCost) ? this.run.refreshCost : 10;
    let translatedMsg = msg;
    if (typeof translatedMsg === 'string') {
      translatedMsg = translatedMsg
        .replace(/\{cost\}/g, actualCost)
        .replace(/\{val\}/g, actualCost);
    }
    toast.textContent = translatedMsg;
    toast.className = 'game-toast show';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.className = 'game-toast';
    }, 2200);
  }

  showView(viewName) {
    this.viewLobby.classList.remove('active');
    this.viewBackpack.classList.remove('active');
    this.viewBattle.classList.remove('active');

    const raidBar = document.getElementById('boss-raid-bar');
    if (viewName !== 'battle' && raidBar) {
      raidBar.classList.add('hidden');
    }

    // Hiển thị nút Pause ở góc trên bên phải khi ở trận đấu
    const btnBattlePause = document.getElementById('btn-battle-pause');
    if (btnBattlePause) {
      if (viewName === 'battle') {
        btnBattlePause.classList.remove('hidden');
      } else {
        btnBattlePause.classList.add('hidden');
      }
    }

    const curIcon = document.getElementById('hud-currency-icon');
    const cashVal = document.getElementById('player-cash');

    const lobbyCashTip = typeof t === 'function' ? t('hud.tip_lobby_cash', 'Mafia Gold (Lobby upgrades & chests)') : 'Mafia Gold (Lobby upgrades & chests)';
    const runCashTip = typeof t === 'function' ? t('hud.tip_run_cash', 'Match Cash ($) - Roll shop & stash slots') : 'Match Cash ($) - Roll shop & stash slots';
    if (viewName === 'lobby') {
      this.isAdjustingMidWave = false;
      this.viewLobby.classList.add('active');
      if (curIcon) {
        curIcon.src = 'assets/icons/gold_coin.png';
        curIcon.alt = 'Coin';
        curIcon.title = lobbyCashTip;
      }
      if (cashVal) {
        cashVal.textContent = this.meta.cash;
        cashVal.title = lobbyCashTip;
      }
      this.renderLobby();
    } else if (viewName === 'backpack') {
      this.viewBackpack.classList.add('active');
      if (curIcon) {
        curIcon.src = 'assets/icons/pixel_cash.png';
        curIcon.alt = 'Money';
        curIcon.title = runCashTip;
      }
      if (cashVal) {
        cashVal.textContent = `${this.run.runCash} $`;
        cashVal.title = runCashTip;
      }
      this.renderBackpack();
      this.updateBackpackUI();
    } else if (viewName === 'battle') {
      if (curIcon) {
        curIcon.src = 'assets/icons/pixel_cash.png';
        curIcon.alt = 'Money';
        curIcon.title = runCashTip;
      }
      if (cashVal) {
        cashVal.textContent = `${this.run.runCash} $`;
        cashVal.title = runCashTip;
      }
      // FIX LỖI GHOST BOSS BAR: Luôn ẩn boss bar trước khi vào battle để tránh hiển thị boss wave cũ
      if (raidBar) raidBar.classList.add('hidden');
      this.viewBattle.classList.add('active');
      this.renderBattleUI();
      this.battle.resize();
      // YÊU CẦU 1: Bấm Adjust Backpack rồi bấm Fight lại thì TIẾP TỤC ván đấu, KHÔNG reset từ đầu!
      if (!this.isAdjustingMidWave) {
        this.battle.startWave();
      } else {
        this.battle.state.isPaused = false;
        this.isAdjustingMidWave = false;
        this.showToast(typeof t === 'function' ? t('toast.resume_wave', `Resuming battle Wave ${this.run.wave}!`, { wave: this.run.wave }) : `Resuming battle Wave ${this.run.wave}!`);
      }
    }
  }

  renderLobby() {
    document.getElementById('player-cash').textContent = this.meta.cash;
    document.getElementById('player-gems').textContent = this.meta.gems;
    document.getElementById('player-energy').textContent = `${this.meta.energy}/30`;

    // Render lobby mode badge
    if (this.lobbyModeBadge) {
      if (this.meta.gameMode === 'hardcore') {
        this.lobbyModeBadge.className = 'mode-badge hardcore-mode';
        this.lobbyModeBadge.textContent = typeof t === 'function' ? t('lobby.mode_hardcore_badge', 'Hardcore (Khóa Bán Vali)') : 'Hardcore (Khóa Bán Vali)';
      } else {
        this.lobbyModeBadge.className = 'mode-badge normal-mode';
        this.lobbyModeBadge.textContent = typeof t === 'function' ? t('lobby.mode_normal_badge', 'Thường (Bán Vali: BẬT)') : 'Thường (Bán Vali: BẬT)';
      }
    }

    const rankPlayerWave = document.getElementById('rank-player-wave');
    if (rankPlayerWave) rankPlayerWave.textContent = `Wave ${this.meta.maxWave}`;

    this.renderGiantBoss();
    this.renderBattleTabLoadout();
    this.renderLobbyArsenal();
    this.renderMilestoneProgress();
    if (typeof this.renderDailyBadge === 'function') this.renderDailyBadge();
    this.renderRankTab();
  }

  renderDailyBadge() {
    const badge = document.getElementById('daily-btn-badge');
    if (!badge || !this.meta || typeof this.meta.getUnclaimedDailyCount !== 'function') return;
    const count = this.meta.getUnclaimedDailyCount();
    if (count > 0) {
      badge.textContent = count;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

    // --- CỘT MỐC TIẾN TRÌNH CHIẾN TRƯỜNG (YÊU CẦU 4: BỎ MÙA, THEO MÀN & DIỆT QUÁI/BOSS) ---
  getStageMilestones() {
    return [
      { id: 'w3', target: 3, current: this.meta.maxWave, icon: 'assets/icons/gold_coin.png', reward: '+300 Vàng & +15 Mảnh Dao Găm', claimFn: () => { this.meta.cash += 300; this.meta.materials.dagger = (this.meta.materials.dagger || 0) + 15; } },
      { id: 'w5', target: 5, current: this.meta.maxWave, icon: 'assets/icons/gold_coin.png', reward: '+500 Vàng & +20 Mảnh Súng Lục', claimFn: () => { this.meta.cash += 500; this.meta.materials.firearm = (this.meta.materials.firearm || 0) + 20; } },
      { id: 'b1', target: 1, current: this.meta.bossKills, icon: 'assets/icons/gem.png', reward: '+20 Kim Cương & +20 Mảnh Áo Giáp', claimFn: () => { this.meta.gems += 20; this.meta.materials.vest = (this.meta.materials.vest || 0) + 20; } },
      { id: 'w8', target: 8, current: this.meta.maxWave, icon: 'assets/icons/gold_coin.png', reward: '+800 Vàng & +25 Mảnh Khiên', claimFn: () => { this.meta.cash += 800; this.meta.materials.shield = (this.meta.materials.shield || 0) + 25; } },
      { id: 'w10', target: 10, current: this.meta.maxWave, icon: 'assets/icons/gold_coin.png', reward: '+1.000 Vàng & +30 Mảnh Bom Xăng', claimFn: () => { this.meta.cash += 1000; this.meta.materials.molotov = (this.meta.materials.molotov || 0) + 30; } },
      { id: 'b2', target: 2, current: this.meta.bossKills, icon: getGearIconPath('bow', 1), reward: '+35 Kim Cương & +30 Mảnh Cung Nỏ', claimFn: () => { this.meta.gems += 35; this.meta.materials.bow = (this.meta.materials.bow || 0) + 30; } },
      { id: 'w13', target: 13, current: this.meta.maxWave, icon: 'assets/icons/gold_coin.png', reward: '+1.200 Vàng & +35 Mảnh Pháo Laser', claimFn: () => { this.meta.cash += 1200; this.meta.materials.laser = (this.meta.materials.laser || 0) + 35; } },
      { id: 'w15', target: 15, current: this.meta.maxWave, icon: 'assets/icons/chest_gold.png', reward: 'Hòm Hoàng Kim Bố Già (+120 Mảnh) & +2.000 Vàng & +50 💎', claimFn: () => { this.meta.cash += 2000; this.meta.gems += 50; this.meta.materials.bow = (this.meta.materials.bow || 0) + 60; this.meta.materials.laser = (this.meta.materials.laser || 0) + 60; } },
      { id: 'w20', target: 20, current: this.meta.maxWave, icon: 'assets/icons/chest_gold.png', reward: '+3.500 Vàng & +80 Kim Cương', claimFn: () => { this.meta.cash += 3500; this.meta.gems += 80; } },
      { id: 'w25', target: 25, current: this.meta.maxWave, icon: 'assets/icons/chest_gold.png', reward: '+5.000 Vàng & +120 Kim Cương', claimFn: () => { this.meta.cash += 5000; this.meta.gems += 120; } },
      { id: 'w30', target: 30, current: this.meta.maxWave, icon: 'assets/icons/chest_gold.png', reward: '+8.000 Vàng & +200 Kim Cương', claimFn: () => { this.meta.cash += 8000; this.meta.gems += 200; } },
      { id: 'w35', target: 35, current: this.meta.maxWave, icon: 'assets/icons/chest_gold.png', reward: '+15.000 Vàng & +500 Kim Cương', claimFn: () => { this.meta.cash += 15000; this.meta.gems += 500; } },
      { id: 'k50', target: 50, current: this.meta.monsterKills, icon: 'assets/icons/chest_wood.png', reward: '+300 Vàng & +15 Mảnh Rào Chắn', claimFn: () => { this.meta.cash += 300; this.meta.materials.barrier = (this.meta.materials.barrier || 0) + 15; } },
      { id: 'k150', target: 150, current: this.meta.monsterKills, icon: 'assets/icons/chest_silver.png', reward: '+600 Vàng & +25 Mảnh Thắt Lưng', claimFn: () => { this.meta.cash += 600; this.meta.materials.belt = (this.meta.materials.belt || 0) + 25; } },
      { id: 'k300', target: 300, current: this.meta.monsterKills, icon: 'assets/icons/chest_gold.png', reward: '+50 Kim Cương & Hòm Bạc Tinh Anh', claimFn: () => { this.meta.gems += 50; this.meta.materials.bow = (this.meta.materials.bow || 0) + 35; this.meta.materials.laser = (this.meta.materials.laser || 0) + 35; } }
    ];
  }

  renderMilestoneProgress() {
    const ptsTextEl = document.getElementById('milestone-pts-text');
    const fillEl = document.getElementById('milestone-bar-fill');
    const badgeEl = document.getElementById('milestone-btn-badge');

    const milestones = this.getStageMilestones();
    const claimed = this.meta.claimedMilestones || [];
    const completedCount = milestones.filter(m => (m.current || 0) >= m.target).length;
    const hasUnclaimed = milestones.some(m => (m.current || 0) >= m.target && !claimed.includes(m.id));

    if (ptsTextEl) ptsTextEl.textContent = `${completedCount} / ${milestones.length} ${typeof t === 'function' ? t('lobby.milestones_unit', 'Mốc') : 'Mốc'}`;
    if (fillEl) fillEl.style.width = `${Math.min(100, (completedCount / milestones.length) * 100)}%`;

    if (badgeEl) {
      if (hasUnclaimed) badgeEl.classList.remove('hidden');
      else badgeEl.classList.add('hidden');
    }
  }

    openDailyModal() {
    if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();
    const modal = document.getElementById('modal-daily-quests');
    if (!modal) return;
    modal.classList.remove('hidden');
    this.renderDailyModal();
    sfx.playTone(420, 'sine', 0.06, 0.08);
  }

  renderDailyModal() {
    if (!this.meta || typeof this.meta.ensureDailyReset !== 'function') return;
    this.meta.ensureDailyReset();

    const loginGrid = document.getElementById('daily-login-grid');
    if (loginGrid) {
      loginGrid.innerHTML = '';
      const rewards = this.meta.getDailyLoginRewards();
      const canClaim = this.meta.canClaimLoginToday();
      const streak = this.meta.daily.loginStreak || 0;
      const activeIdx = canClaim ? (streak % 7) : -1;

      rewards.forEach((rw, idx) => {
        const isClaimed = idx < streak;
        const isToday = idx === activeIdx;
        const card = document.createElement('div');
        card.className = `daily-day-card${isClaimed ? ' claimed' : ''}${isToday ? ' active-today' : ''}`;
        const dayLbl = typeof t === 'function' ? t('daily.day_n', `Day ${rw.day}`, { d: rw.day }) : `Day ${rw.day}`;
        const rwUnit = typeof t === 'function' ? t('daily.rw_' + rw.type, rw.type) : rw.type;
        const statusTxt = isClaimed
          ? (typeof t === 'function' ? t('daily.claimed', 'Claimed') : 'Claimed')
          : (isToday ? (typeof t === 'function' ? t('daily.tap_claim', 'Claim') : 'Claim') : `+${rw.amount}`);
        card.innerHTML = `
          <div class="dd-day">${dayLbl}</div>
          <div class="dd-amount">+${rw.amount} ${rwUnit}</div>
          <div class="dd-status">${statusTxt}</div>
        `;
        if (isToday) {
          card.onclick = () => {
            const res = this.meta.claimLoginDay();
            if (res) {
              this.showToast(typeof t === 'function' ? t('toast.daily_login_claimed', `Day ${res.day} Check-In: +${res.amount}!`, { d: res.day, amount: res.amount }) : `Day ${res.day} Check-In: +${res.amount}!`);
              this.renderLobby();
              this.renderDailyModal();
            }
          };
        }
        loginGrid.appendChild(card);
      });
    }

    const questsList = document.getElementById('daily-quests-list');
    if (questsList) {
      questsList.innerHTML = '';
      const quests = this.meta.getDailyQuestsConfig();
      const progress = this.meta.daily.dailyProgress || {};
      const claimedIds = this.meta.daily.claimedDailyIds || [];

      quests.forEach(q => {
        const cur = Math.min(q.target, progress[q.metric] || 0);
        const pct = Math.min(100, Math.round((cur / q.target) * 100));
        const isDone = cur >= q.target;
        const isClaimed = claimedIds.includes(q.id);
        const titleTxt = typeof t === 'function' ? t(`daily.quest_${q.metric}`, `${q.metric} (${q.target})`, { target: q.target }) : `${q.metric} (${q.target})`;
        const rwUnit = typeof t === 'function' ? t('daily.rw_' + q.rewardType, q.rewardType) : q.rewardType;

        const row = document.createElement('div');
        row.className = `daily-quest-row${isDone ? ' ready' : ''}${isClaimed ? ' claimed' : ''}`;
        row.innerHTML = `
          <div class="dq-info">
            <div class="dq-title">${titleTxt}</div>
            <div class="dq-progress-wrap">
              <div class="dq-progress-bar"><div class="dq-progress-fill" style="width:${pct}%"></div></div>
              <span class="dq-progress-txt">${cur}/${q.target}</span>
            </div>
          </div>
          <button class="btn dq-claim-btn" ${(!isDone || isClaimed) ? 'disabled' : ''}>
            ${isClaimed
              ? (typeof t === 'function' ? t('daily.claimed', 'Claimed') : 'Claimed')
              : `+${q.rewardAmount} ${rwUnit}`}
          </button>
        `;
        const btn = row.querySelector('.dq-claim-btn');
        if (btn && isDone && !isClaimed) {
          btn.onclick = () => {
            const res = this.meta.claimDailyQuest(q.id);
            if (res) {
              this.showToast(typeof t === 'function' ? t('toast.daily_quest_claimed', `Quest reward: +${res.rewardAmount}!`, { amount: res.rewardAmount }) : `Quest reward: +${res.rewardAmount}!`);
              this.renderLobby();
              this.renderDailyModal();
            }
          };
        }
        questsList.appendChild(row);
      });
    }
  }

  openMilestonesModal() {
    if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();
    const modal = document.getElementById('modal-milestones');
    if (!modal) return;
    modal.classList.remove('hidden');

    const curWaveEl = document.getElementById('modal-milestone-cur-wave');
    if (curWaveEl) curWaveEl.textContent = this.meta.maxWave;
    const curKillsEl = document.getElementById('modal-milestone-kills');
    if (curKillsEl) curKillsEl.textContent = this.meta.monsterKills || 0;

    const listEl = document.getElementById('milestone-tiers-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const milestones = this.getStageMilestones();
    const claimed = this.meta.claimedMilestones || [];

    milestones.forEach(mItem => {
      const card = document.createElement('div');
      const isReached = (mItem.current || 0) >= mItem.target;
      const isClaimed = claimed.includes(mItem.id);
      
      card.className = `m-row-item ${isClaimed ? 'is-claimed' : (isReached ? 'is-ready' : 'is-locked')}`;

      const pct = Math.min(100, Math.floor(((mItem.current || 0) / mItem.target) * 100));

      const claimedLabel = typeof t === 'function' ? t('milestone.claimed', 'ĐÃ NHẬN') : 'ĐÃ NHẬN';
      const claimBtnLabel = typeof t === 'function' ? t('milestone.claim', 'NHẬN') : 'NHẬN';
      const targetLabel = typeof t === 'function' ? t('milestone.target_label', `Mục tiêu: ${mItem.target}`, { target: mItem.target }) : `Mục tiêu: ${mItem.target}`;
      const mTitle = typeof t === 'function' ? t('milestone.' + mItem.id + '.title', mItem.id) : mItem.id;
      const mReward = typeof t === 'function' ? t('milestone.' + mItem.id + '.reward', mItem.reward) : mItem.reward;

      let actionHtml = '';
      if (isClaimed) {
        actionHtml = '<span class="m-btn-claimed">' + claimedLabel + '</span>';
      } else if (isReached) {
        actionHtml = '<button class="m-btn-claim-action" data-id="' + mItem.id + '">' + claimBtnLabel + '</button>';
      } else {
        actionHtml = '<span class="m-pill-progress">' + (mItem.current || 0) + '/' + mItem.target + '</span>';
      }

      card.innerHTML = `
        <div class="m-icon-box"><img src="${mItem.icon}" class="m-pixel-img" alt=""></div>
        <div class="m-detail-box">
          <div class="m-detail-header">
            <span class="m-detail-title">${mTitle}</span>
            <span class="m-detail-target">${targetLabel}</span>
          </div>
          <div class="m-detail-reward">${mReward}</div>
          <div class="m-row-bar-track">
            <div class="m-row-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="m-action-box">
          ${actionHtml}
        </div>
      `;

      listEl.appendChild(card);
    });

    listEl.querySelectorAll('.m-btn-claim-action').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const target = milestones.find(m => m.id === id);
        if (target && !this.meta.claimedMilestones.includes(id)) {
          this.meta.claimedMilestones.push(id);
          target.claimFn();
          this.meta.save();
          sfx.victory();
          const claimedTitle = typeof t === 'function' ? t('milestone.' + target.id + '.title', target.id) : target.id;
          const claimedMsg = typeof t === 'function' ? t('toast.milestone_claimed', ('🎁 Claimed milestone [' + claimedTitle + ']!'), { title: claimedTitle }) : ('🎁 Claimed milestone [' + claimedTitle + ']!');
          this.showToast(claimedMsg);
          this.renderLobby();
          this.openMilestonesModal();
        }
      };
    });
  }

  // --- CLUB LEADERBOARD & BẢNG XẾP HẠNG MAFIA ---
  renderRankTab() {
    const score = this.meta.highScore || 0;

    // 1. DYNAMIC LEADERBOARD SORTING - Places player at exact rank based on high score
    const baseCompetitors = [
      { name: 'Don Vito Corleone', clan: 'The Syndicate', wave: 242, score: 2850000, isPlayer: false },
      { name: 'Yamamoto Chizuru', clan: 'Tokyo Neon', wave: 218, score: 2120000, isPlayer: false },
      { name: 'Mech GM-X Titan', clan: 'Cyber Core', wave: 195, score: 1680000, isPlayer: false },
      { name: 'Tony Montana', clan: 'Scarface Cartel', wave: 140, score: 950000, isPlayer: false },
      { name: 'Heisenberg', clan: 'Blue Crystal', wave: 115, score: 820000, isPlayer: false },
      { name: 'Tommy Shelby', clan: 'Peaky Blinders', wave: 95, score: 680000, isPlayer: false },
      { name: 'John Wick', clan: 'Continental Hotel', wave: 80, score: 540000, isPlayer: false },
      { name: 'Michael Corleone', clan: 'Five Families', wave: 65, score: 420000, isPlayer: false },
      { name: 'Frank Costello', clan: 'Wall Street Mob', wave: 45, score: 310000, isPlayer: false }
    ];

    const playerEntry = {
      name: `⭐ ${typeof t === 'function' ? t('lb.player_you', 'Bạn') : 'Bạn'} (Capo Black Gold)`,
      clan: 'Black Gold Citadel',
      wave: this.meta.maxWave || 1,
      score: score,
      isPlayer: true
    };

    const allCompetitors = [...baseCompetitors, playerEntry];
    allCompetitors.sort((a, b) => b.score - a.score);

    allCompetitors.forEach((c, idx) => {
      c.rank = idx + 1;
    });

    const playerRank = allCompetitors.find(c => c.isPlayer)?.rank || 1;
    const rankPos = `Top ${playerRank}`;

    let badgeIcon = '🥉';
    let badgeTitle = typeof t === 'function' ? t('lb.tier_bronze', 'BẬC ĐỒNG MAFIA') : 'BẬC ĐỒNG MAFIA';

    if (score >= 2000000) {
      badgeIcon = '👑';
      badgeTitle = typeof t === 'function' ? t('lb.tier_godfather', 'BỐ GIÀ HOÀNG KIM') : 'BỐ GIÀ HOÀNG KIM';
    } else if (score >= 1500000) {
      badgeIcon = '💎';
      badgeTitle = typeof t === 'function' ? t('lb.tier_diamond', 'BẬC KIM CƯƠNG') : 'BẬC KIM CƯƠNG';
    } else if (score >= 1000000) {
      badgeIcon = '🥇';
      badgeTitle = typeof t === 'function' ? t('lb.tier_gold', 'BẬC VÀNG MAFIA') : 'BẬC VÀNG MAFIA';
    } else if (score >= 500000) {
      badgeIcon = '🥈';
      badgeTitle = typeof t === 'function' ? t('lb.tier_silver', 'BẬC BẠC MAFIA') : 'BẬC BẠC MAFIA';
    }

    const iconEl = document.getElementById('club-player-badge-icon');
    const titleEl = document.getElementById('club-player-badge-title');
    const rankEl = document.getElementById('club-player-rank-num');
    const scoreEl = document.getElementById('club-player-max-score');
    const stageEl = document.getElementById('club-player-max-stage');

    if (iconEl) iconEl.textContent = badgeIcon;
    if (titleEl) titleEl.textContent = badgeTitle;
    if (rankEl) rankEl.textContent = rankPos;
    if (scoreEl) scoreEl.textContent = score.toLocaleString();
    if (stageEl) stageEl.textContent = `${typeof t === 'function' ? t('lb.stage_label', 'Màn') : 'Màn'} ${this.meta.unlockedStage || 1} / 5`;

    const weeklyBtn = document.getElementById('btn-claim-weekly-rank');
    if (weeklyBtn) {
      if (this.meta.claimedWeeklyRank) {
        weeklyBtn.textContent = typeof t === 'function' ? t('lb.weekly_claimed', '✅ Đã Nhận Thưởng Tuần Này') : '✅ Đã Nhận Thưởng Tuần Này';
        weeklyBtn.classList.add('btn-claimed');
      } else {
        weeklyBtn.textContent = typeof t === 'function' ? t('lb.weekly_claim', '🎁 Nhận Thưởng Tuần (+50 Kim Cương & +1.000 Vàng)') : '🎁 Nhận Thưởng Tuần (+50 Kim Cương & +1.000 Vàng)';
        weeklyBtn.classList.remove('btn-claimed');
      }
    }

    const lbList = document.getElementById('leaderboard-rows-list');
    if (!lbList) return;
    lbList.innerHTML = '';

    allCompetitors.forEach(c => {
      const row = document.createElement('div');
      row.className = `lb-item-row ${c.isPlayer ? 'is-player-row' : ''}`;
      row.innerHTML = `
        <span class="lb-col-rank ${c.rank <= 3 ? 'top-' + c.rank : ''}">#${c.rank}</span>
        <div class="lb-col-user">
          <span class="lb-uname">${c.name}</span>
          <span class="lb-uclan">${c.clan}</span>
        </div>
        <span class="lb-col-wave">W.${c.wave}</span>
        <span class="lb-col-score text-gold">${c.score.toLocaleString()}</span>
      `;
      lbList.appendChild(row);
    });
  }

  // --- GIANT BOSS SHOWCASE (ẢNH LOBBY IDLE MAFIA & PIXEL ART HUGGING FACE) ---
  renderGiantBoss() {
    const stage = BOSS_LIST[this.currentBossIndex];
    if (!stage) return;

    const stageNum = stage.stage;
    const isStageUnlocked = stageNum <= (this.meta.unlockedStage || 1);
    if (isStageUnlocked && this.meta.selectedStage !== stage.stage) {
      this.meta.selectedStage = stage.stage;
      this.meta.save();
    }

    const btnEnter = document.getElementById('btn-enter-run');
    const titleEl = document.getElementById('btn-battle-title-el');
    const subEl = document.getElementById('btn-battle-sub-el');
    const iconEl = document.getElementById('btn-battle-icon-el');
    const traitCardEl = document.querySelector('.boss-trait-card');
    const traitBadgeEl = document.querySelector('.trait-icon-badge');

    const areaName = typeof t === 'function' ? t(`boss.${stage.id}.area`, stage.areaName) : stage.areaName;
    const bossName = typeof t === 'function' ? t(`boss.${stage.id}.name`, stage.name) : stage.name;
    const bossTrait = typeof t === 'function' ? t(`boss.${stage.id}.trait`, stage.trait) : stage.trait;

    if (isStageUnlocked) {
      if (this.bossSubtitleTag) {
        this.bossSubtitleTag.textContent = typeof t === 'function' ? t('lobby.stage_tag', `MÀN ${stageNum} / 5 • ${areaName}`, { stage: stageNum, area: areaName }) : `MÀN ${stageNum} / 5 • ${areaName}`;
      }
      if (this.bossNameHeading) this.bossNameHeading.textContent = bossName;
      if (this.bossLvlBadge) {
        this.bossLvlBadge.textContent = `LV. ${stage.level}`;
        this.bossLvlBadge.classList.remove('is-locked');
      }
      if (traitBadgeEl) traitBadgeEl.textContent = typeof t === 'function' ? t('lobby.boss_trait_unlocked', '★ Kỹ Năng Boss (Đã Mở)') : '★ Kỹ Năng Boss (Đã Mở)';
      if (this.bossTraitDesc) this.bossTraitDesc.textContent = bossTrait;
      if (traitCardEl) traitCardEl.classList.remove('is-locked');

      if (this.giantBossAvatarWrapper) {
        const bossImgPath = `assets/bosses/${stage.id}.png`;
        this.giantBossAvatarWrapper.innerHTML = `
          <div class="pixel-boss-showcase boss-pedestal">
            <img src="${bossImgPath}" alt="${bossName}" class="giant-pixel-boss-img boss-pixel-img" onerror="this.onerror=null;if(typeof OutpostSprites!=='undefined'){this.src=OutpostSprites.renderBossShowcaseDataURL('${stage.id}',false);}">
          </div>
        `;
      }

      if (btnEnter) {
        btnEnter.disabled = false;
        btnEnter.classList.remove('stage-locked-btn');
      }
      if (titleEl) {
        const deployPrefix = typeof t === 'function' ? t('lobby.deploy_stage', 'XUẤT TRẬN MÀN') : 'XUẤT TRẬN MÀN';
        titleEl.textContent = `${deployPrefix} ${stageNum}`;
      }
      if (subEl) {
        subEl.textContent = typeof t === 'function' ? t('lobby.deploy_sub', `Vượt ${stage.totalWaves} Waves & Diệt Boss (Tốn 5 Năng Lượng)`, { waves: stage.totalWaves }) : `Vượt ${stage.totalWaves} Waves & Diệt Boss (Tốn 5 Năng Lượng)`;
      }
      if (iconEl) iconEl.classList.add('hidden');
    } else {
      if (this.bossSubtitleTag) {
        this.bossSubtitleTag.textContent = typeof t === 'function' ? t('lobby.stage_locked_tag', `MÀN ${stageNum} / 5 • VÙNG ĐẤT BÍ ẨN 🔒`, { stage: stageNum }) : `MÀN ${stageNum} / 5 • VÙNG ĐẤT BÍ ẨN 🔒`;
      }
      if (this.bossNameHeading) this.bossNameHeading.textContent = typeof t === 'function' ? t('lobby.mystery_boss', '??? TRÙM BÍ ẨN ???') : '??? TRÙM BÍ ẨN ???';
      if (this.bossLvlBadge) {
        this.bossLvlBadge.textContent = 'LV. ???';
        this.bossLvlBadge.classList.add('is-locked');
      }
      if (traitBadgeEl) traitBadgeEl.textContent = typeof t === 'function' ? t('lobby.boss_locked_badge', '🔒 MÀN CHƯA MỞ KHÓA') : '🔒 MÀN CHƯA MỞ KHÓA';
      if (this.bossTraitDesc) {
        this.bossTraitDesc.textContent = typeof t === 'function' ? t('lobby.stage_unlock_req', `🔒 Cần vượt qua Màn ${stageNum - 1} và tiêu diệt Boss để mở khóa!`, { prev: stageNum - 1 }) : `🔒 Cần vượt qua Màn ${stageNum - 1} và tiêu diệt Boss để mở khóa khu vực chiến dịch này!`;
      }
      if (traitCardEl) traitCardEl.classList.add('is-locked');

      if (this.giantBossAvatarWrapper) {
        const bossImgPath = `assets/bosses/${stage.id}.png`;
        this.giantBossAvatarWrapper.innerHTML = `
          <div class="pixel-boss-showcase boss-pedestal locked-silhouette">
            <img src="${bossImgPath}" alt="Locked Boss" class="giant-pixel-boss-img boss-pixel-img is-locked" onerror="this.onerror=null;if(typeof OutpostSprites!=='undefined'){this.src=OutpostSprites.renderBossShowcaseDataURL('${stage.id}',true);}">
          </div>
        `;
      }

      if (btnEnter) {
        btnEnter.disabled = true;
        btnEnter.classList.add('stage-locked-btn');
      }
      if (iconEl) iconEl.classList.add('hidden');
      if (titleEl) titleEl.textContent = typeof t === 'function' ? t('lobby.btn_battle_locked', 'CHƯA MỞ KHÓA') : `🔒 MÀN ${stageNum} ĐANG BỊ KHÓA`;
      if (subEl) subEl.textContent = typeof t === 'function' ? t('lobby.stage_unlock_req', `Cần hạ Boss Màn ${stageNum - 1} trước`, { prev: stageNum - 1 }) : `Hãy tiêu diệt Trùm Màn ${stageNum - 1} để mở khóa`;
      if (iconEl) iconEl.textContent = '🔒';
    }

    if (this.lobbyMaxWave) this.lobbyMaxWave.textContent = `${stage.totalWaves} Waves`;
    if (this.lobbyMaxScore) this.lobbyMaxScore.innerHTML = `<img src="assets/icons/gem.png" class="pixel-mini-icon"> +${stage.diamondReward}`;
  }

  // --- BỘ TRANG BỊ RA TRẬN & KHO VŨ KHÍ TIẾN HÓA (LOADOUT & ARSENAL METAGAME) ---
  renderBattleTabLoadout() {
    const container = document.getElementById('battle-tab-loadout-icons');
    if (!container) return;
    container.innerHTML = '';

    const maxSlots = this.meta.getMaxLoadoutSlots();
    this.meta.equippedLoadout.forEach(tId => {
      const gInfo = GEAR_TYPES[tId];
      if (!gInfo) return;
      const lvl = this.meta.weaponLevels[tId] || 1;
      const itemEl = document.createElement('div');
      itemEl.className = 'll-icon-item';
      itemEl.title = `${gInfo.name} (Lv.${lvl})`;
      itemEl.innerHTML = `
        <span class="ll-icon-tier">Lv.${lvl}</span>
        <div style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
          ${getGearSVG(tId, lvl, false)}
        </div>
      `;
      itemEl.onclick = () => {
        // Chuyển sang Tab Arsenal để chỉnh sửa
        const equipTabBtn = document.querySelector('.nav-tab-btn[data-tab="arsenal"]');
        if (equipTabBtn) equipTabBtn.click();
      };
      container.appendChild(itemEl);
    });

    // Hiển thị ô trống nếu chưa đủ slot
    for (let s = this.meta.equippedLoadout.length; s < maxSlots; s++) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'll-icon-item';
      emptyEl.style.borderStyle = 'dashed';
      emptyEl.style.opacity = '0.5';
      emptyEl.title = typeof t === 'function' ? t('lobby.empty_slot_title', 'Empty Slot - Tap to select gear') : 'Empty Slot - Tap to select gear';
      emptyEl.innerHTML = `<span style="font-size:12px;color:#64748b;">+</span>`;
      emptyEl.onclick = () => {
        const equipTabBtn = document.querySelector('.nav-tab-btn[data-tab="arsenal"]');
        if (equipTabBtn) equipTabBtn.click();
      };
      container.appendChild(emptyEl);
    }

    const editBtn = document.getElementById('btn-goto-equip-tab');
    if (editBtn) {
      editBtn.onclick = () => {
        const equipTabBtn = document.querySelector('.nav-tab-btn[data-tab="arsenal"]');
        if (equipTabBtn) equipTabBtn.click();
      };
    }
  }

  

  renderLobbyArsenal() {
    // 1. Render Khung Bộ Trang Bị (Loadout Selection)
    const loadoutBox = document.getElementById('arsenal-loadout-container');
    if (loadoutBox) {
      loadoutBox.innerHTML = '';
      const maxSlots = this.meta.getMaxLoadoutSlots();
      const curCount = this.meta.equippedLoadout.length;

      const titleText = typeof t === 'function' ? t('arsenal.loadout_box_title', '🎒 BỘ TRANG BỊ RA TRẬN') : '🎒 BỘ TRANG BỊ RA TRẬN';
      const badgeText = typeof t === 'function' ? t('arsenal.slots_badge', `${curCount}/${maxSlots} Ô ĐANG CHỌN`, { cur: curCount, max: maxSlots }) : `${curCount}/${maxSlots} Ô ĐANG CHỌN`;
      const descText = typeof t === 'function' ? t('arsenal.loadout_box_desc', `Chỉ ${curCount} trang bị này xuất hiện trong ván đấu. Chạm vào ô để tháo hoặc chọn món bên dưới để thêm.`, { cur: curCount }) : `Chỉ ${curCount} trang bị này xuất hiện trong ván đấu. Chạm vào ô để tháo hoặc chọn món bên dưới để thêm.`;

      const headerDiv = document.createElement('div');
      headerDiv.className = 'alb-title-row';
      headerDiv.innerHTML = `
        <span class="alb-title">${titleText}</span>
        <span class="alb-slots-badge">${badgeText}</span>
      `;
      loadoutBox.appendChild(headerDiv);

      const descP = document.createElement('p');
      descP.className = 'alb-desc';
      descP.textContent = descText;
      loadoutBox.appendChild(descP);

      const gridDiv = document.createElement('div');
      gridDiv.className = 'alb-grid';

      // Các ô trang bị đã chọn
      this.meta.equippedLoadout.forEach(tId => {
        const gInfo = GEAR_TYPES[tId];
        const lvl = this.meta.weaponLevels[tId] || 1;
        const gName = gInfo ? gInfo.name : tId;
        const slotEl = document.createElement('div');
        slotEl.className = 'alb-slot filled';
        slotEl.title = typeof t === 'function' ? t('arsenal.slot_unequip_hint', `Chạm để tháo ${gName}`, { name: gName }) : `Chạm để tháo ${gName}`;
        const removeTip = typeof t === 'function' ? t('arsenal.slot_remove_tip', 'Tháo món này') : 'Tháo món này';
        slotEl.innerHTML = `
          <div class="alb-slot-x" title="${removeTip}">✕</div>
          <div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
            ${getGearSVG(tId, lvl, false)}
          </div>
          <span class="alb-slot-name">${gName}</span>
        `;
        slotEl.onclick = () => {
          const res = this.meta.toggleLoadoutGear(tId);
          this.showToast(res.msg);
          sfx.playTone(320, 'sine', 0.05, 0.08);
          this.renderLobbyArsenal();
          this.renderBattleTabLoadout();
        };
        gridDiv.appendChild(slotEl);
      });

      // Các ô slot còn trống
      for (let s = curCount; s < maxSlots; s++) {
        const emptySlot = document.createElement('div');
        emptySlot.className = 'alb-slot empty';
        const emptyLabel = typeof t === 'function' ? t('arsenal.empty_slot', `Trống #${s + 1}`, { num: s + 1 }) : `Trống #${s + 1}`;
        emptySlot.innerHTML = `
          <span style="font-size:16px;color:#475569;">+</span>
          <span style="font-size:7.5px;color:#64748b;margin-top:2px;">${emptyLabel}</span>
        `;
        gridDiv.appendChild(emptySlot);
      }

      loadoutBox.appendChild(gridDiv);
    }

    // 2. Render Danh Sách Chi Tiết Toàn Bộ Trang Bị
    if (!this.arsenalDetailedList) return;
    this.arsenalDetailedList.innerHTML = '';

    const langKey = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : (typeof currentLang !== 'undefined' ? currentLang : 'en')) === 'en' ? 'en' : 'vi';
    const allGearTypes = Object.keys(ADMIN_GEAR_CONFIG);
    
    allGearTypes.forEach(tId => {
      const gInfo = GEAR_TYPES[tId];
      const prog = (typeof getWeaponProgression === 'function') ? getWeaponProgression(tId, langKey) : WEAPON_PROGRESSION[tId];
      if (!gInfo || !prog) return;

      const pData = (WEAPON_PROGRESSION_I18N && WEAPON_PROGRESSION_I18N[langKey] && WEAPON_PROGRESSION_I18N[langKey][tId]) ? WEAPON_PROGRESSION_I18N[langKey][tId] : null;

      const isUnlocked = this.meta.isGearUnlocked(tId);
      const isEquipped = this.meta.equippedLoadout.includes(tId);
      const curLvl = this.meta.weaponLevels[tId] || 1;
      const isMaxLvl = curLvl >= 10;
      const nextLvl = isMaxLvl ? 10 : curLvl + 1;
      const frags = this.meta.materials[tId] || 0;
      const cost = this.meta.getUpgradeCost(curLvl);
      const reqFrags = cost.frags;
      const reqCash = cost.cash;
      const canUpgrade = isUnlocked && !isMaxLvl && frags >= reqFrags && this.meta.cash >= reqCash;

      const curStats = prog.getStats(curLvl);
      const nextStats = prog.getStats(nextLvl);
      
      const stat1Label = pData ? pData.stat1 : prog.stat1Label;
      const stat2Label = pData ? pData.stat2 : prog.stat2Label;
      const milestone = (pData && pData.milestones && pData.milestones[nextLvl]) ? pData.milestones[nextLvl] : (prog.milestones[nextLvl] || (typeof t === 'function' ? t('arsenal.milestone_default', `Cường hóa toàn diện chỉ số Lv.${nextLvl}`, { lvl: nextLvl }) : `Cường hóa toàn diện chỉ số Lv.${nextLvl}`));

      const card = document.createElement('div');
      card.className = `arsenal-card ${!isUnlocked ? 'is-locked' : (isEquipped ? 'is-equipped' : '')}`;

      const unlockStage = (typeof getGearUnlockStage === 'function') ? getGearUnlockStage(tId) : 0;
      let loadoutBtnHtml = '';
      if (!isUnlocked) {
        const btnTxt = unlockStage > 0
          ? (typeof t === 'function' ? t('arsenal.unlock_stage_btn', `Vượt Màn ${unlockStage}`, { stage: unlockStage }) : `Vượt Màn ${unlockStage}`)
          : (typeof t === 'function' ? t('arsenal.btn_open_chest', 'Khóa') : 'Khóa');
        loadoutBtnHtml = `<button class="btn-toggle-loadout btn-locked" type="button" disabled>${btnTxt}</button>`;
      } else if (isEquipped) {
        const btnTxt = typeof t === 'function' ? t('arsenal.btn_equipped_remove', 'ĐÃ TRANG BỊ (THÁO)') : 'ĐÃ TRANG BỊ (THÁO)';
        loadoutBtnHtml = `<button class="btn-toggle-loadout btn-equipped" type="button">${btnTxt}</button>`;
      } else {
        const btnTxt = typeof t === 'function' ? t('arsenal.btn_equip_add', 'ĐEM VÀO TRẬN') : 'ĐEM VÀO TRẬN';
        loadoutBtnHtml = `<button class="btn-toggle-loadout btn-add" type="button">${btnTxt}</button>`;
      }

      const notOwnedBadge = typeof t === 'function' ? t('arsenal.not_owned', 'CHƯA SỞ HỮU') : 'CHƯA SỞ HỮU';
      const curLvlTag = isUnlocked 
        ? (typeof t === 'function' ? t('arsenal.cur_lvl', `Cấp Hiện Tại: Lv.${curLvl}`, { lvl: curLvl }) : `Cấp Hiện Tại: Lv.${curLvl}`)
        : (unlockStage > 0
            ? (typeof t === 'function' ? t('arsenal.locked_stage_hint', `Mở khóa khi qua Màn ${unlockStage}`, { stage: unlockStage }) : `Mở khóa khi qua Màn ${unlockStage}`)
            : (typeof t === 'function' ? t('arsenal.locked_hint', 'Chưa mở khóa') : 'Chưa mở khóa'));

      const shardsText = typeof t === 'function' ? t('arsenal.shards_label', `📦 Mảnh: <b>${frags}/${reqFrags}</b>`, { cur: frags, req: reqFrags }) : `📦 Mảnh: <b>${frags}/${reqFrags}</b>`;
      const costText = typeof t === 'function' ? t('arsenal.cost_label', `Phí: <b>${reqCash}</b>`, { cost: reqCash }) : `Phí: <b>${reqCash}</b>`;

      let upgradeBtnText = '';
      if (!isUnlocked) {
        upgradeBtnText = typeof t === 'function' ? t('arsenal.btn_locked', 'CHƯA MỞ KHÓA') : 'CHƯA MỞ KHÓA';
      } else if (isMaxLvl) {
        upgradeBtnText = typeof t === 'function' ? t('arsenal.btn_max_lvl', 'CẤP TỐI THƯỢNG (MAX)') : 'CẤP TỐI THƯỢNG (MAX)';
      } else if (canUpgrade) {
        upgradeBtnText = typeof t === 'function' ? t('arsenal.btn_upgrade_to', `NÂNG LÊN LV.${nextLvl}`, { lvl: nextLvl }) : `NÂNG LÊN LV.${nextLvl}`;
      } else {
        upgradeBtnText = typeof t === 'function' ? t('arsenal.btn_no_resource', 'THIẾU TÀI NGUYÊN') : 'THIẾU TÀI NGUYÊN';
      }

      const msPrefix = typeof t === 'function' ? t('arsenal.milestone_prefix', `Mốc Lv.${nextLvl}:`, { lvl: nextLvl }) : `Mốc Lv.${nextLvl}:`;

      card.innerHTML = `
        <div class="arsenal-card-top">
          <div class="arsenal-identity">
            <div class="arsenal-avatar-frame" style="${!isUnlocked ? 'filter:grayscale(0.8);border-color:#475569;' : ''}">
              ${getGearSVG(tId, curLvl, false)}
            </div>
            <div class="arsenal-title-group">
              <div style="display:flex;align-items:center;gap:6px;">
                <h4 style="margin:0;">${gInfo.name}</h4>
                ${!isUnlocked ? `<span style="font-size:8px;background:#7f1d1d;color:#fca5a5;padding:1px 5px;border-radius:4px;font-weight:900;">${notOwnedBadge}</span>` : ''}
              </div>
              <span class="arsenal-lvl-tag">${curLvlTag}</span>
            </div>
          </div>
          ${loadoutBtnHtml}
        </div>

        <div class="arsenal-stats-grid">
          <div class="stat-metric">
            <span class="stat-lbl">${stat1Label}</span>
            <div class="stat-val-row">
              <span>${curStats.val1}</span>
              <span style="color:#64748b;">➜</span>
              <span class="stat-plus">${nextStats.val1} (+${nextStats.diff1})</span>
            </div>
          </div>
          <div class="stat-metric">
            <span class="stat-lbl">${stat2Label}</span>
            <div class="stat-val-row">
              <span>${curStats.val2}</span>
              <span style="color:#64748b;">➜</span>
              <span class="stat-plus">${nextStats.val2} (${nextStats.diff2})</span>
            </div>
          </div>
        </div>

        <div class="arsenal-milestone-pill">
          <b>${msPrefix}</b> ${milestone}
        </div>

        <div class="arsenal-card-footer">
          <div class="cost-req-chips">
            <span class="frag-chip">${shardsText}</span>
            <span class="cash-chip"><img src="assets/icons/gold_coin.png" class="pixel-mini-icon"> ${costText}</span>
          </div>
          <button class="btn-card-upgrade" ${canUpgrade ? '' : 'disabled'}>
            ${upgradeBtnText}
          </button>
        </div>
      `;

      // Handle equip/unequip
      const toggleBtn = card.querySelector('.btn-toggle-loadout');
      if (toggleBtn && isUnlocked) {
        toggleBtn.onclick = () => {
          const res = this.meta.toggleLoadoutGear(tId);
          this.showToast(res.msg);
          sfx.playTone(320, 'sine', 0.05, 0.08);
          this.renderLobbyArsenal();
          this.renderBattleTabLoadout();
        };
      }

      // Handle upgrade
      const upBtn = card.querySelector('.btn-card-upgrade');
      if (upBtn && canUpgrade) {
        upBtn.onclick = () => {
          if (this.meta.upgradeWeapon(tId)) {
            const upName = gInfo.name;
            const upSuccessMsg = typeof t === 'function' ? t('toast.upgrade_success', `⚡ Đã nâng cấp ${upName} lên Lv.${nextLvl}!`, { name: upName, lvl: nextLvl }) : `⚡ Đã nâng cấp ${upName} lên Lv.${nextLvl}!`;
            this.showToast(upSuccessMsg);
            sfx.victory();
            this.renderLobby();
            this.renderLobbyArsenal();
            this.renderBattleTabLoadout();
          }
        };
      }

      this.arsenalDetailedList.appendChild(card);
    });
  }


  // --- LEVEL UP ROGUELIKE PERK CHOICES (THÔNG MINH: GIỚI HẠN 1/1, LỌC THEO TRANG BỊ & ĐỘ HIẾM) ---
  showLevelUpModal() {
    if (!this.modalLevelup || !this.levelupChoicesContainer) return;
    this.battle.state.isPaused = true;
    sfx.victory();

    this.levelupChoicesContainer.innerHTML = '';

    // Thu thập các trang bị người chơi đang sử dụng trong trận
    const activeGears = new Set();
    if (this.run && this.run.backpackItems) {
      this.run.backpackItems.forEach(i => activeGears.add(i.type));
    }
    if (this.run && this.run.meta && this.run.meta.equippedLoadout) {
      this.run.meta.equippedLoadout.forEach(t => activeGears.add(t));
    }
    const hasDefense = activeGears.has('vest') || activeGears.has('shield');

    // Thống kê số lần mỗi perk đã được chọn trong ván chơi này
    const pickedCounts = {};
    (this.run.perks || []).forEach(p => {
      pickedCounts[p.id] = (pickedCounts[p.id] || 0) + 1;
    });

    // Context-Aware Perk Filtering & Giới hạn số lần chọn:
    // CÁC BUFF HIẾM VÀ CAO HƠN (RARE, EPIC, LEGENDARY) CHỈ XUẤT HIỆN DUY NHẤT 1 LẦN (1/1)
    const isPerkAvailable = (p) => {
      // 1. Kiểm tra giới hạn số lần chọn: Rare trở lên chỉ được chọn 1 lần duy nhất (1/1)
      const isHighRarity = p.rarity === 'rare' || p.rarity === 'epic' || p.rarity === 'legendary';
      const maxAllowed = isHighRarity ? 1 : (p.maxPicks || 99);
      const count = pickedCounts[p.id] || 0;
      if (count >= maxAllowed) return false;

      // 2. Kiểm tra tính liên quan đến trang bị đang mang
      if (!p.gear || p.gear === 'universal') return true;
      if (p.gear === 'defense') return hasDefense;
      return activeGears.has(p.gear);
    };

    const eligiblePool = ROGUELIKE_PERKS.filter(p => isPerkAvailable(p));
    // Nếu pool theo trang bị không đủ 3 món, lấy từ toàn bộ các perk chưa đạt max picks
    const unpickedGeneralPool = ROGUELIKE_PERKS.filter(p => {
      const isHighRarity = p.rarity === 'rare' || p.rarity === 'epic' || p.rarity === 'legendary';
      const maxAllowed = isHighRarity ? 1 : (p.maxPicks || 99);
      return (pickedCounts[p.id] || 0) < maxAllowed;
    });

    const poolToUse = eligiblePool.length >= 3 ? eligiblePool : (unpickedGeneralPool.length > 0 ? unpickedGeneralPool : ROGUELIKE_PERKS);

    // Lựa chọn 3 buff độc lập theo tỷ lệ độ hiếm mới:
    // Đa phần là Common (80%), Rare thấp xuống (14%), Epic (5%), Legendary (1%)
    const selected3 = [];
    const usedIds = new Set();

    for (let i = 0; i < 3; i++) {
      const roll = Math.random() * 100;
      let targetRarity = 'common';
      if (roll < 80) targetRarity = 'common';       // 80% Common
      else if (roll < 94) targetRarity = 'rare';    // 14% Rare
      else if (roll < 99) targetRarity = 'epic';    // 5% Epic
      else targetRarity = 'legendary';              // 1% Legendary

      let available = poolToUse.filter(p => p.rarity === targetRarity && !usedIds.has(p.id));
      if (available.length === 0) {
        available = poolToUse.filter(p => !usedIds.has(p.id));
      }
      if (available.length === 0) available = poolToUse;

      const chosen = available[Math.floor(Math.random() * available.length)];
      usedIds.add(chosen.id);
      selected3.push(chosen);
    }

    selected3.forEach(perk => {
      const { title: perkTitle, desc: perkDesc, rarityBadge: pBadge, rMeta } = getPerkI18n(perk);
      const card = document.createElement('div');
      card.className = `perk-choice-card rarity-${perk.rarity}`;
      const isUnique = (perk.rarity === 'rare' || perk.rarity === 'epic' || perk.rarity === 'legendary') || (perk.maxPicks === 1);
      card.innerHTML = `
        <div class="perk-card-icon" style="border-color: ${rMeta.borderColor};">
          ${perk.icon}
        </div>
        <div class="perk-card-content">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <h4 class="perk-card-title" style="color: ${rMeta.color}; margin:0;">${perkTitle}</h4>
            <div style="display:flex;align-items:center;gap:4px;">
              ${isUnique ? '<span style="background:rgba(255,255,255,0.08);color:#94a3b8;border:1px solid #475569;padding:1px 5px;border-radius:4px;font-size:9px;font-weight:900;">1/1</span>' : ''}
              <span class="perk-rarity-badge" style="background:${rMeta.color}22; color:${rMeta.color}; border:1px solid ${rMeta.borderColor};">
                ${pBadge}
              </span>
            </div>
          </div>
          <p class="perk-card-desc" style="margin:4px 0 0;font-size:11px;color:#cbd5e1;">${perkDesc}</p>
        </div>
      `;

      card.onclick = () => {
        perk.apply(this.run);
        this.run.perks.push(perk);
        sfx.merge();
        const toastMsg = typeof t === 'function'
          ? t('toast.perk_chosen', `✨ Đã chọn [${pBadge}]: ${perkTitle}!`, { rarity: pBadge, title: perkTitle })
          : `✨ Đã chọn [${pBadge}]: ${perkTitle}!`;
        this.showToast(toastMsg);
        this.modalLevelup.classList.add('hidden');
        this.battle.state.isPaused = false;
      };

      this.levelupChoicesContainer.appendChild(card);
    });

    this.modalLevelup.classList.remove('hidden');
  }

  // --- 5-SLOT STASH BENCH (YÊU CẦU 3: Ô 1 Free, Ô 2 25$, Ô 3 15 Gems, Ô 4 1-QC, Ô 5 2-QC) ---
  renderStashBench() {
    if (!this.stashSlotsEls) return;
    const hintEl = document.getElementById('stash-hint-text');
    if (hintEl) {
      hintEl.textContent = typeof t === 'function' ? t('bp.stash_hint_bar', 'Slot 1 Free - Tap locked slot to unlock') : 'Slot 1 Free - Tap locked slot to unlock';
    }

    this.stashSlotsEls.forEach((slotEl, idx) => {
      if (!slotEl) return;
      slotEl.innerHTML = '';
      const isUnlocked = this.run.stashUnlocked[idx];
      const item = this.run.stashSlots[idx];

      if (!isUnlocked) {
        slotEl.className = 'stash-slot locked';
        let lockTitle = '';
        let lockSub = '';

        if (idx === 1) {
          lockTitle = '<img src="assets/icons/pixel_cash.png" class="pixel-mini-icon"> 25 $';
          lockSub = typeof t === 'function' ? t('bp.stash_sub_cash', 'Match Cash') : 'Match Cash';
        } else if (idx === 2) {
          lockTitle = '<img src="assets/icons/gem.png" class="pixel-mini-icon"> 15';
          lockSub = typeof t === 'function' ? t('bp.stash_sub_gems', 'Diamonds') : 'Diamonds';
        } else if (idx === 3) {
          lockTitle = typeof t === 'function' ? t('bp.stash_ad_1', '📺 1 Ad') : '📺 1 Ad';
          lockSub = typeof t === 'function' ? t('bp.stash_sub_ad', 'Watch Video') : 'Watch Video';
        } else if (idx === 4) {
          const watched = this.run.stashAdWatched[4] || 0;
          lockTitle = typeof t === 'function' ? t('bp.stash_ad_2', '📺 2 Ads') : '📺 2 Ads';
          lockSub = typeof t === 'function' ? t('bp.stash_sub_2ads', `(${watched}/2 QC)`, { cur: watched }) : `(${watched}/2 QC)`;
        }

        const slotBadgeTitle = typeof t === 'function' ? t('bp.slot_num', `Slot #${idx + 1}`, { num: idx + 1 }) : `Slot #${idx + 1}`;

        slotEl.innerHTML = `
          <div class="stash-lock-chip">
            <span>🔒 ${slotBadgeTitle}</span>
            <span class="stash-lock-price">${lockTitle}</span>
            <span style="font-size:7px;color:#94a3b8;">${lockSub}</span>
          </div>
        `;

        slotEl.onclick = () => {
          if (idx === 1) {
            // Mua bằng 25 tiền trong ván
            if (this.run.runCash >= 25) {
              this.run.runCash -= 25;
              this.run.stashUnlocked[1] = true;
              sfx.coin();
              const msg = typeof t === 'function' ? t('toast.stash_unlocked_cash', '[Mở Khóa] Hàng dự bị #2 bằng 25 $!', { num: 2, val: 25 }) : '[Mở Khóa] Hàng dự bị #2 bằng 25 $!';
              this.showToast(msg);
              this.renderStashBench();
              this.updateBackpackUI();
            } else {
              const msg = typeof t === 'function' ? t('toast.stash_need_cash', '⚠️ Cần 25 $ trong ván để mở ô này!', { val: 25 }) : '⚠️ Cần 25 $ trong ván để mở ô này!';
              this.showToast(msg);
              sfx.playTone(180, 'sawtooth', 0.12, 0.12);
            }
          } else if (idx === 2) {
            // Mua bằng 15 kim cương
            if (this.meta.gems >= 15) {
              this.meta.gems -= 15;
              this.meta.save();
              this.run.stashUnlocked[2] = true;
              sfx.coin();
              const msg = typeof t === 'function' ? t('toast.stash_unlocked_gems', '[Mở Khóa] Hàng dự bị #3 bằng 15 Kim Cương!', { num: 3, val: 15 }) : '[Mở Khóa] Hàng dự bị #3 bằng 15 Kim Cương!';
              this.showToast(msg);
              this.renderStashBench();
              this.renderLobby();
            } else {
              const msg = typeof t === 'function' ? t('toast.stash_need_gems', '⚠️ Cần 15 Kim Cương để mở ô này!', { val: 15 }) : '⚠️ Cần 15 Kim Cương để mở ô này!';
              this.showToast(msg);
              sfx.playTone(180, 'sawtooth', 0.12, 0.12);
            }
          } else if (idx === 3) {
            this.playRewardedAd(() => {
              this.run.stashUnlocked[3] = true;
              sfx.victory();
              const msg = typeof t === 'function' ? t('toast.stash_unlocked_ad1', 'Watched Ad - Stash Slot #4 unlocked!') : 'Watched Ad - Stash Slot #4 unlocked!';
              this.showToast(msg);
              this.renderStashBench();
            });
          } else if (idx === 4) {
            this.playRewardedAd(() => {
              this.run.stashAdWatched[4] = (this.run.stashAdWatched[4] || 0) + 1;
              if (this.run.stashAdWatched[4] >= 2) {
                this.run.stashUnlocked[4] = true;
                sfx.victory();
                const msg = typeof t === 'function' ? t('toast.stash_unlocked_ad2', 'Watched 2 Ads - Stash Slot #5 unlocked!') : 'Watched 2 Ads - Stash Slot #5 unlocked!';
                this.showToast(msg);
              } else {
                sfx.coin();
                const msg = typeof t === 'function' ? t('toast.stash_ad_progress', 'Watched 1/2 Ads! Watch 1 more to unlock Slot #5!', { cur: 1 }) : 'Watched 1/2 Ads! Watch 1 more to unlock Slot #5!';
                this.showToast(msg);
              }
              this.renderStashBench();
            });
          }
        };
        return;
      }

      slotEl.onclick = null;
      if (!item) {
        slotEl.className = 'stash-slot unlocked';
        const emptyLabel = typeof t === 'function' ? t('bp.empty_stash_slot', `#${idx + 1} Trống`, { num: idx + 1 }) : `#${idx + 1} Trống`;
        slotEl.innerHTML = `<span style="font-size:8px;color:#475569;font-weight:700;">${emptyLabel}</span>`;
        return;
      }

      slotEl.className = `stash-slot unlocked tier-${Math.min(10, item.tier || 1)}`;
      const previewSvg = getGearSVG(item.type, item.tier || 1, false);
      slotEl.innerHTML = `
        <div style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
          ${previewSvg}
        </div>
        <span style="font-size:7.5px;font-weight:900;color:#fbbf24;">★${item.tier || 1}</span>
      `;

      // Pointer drag from Stash
      this.attachPointerDrag(slotEl, item, 'stash', idx);
    });
  }

  // --- DUAL-LAYER BACKPACK SUITCASE RENDERING ---
  renderBackpack() {
    // Mode indicator in backpack
    if (this.backpackModeIndicator) {
      if (this.run.hardcoreMode) {
        this.backpackModeIndicator.className = 'mode-badge hardcore-mode';
        this.backpackModeIndicator.textContent = typeof t === 'function' ? t('bp.mode_hardcore', '🔥 Hardcore') : '🔥 Hardcore';
      } else {
        this.backpackModeIndicator.className = 'mode-badge normal-mode';
        this.backpackModeIndicator.textContent = typeof t === 'function' ? t('bp.mode_normal', '🛡️ Normal (Vali Sell: ON)') : '🛡️ Normal (Vali Sell: ON)';
      }
    }

    // Render Stash Bench (5 slots)
    this.renderStashBench();
    // 1. Layer 1: Fixed 7x7 Background Cells (Never displaced)
    this.gridCellsLayer.innerHTML = '';
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const idx = r * 7 + c;
        const cell = document.createElement('div');
        const isUnlocked = this.run.gridUnlocked[idx];

        cell.className = `bp-cell ${isUnlocked ? 'cell-unlocked' : 'cell-locked'}`;
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.dataset.idx = idx;

        // Tap-to-place support: click any cell when an item is selected
        cell.onclick = () => {
          if (this.selectedItem && this.selectedItem.source === 'shop') {
            const w = this.selectedItem.w || 1;
            const h = this.selectedItem.h || 1;
            const rootCol = Math.max(0, Math.min(7 - w, Math.round(c - (w - 1) / 2)));
            const rootRow = Math.max(0, Math.min(7 - h, Math.round(r - (h - 1) / 2)));
            this.handleDropToBackpack(rootRow, rootCol, this.selectedItem);
            this.selectedItem = null;
            if (this.shopSlotsEls) this.shopSlotsEls.forEach(s => s && s.classList.remove('is-selected'));
          }
        };

        this.gridCellsLayer.appendChild(cell);
      }
    }

    // 2. Layer 2: Overlay Equipment Cards (Strictly fitted, NO text overflow)
    this.gridItemsLayer.innerHTML = '';
    const backpackSynergies = (this.run && typeof this.run.getBackpackSynergies === 'function') ? this.run.getBackpackSynergies() : { activeItemUids: new Set() };
    this.run.backpackItems.forEach(item => {
      const card = document.createElement('div');
      const isSynergized = backpackSynergies.activeItemUids && backpackSynergies.activeItemUids.has(item.uid);
      const gDefRender = GEAR_TYPES[item.type];
      const renderW = item.w || (gDefRender ? gDefRender.w : 1);
      const renderH = item.h || (gDefRender ? gDefRender.h : 1);
      const isRotated = !!(item.rotated || (gDefRender && renderW !== gDefRender.w));
      const isEvolved = !!(gDefRender && gDefRender.isEvolved);
      card.className = `bp-item-card tier-${Math.min(10, item.tier)}${isSynergized ? ' has-synergy' : ''}${isRotated ? ' is-rotated' : ''}${isEvolved ? ' is-evolved' : ''}`;
      card.style.gridColumn = `${item.c + 1} / span ${renderW}`;
      card.style.gridRow = `${item.r + 1} / span ${renderH}`;

      const evoTitle = typeof getGearEvolutionTitle === 'function'
        ? getGearEvolutionTitle(item.type, item.tier || 1)
        : (GEAR_TYPES[item.type]?.name || item.type);
      card.title = `${evoTitle} (★${item.tier || 1})`;
      card.innerHTML = `
        <div class="bp-item-tier">${(item.tier || 1) >= 7 ? '🐉 ' : ''}★${item.tier}</div>
        ${getGearSVG(item.type, item.tier, false)}
      `;

      // Universal Pointer-Events Drag & Drop
      this.attachPointerDrag(card, item, 'backpack');

      this.gridItemsLayer.appendChild(card);
    });

    // 3. 3-Item Shop Slots
    this.renderShopSlots();
  }

  renderShopSlots() {
    if (!this.shopSlotsEls) return;
    this.shopSlotsEls.forEach((slotEl, idx) => {
      if (!slotEl) return;
      slotEl.innerHTML = '';
      const sItem = this.run.shopSlots[idx];

      if (!sItem) {
        slotEl.className = 'shop-item-slot slot-empty';
        slotEl.style.borderColor = '#28374d';
        slotEl.style.boxShadow = 'none';
        const emptyText = typeof t === 'function' ? t('bp.shop_empty_slot', 'Trống / Đã Mua') : 'Trống / Đã Mua';
        slotEl.innerHTML = `<span class="empty-roll-hint">${emptyText}</span>`;
        return;
      }

      const tier = sItem.tier || 1;
      const tierColors = {
        1: { bg: '#1e293b', border: '#64748b', text: '#cbd5e1', name: typeof t === 'function' ? t('bp.tier_star', 'Cấp 1 ★', { tier: 1 }) : 'Cấp 1 ★' },
        2: { bg: '#064e3b', border: '#10b981', text: '#6ee7b7', name: typeof t === 'function' ? t('bp.tier_star', 'Cấp 2 ★★', { tier: 2 }) : 'Cấp 2 ★★' },
        3: { bg: '#1e3a8a', border: '#3b82f6', text: '#93c5fd', name: typeof t === 'function' ? t('bp.tier_star', 'Cấp 3 ★★★', { tier: 3 }) : 'Cấp 3 ★★★' },
        4: { bg: '#581c87', border: '#a855f7', text: '#d8b4fe', name: typeof t === 'function' ? t('bp.tier_star', 'Cấp 4 ★★★★', { tier: 4 }) : 'Cấp 4 ★★★★' },
        5: { bg: '#7f1d1d', border: '#ef4444', text: '#fca5a5', name: typeof t === 'function' ? t('bp.tier_star', 'Cấp 5 ★★★★★', { tier: 5 }) : 'Cấp 5 ★★★★★' },
        6: { bg: '#164e63', border: '#06b6d4', text: '#67e8f9', name: typeof t === 'function' ? t('bp.tier_star', 'Cấp 6 ★★★★★★', { tier: 6 }) : 'Cấp 6 ★★★★★★' },
        7: { bg: '#78350f', border: '#f59e0b', text: '#fde68a', name: typeof t === 'function' ? t('bp.tier_7_name', 'Cấp 7 👑 Thần Thoại', { tier: 7 }) : 'Cấp 7 👑 Thần Thoại' },
        8: { bg: '#3b0764', border: '#d946ef', text: '#f0abfc', name: typeof t === 'function' ? t('bp.tier_8_name', 'Cấp 8 🔮 Vô Cực', { tier: 8 }) : 'Cấp 8 🔮 Vô Cực' },
        9: { bg: '#4c0519', border: '#f43f5e', text: '#fda4af', name: typeof t === 'function' ? t('bp.tier_9_name', 'Cấp 9 ⚡ Siêu Thần', { tier: 9 }) : 'Cấp 9 ⚡ Siêu Thần' },
        10: { bg: '#09090b', border: '#e11d48', text: '#fef08a', name: typeof t === 'function' ? t('bp.tier_10_name', 'Cấp 10 👑 Tối Thượng', { tier: 10 }) : 'Cấp 10 👑 Tối Thượng' }
      };
      const tMeta = tierColors[Math.min(10, Math.max(1, tier))] || tierColors[1];

      slotEl.className = `shop-item-slot tier-${Math.min(10, tier)}`;
      slotEl.style.borderColor = tMeta.border;
      slotEl.style.boxShadow = `0 0 10px ${tMeta.border}55`;

      const itemName = sItem.isLand
        ? getLandTileName(sItem)
        : (typeof t === 'function' ? t('gear.' + sItem.type + '.name', (GEAR_TYPES[sItem.type]?.name || sItem.type)) : (GEAR_TYPES[sItem.type]?.name || sItem.type));

      const previewSvg = getGearSVG(sItem.isLand ? 'land' : sItem.type, tier, sItem.isLand);
      const sellVal = this.run.calculateSellPrice(sItem);

      const landBadgeText = typeof t === 'function' ? t('gear.land.name', 'Mảnh Đất') : 'Mảnh Đất';
      const expandText = typeof t === 'function' ? t('bp.expand_tag', 'Mở Rộng Ô') : 'Mở Rộng Ô';
      const slotsUnit = typeof t === 'function' ? t('bp.slots_unit', 'ô') : 'ô';

      slotEl.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-card-dots">#${idx + 1}</span>
          <div class="shop-tier-badge" style="background:${tMeta.bg}; border:1px solid ${tMeta.border}; color:${tMeta.text};">
            ${sItem.isLand ? landBadgeText : `Lv.${tier} ★`}
          </div>
        </div>
        <div class="shop-card-icon-wrap">
          <div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
            ${previewSvg}
          </div>
        </div>
        <div class="shop-card-bottom">
          <div class="shop-item-name">${itemName}</div>
          <div class="shop-item-stats">
            <span class="shop-tier-title" style="color:${tMeta.border}; font-weight:800;">${sItem.isLand ? expandText : tMeta.name}</span>
            <span class="shop-meta-sep">•</span>
            <span>${sItem.w}x${sItem.h} ${slotsUnit}</span>
            <span class="shop-meta-sep">•</span>
            <span style="color:#fbbf24; font-weight:800;">+${sellVal}$</span>
          </div>
        </div>
      `;

      // Universal Pointer-Events Drag & Drop from each Shop Slot
      this.attachPointerDrag(slotEl, sItem, 'shop', idx);
    });
  }

  // --- UNIVERSAL POINTER-EVENTS DRAG & DROP ENGINE (ROCK-SOLID & PRECISE) ---
  attachPointerDrag(element, itemData, source, slotIndex = 0) {
    // Explicitly disable native drag to prevent pointercancel interruptions
    element.draggable = false;
    element.ondragstart = (e) => { e.preventDefault(); return false; };

    element.onpointerdown = (e) => {
      // Primary left click or touch only
      if (e.button !== 0) return;
      e.preventDefault();

      sfx.init();
      const startX = e.clientX;
      const startY = e.clientY;
      let isDragging = false;
      let currentHoverTarget = null;
      let isHoveringSell = false;

      // Use item instance w/h first to preserve player rotation, fallback to GEAR_TYPES
      const gearDef = (!itemData.isLand && itemData.type) ? GEAR_TYPES[itemData.type] : null;
      const dragW = itemData.w || (gearDef ? gearDef.w : 1);
      const dragH = itemData.h || (gearDef ? gearDef.h : 1);
      const dragObj = {
        source: source,
        slotIndex: slotIndex,
        stashIndex: (source === 'stash') ? slotIndex : undefined,
        item: itemData,
        w: dragW,
        h: dragH,
        rotated: !!(itemData.rotated || (gearDef && dragW !== gearDef.w)),
        isLand: itemData.isLand || false
      };

      let ghostW = 48;
      let ghostH = 48;

      const calcGridTarget = (clientX, clientY) => {
        const boardRect = this.backpackGridBoard.getBoundingClientRect();
        const pad = 15;
        if (
          clientX < boardRect.left - pad || clientX > boardRect.right + pad ||
          clientY < boardRect.top - pad || clientY > boardRect.bottom + pad
        ) {
          return null;
        }

        const cellW = boardRect.width / 7;
        const cellH = boardRect.height / 7;
        const col = Math.floor((clientX - boardRect.left) / cellW);
        const row = Math.floor((clientY - boardRect.top) / cellH);

        // Center item placement around cursor position
        const rootCol = Math.max(0, Math.min(7 - dragObj.w, Math.round(col - (dragObj.w - 1) / 2)));
        const rootRow = Math.max(0, Math.min(7 - dragObj.h, Math.round(row - (dragObj.h - 1) / 2)));

        return { row: rootRow, col: rootCol };
      };

      const onPointerMove = (moveEvent) => {
        const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
        if (!isDragging && dist > 4) {
          isDragging = true;
          this.dragItem = dragObj;
          this.selectedItem = dragObj;
          document.body.classList.add('is-dragging');

          // Compute exact ghost dimensions based on current grid board size
          const boardRect = this.backpackGridBoard.getBoundingClientRect();
          const cellW = boardRect.width / 7;
          const cellH = boardRect.height / 7;
          ghostW = Math.max(46, Math.round(cellW * dragObj.w));
          ghostH = Math.max(46, Math.round(cellH * dragObj.h));
          dragObj._ghostW = ghostW;
          dragObj._ghostH = ghostH;

          // Create floating drag ghost centered on cursor
          this.ghostAvatar = document.createElement('div');
          this.ghostAvatar.className = `floating-drag-ghost tier-${itemData.tier || 1}${dragObj.rotated ? ' is-rotated' : ''}`;
          this.ghostAvatar.style.width = `${ghostW}px`;
          this.ghostAvatar.style.height = `${ghostH}px`;
          this.ghostAvatar.innerHTML = getGearSVG(itemData.isLand ? 'land' : itemData.type, itemData.tier || 1, itemData.isLand);
          document.body.appendChild(this.ghostAvatar);
          element.style.opacity = '0.4';
          const tutHand = document.getElementById('tut-pointer-hand');
          if (tutHand) tutHand.classList.add('hidden');
        }

        if (isDragging && this.ghostAvatar) {
          // Keep ghost centered cleanly under cursor/touch
          const gw = dragObj._ghostW || ghostW;
          const gh = dragObj._ghostH || ghostH;
          this.ghostAvatar.style.left = `${moveEvent.clientX - gw / 2}px`;
          this.ghostAvatar.style.top = `${moveEvent.clientY - gh / 2}px`;

          // Grid hover check with touch coordinates
          const boardRect = this.backpackGridBoard.getBoundingClientRect();
          const cellW = boardRect.width / 7;
          const cellH = boardRect.height / 7;
          dragObj.currentTouchCol = Math.floor((moveEvent.clientX - boardRect.left) / cellW);
          dragObj.currentTouchRow = Math.floor((moveEvent.clientY - boardRect.top) / cellH);

          const target = calcGridTarget(moveEvent.clientX, moveEvent.clientY);
          if (target) {
            this.highlightBackpackHover(target.row, target.col, dragObj);
            currentHoverTarget = target;
          } else {
            this.clearBackpackHighlights();
            currentHoverTarget = null;
          }

          // Sell Zone hover check
          const sellRect = this.sellZoneEl.getBoundingClientRect();
          const padHover = 20;
          const insideSell = (
            moveEvent.clientX >= sellRect.left - padHover && moveEvent.clientX <= sellRect.right + padHover &&
            moveEvent.clientY >= sellRect.top - padHover && moveEvent.clientY <= sellRect.bottom + padHover
          );
          isHoveringSell = insideSell;

          if (insideSell) {
            if (source === 'backpack' && this.run.hardcoreMode) {
              this.sellZoneEl.classList.add('drag-reject');
              document.getElementById('sell-zone-text').textContent = typeof t === 'function' ? t('bp.sell_hardcore_warn', '🚫 Chế độ Hardcore: Không bán đồ vali!') : '🚫 Chế độ Hardcore: Không bán đồ vali!';
            } else {
              const sellVal = this.run.calculateSellPrice(dragObj.item);
              this.sellZoneEl.classList.add('drag-over');
              const sellItemName = dragObj.isLand ? getLandTileName(dragObj.item) : (typeof t === 'function' ? t('gear.' + dragObj.item.type + '.name', GEAR_TYPES[dragObj.item.type]?.name || '') : (GEAR_TYPES[dragObj.item.type]?.name || ''));
document.getElementById('sell-zone-text').textContent = typeof t === 'function' ? t('bp.sell_drop_confirm', `Thả để BÁN ${sellItemName}: +${sellVal} $ (Money ván)`, { name: sellItemName, val: sellVal }) : `Thả để BÁN ${sellItemName}: +${sellVal} $`;
            }
          } else {
            this.sellZoneEl.classList.remove('drag-over', 'drag-reject');
            document.getElementById('sell-zone-text').textContent = typeof t === 'function' ? t('bp.sell_drag_hint', 'Kéo trang bị vào đây để BÁN') : 'Kéo trang bị vào đây để BÁN';
          }
        }
      };

      const onPointerUp = (upEvent) => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);

        document.body.classList.remove('is-dragging');
        element.style.opacity = '1';

        if (this.ghostAvatar) {
          this.ghostAvatar.remove();
          this.ghostAvatar = null;
        }

        this.clearBackpackHighlights();
        this.sellZoneEl.classList.remove('drag-over', 'drag-reject');
        document.getElementById('sell-zone-text').textContent = typeof t === 'function' ? t('bp.sell_drag_hint', 'Kéo trang bị vào đây để BÁN') : 'Kéo trang bị vào đây để BÁN';

        if (!isDragging) {
          // Tap / click selection
          this.selectedItem = dragObj;
          if (source === 'shop') {
            document.querySelectorAll('.shop-item-slot').forEach(s => s.classList.remove('is-selected'));
            element.classList.add('is-selected');
            const gName = dragObj.isLand ? getLandTileName(dragObj.item) : (typeof t === 'function' ? t('gear.' + dragObj.item.type + '.name', GEAR_TYPES[dragObj.item.type]?.name || '') : (GEAR_TYPES[dragObj.item.type]?.name || ''));
            const selMsg = typeof t === 'function'
        ? t('toast.gear_selected_hint', `Selected ${gName}: Tap cell in suitcase or drag to equip!`, { name: gName })
        : `Selected ${gName}: Tap cell in suitcase or drag to equip!`;
      this.showToast(selMsg);
          } else {
            if (!dragObj.isLand && GEAR_TYPES[dragObj.item.type]) {
              const g = GEAR_TYPES[dragObj.item.type];
              if (source === 'backpack' && dragObj.w !== dragObj.h) {
                this.rotateBackpackItem(dragObj.item);
              } else {
                const gDisplayName = typeof t === 'function' ? t('gear.' + dragObj.item.type + '.name', g.name) : g.name;
                const gDisplayDesc = typeof t === 'function' ? t('gear.' + dragObj.item.type + '.desc', g.desc) : g.desc;
                this.showToast(typeof t === 'function' ? t('toast.gear_tip', `${gDisplayName} ★${dragObj.item.tier || 1}: ${gDisplayDesc}`, { name: gDisplayName, tier: dragObj.item.tier || 1, desc: gDisplayDesc }) : `${gDisplayName} ★${dragObj.item.tier || 1}: ${gDisplayDesc}`);
              }
            }
          }
          return;
        }

        // Drop on Sell Zone (Hỗ trợ bán cả đồ shop, đồ dự bị và đồ vali, độ nhạy cao)
        const sellRect = this.sellZoneEl.getBoundingClientRect();
        const padSell = 25;
        const droppedInSell = isHoveringSell || (
          upEvent.clientX >= sellRect.left - padSell && upEvent.clientX <= sellRect.right + padSell &&
          upEvent.clientY >= sellRect.top - padSell && upEvent.clientY <= sellRect.bottom + padSell
        );

        if (droppedInSell) {
          this.handleSell();
          this.dragItem = null;
          return;
        }

        // Drop on Stash Bench Check
        const stashTarget = this.getStashSlotAtPoint(upEvent.clientX, upEvent.clientY);
        if (stashTarget !== null) {
          this.handleDropToStash(stashTarget, dragObj);
          this.dragItem = null;
          return;
        }

        // Drop on Backpack Grid
        const boardRect = this.backpackGridBoard.getBoundingClientRect();
        const cellW = boardRect.width / 7;
        const cellH = boardRect.height / 7;
        dragObj.touchCol = Math.floor((upEvent.clientX - boardRect.left) / cellW);
        dragObj.touchRow = Math.floor((upEvent.clientY - boardRect.top) / cellH);

        const finalTarget = currentHoverTarget || calcGridTarget(upEvent.clientX, upEvent.clientY);
        if (finalTarget) {
          this.handleDropToBackpack(finalTarget.row, finalTarget.col, dragObj);
        } else if (dragObj.touchRow >= 0 && dragObj.touchRow < 7 && dragObj.touchCol >= 0 && dragObj.touchCol < 7) {
          this.handleDropToBackpack(dragObj.touchRow, dragObj.touchCol, dragObj);
        }

        this.dragItem = null;
        currentHoverTarget = null;
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    };
  }

  canPlaceRectInBackpack(r0, c0, w0, h0, ignoreUids = []) {
    if (r0 < 0 || c0 < 0 || r0 + h0 > 7 || c0 + w0 > 7) return false;
    for (let dr = 0; dr < h0; dr++) {
      for (let dc = 0; dc < w0; dc++) {
        if (!this.run.gridUnlocked[(r0 + dr) * 7 + (c0 + dc)]) return false;
      }
    }
    for (const other of this.run.backpackItems) {
      if (ignoreUids.includes(other.uid)) continue;
      const ow = other.w || GEAR_TYPES[other.type]?.w || 1;
      const oh = other.h || GEAR_TYPES[other.type]?.h || 1;
      const overlaps = !(r0 + h0 <= other.r || other.r + oh <= r0 || c0 + w0 <= other.c || other.c + ow <= c0);
      if (overlaps) return false;
    }
    return true;
  }

  rotateBackpackItem(item) {
    if (!item || !this.run) return false;
    const gDef = GEAR_TYPES[item.type];
    const curW = item.w || (gDef ? gDef.w : 1);
    const curH = item.h || (gDef ? gDef.h : 1);
    if (curW === curH) return false;
    const newW = curH;
    const newH = curW;
    const offsets = [[0, 0], [0, -1], [-1, 0], [0, 1], [1, 0]];
    for (const [dr, dc] of offsets) {
      const nr = item.r + dr;
      const nc = item.c + dc;
      if (this.canPlaceRectInBackpack(nr, nc, newW, newH, [item.uid])) {
        item.r = nr;
        item.c = nc;
        item.w = newW;
        item.h = newH;
        item.rotated = !item.rotated;
        sfx.playTone(520, 'sine', 0.06, 0.09);
        const gName = typeof t === 'function' ? t('gear.' + item.type + '.name', gDef?.name || item.type) : (gDef?.name || item.type);
        this.showToast(typeof t === 'function' ? t('toast.rotated_gear', `Rotated ${gName} (${newW}x${newH})`, { name: gName, size: `${newW}x${newH}` }) : `Rotated ${gName} (${newW}x${newH})`);
        this.renderBackpack();
        return true;
      }
    }
    sfx.playTone(180, 'sawtooth', 0.1, 0.1);
    this.showToast(typeof t === 'function' ? t('toast.rotate_blocked', 'Not enough unlocked space to rotate here!') : 'Not enough unlocked space to rotate here!');
    return false;
  }

  rotateActiveDrag() {
    if (!this.dragItem || this.dragItem.isLand) return false;
    const d = this.dragItem;
    if (d.w === d.h) return false;
    const nw = d.h;
    const nh = d.w;
    d.w = nw;
    d.h = nh;
    d.rotated = !d.rotated;
    if (this.ghostAvatar && this.backpackGridBoard) {
      const boardRect = this.backpackGridBoard.getBoundingClientRect();
      const cellW = boardRect.width / 7;
      const cellH = boardRect.height / 7;
      const gw = Math.max(46, Math.round(cellW * d.w));
      const gh = Math.max(46, Math.round(cellH * d.h));
      d._ghostW = gw;
      d._ghostH = gh;
      this.ghostAvatar.style.width = `${gw}px`;
      this.ghostAvatar.style.height = `${gh}px`;
      this.ghostAvatar.classList.toggle('is-rotated', !!d.rotated);
    }
    sfx.playTone(520, 'sine', 0.05, 0.08);
    return true;
  }

  highlightBackpackHover(rootR, rootC, dragObj) {
    this.clearBackpackHighlights();
    const w = dragObj.w;
    const h = dragObj.h;

    if (dragObj.isLand) {
      let canPlace = true;
      let hasAdj = false;
      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const r = rootR + dr;
          const c = rootC + dc;
          if (r >= 7 || c >= 7) { canPlace = false; break; }
          const idx = r * 7 + c;
          if (this.run.gridUnlocked[idx]) { canPlace = false; break; }

          const nbs = [(r - 1) * 7 + c, (r + 1) * 7 + c, r * 7 + (c - 1), r * 7 + (c + 1)];
          if (nbs.some(n => n >= 0 && n < 49 && this.run.gridUnlocked[n])) {
            hasAdj = true;
          }
        }
      }

      const isValidLand = canPlace && hasAdj;
      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const cell = this.getBpCell(rootR + dr, rootC + dc);
          if (cell) cell.classList.add(isValidLand ? 'highlight-land' : 'highlight-invalid');
        }
      }
    } else {
      const movingItem = dragObj.item;

      // Priority 1 & 2: Direct Merge or Cross-Gear Evolution Fusion
      let directMergeTarget = null;
      let directFusionTarget = null;
      const canFuseFn = (typeof findFusionRecipe === 'function');

      if (dragObj.currentTouchRow >= 0 && dragObj.currentTouchRow < 7 && dragObj.currentTouchCol >= 0 && dragObj.currentTouchCol < 7) {
        const direct = this.getBackpackItemAt(dragObj.currentTouchRow, dragObj.currentTouchCol);
        if (direct && direct.uid !== movingItem.uid) {
          if (direct.type === movingItem.type && direct.tier === movingItem.tier && direct.tier < 10) {
            directMergeTarget = direct;
          } else if (canFuseFn && findFusionRecipe(movingItem.type, movingItem.tier || 1, direct.type, direct.tier || 1)) {
            directFusionTarget = direct;
          }
        }
      }

      let allUnlocked = true;
      const occupiedItems = [];

      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const r = rootR + dr;
          const c = rootC + dc;
          if (r >= 7 || c >= 7) { allUnlocked = false; break; }
          const idx = r * 7 + c;
          if (!this.run.gridUnlocked[idx]) { allUnlocked = false; break; }

          const occ = this.getBackpackItemAt(r, c);
          if (occ && occ.uid !== movingItem.uid && !occupiedItems.includes(occ)) {
            occupiedItems.push(occ);
          }
        }
      }

      if (!directMergeTarget) {
        const matchOcc = occupiedItems.find(o => o.type === movingItem.type && o.tier === movingItem.tier && o.tier < 10);
        if (matchOcc) directMergeTarget = matchOcc;
      }
      if (!directMergeTarget && !directFusionTarget && canFuseFn) {
        const fuseOcc = occupiedItems.find(o => findFusionRecipe(movingItem.type, movingItem.tier || 1, o.type, o.tier || 1));
        if (fuseOcc) directFusionTarget = fuseOcc;
      }

      if (directMergeTarget) {
        const tow = directMergeTarget.w || GEAR_TYPES[directMergeTarget.type]?.w || 1;
        const toh = directMergeTarget.h || GEAR_TYPES[directMergeTarget.type]?.h || 1;
        for (let dr = 0; dr < toh; dr++) {
          for (let dc = 0; dc < tow; dc++) {
            const cell = this.getBpCell(directMergeTarget.r + dr, directMergeTarget.c + dc);
            if (cell) cell.classList.add('highlight-merge');
          }
        }
        return;
      }

      if (directFusionTarget) {
        const fow = directFusionTarget.w || GEAR_TYPES[directFusionTarget.type]?.w || 1;
        const foh = directFusionTarget.h || GEAR_TYPES[directFusionTarget.type]?.h || 1;
        for (let dr = 0; dr < foh; dr++) {
          for (let dc = 0; dc < fow; dc++) {
            const cell = this.getBpCell(directFusionTarget.r + dr, directFusionTarget.c + dc);
            if (cell) cell.classList.add('highlight-fusion');
          }
        }
        return;
      }

      let highlightClass = 'highlight-valid';
      if (!allUnlocked) {
        highlightClass = 'highlight-invalid';
      } else if (occupiedItems.length === 1) {
        highlightClass = 'highlight-valid'; // Swap is supported
      } else if (occupiedItems.length > 1) {
        highlightClass = 'highlight-invalid';
      }

      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const cell = this.getBpCell(rootR + dr, rootC + dc);
          if (cell) cell.classList.add(highlightClass);
        }
      }
    }
  }

  getStashSlotAtPoint(clientX, clientY) {
    if (!this.stashSlotsEls) return null;
    for (let i = 0; i < this.stashSlotsEls.length; i++) {
      const el = this.stashSlotsEls[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left && clientX <= rect.right &&
        clientY >= rect.top && clientY <= rect.bottom
      ) {
        return i;
      }
    }
    return null;
  }

  handleDropToStash(targetSlotIdx, dragObj) {
    if (!this.run.stashUnlocked[targetSlotIdx]) {
      this.showToast(typeof t === 'function' ? t('toast.stash_locked', 'This stash slot is locked!') : 'This stash slot is locked!');
      sfx.playTone(180, 'sawtooth', 0.12, 0.12);
      return;
    }

    if (dragObj.isLand) {
      this.showToast(typeof t === 'function' ? t('toast.land_no_stash', 'Land tile can only be placed on suitcase grid, not stash!') : 'Land tile can only be placed on suitcase grid, not stash!');
      sfx.playTone(180, 'sawtooth', 0.12, 0.12);
      return;
    }

    const movingItem = dragObj.item;
    const existingStashItem = this.run.stashSlots[targetSlotIdx];

    // FIX LỖI: Thả lại chính ô dự bị của nó -> Huỷ drag an toàn, KHÔNG hợp nhất với chính mình!
    if (dragObj.source === 'stash' && dragObj.stashIndex === targetSlotIdx) {
      this.renderBackpack();
      return;
    }
    if (existingStashItem && movingItem.uid && existingStashItem.uid === movingItem.uid) {
      this.renderBackpack();
      return;
    }

    // Case 1: Drop on empty stash slot
    if (!existingStashItem) {
      this.run.stashSlots[targetSlotIdx] = {
        uid: movingItem.uid || ('stash_' + Math.random().toString(36).substr(2, 9)),
        type: movingItem.type,
        tier: movingItem.tier || 1
      };

      // Remove from source
      if (dragObj.source === 'backpack') {
        this.run.backpackItems = this.run.backpackItems.filter(x => x.uid !== movingItem.uid);
      } else if (dragObj.source === 'shop') {
        this.run.shopSlots[dragObj.slotIndex] = null;
      } else if (dragObj.source === 'stash') {
        this.run.stashSlots[dragObj.stashIndex] = null;
      }

      sfx.playTone(360, 'sine', 0.08, 0.1);
      const gStoredName = typeof t === 'function' ? t('gear.' + movingItem.type + '.name', GEAR_TYPES[movingItem.type]?.name || movingItem.type) : (GEAR_TYPES[movingItem.type]?.name || movingItem.type);
      this.showToast(typeof t === 'function' ? t('toast.stored_to_stash', `Stored ${gStoredName} ★${movingItem.tier || 1} into Stash Slot #${targetSlotIdx + 1}`, { name: gStoredName, tier: movingItem.tier || 1, slot: targetSlotIdx + 1 }) : `Stored ${gStoredName} ★${movingItem.tier || 1} into Stash Slot #${targetSlotIdx + 1}`);
      this.renderBackpack();
      return;
    }

    // Case 2: Drop on existing stash item -> MERGE if same type & tier (và khác vật phẩm)!
    if (existingStashItem.type === movingItem.type && existingStashItem.tier === movingItem.tier && existingStashItem.tier < 10) {
      existingStashItem.tier++;
      if (dragObj.source === 'backpack') {
        this.run.backpackItems = this.run.backpackItems.filter(x => x.uid !== movingItem.uid);
      } else if (dragObj.source === 'shop') {
        this.run.shopSlots[dragObj.slotIndex] = null;
      } else if (dragObj.source === 'stash') {
        this.run.stashSlots[dragObj.stashIndex] = null;
      }
      sfx.merge();
      const sGName = typeof getGearEvolutionTitle === 'function'
        ? getGearEvolutionTitle(existingStashItem.type, existingStashItem.tier)
        : (typeof t === 'function' ? t('gear.' + existingStashItem.type + '.name', GEAR_TYPES[existingStashItem.type]?.name || existingStashItem.type) : (GEAR_TYPES[existingStashItem.type]?.name || existingStashItem.type));
      const sMergeMsg = typeof t === 'function' ? t('toast.merged_in_stash', '✨ Merged ' + sGName + ' to ★' + existingStashItem.tier + ' in Stash!', { name: sGName, tier: existingStashItem.tier }) : '✨ Hợp nhất ' + sGName + ' lên ★' + existingStashItem.tier + ' tại Hàng Dự Bị!';
      this.showToast(sMergeMsg);
      this.renderBackpack();
      return;
    }

    // Case 3: Swap if dragging between 2 stash slots
    if (dragObj.source === 'stash' && dragObj.stashIndex !== undefined) {
      const srcIdx = dragObj.stashIndex;
      const temp = this.run.stashSlots[targetSlotIdx];
      this.run.stashSlots[targetSlotIdx] = this.run.stashSlots[srcIdx];
      this.run.stashSlots[srcIdx] = temp;
      sfx.playTone(360, 'sine', 0.08, 0.1);
      this.showToast(typeof t === 'function' ? t('toast.swapped_stash', `Swapped Slot #${srcIdx + 1} and Slot #${targetSlotIdx + 1}!`, { src: srcIdx + 1, dst: targetSlotIdx + 1 }) : `Swapped Slot #${srcIdx + 1} and Slot #${targetSlotIdx + 1}!`);
      this.renderBackpack();
      return;
    }

    this.showToast(typeof t === 'function' ? t('toast.stash_diff_type', 'This stash slot has a different item! Select an empty slot.') : 'This stash slot has a different item! Select an empty slot.');
    sfx.playTone(180, 'sawtooth', 0.12, 0.12);
  }

  // --- DROP & MOVE / MERGE / SWAP LOGIC ---
  // --- AIRTIGHT BACKPACK DROP & MOVE / MERGE / SWAP (KHÔNG BAO GIỜ BỊ ĐÈ Ô - YÊU CẦU 2 & 5) ---
  tryExecuteFusion(targetItem, dragObj) {
    if (!targetItem || !dragObj || !dragObj.item || typeof findFusionRecipe !== 'function') return false;
    const movingItem = dragObj.item;
    const recipe = findFusionRecipe(movingItem.type, movingItem.tier || 1, targetItem.type, targetItem.tier || 1);
    if (!recipe) return false;
    const evolvedCfg = GEAR_TYPES[recipe.result];
    if (!evolvedCfg) return false;

    const ew = evolvedCfg.w || 1;
    const eh = evolvedCfg.h || 1;
    const ignoreUids = [targetItem.uid];
    if (dragObj.source === 'backpack' && movingItem.uid) ignoreUids.push(movingItem.uid);

    const offsets = [[0, 0], [0, -1], [-1, 0], [-1, -1], [0, 1], [1, 0]];
    let fitPos = null;
    for (const [dr, dc] of offsets) {
      const nr = targetItem.r + dr;
      const nc = targetItem.c + dc;
      if (this.canPlaceRectInBackpack(nr, nc, ew, eh, ignoreUids)) {
        fitPos = { r: nr, c: nc };
        break;
      }
    }
    if (!fitPos) {
      sfx.playTone(180, 'sawtooth', 0.12, 0.12);
      this.showToast(typeof t === 'function' ? t('toast.fusion_no_space', 'Not enough unlocked space in suitcase for evolved weapon!') : 'Not enough unlocked space in suitcase for evolved weapon!');
      return 'blocked';
    }

    targetItem.type = recipe.result;
    targetItem.tier = Math.min(10, recipe.resultTier);
    targetItem.r = fitPos.r;
    targetItem.c = fitPos.c;
    targetItem.w = ew;
    targetItem.h = eh;
    targetItem.rotated = false;

    if (dragObj.source === 'backpack') {
      this.run.backpackItems = this.run.backpackItems.filter(x => x.uid !== movingItem.uid);
    } else if (dragObj.source === 'shop') {
      const sIdx = dragObj.slotIndex !== undefined ? dragObj.slotIndex : (dragObj.item?.slotIndex ?? 0);
      this.run.shopSlots[sIdx] = null;
    } else if (dragObj.source === 'stash') {
      this.run.stashSlots[dragObj.stashIndex] = null;
    }

    if (this.meta && typeof this.meta.trackDaily === 'function') {
      this.meta.trackDaily('merges', 1);
      this.meta.save();
    }
    this.run.recalculateStats();
    sfx.victory();
    if (navigator.vibrate) { try { navigator.vibrate([50, 30, 80]); } catch (e) {} }
    const eName = typeof t === 'function' ? t('gear.' + evolvedCfg.id + '.name', evolvedCfg.name) : evolvedCfg.name;
    this.showToast(typeof t === 'function' ? t('toast.fused_gear', `Evolved into ${eName} ★${targetItem.tier}!`, { name: eName, tier: targetItem.tier }) : `Evolved into ${eName} ★${targetItem.tier}!`);
    this.renderBackpack();
    return true;
  }

  handleDropToBackpack(rootR, rootC, dragObj) {
    const w = dragObj.w;
    const h = dragObj.h;

    // A. LAND TILE PLACEMENT (CHO PHÉP GHÉP DỄ DÀNG, KHÔNG BỊ TỪ CHỐI KHI ĐÈ Ô ĐÃ MỞ - YÊU CẦU 5)
    if (dragObj.isLand) {
      if (this.run.isGridMaxed()) {
        const alreadyMaxMsg = typeof t === 'function'
          ? t('toast.grid_already_maxed', '⚠️ Suitcase is already fully expanded! Drag to red zone to sell.')
          : '⚠️ Suitcase is already fully expanded! Drag to red zone to sell.';
        this.showToast(alreadyMaxMsg);
        sfx.playTone(180, 'sawtooth', 0.12, 0.12);
        return;
      }
      let withinBounds = true;
      let hasAdj = false;
      let newlyUnlockedCount = 0;

      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const r = rootR + dr;
          const c = rootC + dc;
          if (r < 0 || r >= 7 || c < 0 || c >= 7) {
            withinBounds = false;
            break;
          }
          const idx = r * 7 + c;
          if (!this.run.gridUnlocked[idx]) {
            newlyUnlockedCount++;
          }
          // Kiểm tra tiếp giáp với bất kỳ ô nào đã mở
          const nbs = [(r - 1) * 7 + c, (r + 1) * 7 + c, r * 7 + (c - 1), r * 7 + (c + 1)];
          if (nbs.some(n => n >= 0 && n < 49 && this.run.gridUnlocked[n])) {
            hasAdj = true;
          }
        }
        if (!withinBounds) break;
      }

      if (withinBounds && hasAdj && newlyUnlockedCount > 0) {
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) {
            this.run.gridUnlocked[(rootR + dr) * 7 + (rootC + dc)] = true;
          }
        }
        if (dragObj.source === 'shop') {
          const sIdx = dragObj.slotIndex !== undefined ? dragObj.slotIndex : (dragObj.item?.slotIndex ?? 0);
          this.run.shopSlots[sIdx] = null;
        }
        sfx.merge();
        if (this.run.isGridMaxed()) {
          const maxMsg = typeof t === 'function'
            ? t('toast.grid_fully_maxed', '🎉 Suitcase is fully expanded (49/49 cells)! Land tiles removed from shop rolls.')
            : '🎉 Suitcase is fully expanded (49/49 cells)! Land tiles removed from shop rolls.';
          this.showToast(maxMsg);
        } else {
          const expandMsg = typeof t === 'function'
            ? t('toast.expanded_grid', `🗺️ Expanded suitcase grid by +${newlyUnlockedCount} slots!`, { count: newlyUnlockedCount })
            : `🗺️ Expanded suitcase grid by +${newlyUnlockedCount} slots!`;
          this.showToast(expandMsg);
        }
        this.renderBackpack();
      } else {
        this.showToast(typeof t === 'function' ? t('toast.land_invalid_pos', 'Land tile must fit within 7x7 grid and connect to existing slots!') : 'Land tile must fit within 7x7 grid and connect to existing slots!');
        sfx.playTone(180, 'sawtooth', 0.12, 0.12);
      }
      return;
    }

    // B. WEAPON / GEAR PLACEMENT WITH SMART DIRECT MERGE
    const movingItem = dragObj.item;

    // --- ƯU TIÊN SỐ 1: GHÉP SAO THÔNG MINH & TIẾN HÓA VŨ KHÍ (SMART MERGE + FUSION) ---
    let mergeTarget = null;
    let fusionTarget = null;
    const hasFusionFn = typeof findFusionRecipe === 'function';

    if (dragObj.touchRow >= 0 && dragObj.touchRow < 7 && dragObj.touchCol >= 0 && dragObj.touchCol < 7) {
      const directItem = this.getBackpackItemAt(dragObj.touchRow, dragObj.touchCol);
      if (directItem && directItem.uid !== movingItem.uid) {
        if (directItem.type === movingItem.type && directItem.tier === movingItem.tier && directItem.tier < 10) {
          mergeTarget = directItem;
        } else if (hasFusionFn && findFusionRecipe(movingItem.type, movingItem.tier || 1, directItem.type, directItem.tier || 1)) {
          fusionTarget = directItem;
        }
      }
    }

    if (!mergeTarget) {
      for (const other of this.run.backpackItems) {
        if (other.uid === movingItem.uid) continue;
        const ow = other.w || GEAR_TYPES[other.type]?.w || 1;
        const oh = other.h || GEAR_TYPES[other.type]?.h || 1;
        const overlaps = !(
          rootR + h <= other.r ||
          other.r + oh <= rootR ||
          rootC + w <= other.c ||
          other.c + ow <= rootC
        );
        if (!overlaps) continue;
        if (other.type === movingItem.type && other.tier === movingItem.tier && other.tier < 10) {
          mergeTarget = other;
          break;
        } else if (!fusionTarget && hasFusionFn && findFusionRecipe(movingItem.type, movingItem.tier || 1, other.type, other.tier || 1)) {
          fusionTarget = other;
        }
      }
    }

    if (mergeTarget) {
      mergeTarget.tier++;
      if (dragObj.source === 'backpack') {
        this.run.backpackItems = this.run.backpackItems.filter(x => x.uid !== movingItem.uid);
      } else if (dragObj.source === 'shop') {
        const sIdx = dragObj.slotIndex !== undefined ? dragObj.slotIndex : (dragObj.item?.slotIndex ?? 0);
        this.run.shopSlots[sIdx] = null;
      } else if (dragObj.source === 'stash') {
        this.run.stashSlots[dragObj.stashIndex] = null;
      }
      if (this.meta && typeof this.meta.trackDaily === 'function') {
        this.meta.trackDaily('merges', 1);
        this.meta.save();
      }
      sfx.merge();
      if (navigator.vibrate) { try { navigator.vibrate([40, 30, 60]); } catch(e){} }
      const gName = typeof getGearEvolutionTitle === 'function'
        ? getGearEvolutionTitle(mergeTarget.type, mergeTarget.tier)
        : (typeof t === 'function' ? t('gear.' + mergeTarget.type + '.name', GEAR_TYPES[mergeTarget.type]?.name || mergeTarget.type) : (GEAR_TYPES[mergeTarget.type]?.name || mergeTarget.type));
      const mergeMsg = typeof t === 'function' ? t('toast.merged_gear', 'Merged ' + gName + ' to ★' + mergeTarget.tier + '!', { name: gName, tier: mergeTarget.tier }) : 'Merged ' + gName + ' to ★' + mergeTarget.tier + '!';
      this.showToast(mergeMsg);
      if (this.gtutActive && (this.gtutStep === 3 || this.gtutStep === 4)) setTimeout(() => this.setGameplayTutorialStep(5), 100);
      this.renderBackpack();
      return;
    }

    if (fusionTarget) {
      const fRes = this.tryExecuteFusion(fusionTarget, dragObj);
      if (fRes === true || fRes === 'blocked') return;
    }

    // 1. Kiểm tra toàn bộ ô của vùng đặt mới: phải nằm trong 0..6 và ĐÃ MỞ KHÓA
    for (let dr = 0; dr < h; dr++) {
      for (let dc = 0; dc < w; dc++) {
        const r = rootR + dr;
        const c = rootC + dc;
        if (r < 0 || r >= 7 || c < 0 || c >= 7 || !this.run.gridUnlocked[r * 7 + c]) {
          this.showToast(typeof t === 'function' ? t('toast.cell_locked', 'This area is locked or outside the suitcase grid!') : 'This area is locked or outside the suitcase grid!');
          sfx.playTone(180, 'sawtooth', 0.12, 0.12);
          return;
        }
      }
    }

    // 2. Thu thập TẤT CẢ các trang bị xung đột tại vùng đặt mới (loại trừ chính movingItem nếu có)
    const conflictingItems = [];
    for (const other of this.run.backpackItems) {
      if (dragObj.source === 'backpack' && other.uid === movingItem.uid) continue;
      const ow = other.w || GEAR_TYPES[other.type]?.w || 1;
      const oh = other.h || GEAR_TYPES[other.type]?.h || 1;

      // Kiểm tra giao nhau giữa 2 hình chữ nhật
      const overlaps = !(
        rootR + h <= other.r ||
        other.r + oh <= rootR ||
        rootC + w <= other.c ||
        other.c + ow <= rootC
      );

      if (overlaps && !conflictingItems.includes(other)) {
        conflictingItems.push(other);
      }
    }

    // TRƯỜNG HỢP 1: Hoàn toàn không vướng trang bị nào -> Đặt mới hoặc Dời ô an toàn
    if (conflictingItems.length === 0) {
      if (dragObj.source === 'backpack') {
        movingItem.r = rootR;
        movingItem.c = rootC;
        movingItem.w = w;
        movingItem.h = h;
        movingItem.rotated = !!dragObj.rotated;
      } else {
        // Deploy from shop or stash
        this.run.backpackItems.push({
          uid: movingItem.uid || ('bp_' + Math.random().toString(36).substr(2, 9)),
          type: movingItem.type,
          tier: movingItem.tier || 1,
          r: rootR,
          c: rootC,
          w: w,
          h: h,
          rotated: !!dragObj.rotated,
          lastShotTime: 0
        });

        if (dragObj.source === 'shop') {
          const sIdx = dragObj.slotIndex !== undefined ? dragObj.slotIndex : (dragObj.item?.slotIndex ?? 0);
          this.run.shopSlots[sIdx] = null;
        } else if (dragObj.source === 'stash') {
          this.run.stashSlots[dragObj.stashIndex] = null;
        }
      }

      sfx.playTone(350, 'sine', 0.08, 0.1);
      if (this.gtutActive && this.gtutStep === 3) setTimeout(() => this.setGameplayTutorialStep(4), 100);
      this.renderBackpack();
      return;
    }

    // TRƯỜNG HỢP 2: Va chạm ĐÚNG 1 trang bị -> Xét Ghép Sao (Merge) hoặc Hoán Đổi (Swap)
    if (conflictingItems.length === 1) {
      const targetItem = conflictingItems[0];

      // A. MERGE: Cùng loại + Cùng cấp sao -> Lên sao!
      if (targetItem.type === movingItem.type && targetItem.tier === movingItem.tier && targetItem.tier < 10) {
        targetItem.tier++;
        if (dragObj.source === 'backpack') {
          this.run.backpackItems = this.run.backpackItems.filter(x => x.uid !== movingItem.uid);
        } else if (dragObj.source === 'shop') {
          const sIdx = dragObj.slotIndex !== undefined ? dragObj.slotIndex : (dragObj.item?.slotIndex ?? 0);
          this.run.shopSlots[sIdx] = null;
        } else if (dragObj.source === 'stash') {
          this.run.stashSlots[dragObj.stashIndex] = null;
        }
        if (this.meta && typeof this.meta.trackDaily === 'function') {
          this.meta.trackDaily('merges', 1);
          this.meta.save();
        }
        sfx.merge();
        const gName2 = typeof getGearEvolutionTitle === 'function'
          ? getGearEvolutionTitle(targetItem.type, targetItem.tier)
          : (typeof t === 'function' ? t('gear.' + targetItem.type + '.name', GEAR_TYPES[targetItem.type]?.name || targetItem.type) : (GEAR_TYPES[targetItem.type]?.name || targetItem.type));
        const mergeMsg2 = typeof t === 'function' ? t('toast.merged_gear', 'Merged ' + gName2 + ' to ★' + targetItem.tier + '!', { name: gName2, tier: targetItem.tier }) : 'Merged ' + gName2 + ' to ★' + targetItem.tier + '!';
        this.showToast(mergeMsg2);
        this.renderBackpack();
        return;
      }

      // A2. CROSS-GEAR FUSION FALLBACK
      if (typeof findFusionRecipe === 'function' && findFusionRecipe(movingItem.type, movingItem.tier || 1, targetItem.type, targetItem.tier || 1)) {
        const fRes = this.tryExecuteFusion(targetItem, dragObj);
        if (fRes === true || fRes === 'blocked') return;
      }

      // B. SWAP: Chỉ cho phép giữa 2 trang bị ĐÃ Ở TRONG VALI (nghiêm cấm từ shop/stash đè lên)
      if (dragObj.source === 'backpack') {
        const oldR = movingItem.r;
        const oldC = movingItem.c;
        const targetW = targetItem.w || GEAR_TYPES[targetItem.type]?.w || 1;
        const targetH = targetItem.h || GEAR_TYPES[targetItem.type]?.h || 1;

        // B1: targetItem chuyển về (oldR, oldC) có nằm trong ô đã mở không?
        let targetFitsOld = true;
        for (let dr = 0; dr < targetH; dr++) {
          for (let dc = 0; dc < targetW; dc++) {
            const r = oldR + dr;
            const c = oldC + dc;
            if (r < 0 || r >= 7 || c < 0 || c >= 7 || !this.run.gridUnlocked[r * 7 + c]) {
              targetFitsOld = false;
              break;
            }
          }
          if (!targetFitsOld) break;
        }

        // B2: targetItem tại (oldR, oldC) có đè lên trang bị thứ 3 nào không?
        if (targetFitsOld) {
          for (const other of this.run.backpackItems) {
            if (other.uid === movingItem.uid || other.uid === targetItem.uid) continue;
            const ow = other.w || GEAR_TYPES[other.type]?.w || 1;
            const oh = other.h || GEAR_TYPES[other.type]?.h || 1;
            if (!(oldR + targetH <= other.r || other.r + oh <= oldR || oldC + targetW <= other.c || other.c + ow <= oldC)) {
              targetFitsOld = false;
              break;
            }
          }
        }

        // B3: movingItem tại (rootR, rootC) và targetItem tại (oldR, oldC) có bị dính nhau không?
        if (targetFitsOld) {
          const directCollision = !(
            rootR + h <= oldR ||
            oldR + targetH <= rootR ||
            rootC + w <= oldC ||
            oldC + targetW <= rootC
          );
          if (directCollision) {
            targetFitsOld = false;
          }
        }

        if (targetFitsOld) {
          movingItem.r = rootR;
          movingItem.c = rootC;
          movingItem.w = w;
          movingItem.h = h;
          movingItem.rotated = !!dragObj.rotated;
          targetItem.r = oldR;
          targetItem.c = oldC;
          targetItem.w = targetW;
          targetItem.h = targetH;
          sfx.playTone(380, 'sine', 0.08, 0.1);
          this.renderBackpack();
          return;
        } else {
          this.showToast(typeof t === 'function' ? t('toast.swap_blocked', 'Cannot swap: Obstructed by other gear or shape mismatch!') : 'Cannot swap: Obstructed by other gear or shape mismatch!');
          sfx.playTone(180, 'sawtooth', 0.12, 0.12);
          return;
        }
      } else {
        this.showToast(typeof t === 'function' ? t('toast.cell_occupied', 'Position occupied! Drag to empty slot or merge matching tier.') : 'Position occupied! Drag to empty slot or merge matching tier.');
        sfx.playTone(180, 'sawtooth', 0.12, 0.12);
        return;
      }
    }

    // TRƯỜNG HỢP 3: Va chạm nhiều hơn 1 trang bị -> DỨT KHOÁT TỪ CHỐI ĐỂ KHÔNG BAO GIỜ BỊ ĐÈ Ô
    this.showToast(typeof t === 'function' ? t('toast.cell_multi_blocked', 'Position blocked by multiple items!') : 'Position blocked by multiple items!');
    sfx.playTone(180, 'sawtooth', 0.12, 0.12);
  }

    // HỆ THỐNG BÁN TRANG BỊ: BÁN ĐƯỢC TỪ VALI VÀ TỪ SHOP VỚI GIÁ TĂNG THEO TIER (YÊU CẦU 2 & 4)
  handleSell() {
    if (!this.dragItem) return;
    const dragObj = this.dragItem;
    const movingItem = dragObj.item;

    if (dragObj.source === 'backpack') {
      if (this.run.hardcoreMode) {
        this.showToast(typeof t === 'function' ? t('toast.hardcore_no_sell', 'Hardcore Mode: Cannot sell gear from suitcase!') : 'Hardcore Mode: Cannot sell gear from suitcase!');
        sfx.playTone(180, 'sawtooth', 0.15, 0.15);
        return;
      }
      const sellPrice = this.run.calculateSellPrice(movingItem);
      this.run.backpackItems = this.run.backpackItems.filter(x => x.uid !== movingItem.uid);
      this.run.runCash += sellPrice;
      sfx.coin();
      const gName = typeof t === 'function' ? t('gear.' + movingItem.type + '.name', GEAR_TYPES[movingItem.type]?.name || movingItem.type) : (GEAR_TYPES[movingItem.type]?.name || movingItem.type);
      this.showToast(typeof t === 'function' ? t('toast.sold_from_backpack', `[Sold] ${gName} ★${movingItem.tier || 1} from suitcase: +${sellPrice} $`, { name: gName, tier: movingItem.tier || 1, val: sellPrice }) : `[Sold] ${gName} ★${movingItem.tier || 1} from suitcase: +${sellPrice} $`);
      this.renderBackpack();
      this.updateBackpackUI();
      return;
    }

    if (dragObj.source === 'shop' || dragObj.source === 'stash') {
      const sellPrice = this.run.calculateSellPrice(movingItem);
      if (dragObj.source === 'shop') {
        const sIdx = dragObj.slotIndex !== undefined ? dragObj.slotIndex : (dragObj.item?.slotIndex ?? 0);
        this.run.shopSlots[sIdx] = null;
      } else {
        this.run.stashSlots[dragObj.stashIndex] = null;
      }
      this.run.runCash += sellPrice;
      sfx.coin();
      const gName = movingItem.isLand ? getLandTileName(movingItem) : (typeof t === 'function' ? t('gear.' + movingItem.type + '.name', GEAR_TYPES[movingItem.type]?.name || movingItem.type) : (GEAR_TYPES[movingItem.type]?.name || movingItem.type));
      const tierSuffix = movingItem.tier ? (' ★' + movingItem.tier) : '';
      this.showToast(typeof t === 'function' ? t('toast.sold_gear', `[Sold] ${gName}${tierSuffix}: +${sellPrice} $`, { name: gName + tierSuffix, val: sellPrice }) : `[Sold] ${gName}${tierSuffix}: +${sellPrice} $`);
      this.renderBackpack();
      this.updateBackpackUI();
    }
  }

  getBackpackItemAt(r, c) {
    return this.run.backpackItems.find(w => {
      const gDef = GEAR_TYPES[w.type];
      const iw = w.w || (gDef ? gDef.w : 1);
      const ih = w.h || (gDef ? gDef.h : 1);
      return r >= w.r && r < w.r + ih && c >= w.c && c < w.c + iw;
    });
  }

  getBpCell(r, c) {
    return this.gridCellsLayer.querySelector(`[data-r="${r}"][data-c="${c}"]`);
  }

  clearBackpackHighlights() {
    this.gridCellsLayer.querySelectorAll('.bp-cell').forEach(c => {
      c.classList.remove('highlight-valid', 'highlight-invalid', 'highlight-merge', 'highlight-fusion', 'highlight-land');
    });
  }

  updateBackpackUI() {
    this.run.recalculateStats();
    document.getElementById('backpack-wave-num').textContent = this.run.wave;
    document.getElementById('bp-shield-text').textContent = `${Math.ceil(this.run.shield)} / ${this.run.maxShield}`;
    document.getElementById('bp-hp-text').textContent = `${Math.ceil(this.run.hp)} / ${this.run.maxHp}`;
    document.getElementById('bp-shield-fill').style.width = `${Math.max(0, (this.run.shield / this.run.maxShield) * 100)}%`;
    document.getElementById('bp-hp-fill').style.width = `${Math.max(0, (this.run.hp / this.run.maxHp) * 100)}%`;
    document.getElementById('refresh-cost').textContent = this.run.refreshCost;
    document.getElementById('player-cash').textContent = `${this.run.runCash} $`;

    // YÊU CẦU 1: Cập nhật nhãn nút Fight nếu đang tạm dừng giữa ván
    const fightBtnTitle = document.querySelector('.btn-fight-title');
    if (fightBtnTitle) {
      fightBtnTitle.textContent = this.isAdjustingMidWave ? (typeof t === 'function' ? t('bp.btn_resume_midwave', 'Resume Battle') : 'Resume Battle') : (typeof t === 'function' ? t('bp.btn_fight', 'Fight') : 'Fight');
    }
  }

  updateSpeedUI() {
    const btnSpeedX1 = document.getElementById('btn-speed-x1');
    const btnSpeedX3 = document.getElementById('btn-speed-x3');
    const btnSpeedX5 = document.getElementById('btn-speed-x5');
    if (!btnSpeedX1 || !btnSpeedX3 || !btnSpeedX5) return;

    // Reset trạng thái nút active theo speed hiện tại của run
    [btnSpeedX1, btnSpeedX3, btnSpeedX5].forEach(b => b.classList.remove('active'));
    if (this.run.speed === 1) btnSpeedX1.classList.add('active');
    else if (this.run.speed === 2) btnSpeedX3.classList.add('active');
    else if (this.run.speed === 3) btnSpeedX5.classList.add('active');

    // Quản lý icon QC và trạng thái khóa của Tốc độ x3 (KHÔNG BAO GIỜ DÙNG .remove() ĐỂ TRÁNH MẤT ICON KHI QUA MÀN)
    let tagX3 = document.getElementById('tag-speed-x3');
    if (!tagX3) {
      tagX3 = document.createElement('span');
      tagX3.className = 'speed-ad-tag';
      tagX3.id = 'tag-speed-x3';
      tagX3.textContent = 'AD';
      btnSpeedX3.appendChild(tagX3);
    }
    if (this.run.unlockedSpeedX3) {
      tagX3.style.display = 'none';
      btnSpeedX3.classList.remove('locked');
    } else {
      tagX3.style.display = 'inline-flex';
      btnSpeedX3.classList.add('locked');
    }

    let tagX5 = document.getElementById('tag-speed-x5');
    if (!tagX5) {
      tagX5 = document.createElement('span');
      tagX5.className = 'speed-ad-tag';
      tagX5.id = 'tag-speed-x5';
      tagX5.textContent = 'AD';
      btnSpeedX5.appendChild(tagX5);
    }
    if (this.run.unlockedSpeedX5) {
      tagX5.style.display = 'none';
      btnSpeedX5.classList.remove('locked');
    } else {
      tagX5.style.display = 'inline-flex';
      btnSpeedX5.classList.add('locked');
    }
  }

  renderBattleUI() {
    this.run.recalculateStats();
    this.updateSpeedUI();
    document.getElementById('battle-wave-num').textContent = this.run.wave;
    const curScoreEl = document.getElementById('current-score-text');
    if (curScoreEl) curScoreEl.textContent = (this.run.currentScore || 0).toLocaleString();
    document.getElementById('high-score-text').textContent = this.meta.highScore.toLocaleString();
    document.getElementById('battle-shield-text').textContent = `${Math.ceil(this.run.shield)} / ${this.run.maxShield}`;
    document.getElementById('battle-hp-text').textContent = `${Math.ceil(this.run.hp)} / ${this.run.maxHp}`;
    document.getElementById('battle-shield-fill').style.width = `${Math.max(0, (this.run.shield / this.run.maxShield) * 100)}%`;
    document.getElementById('battle-hp-fill').style.width = `${Math.max(0, (this.run.hp / this.run.maxHp) * 100)}%`;

    // Bottom Quick Rack: Grouped compact display (⚔️ x3, 🛡️ x2...)
    const rack = document.getElementById('battle-quick-rack');
    rack.innerHTML = '';

    // Group by type, track max tier per group
    const groups = {};
    this.run.backpackItems.forEach(item => {
      const key = item.type;
      if (!groups[key]) groups[key] = { type: key, count: 0, maxTier: 0 };
      groups[key].count++;
      groups[key].maxTier = Math.max(groups[key].maxTier, item.tier || 1);
    });

    // Category icons for compact display
    const catIcon = {
      weapon: '⚔️', defense: '🛡️', obstacle: '🚧', support: '💪', utility: '💳'
    };

    Object.values(groups).forEach(g => {
      const cfg = GEAR_TYPES[g.type] || ADMIN_GEAR_CONFIG[g.type];
      const slot = document.createElement('div');
      slot.className = 'quick-rack-slot quick-rack-grouped';
      const tierStr = g.maxTier > 1 ? `<span style="color:#fbbf24;font-size:7px;font-weight:900;">★${g.maxTier}</span>` : '';
      const countStr = g.count > 1 ? `<span style="color:#38bdf8;font-size:7px;font-weight:900;">×${g.count}</span>` : '';
      slot.innerHTML = `
        <div style="width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
          ${getGearSVG(g.type, g.maxTier, false)}
        </div>
        <div style="display:flex;gap:1px;align-items:center;justify-content:center;">
          ${tierStr}${countStr}
        </div>
      `;
      const dispGearName = typeof t === 'function' ? t('gear.' + g.type + '.name', cfg ? cfg.name : g.type) : (cfg ? cfg.name : g.type);
      slot.title = `${dispGearName} (x${g.count}, ★${g.maxTier})`;
      rack.appendChild(slot);
    });
  }

  // TỔNG HỢP TOÀN BỘ KỸ NĂNG, BUFF VÀ THÔNG SỐ TRANG BỊ CHO MENU PAUSE
  renderPauseMenu() {
    const weaponsContainer = document.getElementById('pause-weapons-summary');
    if (weaponsContainer) {
      weaponsContainer.innerHTML = '';
      if (!this.run.backpackItems || this.run.backpackItems.length === 0) {
        const emptyMsg = typeof t === 'function' ? t('pause.empty_backpack', 'Vali đang trống, chưa có trang bị nào.') : 'Vali đang trống, chưa có trang bị nào.';
weaponsContainer.innerHTML = `<div style="color:#64748b; font-size:11px; text-align:center; padding:8px;">${emptyMsg}</div>`;
      } else {
        // Tính belt buff adjacency
        const getBeltBuff = (item) => {
          let beltBuff = 1;
          this.run.backpackItems.forEach(other => {
            if (other.type === 'belt') {
              const isAdj = Math.abs(other.r - item.r) <= 1 && Math.abs(other.c - item.c) <= 1;
              if (isAdj) beltBuff += 0.12;
            }
          });
          return beltBuff;
        };

        this.run.backpackItems.forEach(item => {
          const gInfo = GEAR_TYPES[item.type];
          const cfg = GEAR_TYPES[item.type] || ADMIN_GEAR_CONFIG[item.type];
          if (!gInfo || !cfg) return;
          const tier = item.tier || 1;
          const lvl = this.run.meta.weaponLevels[item.type] || 1;
          const card = document.createElement('div');
          card.className = 'pause-stat-item';

          let badges = '';
          const critPct = Math.round(this.run.perkMultipliers.allCrit * 100);

          if (cfg.category === 'weapon' && cfg.baseDmg > 0) {
            // Vũ khí: tính DPS thực tế
            const beltBuff = getBeltBuff(item);
            let dmg = cfg.baseDmg * Math.pow(1.6, tier - 1) * (1 + (lvl - 1) * 0.2) * beltBuff;
            if (item.type === 'laser') dmg *= this.run.perkMultipliers.laserDmg;
            if (item.type === 'dagger') dmg *= this.run.perkMultipliers.daggerDmg;
            if (item.type === 'molotov') dmg *= this.run.perkMultipliers.molotovDmg;
            if (item.type === 'firearm') {
              const fmDmg = this.run.perkMultipliers.firearmDmg || 1;
              dmg *= fmDmg;
            }
            let rate = Math.max(0.22, cfg.rate / (1 + (tier - 1) * 0.15 + (lvl - 1) * 0.08));
            if (item.type === 'firearm') rate /= (this.run.perkMultipliers.firearmRate || 1);
            const dps = (dmg / rate).toFixed(0);
            const atkLabel = typeof t === 'function' ? t('stat.atk', 'STK') : 'STK';
badges += `<span class="p-chip-dmg">${atkLabel}: ${Math.round(dmg)}</span>`;
            badges += `<span class="p-chip-sub">DPS: ${dps}/s</span>`;
            if (critPct > 0) badges += `<span class="p-chip-sub" style="color:#f59e0b;">Crit: ${critPct}% (x2.5)</span>`;
            if (item.type === 'molotov') {
              const aoeR = 45 + (tier - 1) * 14 + (lvl - 1) * 6;
              badges += `<span class="p-chip-sub" style="color:#ef4444;">AoE: ${aoeR}px</span>`;
            }
            if (item.type === 'firearm' && this.run.perkMultipliers.firearmMultishot > 0) {
              const roundsUnit = typeof t === 'function' ? t('stat.rounds', 'viên') : 'viên';
badges += `<span class="p-chip-sub" style="color:#a855f7;">+${this.run.perkMultipliers.firearmMultishot} ${roundsUnit}</span>`;
            }
          } else if (cfg.category === 'defense') {
            // Giáp: HP/Shield bonus + regen
            const shieldBonus = cfg.shieldBonus ? cfg.shieldBonus + (tier - 1) * 20 : 0;
            const reflPct = cfg.reflection ? Math.round((cfg.reflection + (tier - 1) * 0.15) * 100) : 0;
            if (item.type === 'vest') {
              const regenHp = (1.5 + (tier - 1) * 0.8 + (lvl - 1) * 0.5).toFixed(1);
              const hpRegenLabel = typeof t === 'function' ? t('stat.hp_regen', 'HP hồi') : 'HP hồi';
badges += `<span class="p-chip-dmg" style="color:#10b981;background:rgba(16,185,129,0.15);">${hpRegenLabel}: +${regenHp}/s</span>`;
              const reflLabel = typeof t === 'function' ? t('stat.reflection', 'Phản đòn') : 'Phản đòn';
if (reflPct > 0) badges += `<span class="p-chip-sub" style="color:#f59e0b;">${reflLabel}: ${reflPct}%</span>`;
            } else if (item.type === 'shield') {
              const regenShield = (2.5 + (tier - 1) * 1.2 + (lvl - 1) * 0.8).toFixed(1);
              const shieldRegenLabel = typeof t === 'function' ? t('stat.shield_regen', 'Khiên hồi') : 'Khiên hồi';
badges += `<span class="p-chip-dmg" style="color:#38bdf8;background:rgba(56,189,248,0.15);">${shieldRegenLabel}: +${regenShield}/s</span>`;
              const maxShieldLabel = typeof t === 'function' ? t('stat.max_shield', 'Khiên Tối Đa') : 'Khiên Tối Đa';
if (shieldBonus > 0) badges += `<span class="p-chip-sub">+${shieldBonus} ${maxShieldLabel}</span>`;
            }
          } else if (cfg.category === 'obstacle') {
            // Rào: % làm chậm thực tế
            const bSlow = Math.min(50, Math.round((0.20 + (tier - 1) * 0.05 + this.run.perkMultipliers.barrierSlow) * 100));
            const barrierCount = this.run.backpackItems.filter(i => i.type === 'barrier').length;
            let compoundSlow = 1.0;
            this.run.backpackItems.filter(i => i.type === 'barrier').forEach(b => {
              const bs = Math.min(0.50, 0.20 + (b.tier - 1) * 0.05 + (this.run.perkMultipliers.barrierSlow || 0));
              compoundSlow *= (1 - bs);
            });
            const totalSlow = Math.round((1 - compoundSlow) * 100);
            const slowLabel = typeof t === 'function' ? t('stat.slow', 'Chậm') : 'Chậm';
badges += `<span class="p-chip-dmg" style="color:#f59e0b;background:rgba(245,158,11,0.15);">${slowLabel}: -${bSlow}%</span>`;
            const totalStackLabel = typeof t === 'function' ? t('stat.total_stack', 'Tổng cộng dồn') : 'Tổng cộng dồn';
if (barrierCount > 1) badges += `<span class="p-chip-sub" style="color:#fbbf24;">${totalStackLabel}: -${totalSlow}%</span>`;
          } else if (cfg.category === 'support') {
            if (item.type === 'radar_beacon') {
              const axisKey = (item.w || 1) > (item.h || 2) ? 'stat.axis_row' : 'stat.axis_col';
              const axisTxt = typeof t === 'function' ? t(axisKey, (item.w || 1) > (item.h || 2) ? 'Row' : 'Col') : ((item.w || 1) > (item.h || 2) ? 'Row' : 'Col');
              const radarBonusTxt = typeof t === 'function' ? t('stat.radar_bonus', '+1 Pierce/Bounce') : '+1 Pierce/Bounce';
              badges += `<span class="p-chip-dmg" style="color:#06b6d4;background:rgba(6,182,212,0.15);">+20% AoE (${axisTxt})</span>`;
              badges += `<span class="p-chip-sub">${radarBonusTxt}</span>`;
            } else if (item.type === 'overload_core') {
              const ovRateTxt = typeof t === 'function' ? t('stat.overload_rate', '+40% Rate') : '+40% Rate';
              const ovEmpTxt = typeof t === 'function' ? t('stat.overload_emp', '10th EMP') : '10th EMP';
              badges += `<span class="p-chip-dmg" style="color:#f43f5e;background:rgba(244,63,94,0.15);">${ovRateTxt}</span>`;
              badges += `<span class="p-chip-sub">${ovEmpTxt}</span>`;
            } else if (item.type === 'speed_loader') {
              const cdTxt = typeof t === 'function' ? t('stat.cooldown_fast', '-25% Cooldown') : '-25% Cooldown';
              badges += `<span class="p-chip-dmg" style="color:#eab308;background:rgba(234,179,8,0.15);">${cdTxt}</span>`;
            } else {
              const beltBonus = Math.round((0.12 + (this.run.perkMultipliers.beltBuffBonus || 0)) * 100);
              const adjAtkLabel = typeof t === 'function' ? t('stat.adjacent_atk', 'ATK vũ khí kề') : 'ATK vũ khí kề';
              badges += `<span class="p-chip-dmg" style="color:#ef4444;background:rgba(239,68,68,0.15);">+${beltBonus}% ${adjAtkLabel}</span>`;
            }
          } else if (cfg.category === 'utility') {
            // Card: tự động rút tiền mỗi 1 giây
            const metaCardLvl = (this.run.meta && this.run.meta.weaponLevels['card']) || 1;
            const cardMult = this.run.perkMultipliers.cardIncome || 1;
            const cashRate = Math.round(tier * (1 + (metaCardLvl - 1) * 0.2) * cardMult);
            badges += `<span class="p-chip-dmg" style="color:#a855f7;background:rgba(168,85,247,0.15);">+${cashRate} $/s</span>`;
            badges += `<span class="p-chip-sub">+${15 + (metaCardLvl - 1) * 5} $/wave</span>`;
          }

          const catLabel = {
            'weapon': typeof t === 'function' ? t('cat.weapon', '⚔️ Vũ Khí') : '⚔️ Vũ Khí',
            'defense': typeof t === 'function' ? t('cat.defense', '🛡️ Giáp') : '🛡️ Giáp',
            'obstacle': typeof t === 'function' ? t('cat.obstacle', '🚧 Rào Chắn') : '🚧 Rào Chắn',
            'support': typeof t === 'function' ? t('cat.support', '💪 Hỗ Trợ') : '💪 Hỗ Trợ',
            'utility': typeof t === 'function' ? t('cat.utility', '💳 Tiện Ích') : '💳 Tiện Ích'
          }[cfg.category] || cfg.category;

          const cardItemName = typeof t === 'function' ? t('gear.' + item.type + '.name', gInfo.name) : gInfo.name;
          const baseLvlText = typeof t === 'function' ? t('pause.base_lvl', `Lv.${lvl} nền`, { lvl: lvl }) : `Lv.${lvl} nền`;

          card.innerHTML = `
            <div class="p-stat-main">
              <div class="p-stat-icon">${getGearSVG(item.type, tier, false)}</div>
              <div class="p-stat-info">
                <span class="p-stat-name">${cardItemName} ★${tier}</span>
                <span class="p-stat-desc" style="color:#94a3b8;font-size:9px;">${catLabel} • ${baseLvlText}</span>
              </div>
            </div>
            <div class="p-stat-badges" style="flex-wrap:wrap;gap:3px;">${badges}</div>
          `;
          weaponsContainer.appendChild(card);
        });

        // Tổng quan cuối danh sách
        const totalWeapons = this.run.backpackItems.filter(i => (GEAR_TYPES[i.type] || ADMIN_GEAR_CONFIG[i.type])?.category === 'weapon');
        if (totalWeapons.length > 0) {
          const summaryDiv = document.createElement('div');
          summaryDiv.style.cssText = 'border-top:1px solid #334155;margin-top:6px;padding-top:6px;';
          const critPct = Math.round(this.run.perkMultipliers.allCrit * 100);
          const totalHp = this.run.maxHp + this.run.maxShield;
          summaryDiv.innerHTML = `
            <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:9px;">
              <span style="background:#1e293b;color:#38bdf8;padding:2px 6px;border-radius:4px;border:1px solid #334155;">❤️ HP: ${this.run.hp.toFixed(0)}/${this.run.maxHp}</span>
              <span style="background:#1e293b;color:#06b6d4;padding:2px 6px;border-radius:4px;border:1px solid #334155;">🛡️ ${typeof t === 'function' ? t('stat.shield', 'Khiên') : 'Khiên'}: ${this.run.shield.toFixed(0)}/${this.run.maxShield}</span>
              <span style="background:#1e293b;color:#fbbf24;padding:2px 6px;border-radius:4px;border:1px solid #334155;">★ Lv: ${this.run.inWaveLevel}</span>
              ${critPct > 0 ? `<span style="background:#1e293b;color:#f59e0b;padding:2px 6px;border-radius:4px;border:1px solid #334155;">🎯 Crit: ${critPct}%</span>` : ''}
            </div>
          `;
          weaponsContainer.appendChild(summaryDiv);
        }
      }
    }

    
    // SYNERGIES SECTION RENDERING
    const synergiesContainer = document.getElementById('pause-synergies-summary');
    if (synergiesContainer) {
      synergiesContainer.innerHTML = '';
      const backpackSynergies = (this.run && typeof this.run.getBackpackSynergies === 'function')
        ? this.run.getBackpackSynergies()
        : { activeSynergies: [] };

      if (backpackSynergies.activeSynergies.length === 0) {
        const hintText = typeof t === 'function'
          ? t('synergy.empty_hint', '💡 Place support items (Belt, Scope, Drone, Speed Loader) next to weapons, or pair Vest with Shield, Molotov with Flamethrower, Cryo with Laser, Barrier with Landmine to trigger powerful Hidden Synergies!')
          : '💡 Place support items (Belt, Scope, Drone, Speed Loader) next to weapons, or pair Vest with Shield, Molotov with Flamethrower, Cryo with Laser, Barrier with Landmine to trigger powerful Hidden Synergies!';
        synergiesContainer.innerHTML = `<div class="pause-synergies-empty-hint">${hintText}</div>`;
      } else {
        const activeBadgeText = typeof t === 'function' ? t('synergy.active_badge', 'ACTIVE') : 'ACTIVE';
        backpackSynergies.activeSynergies.forEach(syn => {
          const itemEl = document.createElement('div');
          itemEl.className = 'pause-synergy-item';
          const name = typeof t === 'function' ? t(syn.nameKey, syn.id) : syn.id;
          const desc = typeof t === 'function' ? t(syn.descKey, '') : '';
          const targetsHtml = (syn.targets && syn.targets.length > 0)
            ? `<div class="pause-synergy-targets">${syn.targets.map(trg => `<span class="pause-synergy-target-chip">${trg}</span>`).join('')}</div>`
            : '';

          itemEl.innerHTML = `
            <div class="pause-synergy-header">
              <span class="pause-synergy-title">${syn.icon} ${name}</span>
              <span class="pause-synergy-badge">✨ ${activeBadgeText}${syn.count > 1 ? ` (x${syn.count})` : ''}</span>
            </div>
            <div class="pause-synergy-desc">${desc}</div>
            ${targetsHtml}
          `;
          synergiesContainer.appendChild(itemEl);
        });
      }
    }

    const perksContainer = document.getElementById('pause-perks-summary');
    if (perksContainer) {
      perksContainer.innerHTML = '';
      const activePerks = this.run.perks || this.run.activePerks || [];
      if (!activePerks || activePerks.length === 0) {
        const noPerksText = typeof t === 'function' ? t('pause.no_perks', 'Chưa chọn buff nào trong chiến dịch này.') : 'Chưa chọn buff nào trong chiến dịch này.';
        perksContainer.innerHTML = `<div style="color:#64748b; font-size:11px; text-align:center; padding:8px;">${noPerksText}</div>`;
      } else {
        activePerks.forEach(p => {
          const { title: pTitle, desc: pDesc, rMeta } = getPerkI18n(p);
          const item = document.createElement('div');
          item.className = 'pause-stat-item';
          item.innerHTML = `
            <div class="p-stat-main">
              <div class="p-stat-icon" style="font-size:16px;">${p.icon || '★'}</div>
              <div class="p-stat-info">
                <span class="p-stat-name" style="color:${rMeta.color};">${pTitle}</span>
                <span class="p-stat-desc" style="font-size:9px;color:#94a3b8;">${pDesc}</span>
              </div>
            </div>
          `;
          perksContainer.appendChild(item);
        });
      }
    }
  }

  onWaveClear() {
    this.isAdjustingMidWave = false;
    const raidBar = document.getElementById('boss-raid-bar');
    if (raidBar) raidBar.classList.add('hidden');

    sfx.victory();
    const completedWave = this.run.wave;
    this.run.wave++;

    // YÊU CẦU 3: Giảm lạm phát tiền roll qua từng wave (Wave 1: 10$, Wave 2: 12$, Wave 3: 14$...)
    let waveReward = 8 + completedWave * 2;
    const isBossWave = (completedWave % 5 === 0);
    let bossBonus = 0;
    if (isBossWave) {
      bossBonus = 15; // Thưởng Boss cố định +15$, không lạm phát hàng trăm dollar
      waveReward += bossBonus;
    }
    const bonusWaveCash = (this.run.perkMultipliers && this.run.perkMultipliers.cardWaveBonus) || 0;
    // Thẻ ATM chỉ thưởng thụ động vừa phải theo Wave: mỗi thẻ +2$
    const cardItems = this.run.backpackItems ? this.run.backpackItems.filter(i => i.type === 'card') : [];
    const cardBonus = cardItems.reduce((sum, c) => sum + Math.max(2, (c.tier || 1) * 2), 0);
    const totalCashAward = waveReward + bonusWaveCash + cardBonus;

    this.run.runCash += totalCashAward;

    if (isBossWave) {
      this.showToast(typeof t === 'function' ? t('toast.boss_wave_clear', `BOSS DEFEATED WAVE ${completedWave}! +${totalCashAward} $ (+${bossBonus} $ Boss Bonus)`, { wave: completedWave, cash: totalCashAward, bonus: bossBonus }) : `BOSS DEFEATED WAVE ${completedWave}! +${totalCashAward} $ (+${bossBonus} $ Boss Bonus)`);
    } else {
      this.showToast(typeof t === 'function' ? t('toast.wave_clear', `Wave ${completedWave} Clear! Reward: +${totalCashAward} $`, { wave: completedWave, cash: totalCashAward }) : `Wave ${completedWave} Clear! Reward: +${totalCashAward} $`);
    }

    if (this.run.wave > this.meta.maxWave) {
      this.meta.maxWave = this.run.wave;
    }
    if (this.run.currentScore > this.meta.highScore) {
      this.meta.highScore = this.run.currentScore;
    }
    if (this.meta && typeof this.meta.trackDaily === 'function') {
      this.meta.trackDaily('waves', 1);
    }

    // Auto-discover / unlock Boss traits when reaching their wave milestone
    BOSS_LIST.forEach(b => {
      if (this.run.wave >= b.unlockWave) {
        if (this.meta.unlockBossTrait(b.id)) {
          const bName = typeof t === 'function' ? t(`boss.${b.id}.name`, b.name) : b.name;
          this.showToast(typeof t === 'function' ? t('toast.boss_passive_decoded', `Decoded passives for ${bName}!`, { name: bName }) : `Decoded passives for ${bName}!`);
        }
      }
    });

    this.meta.save();

    const curStage = (this.meta && this.meta.selectedStage ? this.meta.selectedStage : 1);
    const stageConfig = BOSS_LIST.find(b => b.stage === curStage) || BOSS_LIST[0];
    const isStageCleared = (completedWave >= stageConfig.bossWave);

    if (isStageCleared) {
      // 1. Mở khóa màn chơi tiếp theo (Màn 1 -> Màn 2 -> Màn 3...)
      if (curStage < 5) {
        this.meta.unlockedStage = Math.max(this.meta.unlockedStage || 1, curStage + 1);
      }

      // 2. Mở khóa trang bị chiến công đúng theo Màn chơi vừa vượt qua
      const stageUnlocks = STAGE_GEAR_UNLOCKS[curStage] || [];
      const newUnlocked = [];
      stageUnlocks.forEach(g => {
        if (!this.meta.unlockedGears.includes(g.id)) {
          this.meta.unlockedGears.push(g.id);
          newUnlocked.push(g);
        }
      });

      if (!this.meta.clearedStages) this.meta.clearedStages = [];
      const isFirstClear = !this.meta.clearedStages.includes(curStage);
      if (isFirstClear) {
        this.meta.clearedStages.push(curStage);
      }
      this.meta.save();

      // Chỉ bật Pop-up Mở Khóa Trang Bị Mới nếu thực sự có trang bị mới được mở khóa
      if (newUnlocked.length > 0) {
        this.showGearUnlockModal(newUnlocked, curStage, () => this.showVictoryModal());
      } else {
        this.showVictoryModal();
      }
    } else {
      this.showView('backpack');
    }
  }

  
  showGearUnlockModal(gears, stageNum, onContinue = null) {
    const modal = document.getElementById('modal-gear-unlock');
    if (!modal) {
      if (typeof onContinue === 'function') onContinue();
      return;
    }

    const curStage = stageNum || (this.meta && this.meta.selectedStage ? this.meta.selectedStage : 1);
    const stageConfig = BOSS_LIST.find(b => b.stage === curStage) || BOSS_LIST[0];
    const bossName = typeof t === 'function' ? t(`boss.${stageConfig.id}.name`, stageConfig.name) : stageConfig.name;

    const tagEl = document.getElementById('unlock-stage-tag');
    if (tagEl) {
      tagEl.textContent = typeof t === 'function'
        ? t('modal.unlock_stage_tag', `STAGE ${curStage} - ${bossName}`, { stage: curStage, boss: bossName })
        : `STAGE ${curStage} - ${bossName}`;
    }

    const listEl = document.getElementById('unlock-gears-list');
    if (listEl) {
      listEl.innerHTML = '';
      gears.forEach(g => {
        const card = document.createElement('div');
        card.className = 'unlocked-gear-card';
        const gDef = GEAR_TYPES[g.id] || {};
        const gName = typeof t === 'function' ? t(`gear.${g.id}.name`, gDef.name || g.name || g.id) : (gDef.name || g.name || g.id);
        const gDesc = typeof t === 'function' ? t(`gear.${g.id}.desc`, gDef.desc || g.desc || '') : (gDef.desc || g.desc || '');
        const catMap = {
          weapon: typeof t === 'function' ? t('cat.weapon', 'Weapon') : 'Weapon',
          defense: typeof t === 'function' ? t('cat.defense', 'Defense') : 'Defense',
          support: typeof t === 'function' ? t('cat.support', 'Support') : 'Support',
          obstacle: typeof t === 'function' ? t('cat.obstacle', 'Obstacle') : 'Obstacle',
          utility: typeof t === 'function' ? t('cat.utility', 'Utility') : 'Utility'
        };
        const catName = catMap[g.category] || (typeof t === 'function' ? t('cat.gear', 'Gear') : 'Gear');
        const readyTag = typeof t === 'function' ? t('modal.unlock_ready_tag', 'Tier 1 (Ready for Loadout & Upgrades)') : 'Tier 1 (Ready for Loadout & Upgrades)';
        card.innerHTML = `
          <div class="unlocked-gear-icon-wrap">
            ${getGearSVG(g.id, 1, false)}
          </div>
          <div class="unlocked-gear-info">
            <div class="unlocked-gear-name-row">
              <span class="unlocked-gear-name">${gName}</span>
              <span class="unlocked-gear-category-badge">${catName}</span>
            </div>
            <div class="unlocked-gear-desc">${gDesc}</div>
            <div class="unlocked-gear-tag">${readyTag}</div>
          </div>
        `;
        listEl.appendChild(card);
      });
    }

    // Nút Trang bị ngay vào vali / Loadout
    const btnEquip = document.getElementById('btn-equip-unlocked-gear');
    if (btnEquip) {
      btnEquip.onclick = () => {
        gears.forEach(g => {
          if (!this.meta.equippedLoadout.includes(g.id)) {
            if (this.meta.equippedLoadout.length < this.meta.getMaxLoadoutSlots()) {
              this.meta.equippedLoadout.push(g.id);
            }
          }
          if (this.run && Array.isArray(this.run.stashSlots)) {
            const emptyIdx = this.run.stashSlots.findIndex((s, i) => s === null && this.run.stashUnlocked[i]);
            if (emptyIdx !== -1) {
              const def = ADMIN_GEAR_CONFIG[g.id] || { w: 1, h: 1 };
              this.run.stashSlots[emptyIdx] = {
                uid: 'stash_' + Math.random().toString(36).slice(2, 11),
                type: g.id,
                tier: 1,
                w: def.w || 1,
                h: def.h || 1
              };
            }
          }
        });
        this.meta.save();
        modal.classList.add('hidden');
        this.showToast(typeof t === 'function' ? t('toast.added_to_loadout', 'Added new gear to Loadout & Stash!') : 'Added new gear to Loadout & Stash!');
        if (typeof onContinue === 'function') onContinue();
      };
    }

    // Nút Xác nhận & tiếp tục
    const btnClose = document.getElementById('btn-close-gear-unlock');
    if (btnClose) {
      btnClose.onclick = () => {
        modal.classList.add('hidden');
        if (typeof onContinue === 'function') onContinue();
      };
    }

    sfx.victory();
    modal.classList.remove('hidden');
  }

  showVictoryModal() {
    const raidBar = document.getElementById('boss-raid-bar');
    if (raidBar) raidBar.classList.add('hidden');

    this.modalVictory.classList.remove('hidden');
    document.getElementById('v-max-wave').textContent = this.meta.maxWave;
    document.getElementById('v-cur-wave').textContent = Math.max(1, this.run.wave - 1);

    const waveFactor = Math.max(1, this.run.wave - 1);
    const unlockedLootPool = (this.meta && Array.isArray(this.meta.unlockedGears) && this.meta.unlockedGears.length > 0)
      ? this.meta.unlockedGears.filter(id => ADMIN_GEAR_CONFIG[id])
      : ['dagger', 'firearm', 'molotov'];
    const gearList = [...unlockedLootPool].sort(() => Math.random() - 0.5).slice(0, 8);
    const dropped = gearList.map(id => {
      const base = 15 + Math.floor(waveFactor * 6);
      const rand = Math.floor(Math.random() * 8);
      return { id, qty: base + rand };
    });

    this._pendingVictoryRewards = dropped;
    this._pendingVictoryCash = 150 + waveFactor * 25;
    this._renderVictoryRewardsGrid(dropped);
    this._renderDamageBreakdown('victory-dps-breakdown');
  }

  _renderDamageBreakdown(containerId) {
    const container = document.getElementById(containerId);
    if (!container || !this.run) return;
    const rawMap = this.run.damageByGear || {};
    const entries = Object.keys(rawMap)
      .map(type => ({ type, dmg: Math.round(rawMap[type] || 0) }))
      .filter(e => e.dmg > 0)
      .sort((a, b) => b.dmg - a.dmg)
      .slice(0, 6);

    if (entries.length === 0) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');
    const totalDmg = entries.reduce((s, e) => s + e.dmg, 0) || 1;
    const titleTxt = typeof t === 'function' ? t('modal.dps_report_title', 'DAMAGE BREAKDOWN') : 'DAMAGE BREAKDOWN';
    const formatDmg = (n) => n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${n}`);

    let html = `<div class="dps-report-title">${titleTxt}</div><div class="dps-report-list">`;
    entries.forEach(entry => {
      const cfg = GEAR_TYPES[entry.type] || { name: entry.type, color: '#f59e0b' };
      const gName = typeof t === 'function' ? t('gear.' + entry.type + '.name', cfg.name) : cfg.name;
      const pct = Math.max(1, Math.round((entry.dmg / totalDmg) * 100));
      html += `
        <div class="dps-report-row">
          <div class="dps-row-icon">${getGearSVG(entry.type, 1, false)}</div>
          <div class="dps-row-info">
            <div class="dps-row-top">
              <span class="dps-row-name">${gName}</span>
              <span class="dps-row-val">${formatDmg(entry.dmg)} (${pct}%)</span>
            </div>
            <div class="dps-bar-bg">
              <div class="dps-bar-fill" style="width:${pct}%;background:${cfg.color || '#f59e0b'};"></div>
            </div>
          </div>
        </div>
      `;
    });
    html += '</div>';
    container.innerHTML = html;
  }

  _renderVictoryRewardsGrid(dropped, multiplier = 1) {
    const rewardsGrid = document.getElementById('victory-rewards-grid');
    rewardsGrid.innerHTML = '';
    dropped.forEach(d => {
      const slot = document.createElement('div');
      slot.className = 'reward-slot';
      slot.innerHTML = `
        <div class="reward-slot-icon" style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
          ${getGearSVG(d.id, 1, false)}
        </div>
        <div class="reward-slot-qty">x${d.qty * multiplier} ${multiplier > 1 ? '<span style="color:#22c55e;">(x2)</span>' : ''}</div>
      `;
      rewardsGrid.appendChild(slot);
    });
  }

  claimVictoryRewards(multiplier = 1) {
    if (this._pendingVictoryRewards) {
      this._pendingVictoryRewards.forEach(d => {
        this.meta.materials[d.id] = (this.meta.materials[d.id] || 0) + (d.qty * multiplier);
      });
      const cashGain = (this._pendingVictoryCash || 150) * multiplier;
      this.meta.cash += cashGain;
      this.meta.save();
      sfx.victory();
      this.showToast(typeof t === 'function' ? t('toast.loot_claimed', `Claimed +${cashGain} $ and all Material Fragments!`, { cash: cashGain }) : `Claimed +${cashGain} $ and all Material Fragments!`);
      this._pendingVictoryRewards = null;
    }
    this.modalVictory.classList.add('hidden');
    this.isAdjustingMidWave = false;
    this._isDefeatModalActive = false;

    // Reset hoàn toàn trận đấu khi kết thúc ván thắng
    this.run = new InRunState(this.meta);
    this.battle.state = this.run;
    this.battle.resetArenaEntities();
    this.showView('lobby');
    setTimeout(() => this.startGameplayTutorial(false), 800);
  }

  onDefeat(isBossBreach = false) {
    if (this._isDefeatModalActive) return; // Tránh gọi lặp nhiều lần mỗi frame
    this._isDefeatModalActive = true;
    this.isAdjustingMidWave = false;
    this.battle.state.isPaused = true;
    this.battle.state.isGameOver = true;
    this.battle.enemies = [];
    this.battle.bossBullets = [];
    const raidBar = document.getElementById('boss-raid-bar');
    if (raidBar) raidBar.classList.add('hidden');

    if (isBossBreach) {
      // YÊU CẦU: Khi Boss cuối tiến thẳng tới thanh máu của nhân vật chính -> THUA LUÔN, không cho hồi sinh, trừ 40% nguyên liệu!
      this.modalRevive.classList.add('hidden');
      this.showDefeatModal(true);
    } else if (!this.run.reviveUsed) {
      if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();
      this.modalRevive.classList.remove('hidden');
    } else {
      this.showDefeatModal(false);
    }
  }

  showDefeatModal(isBossBreach = false) {
    if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();
    const raidBar = document.getElementById('boss-raid-bar');
    if (raidBar) raidBar.classList.add('hidden');

    this.modalDefeat.classList.remove('hidden');
    if (this.run && this.run.pendingGearUnlocks && this.run.pendingGearUnlocks.length > 0) {
      const pending = [...this.run.pendingGearUnlocks];
      this.run.pendingGearUnlocks = [];
      pending.forEach(gId => {
        if (!this.meta.unlockedGears.includes(gId)) {
          this.meta.unlockedGears.push(gId);
        }
      });
      this.meta.save();
      const unlockedObjs = pending.map(id => ADMIN_GEAR_CONFIG[id] || { id, name: id, category: 'weapon' });
      setTimeout(() => {
        this.showGearUnlockModal(unlockedObjs, (this.meta && this.meta.selectedStage) ? this.meta.selectedStage : 1, null);
      }, 600);
    }
    document.getElementById('d-max-wave').textContent = this.meta.maxWave;
    document.getElementById('d-cur-wave').textContent = this.run.wave;

    const waveFactor = Math.max(1, this.run.wave);
    const unlockedDefeatPool = (this.meta && Array.isArray(this.meta.unlockedGears) && this.meta.unlockedGears.length > 0)
      ? this.meta.unlockedGears.filter(id => ADMIN_GEAR_CONFIG[id])
      : ['dagger', 'firearm', 'molotov'];
    const gearList = [...unlockedDefeatPool].sort(() => Math.random() - 0.5).slice(0, 8);
    
    // Nếu bị boss cuối phá hủy căn cứ: Trừ 40% nguyên liệu rơi (hệ số 0.6)
    const penaltyRate = isBossBreach ? 0.6 : 1.0;
    const dropped = gearList.map(id => {
      const base = 8 + Math.floor(waveFactor * 3.5);
      const rand = Math.floor(Math.random() * 5);
      return { id, qty: Math.max(1, Math.floor((base + rand) * penaltyRate)) };
    });

    this._pendingDefeatRewards = dropped;
    this._pendingDefeatCash = Math.floor((30 + waveFactor * 10) * penaltyRate);
    this._renderDefeatRewardsGrid(dropped);
    this._renderDamageBreakdown('defeat-dps-breakdown');

    const bannerTitle = document.querySelector('.defeat-banner-title');
    if (bannerTitle) {
      if (isBossBreach) {
        const breachTitle = typeof t === 'function' ? t('modal.defeat_breach_title', 'OUTPOST BREACHED BY BOSS!') : 'OUTPOST BREACHED BY BOSS!';
        const breachSub = typeof t === 'function' ? t('modal.defeat_breach_sub', '(Defeat - 40% loot penalty)') : '(Defeat - 40% loot penalty)';
        bannerTitle.innerHTML = `${breachTitle}<br><span style="font-size:11px;color:#fca5a5;font-weight:700;">${breachSub}</span>`;
      } else {
        bannerTitle.textContent = typeof t === 'function' ? t('modal.defeat_title', 'OUTPOST FALLEN!') : 'OUTPOST FALLEN!';
      }
    }
  }

  _renderDefeatRewardsGrid(dropped, multiplier = 1) {
    const rewardsGrid = document.getElementById('defeat-rewards-grid');
    rewardsGrid.innerHTML = '';
    dropped.forEach(d => {
      const slot = document.createElement('div');
      slot.className = 'reward-slot';
      slot.innerHTML = `
        <div class="reward-slot-icon" style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
          ${getGearSVG(d.id, 1, false)}
        </div>
        <div class="reward-slot-qty">x${d.qty * multiplier} ${multiplier > 1 ? '<span style="color:#22c55e;">(x2)</span>' : ''}</div>
      `;
      rewardsGrid.appendChild(slot);
    });
  }

  claimDefeatRewards(multiplier = 1) {
    if (this._pendingDefeatRewards) {
      this._pendingDefeatRewards.forEach(d => {
        this.meta.materials[d.id] = (this.meta.materials[d.id] || 0) + (d.qty * multiplier);
      });
      const cashGain = (this._pendingDefeatCash || 30) * multiplier;
      this.meta.cash += cashGain;
      this.meta.save();
      sfx.coin();
      this.showToast(typeof t === 'function' ? t('toast.loot_harvested', `Harvested +${cashGain} $ and run fragments!`, { cash: cashGain }) : `Harvested +${cashGain} $ and run fragments!`);
      this._pendingDefeatRewards = null;
    }
    this.modalDefeat.classList.add('hidden');
    this.modalRevive.classList.add('hidden');
    this._isDefeatModalActive = false;
    this.isAdjustingMidWave = false;

    // Reset hoàn toàn trận đấu khi kết thúc ván thua
    this.run = new InRunState(this.meta);
    this.battle.state = this.run;
    this.battle.resetArenaEntities();
    this.showView('lobby');
  }

  // --- HỖ TRỢ ĐÈ CẢM ỨNG / ĐÈ CHUỘT VÀ KÉO ĐỂ DỜI VALI TỰ DO (YÊU CẦU MỚI) ---
  setupSuitcaseTouchDrag() {
    const board = this.backpackGridBoard;
    if (!board) return;

    board.addEventListener('pointerdown', (e) => {
      // Nếu click hoặc chạm trúng thẻ trang bị, để thẻ trang bị xử lý drag & drop
      if (e.target.closest('.bp-item-card')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const startX = e.clientX;
      const startY = e.clientY;
      let lastX = startX;
      let lastY = startY;
      let isDraggingSuitcase = false;

      const rect = board.getBoundingClientRect();
      const stepX = Math.max(20, (rect.width / 7) * 0.55);
      const stepY = Math.max(20, (rect.height / 7) * 0.55);

      const onPointerMove = (moveEvt) => {
        const totalDist = Math.hypot(moveEvt.clientX - startX, moveEvt.clientY - startY);
        if (!isDraggingSuitcase && totalDist > 6) {
          isDraggingSuitcase = true;
          board.style.cursor = 'grabbing';
        }

        if (!isDraggingSuitcase) return;

        const dx = moveEvt.clientX - lastX;
        const dy = moveEvt.clientY - lastY;

        if (Math.abs(dx) >= stepX) {
          const dCol = dx > 0 ? 1 : -1;
          if (this.run.shiftSuitcase(0, dCol)) {
            sfx.playTone(380, 'sine', 0.04, 0.06);
            this.renderBackpack();
          }
          lastX = moveEvt.clientX;
        }

        if (Math.abs(dy) >= stepY) {
          const dRow = dy > 0 ? 1 : -1;
          if (this.run.shiftSuitcase(dRow, 0)) {
            sfx.playTone(380, 'sine', 0.04, 0.06);
            this.renderBackpack();
          }
          lastY = moveEvt.clientY;
        }
      };

      const onPointerUp = () => {
        board.style.cursor = '';
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    });
  }

  // CHỨC NĂNG XEM QUẢNG CÁO TỰ ĐỘNG TẠM DỪNG TRẬN ĐẤU & TIẾP TỤC SAU KHI XONG
  playRewardedAd(onReward) {
    if (this._adPlaying) return;
    this._adPlaying = true;
    const wasPaused = (this.battle && this.battle.state) ? this.battle.state.isPaused : false;
    if (this.battle && this.battle.state) {
      this.battle.state.isPaused = true;
    }

    if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();
    if (this.modalAd) this.modalAd.classList.remove('hidden');
    let timer = 4;
    const timerEl = document.getElementById('ad-timer');
    if (timerEl) timerEl.textContent = typeof t === "function" ? t("ad.close_timer", `Close in ${timer}s`, { s: timer }) : `Close in ${timer}s`;

    const iv = setInterval(() => {
      timer--;
      if (timer > 0) {
        if (timerEl) timerEl.textContent = typeof t === "function" ? t("ad.close_timer", `Close in ${timer}s`, { s: timer }) : `Close in ${timer}s`;
      } else {
        clearInterval(iv);
        this._adPlaying = false;
        if (this.modalAd) this.modalAd.classList.add('hidden');
        if (this.battle && this.battle.state) {
          this.battle.state.isPaused = wasPaused;
        }
        if (onReward) onReward();
      }
    }, 1000);
  }

  bindEvents() {
    // Đã đóng gói hoàn tất - nút dev reset đã được gỡ bỏ

    // --- TÍNH NĂNG MÃ LƯU TIẾN TRÌNH (SAVE CODE CHO WEB / GITHUB PAGES) ---
    const modalSaveCode = document.getElementById('modal-save-code');
    const btnSaveCodeTop = document.getElementById('btn-save-code');
    const btnCloseSaveCode = document.getElementById('btn-close-save-code');
    const txtExportSave = document.getElementById('txt-export-save-code');
    const txtImportSave = document.getElementById('txt-import-save-code');
    const btnCopySaveCode = document.getElementById('btn-copy-save-code');
    const btnApplySaveCode = document.getElementById('btn-apply-save-code');

    const openSaveCodeModal = () => {
      sfx.playTone(400, "sine", 0.05, 0.08);
      if (typeof applyLanguageToDOM === "function") applyLanguageToDOM();
      if (txtExportSave) {
        txtExportSave.value = this.meta.generateSaveCode();
      }
      if (txtImportSave) txtImportSave.value = '';
      if (modalSaveCode) modalSaveCode.classList.remove('hidden');
    };

    if (btnSaveCodeTop) btnSaveCodeTop.onclick = openSaveCodeModal;
    if (btnCloseSaveCode) {
      btnCloseSaveCode.onclick = () => {
        if (modalSaveCode) modalSaveCode.classList.add('hidden');
      };
    }

    // Nút Lưu Tiến Độ trong Menu Pause cũng mở bảng Mã Lưu
    const btnPauseSaveProgress = document.getElementById('btn-pause-save');
    if (btnPauseSaveProgress) {
      btnPauseSaveProgress.onclick = () => {
        this.meta.save();
        openSaveCodeModal();
        this.showToast(typeof t === "function" ? t("toast.save_ready", "💾 Progress saved! You can copy your Save Code for other devices.") : "💾 Progress saved! You can copy your Save Code for other devices.");
      };
    }

    if (btnCopySaveCode) {
      btnCopySaveCode.onclick = async () => {
        const codeToCopy = txtExportSave ? txtExportSave.value : this.meta.generateSaveCode();
        if (txtExportSave) {
          txtExportSave.focus();
          txtExportSave.select();
        }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(codeToCopy);
          } else {
            document.execCommand('copy');
          }
          sfx.coin();
          this.showToast(typeof t === 'function' ? t('toast.copied_save', 'Copied Save Code to clipboard!') : 'Copied Save Code to clipboard!');
        } catch (err) {
          this.showToast(typeof t === 'function' ? t('toast.copy_manual', 'Highlight and press Ctrl+C to copy!') : 'Highlight and press Ctrl+C to copy!');
        }
      };
    }

    if (btnApplySaveCode) {
      btnApplySaveCode.onclick = () => {
        const inputCode = txtImportSave ? txtImportSave.value : '';
        if (!inputCode.trim()) {
          this.showToast(typeof t === 'function' ? t('toast.paste_before_import', 'Please paste a save code first!') : 'Please paste a save code first!');
          return;
        }
        const res = this.meta.loadFromSaveCode(inputCode);
        if (res.success) {
          sfx.victory();
          this.showToast(res.msg);
          this.renderLobby();
          if (this.renderLobbyArsenal) this.renderLobbyArsenal();
          if (this.renderGiantBoss) this.renderGiantBoss();
          if (modalSaveCode) modalSaveCode.classList.add('hidden');
        } else {
          sfx.playTone(180, 'sawtooth', 0.15, 0.2);
          this.showToast(res.msg);
        }
      };
    }

    // Package reset UI removed

    // Toggle Hardcore / Normal Mode in Lobby (YÊU CẦU 3)
    if (this.btnLobbyMode) {
      this.btnLobbyMode.onclick = () => {
        this.meta.gameMode = (this.meta.gameMode === 'normal') ? 'hardcore' : 'normal';
        this.meta.save();
        this.renderLobby();
        sfx.playTone(420, 'sine', 0.08, 0.1);
        if (this.meta.gameMode === 'hardcore') {
          this.showToast(typeof t === 'function' ? t('toast.mode_hardcore_set', 'Hardcore Mode active: Selling from suitcase disabled!') : 'Hardcore Mode active: Selling from suitcase disabled!');
        } else {
          this.showToast(typeof t === 'function' ? t('toast.mode_normal_set', 'Normal Mode active: Suitcase selling enabled!') : 'Normal Mode active: Suitcase selling enabled!');
        }
      };
    }

    // Daily Quests & 7-Day Check-In Modal
    const btnOpenDaily = document.getElementById('btn-open-daily');
    const btnCloseDaily = document.getElementById('btn-close-daily');
    if (btnOpenDaily) btnOpenDaily.onclick = () => this.openDailyModal();
    if (btnCloseDaily) {
      btnCloseDaily.onclick = () => {
        document.getElementById('modal-daily-quests')?.classList.add('hidden');
      };
    }

    // Keyboard R to rotate dragged or selected suitcase item
    if (!this._boundRotateKey && typeof window !== 'undefined') {
      this._boundRotateKey = true;
      window.addEventListener('keydown', (e) => {
        if (e.key === 'r' || e.key === 'R') {
          if (this.viewBackpack && this.viewBackpack.classList.contains('active')) {
            if (this.dragItem) {
              this.rotateActiveDrag();
            } else if (this.selectedItem && this.selectedItem.source === 'backpack' && this.selectedItem.item) {
              this.rotateBackpackItem(this.selectedItem.item);
            }
          }
        }
      });
    }

    // 4 Shift Buttons (⬅️ ⬆️ ⬇️ ➡️ Dời vali tự do - YÊU CẦU 5)
    if (this.btnShiftLeft) {
      this.btnShiftLeft.onclick = () => {
        if (this.run.shiftSuitcase(0, -1)) {
          sfx.playTone(380, 'sine', 0.05, 0.08);
          this.renderBackpack();
        } else {
          this.showToast(typeof t === 'function' ? t('toast.shift_edge_left', '⚠️ Không thể dời sang trái nữa (chạm mép)!') : '⚠️ Không thể dời sang trái nữa (chạm mép)!');
        }
      };
    }
    if (this.btnShiftRight) {
      this.btnShiftRight.onclick = () => {
        if (this.run.shiftSuitcase(0, 1)) {
          sfx.playTone(380, 'sine', 0.05, 0.08);
          this.renderBackpack();
        } else {
          this.showToast(typeof t === 'function' ? t('toast.shift_edge_right', '⚠️ Không thể dời sang phải nữa (chạm mép)!') : '⚠️ Không thể dời sang phải nữa (chạm mép)!');
        }
      };
    }
    if (this.btnShiftUp) {
      this.btnShiftUp.onclick = () => {
        if (this.run.shiftSuitcase(-1, 0)) {
          sfx.playTone(380, 'sine', 0.05, 0.08);
          this.renderBackpack();
        } else {
          this.showToast(typeof t === 'function' ? t('toast.shift_edge_up', '⚠️ Không thể dời lên trên nữa (chạm mép)!') : '⚠️ Không thể dời lên trên nữa (chạm mép)!');
        }
      };
    }
    if (this.btnShiftDown) {
      this.btnShiftDown.onclick = () => {
        if (this.run.shiftSuitcase(1, 0)) {
          sfx.playTone(380, 'sine', 0.05, 0.08);
          this.renderBackpack();
        } else {
          this.showToast(typeof t === 'function' ? t('toast.shift_edge_down', '⚠️ Không thể dời xuống dưới nữa (chạm mép)!') : '⚠️ Không thể dời xuống dưới nữa (chạm mép)!');
        }
      };
    }

    // Enter Run from Lobby
    document.getElementById('btn-enter-run').onclick = () => {
      if (this.meta.energy < 5) {
        this.showToast(typeof t === 'function' ? t('toast.no_energy', 'Not enough Energy! Refill or wait to recharge.') : 'Not enough Energy! Refill or wait to recharge.');
        return;
      }
      if (!this.meta.equippedLoadout || this.meta.equippedLoadout.length === 0) {
        this.showToast(typeof t === 'function' ? t('toast.select_gear_first', 'Select at least 1 gear in Loadout before battle!') : 'Select at least 1 gear in Loadout before battle!');
        return;
      }
      const raidBar = document.getElementById('boss-raid-bar');
      if (raidBar) raidBar.classList.add('hidden');
      this.meta.energy -= 5;
      this.meta.save();
      this.run = new InRunState(this.meta);
      this.battle.state = this.run;
      this.showView('backpack');
      if (this.gtutActive && this.gtutStep === 1) {
        setTimeout(() => this.setGameplayTutorialStep(2), 350);
      }
    };

    // 4-Tab Bottom Navigation in Lobby (Battle, Equip, Club, Shop)
    this.navTabBtns.forEach(btn => {
      btn.onclick = () => {
        const targetTab = btn.dataset.tab;
        this.navTabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        this.tabPanes.forEach(pane => pane.classList.remove('active'));
        const targetPane = document.getElementById(`lobby-tab-${targetTab}`);
        if (targetPane) targetPane.classList.add('active');

        if (targetTab === 'arsenal') this.renderLobbyArsenal();
        if (targetTab === 'battle') this.renderGiantBoss();
        if (targetTab === 'shop' && this.updateAdShopCooldowns) this.updateAdShopCooldowns();
        sfx.playTone(320, 'sine', 0.05, 0.08);
      };
    });

    // Giant Boss Carousel Switchers (◀ / ▶)
    const prevBossBtn = document.getElementById('btn-prev-boss');
    const nextBossBtn = document.getElementById('btn-next-boss');
    if (prevBossBtn) {
      prevBossBtn.onclick = () => {
        this.currentBossIndex = (this.currentBossIndex - 1 + BOSS_LIST.length) % BOSS_LIST.length;
        this.renderGiantBoss();
        sfx.playTone(350, 'sine', 0.06, 0.1);
      };
    }
    if (nextBossBtn) {
      nextBossBtn.onclick = () => {
        this.currentBossIndex = (this.currentBossIndex + 1) % BOSS_LIST.length;
        this.renderGiantBoss();
        sfx.playTone(350, 'sine', 0.06, 0.1);
      };
    }

    // BATTLE PASS MILESTONE BAR & MODAL
    const btnMilestone = document.getElementById('btn-open-milestone');
    if (btnMilestone) {
      btnMilestone.onclick = () => {
        this.openMilestonesModal();
      };
    }
    const btnCloseMilestone = document.getElementById('btn-close-milestones');
    if (btnCloseMilestone) {
      btnCloseMilestone.onclick = () => {
        document.getElementById('modal-milestones')?.classList.add('hidden');
      };
    }

    // CLUB LEADERBOARD WEEKLY CLAIM
    const btnWeeklyRank = document.getElementById('btn-claim-weekly-rank');
    if (btnWeeklyRank) {
      btnWeeklyRank.onclick = () => {
        if (!this.meta.claimedWeeklyRank) {
          this.meta.claimedWeeklyRank = true;
          this.meta.gems += 50;
          this.meta.cash += 1000;
          this.meta.save();
          sfx.victory();
          this.showToast(typeof t === 'function' ? t('toast.weekly_claimed', 'Weekly Reward Claimed: +50 Diamonds & +1,000 Gold!') : 'Weekly Reward Claimed: +50 Diamonds & +1,000 Gold!');
          this.renderRankTab();
          this.renderLobby();
        } else {
          this.showToast(typeof t === 'function' ? t('toast.weekly_already', 'Already claimed this week! Return next week.') : 'Already claimed this week! Return next week.');
        }
      };
    }

        // BLACK MARKET MYSTERY CHESTS & FREE AD CHESTS
    this.showChestRewardModal = (chestName, chestIcon, lootList) => {
      const modal = document.getElementById('modal-chest-reward');
      if (!modal) return;
      if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();

      const iconEl = document.getElementById('chest-reward-icon');
      if (iconEl) iconEl.src = chestIcon || 'assets/icons/chest_gold.png';
      
      const titleEl = document.getElementById('chest-reward-title');
      if (titleEl) titleEl.textContent = typeof t === 'function' ? t('shop.chest_opened_title', 'CHEST OPENED SUCCESSFULLY!') : 'CHEST OPENED SUCCESSFULLY!';
      
      const subEl = document.getElementById('chest-reward-sub');
      if (subEl) subEl.textContent = chestName.toUpperCase();

      const itemsContainer = document.getElementById('chest-reward-items');
      if (itemsContainer) {
        itemsContainer.innerHTML = '';
        lootList.forEach(item => {
          const card = document.createElement('div');
          card.className = 'loot-card-item ' + (item.isNew ? 'is-unlocked-new' : '');
          
          let amountClass = 'loot-item-amount';
          if (item.type === 'cash') amountClass += ' gold-amount';
          if (item.type === 'gem') amountClass += ' gem-amount';

          const newBadge = item.isNew ? ('<span style="color:#22c55e;font-size:10px;">' + (typeof t === 'function' ? t('shop.new_badge', '★ NEW') : '★ NEW') + '</span>') : '';
          card.innerHTML = '<img src="' + item.icon + '" class="loot-item-icon" alt="' + item.name + '" onerror="this.onerror=null;this.src=\'assets/icons/star.png\';">' +
            '<div class="loot-item-info">' +
              '<div class="loot-item-name">' + item.name + ' ' + newBadge + '</div>' +
              '<div class="loot-item-sub">' + (item.sub || (typeof t === 'function' ? t('shop.upgrade_material', 'Upgrade Material') : 'Upgrade Material')) + '</div>' +
            '</div>' +
            '<div class="' + amountClass + '">' + item.amount + '</div>';
          itemsContainer.appendChild(card);
        });
      }

      modal.classList.remove('hidden');
      sfx.victory();

      const btnClaim = document.getElementById('btn-claim-chest-reward');
      if (btnClaim) {
        btnClaim.onclick = () => {
          modal.classList.add('hidden');
          sfx.playTone(520, 'sine', 0.08, 0.1);
          this.renderLobby();
        };
      }
    };

    const openChest = (chestKey, chestNameDefault, costType, costVal, minS, maxS, bonusWeapon = null, chestIcon = 'assets/icons/chest_wood.png') => {
      const chestName = typeof t === 'function' ? t(chestKey, chestNameDefault) : chestNameDefault;
      if (costType === 'cash' && this.meta.cash < costVal) {
        const msg = typeof t === 'function' ? t('shop.need_gold_toast', `Không đủ Vàng (Cần ${costVal} Vàng)!`, { cost: costVal }) : `Không đủ Vàng (Cần ${costVal} Vàng)!`;
        this.showToast(msg);
        return;
      }
      if (costType === 'gem' && this.meta.gems < costVal) {
        const msg = typeof t === 'function' ? t('shop.need_gems_toast', `Không đủ Kim Cương (Cần ${costVal} Kim Cương)!`, { cost: costVal }) : `Không đủ Kim Cương (Cần ${costVal} Kim Cương)!`;
        this.showToast(msg);
        return;
      }

      if (costType === 'cash') this.meta.cash -= costVal;
      else if (costType === 'gem') this.meta.gems -= costVal;

      const shards = Math.floor(minS + Math.random() * (maxS - minS + 1));
      // STRICT UNLOCK FILTER: Rương Gacha chỉ rơi mảnh từ các trang bị ĐÃ MỞ KHÓA qua màn!
      const unlockedPool = (this.meta.unlockedGears && this.meta.unlockedGears.length > 0)
        ? this.meta.unlockedGears.filter(id => ADMIN_GEAR_CONFIG[id])
        : ['dagger', 'firearm', 'molotov'];
      const validBonus = (bonusWeapon && unlockedPool.includes(bonusWeapon)) ? bonusWeapon : null;
      const chosen = validBonus || unlockedPool[Math.floor(Math.random() * unlockedPool.length)];
      const gName = GEAR_TYPES[chosen]?.name || chosen;
      const gIcon = getGearIconPath(chosen, 1);

      this.meta.materials[chosen] = (this.meta.materials[chosen] || 0) + shards;
      const unlockedNew = false;
      this.meta.save();

      const isEn = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'en') === 'en';
      const shardText = typeof t === 'function' ? t('shop.shards_amount', ('+' + shards + ' Mảnh'), { count: shards }) : (isEn ? ('+' + shards + ' Shards') : ('+' + shards + ' Mảnh'));
      const subText = typeof t === 'function' ? t('shop.upgrade_material_sub', 'Dùng để nâng cấp trang bị') : 'Used for gear level upgrades';

      const lootList = [
        {
          name: gName,
          icon: gIcon,
          amount: shardText,
          sub: subText,
          isNew: unlockedNew
        }
      ];

      if (chestKey === 'shop.gold_chest_name' || chestName.includes('Hoàng Kim') || chestName.includes('Golden')) {
        const bonusGems = 25;
        this.meta.gems += bonusGems;
        lootList.push({
          name: typeof t === 'function' ? t('shop.loot_godfather_gems', 'Kim Cương Bố Già') : 'Godfather Diamonds',
          icon: 'assets/icons/gem.png',
          amount: '+' + bonusGems + ' 💎',
          sub: typeof t === 'function' ? t('shop.loot_gold_chest_sub', 'Kho báu Hoàng Kim') : 'Golden Treasure Bonus',
          type: 'gem'
        });
      } else if (chestKey === 'shop.silver_chest_name' || chestName.includes('Bạc') || chestName.includes('Silver')) {
        const bonusCash = 300;
        this.meta.cash += bonusCash;
        lootList.push({
          name: typeof t === 'function' ? t('shop.loot_bonus_cash', 'Vàng Mafia Thưởng Thêm') : 'Bonus Mafia Gold',
          icon: 'assets/icons/gold_coin.png',
          amount: '+' + bonusCash + ' 🪙',
          sub: typeof t === 'function' ? t('shop.loot_silver_chest_sub', 'Kho báu Bạc Tinh Anh') : 'Elite Silver Treasure Bonus',
          type: 'cash'
        });
      }

      this.meta.save();
      this.showChestRewardModal(chestName, chestIcon, lootList);
    };

    document.getElementById('btn-buy-wood-chest')?.addEventListener('click', () => {
      openChest('shop.wood_chest_name', 'Hòm Gỗ Tiếp Tế', 'cash', 500, 10, 25, null, 'assets/icons/chest_wood.png');
    });

    document.getElementById('btn-buy-silver-coin')?.addEventListener('click', () => {
      openChest('shop.silver_chest_name', 'Hòm Bạc Tinh Anh', 'cash', 1500, 35, 75, null, 'assets/icons/chest_silver.png');
    });

    document.getElementById('btn-buy-silver-gem')?.addEventListener('click', () => {
      openChest('shop.silver_chest_name', 'Hòm Bạc Tinh Anh', 'gem', 25, 35, 75, null, 'assets/icons/chest_silver.png');
    });

    document.getElementById('btn-buy-gold-chest')?.addEventListener('click', () => {
      openChest('shop.gold_chest_name', 'Hòm Hoàng Kim Bố Già', 'gem', 80, 80, 160, null, 'assets/icons/chest_gold.png');
    });

        // Helper cập nhật đếm ngược hồi chiêu 5 phút xem QC nhận Quà trong Shop (Yêu cầu 2: Chuẩn xác 5 phút 300s)
    this.updateAdShopCooldowns = () => {
      const now = Date.now();
      const COOLDOWN_MS = 5 * 60 * 1000; // 5 phút = 300,000 ms

      // Nút Năng Lượng Miễn Phí
      const btnEnergy = document.getElementById('btn-ad-free-energy');
      if (btnEnergy) {
        const lastTime = this.meta.lastAdEnergyTime || 0;
        const elapsed = now - lastTime;
        if (elapsed < COOLDOWN_MS && lastTime > 0) {
          const remainMs = Math.max(0, COOLDOWN_MS - elapsed);
          const totalSec = Math.ceil(remainMs / 1000);
          const m = Math.floor(totalSec / 60);
          const s = String(totalSec % 60).padStart(2, '0');
          btnEnergy.disabled = true;
          btnEnergy.classList.add('ad-btn-disabled');
          const isEn = (typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en") === "en";
          const waitLabel = isEn ? "Wait" : "Chờ";
          btnEnergy.innerHTML = `${waitLabel} ${m}:${s} (+10 <img src="assets/icons/energy.png" class="pixel-mini-icon" alt="">)`;
        } else {
          btnEnergy.disabled = false;
          btnEnergy.classList.remove('ad-btn-disabled');
          const isEn = (typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en") === "en";
          const watchLabel = isEn ? "Watch Ad" : "Xem QC";
          btnEnergy.innerHTML = `<span class="ad-tag-mini">AD</span> ${watchLabel} (+10 <img src="assets/icons/energy.png" class="pixel-mini-icon" alt="">)`;
        }
      }

      // Nút Kim Cương Miễn Phí
      const btnGems = document.getElementById('btn-ad-free-gems');
      if (btnGems) {
        const lastTime = this.meta.lastAdGemTime || 0;
        const elapsed = now - lastTime;
        if (elapsed < COOLDOWN_MS && lastTime > 0) {
          const remainMs = Math.max(0, COOLDOWN_MS - elapsed);
          const totalSec = Math.ceil(remainMs / 1000);
          const m = Math.floor(totalSec / 60);
          const s = String(totalSec % 60).padStart(2, '0');
          btnGems.disabled = true;
          btnGems.classList.add('ad-btn-disabled');
          const isEn = (typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en") === "en";
          const waitLabel = isEn ? "Wait" : "Chờ";
          btnGems.innerHTML = `${waitLabel} ${m}:${s} (+10 <img src="assets/icons/gem.png" class="pixel-mini-icon" alt="">)`;
        } else {
          btnGems.disabled = false;
          btnGems.classList.remove('ad-btn-disabled');
          const isEn = (typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en") === "en";
          const watchLabel = isEn ? "Watch Ad" : "Xem QC";
          btnGems.innerHTML = `<span class="ad-tag-mini">AD</span> ${watchLabel} (+10 <img src="assets/icons/gem.png" class="pixel-mini-icon" alt="">)`;
        }
      }
    };

    // Gọi cập nhật ngay lập tức khi khởi tạo
    this.updateAdShopCooldowns();

    // Đếm ngược hồi chiêu định kỳ mỗi 1 giây
    setInterval(() => {
      if (this.updateAdShopCooldowns) this.updateAdShopCooldowns();
    }, 1000);

    document.getElementById('btn-ad-free-energy')?.addEventListener('click', () => {
      const COOLDOWN_MS = 5 * 60 * 1000;
      const lastTime = this.meta.lastAdEnergyTime || 0;
      const elapsed = Date.now() - lastTime;
      if (elapsed < COOLDOWN_MS && lastTime > 0) {
        const totalSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
        const m = Math.floor(totalSec / 60);
        const s = String(totalSec % 60).padStart(2, '0');
        this.showToast(typeof t === 'function' ? t('toast.ad_cooldown', `Ad is on cooldown! Wait ${m}:${s}.`, { time: `${m}:${s}` }) : `Ad is on cooldown! Wait ${m}:${s}.`);
        return;
      }
      this.playRewardedAd(() => {
        this.meta.energy = Math.min(30, this.meta.energy + 10);
        this.meta.lastAdEnergyTime = Date.now();
        this.meta.save();
        sfx.victory();
        this.showToast(typeof t === 'function' ? t('toast.ad_energy_reward', '[Ad] +10 Energy received!') : '[Ad] +10 Energy received!');
        this.renderLobby();
        if (this.updateAdShopCooldowns) this.updateAdShopCooldowns();
      });
    });

    document.getElementById('btn-ad-free-gems')?.addEventListener('click', () => {
      const COOLDOWN_MS = 5 * 60 * 1000;
      const lastTime = this.meta.lastAdGemTime || 0;
      const elapsed = Date.now() - lastTime;
      if (elapsed < COOLDOWN_MS && lastTime > 0) {
        const totalSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
        const m = Math.floor(totalSec / 60);
        const s = String(totalSec % 60).padStart(2, '0');
        this.showToast(typeof t === 'function' ? t('toast.ad_cooldown', `Ad is on cooldown! Wait ${m}:${s}.`, { time: `${m}:${s}` }) : `Ad is on cooldown! Wait ${m}:${s}.`);
        return;
      }
      this.playRewardedAd(() => {
        this.meta.gems += 10;
        this.meta.lastAdGemTime = Date.now();
        this.meta.save();
        sfx.victory();
        this.showToast(typeof t === 'function' ? t('toast.ad_gems_reward', '[Ad] +10 Diamonds received!') : '[Ad] +10 Diamonds received!');
        this.renderLobby();
        if (this.updateAdShopCooldowns) this.updateAdShopCooldowns();
      });
    });



    // Roll 3 trang bị 1 lần (Tự động bán đồ cũ còn lại trong shop)
    document.getElementById('btn-refresh-shop').onclick = () => {
      sfx.init();
      if (!this.run.rollShop(true)) {
        const rCost = (this.run && this.run.refreshCost) ? this.run.refreshCost : 10;
        const rMsg = typeof t === 'function'
          ? t('toast.need_cash_roll', `⚠️ Need ${rCost} $ to Roll 3 items!`, { cost: rCost, val: rCost })
          : `⚠️ Need ${rCost} $ to Roll 3 items!`;
        this.showToast(rMsg);
      } else {
        sfx.coin();
        if (this.gtutActive && this.gtutStep === 2) {
          setTimeout(() => this.setGameplayTutorialStep(3), 250);
        }
        if (this.run._lastAutoSoldInfo) {
          const asCount = this.run._lastAutoSoldInfo.count;
        const asCash = this.run._lastAutoSoldInfo.cash;
        const asMsg = typeof t === 'function'
          ? t('toast.auto_sold_items', `🔄 Auto-sold ${asCount} old items (+${asCash} $) → Rolled 3 new items!`, { count: asCount, cash: asCash })
          : `🔄 Auto-sold ${asCount} old items (+${asCash} $) → Rolled 3 new items!`;
        this.showToast(asMsg);
        }
        this.renderShopSlots();
        this.updateBackpackUI();
      }
    };

    // Fight button -> Enter Battle
    document.getElementById('btn-fight').onclick = () => {
      sfx.init();
      if (this.run.backpackItems.length === 0) {
        const fkMsg = typeof t === 'function'
          ? t('toast.drag_weapon_first', '⚠️ Drag at least 1 weapon into suitcase before Fighting!')
          : '⚠️ Drag at least 1 weapon into suitcase before Fighting!';
        this.showToast(fkMsg);
        return;
      }
      this.showView('battle');
    };

    // Adjust Backpack from Battle (YÊU CẦU 1: Tạm dừng ván đấu, bấm Fight sẽ tiếp tục mà KHÔNG bị reset từ đầu)
    document.getElementById('btn-adjust-backpack').onclick = () => {
      sfx.init();
      if (this.battle.enemiesRemaining > 0 && this.battle.enemiesSpawned > 0) {
        this.isAdjustingMidWave = true;
        this.battle.state.isPaused = true;
        this.showToast(typeof t === 'function' ? t('toast.battle_paused_hint', 'Battle paused! Organize your suitcase then tap Resume!') : 'Battle paused! Organize your suitcase then tap Resume!');
      }
      this.showView('backpack');
    };

    // Speed toggles x1 / x3 / x5 (YÊU CẦU 6: x3 và x5 cần xem QC để mở khóa)
    const btnSpeedX1 = document.getElementById('btn-speed-x1');
    const btnSpeedX3 = document.getElementById('btn-speed-x3');
    const btnSpeedX5 = document.getElementById('btn-speed-x5');

    // updateSpeedUI() is now an official persistent AppController method

    if (btnSpeedX1) {
      btnSpeedX1.onclick = () => {
        this.run.speed = 1;
        this.updateSpeedUI();
      };
    }

    if (btnSpeedX3) {
      btnSpeedX3.onclick = () => {
        if (!this.run.unlockedSpeedX3) {
          this.playRewardedAd(() => {
            this.run.unlockedSpeedX3 = true;
            this.run.speed = 2; // x3 speed
            sfx.victory();
            this.showToast(typeof t === 'function' ? t('toast.speed_x3', '[Speed] x3 Speed activated!') : '[Speed] x3 Speed activated!');
            this.updateSpeedUI();
          });
        } else {
          this.run.speed = 2;
          this.updateSpeedUI();
        }
      };
    }

    if (btnSpeedX5) {
      btnSpeedX5.onclick = () => {
        if (!this.run.unlockedSpeedX5) {
          if (!this.run.unlockedSpeedX3) {
            this.showToast(typeof t === 'function' ? t('toast.need_speed_x3', 'Unlock x3 Speed before enabling x5 Speed!') : 'Unlock x3 Speed before enabling x5 Speed!');
            return;
          }
          this.playRewardedAd(() => {
            this.run.unlockedSpeedX5 = true;
            this.run.speed = 3; // x5 speed
            sfx.victory();
            this.showToast(typeof t === 'function' ? t('toast.speed_x5', 'Super Speed x5 unlocked!') : 'Super Speed x5 unlocked!');
            this.updateSpeedUI();
          });
        } else {
          this.run.speed = 3;
          this.updateSpeedUI();
        }
      };
    }

    // MENU PAUSE CHUYÊN NGHIỆP TRONG TRẬN ĐẤU (YÊU CẦU 10)
    const btnBattlePause = document.getElementById('btn-battle-pause');
    const btnClosePauseX = document.getElementById('btn-close-pause-x');
    const btnPauseResume = document.getElementById('btn-pause-resume');
    const btnPauseSave = document.getElementById('btn-pause-save');
    const btnPauseLobby = document.getElementById('btn-pause-lobby');
    const sliderPauseVol = document.getElementById('slider-pause-volume');
    const btnToggleVfx = document.getElementById('btn-toggle-vfx');

    const openPauseMenu = () => {
      sfx.init();
      this.battle.state.isPaused = true;
      if (typeof applyLanguageToDOM === 'function') {
        applyLanguageToDOM();
      }
      if (btnToggleVfx) {
        btnToggleVfx.textContent = this.isLowVFX
          ? (typeof t === 'function' ? t('modal.pause_vfx_low', '★ Tiết Kiệm (Mượt)') : '★ Tiết Kiệm (Mượt)')
          : (typeof t === 'function' ? t('modal.pause_vfx_hd', 'Tối Đa (HD)') : 'Tối Đa (HD)');
      }
      this.renderPauseMenu();
      if (this.modalPause) this.modalPause.classList.remove('hidden');
    };

    const closePauseMenu = () => {
      if (this.modalPause) this.modalPause.classList.add('hidden');
      this.battle.state.isPaused = false;
      this.showToast(typeof t === 'function' ? t('toast.resume_battle', '▶️ Resuming battle!') : '▶️ Resuming battle!');
    };

    if (btnBattlePause) btnBattlePause.onclick = openPauseMenu;
    if (btnClosePauseX) btnClosePauseX.onclick = closePauseMenu;
    if (btnPauseResume) btnPauseResume.onclick = closePauseMenu;

    if (sliderPauseVol) {
      sliderPauseVol.oninput = (e) => {
        const val = parseInt(e.target.value) || 0;
        sfx.volume = val / 100;
        const valBadge = document.getElementById('pause-volume-val');
        if (valBadge) valBadge.textContent = `${val}%`;
        const icon = document.getElementById('p-vol-icon');
        if (icon) icon.textContent = val === 0 ? '🔇' : (val < 50 ? '🔉' : '🔊');
        sfx.playTone(500, 'sine', 0.05, 0.1);
      };
    }

    if (btnToggleVfx) {
      btnToggleVfx.onclick = () => {
        this.isLowVFX = !this.isLowVFX;
        if (this.isLowVFX) {
          btnToggleVfx.className = 'btn-toggle-badge';
          btnToggleVfx.textContent = typeof t === 'function' ? t('modal.pause_vfx_low', 'Low VFX') : 'Low VFX';
          this.showToast(typeof t === 'function' ? t('toast.vfx_low', 'Switched to Low VFX mode') : 'Switched to Low VFX mode');
        } else {
          btnToggleVfx.className = 'btn-toggle-badge active';
          btnToggleVfx.textContent = typeof t === 'function' ? t('modal.pause_vfx_hd', 'High (HD)') : 'High (HD)';
          this.showToast(typeof t === 'function' ? t('toast.vfx_hd', 'High HD VFX mode enabled') : 'High HD VFX mode enabled');
        }
      };
    }

    if (btnPauseSave) {
      btnPauseSave.onclick = () => {
        try {
          const runSaveData = {
            wave: this.run.wave,
            hp: this.run.hp,
            maxHp: this.run.maxHp,
            shield: this.run.shield,
            maxShield: this.run.maxShield,
            currentScore: this.run.currentScore,
            runCash: this.run.runCash,
            speed: this.run.speed,
            unlockedSpeedX3: this.run.unlockedSpeedX3,
            unlockedSpeedX5: this.run.unlockedSpeedX5,
            inWaveLevel: this.run.inWaveLevel,
            inWaveExp: this.run.inWaveExp,
            expToNextLevel: this.run.expToNextLevel,
            backpackItems: this.run.backpackItems,
            unlockedBackpackCells: this.run.unlockedBackpackCells,
            activePerks: this.run.activePerks,
            perkMultipliers: this.run.perkMultipliers,
            savedAt: Date.now()
          };
          localStorage.setItem('idle_mafia_blackgold_run_save', JSON.stringify(runSaveData));
          this.meta.save();
          sfx.victory();
          this.showToast(typeof t === 'function' ? t('toast.save_success', '💾 Match progress saved to local storage!') : '💾 Match progress saved to local storage!');
        } catch (e) {
          this.showToast(typeof t === 'function' ? t('toast.save_error', 'Failed to save data: ' + e.message, { err: e.message }) : 'Failed to save data: ' + e.message);
        }
      };
    }

    if (btnPauseLobby) {
      btnPauseLobby.onclick = () => {
        const confirmMsg = typeof t === 'function' ? t('dialog.confirm_quit_lobby', 'Are you sure you want to quit to Lobby? All earned loot and cash up to this wave will be saved!') : 'Are you sure you want to quit to Lobby? All earned loot and cash up to this wave will be saved!';
        if (confirm(confirmMsg)) {
          this.battle.state.isPaused = false;
          if (this.modalPause) this.modalPause.classList.add('hidden');
          const raidBar = document.getElementById('boss-raid-bar');
          if (raidBar) raidBar.classList.add('hidden');
          this.meta.save();
          this.showToast(typeof t === 'function' ? t('toast.quit_to_lobby', 'Returned to main Lobby') : 'Returned to main Lobby');
          this.showView('lobby');
        }
      };
    }

    // Buff list popup
    document.getElementById('btn-buff-list').onclick = () => {
      if (typeof applyLanguageToDOM === 'function') applyLanguageToDOM();
      const container = document.getElementById('buff-items-container');
      container.innerHTML = '';
      const buffs = this.run.calculateBuffs();
      if (!buffs || buffs.length === 0) {
        const emptyMsg = typeof t === 'function' ? t('modal.buff_list_empty', 'No active buffs or hidden synergies yet.') : 'No active buffs or hidden synergies yet.';
        container.innerHTML = '<div style="color:#94a3b8;font-size:12px;text-align:center;padding:16px;">' + emptyMsg + '</div>';
      } else {
        buffs.forEach(b => {
          const item = document.createElement('div');
          item.className = 'buff-card-item';
          item.innerHTML = '<div class="buff-card-icon">' + b.icon + '</div><div class="buff-card-text">' + b.text + '</div>';
          container.appendChild(item);
        });
      }
      this.modalBuffs.classList.remove('hidden');
    };
    document.getElementById('btn-close-buffs').onclick = () => {
      this.modalBuffs.classList.add('hidden');
    };

    // Victory Claim & Ad Multiplier Buttons
    const btnVictoryAd = document.getElementById('btn-victory-ad');
    if (btnVictoryAd) {
      btnVictoryAd.onclick = () => {
        this.modalVictory.classList.add('hidden');
        this.playRewardedAd(() => {
          this.claimVictoryRewards(2);
        });
      };
    }

    const btnVictoryOk = document.getElementById('btn-victory-ok');
    if (btnVictoryOk) {
      btnVictoryOk.onclick = () => {
        this.claimVictoryRewards(1);
      };
    }

    // Defeat Claim & Ad Multiplier Buttons
    const btnDefeatAd = document.getElementById('btn-defeat-ad');
    if (btnDefeatAd) {
      btnDefeatAd.onclick = () => {
        this.modalDefeat.classList.add('hidden');
        this.playRewardedAd(() => {
          this.claimDefeatRewards(2);
        });
      };
    }

    const btnDefeatClaim = document.getElementById('btn-defeat-claim');
    if (btnDefeatClaim) {
      btnDefeatClaim.onclick = () => {
        this.claimDefeatRewards(1);
      };
    }

    // Sound toggle
    document.getElementById('btn-sound').onclick = () => {
      sfx.enabled = !sfx.enabled;
      const sndImg = document.getElementById('img-sound-icon');
      if (sndImg) sndImg.src = sfx.enabled ? 'assets/icons/sound_on.png' : 'assets/icons/sound_off.png';
    };

    // Watch Ad to Revive
    document.getElementById('btn-watch-ad').onclick = () => {
      this.modalRevive.classList.add('hidden');
      this.playRewardedAd(() => {
        this._isDefeatModalActive = false;
        this.run.reviveUsed = true;
        this.run.isGameOver = false;
        this.run.isPaused = false;
        this.run.recalculateStats();
        this.run.hp = this.run.maxHp;
        this.run.shield = this.run.maxShield;
        this.battle.enemies = [];
        this.battle.bossBullets = [];
        sfx.victory();
        this.showToast(typeof t === 'function' ? t('toast.revive_success', 'Revived 100% HP & Shield! Continue fighting!') : 'Revived 100% HP & Shield! Continue fighting!');
        this.showView('battle');
      });
    };

    document.getElementById('btn-give-up').onclick = () => {
      this.modalRevive.classList.add('hidden');
      this.showDefeatModal(false); // Chuyển sang bảng tổng kết chiến lợi phẩm khi chết
    };
  }

  // ========================================================
  // INTERACTIVE IN-GAME GAMEPLAY TUTORIAL WALKTHROUGH
  // ========================================================
  startGameplayTutorial(force = false) {
    if (!force) {
      try {
        if (localStorage.getItem('desert_outpost_gameplay_tut_done') === 'true') return;
      } catch(e) {}
    }
    this.gtutActive = true;
    this.gtutStep = 1;
    const overlay = document.getElementById('gameplay-tutorial-overlay');
    if (overlay) overlay.classList.remove('hidden');

    const btnSkip = document.getElementById('btn-gtut-skip');
    if (btnSkip) {
      btnSkip.onclick = () => this.hideGameplayTutorial();
    }
    const btnAction = document.getElementById('btn-gtut-action');
    if (btnAction) {
      btnAction.onclick = () => {
        if (this.gtutStep === 1) {
          const btnEnter = document.getElementById('btn-enter-run');
          if (btnEnter) btnEnter.click();
        } else if (this.gtutStep === 2) {
          const btnRoll = document.getElementById('btn-refresh-shop');
          if (btnRoll) btnRoll.click();
        } else if (this.gtutStep === 3) {
          this.setGameplayTutorialStep(4);
        } else if (this.gtutStep === 4) {
          this.setGameplayTutorialStep(5);
        } else if (this.gtutStep === 5) {
          const btnFight = document.getElementById('btn-fight');
          if (btnFight) btnFight.click();
        } else if (this.gtutStep === 6) {
          this.hideGameplayTutorial();
        }
      };
    }

    if (!this._gtutResizeBound) {
      window.addEventListener('resize', () => {
        if (this.gtutActive) this.updateGameplayTutorialPosition();
      });
      this._gtutResizeBound = true;
    }

    this.setGameplayTutorialStep(1);
  }

  setGameplayTutorialStep(step) {
    if (!this.gtutActive) return;
    this.gtutStep = step;

    document.querySelectorAll('.tut-highlight-pulse').forEach(el => el.classList.remove('tut-highlight-pulse'));

    const stepTag = document.getElementById('gtut-step-tag');
    const stepText = document.getElementById('gtut-step-text');
    const btnAction = document.getElementById('btn-gtut-action');
    const hand = document.getElementById('tut-pointer-hand');

    if (hand) hand.classList.remove('hidden');

    let targetEl = null;

    if (step === 1) {
      if (stepTag) stepTag.textContent = typeof t === 'function' ? t('gtut.step1_tag', 'STEP 1: DEPLOY') : 'STEP 1: DEPLOY';
      if (stepText) stepText.textContent = typeof t === 'function' ? t('gtut.step1_text', '👉 Tap [DEPLOY TO BATTLE] to enter backpack & outpost!') : '👉 Tap [DEPLOY TO BATTLE] to enter backpack & outpost!';
      if (btnAction) {
        btnAction.classList.remove('hidden');
        btnAction.textContent = typeof t === 'function' ? t('gtut.next', 'Next 👉') : 'Next 👉';
      }
      targetEl = document.getElementById('btn-enter-run');
    } else if (step === 2) {
      if (stepTag) stepTag.textContent = typeof t === 'function' ? t('gtut.step2_tag', 'STEP 2: ROLL WEAPONS') : 'STEP 2: ROLL WEAPONS';
      if (stepText) stepText.textContent = typeof t === 'function' ? t('gtut.step2_text', '🎲 Tap [Roll (3 Items)] to buy random equipment!') : '🎲 Tap [Roll (3 Items)] to buy random equipment!';
      if (btnAction) {
        btnAction.classList.remove('hidden');
        btnAction.textContent = typeof t === 'function' ? t('gtut.next', 'Next 👉') : 'Next 👉';
      }
      targetEl = document.getElementById('btn-refresh-shop');
    } else if (step === 3) {
      if (stepTag) stepTag.textContent = typeof t === 'function' ? t('gtut.step3_tag', 'STEP 3: PACK SUITCASE') : 'STEP 3: PACK SUITCASE';
      if (stepText) stepText.textContent = typeof t === 'function' ? t('gtut.step3_text', '🖐️ Drag weapon from shop and drop into illuminated cell in suitcase!') : '🖐️ Drag weapon from shop and drop into illuminated cell in suitcase!';
      // ALWAYS provide 'Next 👉' so user is never blocked!
      if (btnAction) {
        btnAction.classList.remove('hidden');
        btnAction.textContent = typeof t === 'function' ? t('gtut.next', 'Next') : 'Next';
      }
      targetEl = document.getElementById('shop-slot-0') || document.getElementById('shop-triple-slots-row');
    } else if (step === 4) {
      if (stepTag) stepTag.textContent = typeof t === 'function' ? t('gtut.step4_tag', 'STEP 4: MERGE & SELL') : 'STEP 4: MERGE & SELL';
      if (stepText) stepText.textContent = typeof t === 'function' ? t('gtut.step4_text', 'Drag 2 items of SAME TYPE & TIER onto each other to MERGE, or drag to red zone to SELL (2$).') : 'Drag 2 items of SAME TYPE & TIER onto each other to MERGE, or drag to red zone to SELL (2$).';
      if (btnAction) {
        btnAction.classList.remove('hidden');
        btnAction.textContent = typeof t === 'function' ? t('gtut.next', 'Next') : 'Next';
      }
      targetEl = document.getElementById('sell-drop-zone') || document.getElementById('backpack-grid-board');
    } else if (step === 5) {
      if (stepTag) stepTag.textContent = typeof t === 'function' ? t('gtut.step5_tag', 'STEP 5: ENTER BATTLE') : 'STEP 5: ENTER BATTLE';
      if (stepText) stepText.textContent = typeof t === 'function' ? t('gtut.step5_text', 'Loadout ready! Tap [Fight] to defend outpost!') : 'Loadout ready! Tap [Fight] to defend outpost!';
      if (btnAction) {
        btnAction.classList.remove('hidden');
        btnAction.textContent = typeof t === 'function' ? t('bp.btn_fight', 'Fight') : 'Fight';
      }
      targetEl = document.getElementById('btn-fight');
    } else if (step === 6) {
      if (stepTag) stepTag.textContent = typeof t === 'function' ? t('gtut.step6_tag', 'STEP 6: SURVIVE & WIN') : 'STEP 6: SURVIVE & WIN';
      if (stepText) stepText.textContent = typeof t === 'function' ? t('gtut.step6_text', 'Weapons fire automatically! Slay monsters and defeat Desert Boss!') : 'Weapons fire automatically! Slay monsters and defeat Desert Boss!';
      if (hand) hand.classList.add('hidden');
      if (btnAction) {
        btnAction.classList.remove('hidden');
        btnAction.textContent = typeof t === 'function' ? t('gtut.done', 'Done') : 'Done';
      }
      setTimeout(() => {
        if (this.gtutActive && this.gtutStep === 6) {
          this.hideGameplayTutorial();
        }
      }, 5000);
      return;
    }

    if (targetEl) {
      targetEl.classList.add('tut-highlight-pulse');
      this.positionHandOnElement(targetEl);
    }
  }

  positionHandOnElement(targetEl) {
    const hand = document.getElementById('tut-pointer-hand');
    if (!hand || !targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    // Use downward hand if target is in bottom half of viewport
    if (rect.top > window.innerHeight * 0.55) {
      hand.textContent = '👇';
      const x = rect.left + rect.width / 2 - 16;
      const y = rect.top - 38;
      hand.style.left = `${Math.max(10, Math.min(window.innerWidth - 40, x))}px`;
      hand.style.top = `${Math.max(60, y)}px`;
    } else {
      hand.textContent = '👆';
      const x = rect.left + rect.width / 2 - 16;
      const y = rect.bottom + 4;
      hand.style.left = `${Math.max(10, Math.min(window.innerWidth - 40, x))}px`;
      hand.style.top = `${Math.max(60, y)}px`;
    }
    hand.classList.remove('hidden');
  }

  updateGameplayTutorialPosition() {
    if (!this.gtutActive) return;
    let targetEl = null;
    if (this.gtutStep === 1) targetEl = document.getElementById('btn-enter-run');
    else if (this.gtutStep === 2) targetEl = document.getElementById('btn-refresh-shop');
    else if (this.gtutStep === 3) targetEl = document.getElementById('shop-slot-0') || document.getElementById('shop-triple-slots-row');
    else if (this.gtutStep === 4) targetEl = document.getElementById('sell-drop-zone') || document.getElementById('backpack-grid-board');
    else if (this.gtutStep === 5) targetEl = document.getElementById('btn-fight');
    if (targetEl) this.positionHandOnElement(targetEl);
  }

  hideGameplayTutorial() {
    this.gtutActive = false;
    document.querySelectorAll('.tut-highlight-pulse').forEach(el => el.classList.remove('tut-highlight-pulse'));
    const overlay = document.getElementById('gameplay-tutorial-overlay');
    if (overlay) overlay.classList.add('hidden');
    const hand = document.getElementById('tut-pointer-hand');
    if (hand) hand.classList.add('hidden');
    try {
      localStorage.setItem('desert_outpost_gameplay_tut_done', 'true');
    } catch(e) {}
  }

}

// ==========================================
// GAME INIT
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  const app = new AppController();
  window.gameApp = app;

  // Báo hiệu cho YouTube Playables SDK khung hình đầu tiên đã sẵn sàng (Tắt loading spinner)
  if (typeof window !== 'undefined' && window.ytgame && window.ytgame.game && typeof window.ytgame.game.firstFrameReady === 'function') {
    try {
      window.ytgame.game.firstFrameReady();
    } catch(e) {}
  }

  let lastTime = performance.now();
  function loop(currentTime) {
    if (!lastTime || !currentTime) lastTime = currentTime || performance.now();
    const dt = Math.max(0.001, Math.min(0.1, (currentTime - lastTime) / 1000 || 0.016));
    lastTime = currentTime;

    if (app.viewBattle.classList.contains('active')) {
      app.battle.update(dt);
      app.battle.render();

      document.getElementById('battle-shield-text').textContent = `${Math.ceil(app.run.shield)} / ${app.run.maxShield}`;
      document.getElementById('battle-hp-text').textContent = `${Math.ceil(app.run.hp)} / ${app.run.maxHp}`;
      document.getElementById('battle-shield-fill').style.width = `${Math.max(0, (app.run.shield / app.run.maxShield) * 100)}%`;
      document.getElementById('battle-hp-fill').style.width = `${Math.max(0, (app.run.hp / app.run.maxHp) * 100)}%`;
      const plannedLeft = Math.max(0, app.battle.totalWaveEnemies - app.battle.enemiesSpawned);
      const activeNonSummoned = app.battle.enemies.filter(e => !e.isSummoned).length;
      const enemiesLeft = Math.max(0, plannedLeft + activeNonSummoned);
      app.battle.enemiesRemaining = enemiesLeft;
      // FIX LỖI GIẬT THANH WAVE & SỐ ÂM: Không bao giờ âm, luôn đệm 2 chữ số (09, 08... 00)
      document.getElementById('battle-enemies-left').textContent = String(enemiesLeft).padStart(2, '0');

      const progressPct = Math.min(100, Math.max(0, ((app.battle.totalWaveEnemies - enemiesLeft) / app.battle.totalWaveEnemies) * 100));
      document.getElementById('battle-progress-fill').style.width = `${progressPct}%`;

      // Cập nhật Money trong ván thời gian thực (ví dụ nhận từ thẻ ATM)
      const cashEl = document.getElementById('player-cash');
      if (cashEl && app.run) cashEl.textContent = `${app.run.runCash} $`;

      // In-Wave EXP Bar & Level (Ảnh 3: Lv.58)
      const inwaveLvEl = document.getElementById('battle-inwave-lv');
      if (inwaveLvEl) inwaveLvEl.textContent = app.run.inWaveLevel;
      const expFillEl = document.getElementById('battle-exp-fill');
      if (expFillEl) {
        const expPct = Math.min(100, (app.run.inWaveExp / app.run.expToNextLevel) * 100);
        expFillEl.style.width = `${expPct}%`;
      }

      // Cập nhật điểm số Score thời gian thực & Kỷ Lục
      const scoreEl = document.getElementById('current-score-text');
      if (scoreEl) scoreEl.textContent = (app.run.currentScore || 0).toLocaleString();
      if (app.run.currentScore > app.meta.highScore) {
        app.meta.highScore = app.run.currentScore;
        const hiScoreEl = document.getElementById('high-score-text');
        if (hiScoreEl) hiScoreEl.textContent = app.meta.highScore.toLocaleString();
      }
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
});

