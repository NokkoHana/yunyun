export const AudioFX = {
  muted: false,
  initialized: false,
  synth: null,

  init() {
    if (this.initialized || typeof Tone === 'undefined') return;
    try {
      this.synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.01, decay: 0.14, sustain: 0.04, release: 0.25 }
      }).toDestination();
      this.synth.volume.value = -12;
      this.initialized = true;
    } catch (_) {}
  },

  setMuted(val) {
    this.muted = !!val;
  },

  play(type) {
    if (this.muted) return;
    this.init();
    if (!this.synth) return;
    try {
      if (Tone.context.state !== 'running') Tone.start();
      const now = Tone.now();
      if (type === 'click') this.synth.triggerAttackRelease('E5', '32n', now);
      if (type === 'success') {
        this.synth.triggerAttackRelease('E5', '16n', now);
        this.synth.triggerAttackRelease('G#5', '16n', now + 0.07);
        this.synth.triggerAttackRelease('B5', '8n', now + 0.14);
      }
      if (type === 'error') {
        this.synth.triggerAttackRelease('D3', '16n', now);
        this.synth.triggerAttackRelease('A2', '8n', now + 0.09);
      }
      if (type === 'victory') {
        ['C5', 'E5', 'G5', 'B5', 'C6'].forEach((n, i) => {
          this.synth.triggerAttackRelease(n, '8n', now + i * 0.09);
        });
      }
    } catch (_) {}
  }
};

export const ACHIEVEMENTS_CATALOG = [
  { id: 'first_match', title: 'Premier Duel', desc: 'Terminer votre première partie dans l’Arène.', icon: '⚔️' },
  { id: 'first_win', title: 'Maître de l’Arène', desc: 'Remporter une victoire.', icon: '👑' },
  { id: 'streak_5', title: 'Série Électrique', desc: 'Enchaîner 5 bonnes réponses d’affilée.', icon: '⚡' },
  { id: 'chaos_survivor', title: 'Agent du Chaos', desc: 'Jouer avec au moins 3 modificateurs actifs.', icon: '🌀' },
  { id: 'collector_25', title: 'Archiviste Otaku', desc: 'Rencontrer 25 personnages différents.', icon: '📚' },
  { id: 'anilist_sync', title: 'Connexion AniList', desc: 'Importer sa liste personnelle AniList.', icon: '🔗' },
];

export const Store = {
  STORAGE_KEY: 'aniverse_arena_v3_state',
  onAchievement: null,

  state: {
    screen: 'menu', // 'menu' | 'lobby' | 'game' | 'results' | 'profile' | 'docs'
    lobbyTab: 'setup', // 'setup' | 'modifiers'
    filtersExpanded: false,
    importingAniList: false,
    player: {
      name: 'KiraRunner',
      anilistUser: '',
      stats: {
        gamesPlayed: 0,
        wins: 0,
        totalScore: 0,
        bestStreak: 0,
        discoveredIds: [],
      },
      achievements: []
    },
    accessibility: {
      reduceMotion: false,
      highContrast: false
    },
    pool: {
      source: 'popular',
      lastUpdated: null,
      rawCharacters: [],
      filteredCharacters: [],
      animeCount: 0,
      filters: {
        status: 'ALL',
        role: 'ALL',
        yearMin: 1990,
        yearMax: 2026,
        minFavourites: 0
      }
    },
    lobby: {
      selectedGame: 'guess_who', // 'guess_who' | 'codenames' | 'quiz'
      mode: 'solo', // 'solo' | 'online'
      isPublic: true,
      roomCode: '',
      players: [
        { id: 'p1', name: 'KiraRunner', ready: true, isBot: false },
        { id: 'p2', name: 'Akira_AI', ready: true, isBot: true }
      ],
      settings: {
        gridSize: 16,
        quizRounds: 8,
        timerSeconds: 20
      }
    },
    online: {
      connected: false,
      uid: null,
      roomCode: null,
      roomData: null,
      publicRooms: [],
      unsubscribeRoom: null,
      unsubscribePublic: null
    },
    activeModifiers: [],
    lastResult: null
  },

  load() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.player) this.state.player = { ...this.state.player, ...parsed.player };
        if (parsed.accessibility) this.state.accessibility = { ...this.state.accessibility, ...parsed.accessibility };
        if (parsed.activeModifiers) this.state.activeModifiers = parsed.activeModifiers;
        if (this.state.lobby.players[0]) {
          this.state.lobby.players[0].name = this.state.player.name;
        }
      }
    } catch (_) {}
    this.applyAccessibilityClasses();
  },

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
        player: this.state.player,
        accessibility: this.state.accessibility,
        activeModifiers: this.state.activeModifiers
      }));
    } catch (_) {}
  },

  applyAccessibilityClasses() {
    document.body.classList.toggle('reduce-motion', !!this.state.accessibility.reduceMotion);
    document.body.classList.toggle('high-contrast', !!this.state.accessibility.highContrast);
    const mChk = document.getElementById('chk-motion');
    const cChk = document.getElementById('chk-contrast');
    if (mChk) mChk.checked = !!this.state.accessibility.reduceMotion;
    if (cChk) cChk.checked = !!this.state.accessibility.highContrast;
  },

  unlockAchievement(id, title) {
    if (!this.state.player.achievements.includes(id)) {
      this.state.player.achievements.push(id);
      this.save();
      if (this.onAchievement) this.onAchievement(title);
      AudioFX.play('victory');
    }
  },

  recordGameResult({ won, score, bestStreak, discoveredChars = [] }) {
    const s = this.state.player.stats;
    s.gamesPlayed += 1;
    if (won) s.wins += 1;
    s.totalScore += Math.max(0, Math.round(score));
    if (bestStreak > s.bestStreak) s.bestStreak = bestStreak;
    discoveredChars.forEach(c => {
      if (c && c.id && !s.discoveredIds.includes(c.id)) {
        s.discoveredIds.push(c.id);
      }
    });

    if (s.gamesPlayed >= 1) this.unlockAchievement('first_match', 'Premier Duel');
    if (won) this.unlockAchievement('first_win', 'Maître de l’Arène');
    if (bestStreak >= 5) this.unlockAchievement('streak_5', 'Série Électrique');
    if (this.state.activeModifiers.length >= 3) this.unlockAchievement('chaos_survivor', 'Agent du Chaos');
    if (s.discoveredIds.length >= 25) this.unlockAchievement('collector_25', 'Archiviste Otaku');
    if (this.state.pool.source === 'anilist') this.unlockAchievement('anilist_sync', 'Connexion AniList');

    this.save();
  }
};
