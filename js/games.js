import { Store, AudioFX } from './store.js';
import { FirebaseService } from './firebase.js';

export const MODIFIERS_CATALOG = [
  { id: 'blur_avatars', name: 'Vision Floutée', desc: 'Les portraits sont légèrement floutés jusqu’au survol.', icon: '🌫️', badge: 'Visuel' },
  { id: 'mirror_board', name: 'Miroir Dimensionnel', desc: 'Inverse horizontalement le plateau de jeu.', icon: '🪞', badge: 'Chaos' },
  { id: 'speed_blitz', name: 'Mode Blitz', desc: 'Réduit le chronomètre de moitié.', icon: '⚡', badge: 'Vitesse' },
  { id: 'double_points', name: 'Surcharge x2', desc: 'Double tous les points gagnés durant la partie.', icon: '💎', badge: 'Score' },
  { id: 'no_anime_hint', name: 'Sans Titre d’Anime', desc: 'Masque le nom de l’anime sous les portraits.', icon: '🙈', badge: 'Hardcore' }
];

export const GameEngine = {
  session: null,
  timerInterval: null,
  onRender: null,
  onFinish: null,

  getActivePool() {
    if (Store.state.lobby.mode === 'online' && Store.state.online.roomData?.poolCharacters?.length >= 16) {
      return Store.state.online.roomData.poolCharacters;
    }
    return Store.state.pool.filteredCharacters;
  },

  shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  },

  hasMod(id) {
    return Store.state.activeModifiers.includes(id);
  },

  clearTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  },

  async startMatch() {
    this.clearTimer();
    const gameType = Store.state.lobby.selectedGame;
    const pool = this.shuffle(this.getActivePool());
    const isOnline = Store.state.lobby.mode === 'online';

    if (gameType === 'guess_who') {
      const size = Math.min(Store.state.lobby.settings.gridSize || 16, pool.length);
      const board = pool.slice(0, size);
      const mySecret = board[Math.floor(Math.random() * board.length)];
      let oppSecret = board[Math.floor(Math.random() * board.length)];
      if (board.length > 1 && oppSecret.id === mySecret.id) {
        oppSecret = board.find(c => c.id !== mySecret.id);
      }

      if (isOnline && FirebaseService.isHost()) {
        const players = Store.state.online.roomData.players || [];
        const secretsMap = {};
        players.forEach((p, idx) => {
          secretsMap[p.uid] = board[(idx * 3 + 1) % board.length].id;
        });

        await FirebaseService.updateRoom({
          status: 'playing',
          gameState: {
            type: 'guess_who',
            boardIds: board.map(c => c.id),
            secretsMap,
            turnUid: players[0]?.uid,
            lastLog: 'La partie commence ! Posez une question ou éliminez des suspects.'
          }
        });
      }

      this.session = {
        type: 'guess_who',
        board,
        eliminatedIds: [],
        mySecret,
        oppSecret,
        oppRemaining: board.length,
        questionsAsked: 0,
        guessMode: false,
        logs: ['Choisissez une question rapide ou cliquez sur les cartes pour éliminer des suspects.']
      };
    }

    if (gameType === 'codenames') {
      const cards = pool.slice(0, 20).map((c, idx) => ({
        ...c,
        team: idx < 8 ? 'sakura' : (idx < 15 ? 'electric' : (idx === 19 ? 'assassin' : 'neutral')),
        revealed: false
      }));
      const shuffledCards = this.shuffle(cards);

      if (isOnline && FirebaseService.isHost()) {
        await FirebaseService.updateRoom({
          status: 'playing',
          gameState: {
            type: 'codenames',
            cards: shuffledCards,
            currentTeam: 'sakura',
            clue: { word: 'En attente du Maître-Espion...', count: 0 },
            scores: { sakura: 8, electric: 7 }
          }
        });
      }

      this.session = {
        type: 'codenames',
        cards: shuffledCards,
        spymasterView: false,
        currentTeam: 'sakura',
        clue: { word: 'SHONEN', count: 2 },
        guessesLeft: 3,
        sakuraLeft: 8,
        electricLeft: 7
      };
    }

    if (gameType === 'quiz') {
      const roundsCount = Store.state.lobby.settings.quizRounds || 8;
      const questions = this.buildQuizQuestions(pool, roundsCount);
      const baseTime = Store.state.lobby.settings.timerSeconds || 20;
      const roundTime = this.hasMod('speed_blitz') ? Math.max(6, Math.floor(baseTime / 2)) : baseTime;

      if (isOnline && FirebaseService.isHost()) {
        await FirebaseService.updateRoom({
          status: 'playing',
          gameState: {
            type: 'quiz',
            questions,
            currentIndex: 0,
            roundDeadline: Date.now() + roundTime * 1000
          }
        });
      }

      this.session = {
        type: 'quiz',
        questions,
        currentIndex: 0,
        score: 0,
        streak: 0,
        bestStreak: 0,
        answered: false,
        selectedOption: null,
        timeLeft: roundTime,
        maxTime: roundTime
      };
      this.startQuizTimer();
    }

    Store.state.screen = 'game';
    this.onRender?.();
  },

  syncFromOnlineRoom(roomData) {
    if (!roomData || roomData.status !== 'playing' || !roomData.gameState) return;
    const gs = roomData.gameState;
    const pool = this.getActivePool();

    if (Store.state.screen !== 'game') {
      Store.state.screen = 'game';
    }

    if (gs.type === 'guess_who') {
      const board = gs.boardIds.map(id => pool.find(c => c.id === id)).filter(Boolean);
      const myUid = Store.state.online.uid;
      const mySecretId = gs.secretsMap?.[myUid];
      const oppPlayer = (roomData.players || []).find(p => p.uid !== myUid);
      const oppSecretId = oppPlayer ? gs.secretsMap?.[oppPlayer.uid] : null;

      if (!this.session || this.session.type !== 'guess_who') {
        this.session = {
          type: 'guess_who',
          board,
          eliminatedIds: [],
          mySecret: board.find(c => c.id === mySecretId) || board[0],
          oppSecret: board.find(c => c.id === oppSecretId) || board[1] || board[0],
          oppRemaining: oppPlayer?.remainingCount ?? board.length,
          questionsAsked: 0,
          guessMode: false,
          logs: [gs.lastLog || 'Duel en ligne lancé !']
        };
      } else {
        this.session.oppRemaining = oppPlayer?.remainingCount ?? this.session.oppRemaining;
        if (gs.lastLog && this.session.logs[0] !== gs.lastLog) {
          this.session.logs.unshift(gs.lastLog);
        }
      }
    }

    if (gs.type === 'codenames') {
      this.session = {
        type: 'codenames',
        cards: gs.cards || [],
        spymasterView: this.session?.spymasterView || false,
        currentTeam: gs.currentTeam || 'sakura',
        clue: gs.clue || { word: 'INDICE', count: 1 },
        sakuraLeft: gs.scores?.sakura ?? 8,
        electricLeft: gs.scores?.electric ?? 7
      };
    }

    if (gs.type === 'quiz') {
      const baseTime = Store.state.lobby.settings.timerSeconds || 20;
      const roundTime = this.hasMod('speed_blitz') ? Math.max(6, Math.floor(baseTime / 2)) : baseTime;
      if (!this.session || this.session.currentIndex !== gs.currentIndex) {
        this.session = {
          type: 'quiz',
          questions: gs.questions || [],
          currentIndex: gs.currentIndex || 0,
          score: this.session?.score || 0,
          streak: this.session?.streak || 0,
          bestStreak: this.session?.bestStreak || 0,
          answered: false,
          selectedOption: null,
          timeLeft: roundTime,
          maxTime: roundTime
        };
        this.startQuizTimer();
      }
    }
  },

  buildQuizQuestions(pool, count) {
    const selected = pool.slice(0, Math.min(count, pool.length));
    return selected.map((char, idx) => {
      const mode = idx % 3; // 0: Nom, 1: Anime, 2: Seiyuu
      const distractors = this.shuffle(pool.filter(c => c.id !== char.id)).slice(0, 3);

      if (mode === 0) {
        return {
          prompt: `Quel est le nom complet de ce personnage (${char.animeTitle}) ?`,
          image: char.image,
          answer: char.name,
          options: this.shuffle([char.name, ...distractors.map(d => d.name)])
        };
      } else if (mode === 1) {
        const animeDistractors = Array.from(new Set(pool.map(c => c.animeTitle).filter(t => t !== char.animeTitle))).slice(0, 3);
        while (animeDistractors.length < 3) animeDistractors.push('Naruto Shippuden');
        return {
          prompt: `De quel anime provient ${char.name} ?`,
          image: char.image,
          answer: char.animeTitle,
          options: this.shuffle([char.animeTitle, ...animeDistractors])
        };
      } else {
        const seiyuuDistractors = Array.from(new Set(pool.map(c => c.seiyuu).filter(s => s && s !== char.seiyuu))).slice(0, 3);
        while (seiyuuDistractors.length < 3) seiyuuDistractors.push('Mamoru Miyano');
        return {
          prompt: `Qui est le seiyuu (voix japonaise) de ${char.name} ?`,
          image: char.image,
          answer: char.seiyuu,
          options: this.shuffle([char.seiyuu, ...seiyuuDistractors])
        };
      }
    });
  },

  startQuizTimer() {
    this.clearTimer();
    this.timerInterval = setInterval(() => {
      if (!this.session || this.session.type !== 'quiz') {
        this.clearTimer();
        return;
      }
      if (!this.session.answered) {
        this.session.timeLeft -= 1;
        if (this.session.timeLeft <= 0) {
          this.answerQuiz(null);
        } else {
          this.onRender?.();
        }
      }
    }, 1000);
  },

  async answerQuiz(option) {
    if (!this.session || this.session.answered) return;
    const q = this.session.questions[this.session.currentIndex];
    const isCorrect = option === q.answer;
    this.session.answered = true;
    this.session.selectedOption = option;

    const mult = this.hasMod('double_points') ? 2 : 1;
    if (isCorrect) {
      this.session.streak += 1;
      this.session.bestStreak = Math.max(this.session.bestStreak, this.session.streak);
      const gain = (100 + this.session.timeLeft * 5 + this.session.streak * 15) * mult;
      this.session.score += gain;
      AudioFX.play('success');
    } else {
      this.session.streak = 0;
      AudioFX.play('error');
    }

    if (Store.state.lobby.mode === 'online' && Store.state.online.roomData) {
      const uid = Store.state.online.uid;
      const updatedPlayers = (Store.state.online.roomData.players || []).map(p =>
        p.uid === uid ? { ...p, score: this.session.score } : p
      );
      await FirebaseService.updateRoom({ players: updatedPlayers });
    }

    this.onRender?.();

    setTimeout(async () => {
      if (!this.session || this.session.type !== 'quiz') return;
      if (this.session.currentIndex + 1 < this.session.questions.length) {
        const nextIdx = this.session.currentIndex + 1;
        this.session.currentIndex = nextIdx;
        this.session.answered = false;
        this.session.selectedOption = null;
        this.session.timeLeft = this.session.maxTime;

        if (Store.state.lobby.mode === 'online' && FirebaseService.isHost()) {
          await FirebaseService.updateRoom({
            'gameState.currentIndex': nextIdx
          });
        }
        this.onRender?.();
      } else {
        this.clearTimer();
        this.finishMatch({
          won: this.session.score >= 400,
          title: 'Quiz & Blind-Charades Terminé',
          subtitle: `Série max : ${this.session.bestStreak} bonnes réponses`,
          score: this.session.score,
          bestStreak: this.session.bestStreak,
          discoveredChars: this.getActivePool().slice(0, this.session.questions.length)
        });
      }
    }, 1300);
  },

  async askGuessWhoQuestion(type) {
    if (!this.session || this.session.type !== 'guess_who') return;
    const target = this.session.oppSecret;
    let label = '';
    let match = false;

    if (type === 'female') {
      label = 'Est-ce un personnage féminin ?';
      match = target.gender === 'Female';
      this.session.board.forEach(c => {
        if ((c.gender === 'Female') !== match && !this.session.eliminatedIds.includes(c.id)) {
          this.session.eliminatedIds.push(c.id);
        }
      });
    } else if (type === 'main') {
      label = 'Est-ce un protagoniste principal (MAIN) ?';
      match = target.role === 'MAIN';
      this.session.board.forEach(c => {
        if ((c.role === 'MAIN') !== match && !this.session.eliminatedIds.includes(c.id)) {
          this.session.eliminatedIds.push(c.id);
        }
      });
    } else if (type === 'modern') {
      label = 'Son anime est-il sorti après 2015 ?';
      match = (target.animeYear || 2015) >= 2015;
      this.session.board.forEach(c => {
        if (((c.animeYear || 2015) >= 2015) !== match && !this.session.eliminatedIds.includes(c.id)) {
          this.session.eliminatedIds.push(c.id);
        }
      });
    } else if (type === 'popular') {
      label = 'A-t-il plus de 60 000 favoris sur AniList ?';
      match = (target.favourites || 0) >= 60000;
      this.session.board.forEach(c => {
        if (((c.favourites || 0) >= 60000) !== match && !this.session.eliminatedIds.includes(c.id)) {
          this.session.eliminatedIds.push(c.id);
        }
      });
    }

    this.session.questionsAsked += 1;
    this.session.logs.unshift(`Q${this.session.questionsAsked} : "${label}" → ${match ? 'OUI ✅' : 'NON ❌'}`);
    this.session.oppRemaining = Math.max(1, this.session.oppRemaining - Math.floor(Math.random() * 4 + 2));
    AudioFX.play(match ? 'success' : 'click');

    if (Store.state.lobby.mode === 'online' && Store.state.online.roomData) {
      const uid = Store.state.online.uid;
      const rem = this.session.board.length - this.session.eliminatedIds.length;
      const updatedPlayers = (Store.state.online.roomData.players || []).map(p =>
        p.uid === uid ? { ...p, remainingCount: rem } : p
      );
      await FirebaseService.updateRoom({
        players: updatedPlayers,
        'gameState.lastLog': `${Store.state.player.name} a posé une question (${rem} suspects restants).`
      });
    }

    this.onRender?.();
  },

  toggleGuessWhoCard(charId) {
    if (!this.session || this.session.type !== 'guess_who') return;

    if (this.session.guessMode) {
      const guessed = this.session.board.find(c => c.id === charId);
      const won = guessed && guessed.id === this.session.oppSecret.id;
      const mult = this.hasMod('double_points') ? 2 : 1;
      const score = won ? Math.max(300, (900 - this.session.questionsAsked * 90)) * mult : 120;
      AudioFX.play(won ? 'victory' : 'error');

      this.finishMatch({
        won,
        title: won ? `Déduction Parfaite : ${guessed.name} !` : `Mauvaise piste... C'était ${this.session.oppSecret.name}`,
        subtitle: `Questions utilisées : ${this.session.questionsAsked}`,
        score,
        bestStreak: won ? 3 : 0,
        discoveredChars: [this.session.oppSecret, this.session.mySecret]
      });
      return;
    }

    const idx = this.session.eliminatedIds.indexOf(charId);
    if (idx >= 0) this.session.eliminatedIds.splice(idx, 1);
    else this.session.eliminatedIds.push(charId);
    AudioFX.play('click');
    this.onRender?.();
  },

  async revealCodenamesCard(index) {
    if (!this.session || this.session.type !== 'codenames') return;
    const card = this.session.cards[index];
    if (!card || card.revealed) return;

    card.revealed = true;
    const sakuraLeft = this.session.cards.filter(c => c.team === 'sakura' && !c.revealed).length;
    const electricLeft = this.session.cards.filter(c => c.team === 'electric' && !c.revealed).length;
    this.session.sakuraLeft = sakuraLeft;
    this.session.electricLeft = electricLeft;

    if (Store.state.lobby.mode === 'online') {
      await FirebaseService.updateRoom({
        'gameState.cards': this.session.cards,
        'gameState.scores': { sakura: sakuraLeft, electric: electricLeft }
      });
    }

    if (card.team === 'assassin') {
      AudioFX.play('error');
      this.finishMatch({
        won: false,
        title: `Assassin Révélé (${card.name}) !`,
        subtitle: 'L’équipe adverse remporte la manche immédiatement.',
        score: 100,
        bestStreak: 0,
        discoveredChars: this.session.cards.filter(c => c.revealed)
      });
      return;
    }

    if (sakuraLeft === 0 || electricLeft === 0) {
      const mult = this.hasMod('double_points') ? 2 : 1;
      AudioFX.play('victory');
      this.finishMatch({
        won: sakuraLeft === 0,
        title: sakuraLeft === 0 ? 'Victoire de l’Équipe Sakura !' : 'Victoire de l’Équipe Electric !',
        subtitle: 'Tous les agents de terrain ont été identifiés.',
        score: (sakuraLeft === 0 ? 750 : 300) * mult,
        bestStreak: 4,
        discoveredChars: this.session.cards.filter(c => c.revealed)
      });
      return;
    }

    if (card.team !== this.session.currentTeam) {
      this.session.currentTeam = this.session.currentTeam === 'sakura' ? 'electric' : 'sakura';
      AudioFX.play('error');
    } else {
      AudioFX.play('success');
    }

    this.onRender?.();
  },

  async updateCodenamesClue(word, count) {
    if (!this.session || this.session.type !== 'codenames') return;
    const clue = { word: (word || 'ANIME').toUpperCase(), count: Number(count) || 2 };
    this.session.clue = clue;
    if (Store.state.lobby.mode === 'online') {
      await FirebaseService.updateRoom({ 'gameState.clue': clue });
    }
    AudioFX.play('click');
    this.onRender?.();
  },

  finishMatch(result) {
    this.clearTimer();
    Store.recordGameResult(result);
    Store.state.lastResult = result;
    Store.state.screen = 'results';
    this.onRender?.();
  },

  render() {
    const s = this.session;
    if (!s) return '';

    const boardClasses = [
      this.hasMod('mirror_board') ? 'mod-mirror-board' : '',
      this.hasMod('blur_avatars') ? 'mod-blur-avatars' : ''
    ].join(' ');

    if (s.type === 'guess_who') {
      const remaining = s.board.length - s.eliminatedIds.length;
      return `
        <section class="space-y-5 animate-view">
          <div class="glass-panel rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <img src="${s.mySecret.image}" alt="${s.mySecret.name}" class="w-14 h-14 rounded-2xl object-cover border-2 border-sakura shadow-lg" />
              <div>
                <span class="text-[11px] uppercase tracking-wider font-mono text-sakura font-bold">Votre personnage secret</span>
                <h2 class="font-display font-black text-lg text-white">${s.mySecret.name}</h2>
                <p class="text-xs text-slate-400">${s.mySecret.animeTitle} • ${s.mySecret.role}</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div class="px-3.5 py-2 rounded-2xl bg-night/80 border border-white/10 text-center">
                <p class="text-[10px] text-slate-400 uppercase font-mono">Vos suspects</p>
                <p class="font-display font-black text-lg text-electric">${remaining} / ${s.board.length}</p>
              </div>
              <div class="px-3.5 py-2 rounded-2xl bg-night/80 border border-white/10 text-center">
                <p class="text-[10px] text-slate-400 uppercase font-mono">Adversaire</p>
                <p class="font-display font-black text-lg text-amberGold">${s.oppRemaining} restants</p>
              </div>
              <button data-action="toggle-guess-mode" class="btn-modern px-4 py-3 rounded-2xl font-bold text-sm ${s.guessMode ? 'bg-amberGold text-night ring-4 ring-amberGold/30' : 'bg-sakura text-white'}">
                ${s.guessMode ? '🎯 Cliquez sur le coupable !' : '🔍 Accuser un suspect'}
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-4 gap-5">
            <div class="lg:col-span-3">
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 ${boardClasses}">
                ${s.board.map(c => {
                  const eliminated = s.eliminatedIds.includes(c.id);
                  return `
                    <button data-action="gw-card" data-id="${c.id}" class="glass-card rounded-2xl p-2.5 text-left relative overflow-hidden ${eliminated ? 'opacity-30 grayscale' : ''} ${s.guessMode && !eliminated ? 'ring-2 ring-amberGold/60' : ''}">
                      <div class="aspect-[3/4] rounded-xl overflow-hidden bg-night mb-2">
                        <img src="${c.image}" alt="${c.name}" class="w-full h-full object-cover" loading="lazy" />
                      </div>
                      <p class="font-bold text-xs sm:text-sm text-white truncate">${c.name}</p>
                      ${this.hasMod('no_anime_hint') ? '' : `<p class="text-[11px] text-slate-400 truncate">${c.animeTitle}</p>`}
                      ${eliminated ? '<div class="absolute inset-0 flex items-center justify-center bg-night/50"><span class="px-2 py-1 rounded-lg bg-rose-500/80 text-white text-xs font-mono font-bold">ÉLIMINÉ</span></div>' : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="space-y-4">
              <div class="glass-panel rounded-3xl p-4 space-y-2.5">
                <h3 class="font-display font-bold text-sm text-white">Questions Rapides</h3>
                <button data-action="gw-ask" data-q="female" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition">♀️ Personnage féminin ?</button>
                <button data-action="gw-ask" data-q="main" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition">⭐ Protagoniste principal ?</button>
                <button data-action="gw-ask" data-q="modern" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition">📅 Anime sorti après 2015 ?</button>
                <button data-action="gw-ask" data-q="popular" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition">🔥 +60k favoris AniList ?</button>
              </div>

              <div class="glass-panel rounded-3xl p-4 space-y-2">
                <h3 class="font-display font-bold text-sm text-white">Journal d’enquête</h3>
                <div class="space-y-1.5 max-h-56 overflow-y-auto text-xs text-slate-300">
                  ${s.logs.map(l => `<div class="p-2 rounded-xl bg-night/70 border border-white/5">${l}</div>`).join('')}
                </div>
              </div>
            </div>
          </div>
        </section>
      `;
    }

    if (s.type === 'codenames') {
      return `
        <section class="space-y-5 animate-view">
          <div class="glass-panel rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-4">
              <div class="px-4 py-2 rounded-2xl bg-sakura/20 border border-sakura/40">
                <span class="text-xs text-sakura font-bold">Équipe Sakura :</span>
                <span class="font-display font-black text-lg text-white ml-1">${s.sakuraLeft}</span>
              </div>
              <div class="px-4 py-2 rounded-2xl bg-electric/20 border border-electric/40">
                <span class="text-xs text-electric font-bold">Équipe Electric :</span>
                <span class="font-display font-black text-lg text-white ml-1">${s.electricLeft}</span>
              </div>
            </div>

            <div class="flex items-center gap-2 bg-night/80 px-4 py-2 rounded-2xl border border-white/10">
              <span class="text-xs text-slate-400">Indice actif :</span>
              <span class="font-mono font-extrabold text-amberGold text-base">${s.clue.word} (${s.clue.count})</span>
            </div>

            <div class="flex items-center gap-2">
              <button data-action="cn-toggle-spy" class="btn-modern px-4 py-2 rounded-xl text-xs font-bold border ${s.spymasterView ? 'bg-amberGold text-night border-amberGold' : 'bg-card text-slate-200 border-white/15'}">
                ${s.spymasterView ? '👁️ Vue Maître-Espion ON' : '🕵️ Vue Maître-Espion'}
              </button>
            </div>
          </div>

          <form id="cn-clue-form" class="glass-panel rounded-2xl p-3 flex flex-wrap items-center gap-2">
            <input type="text" name="word" placeholder="Nouvel indice (ex: SABRE, SHONEN...)" class="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-night border border-white/10 text-sm text-white focus:outline-none focus:border-electric" />
            <input type="number" name="count" value="2" min="1" max="6" class="w-20 px-3 py-2 rounded-xl bg-night border border-white/10 text-sm text-white text-center" />
            <button type="submit" class="btn-modern px-4 py-2 rounded-xl bg-electric text-night font-bold text-sm">Envoyer l’indice</button>
          </form>

          <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 ${boardClasses}">
            ${s.cards.map((c, idx) => {
              let ring = 'border-white/10';
              let badge = '';
              if (c.revealed || s.spymasterView) {
                if (c.team === 'sakura') { ring = 'border-sakura bg-sakura/20'; badge = 'SAKURA'; }
                if (c.team === 'electric') { ring = 'border-electric bg-electric/20'; badge = 'ELECTRIC'; }
                if (c.team === 'assassin') { ring = 'border-rose-600 bg-rose-950/80'; badge = 'ASSASSIN 💀'; }
                if (c.team === 'neutral') { ring = 'border-slate-500/40 bg-slate-800/40'; badge = 'NEUTRE'; }
              }
              return `
                <button data-action="cn-card" data-idx="${idx}" ${c.revealed ? 'disabled' : ''} class="glass-card rounded-2xl p-2.5 text-left border-2 ${ring} ${c.revealed ? 'opacity-75' : ''}">
                  <div class="aspect-square rounded-xl overflow-hidden bg-night mb-2 relative">
                    <img src="${c.image}" alt="${c.name}" class="w-full h-full object-cover" loading="lazy" />
                    ${badge ? `<span class="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-night/90 text-[10px] font-mono font-bold text-white">${badge}</span>` : ''}
                  </div>
                  <p class="font-bold text-xs text-white truncate">${c.name}</p>
                  <p class="text-[10px] text-slate-400 truncate">${c.animeTitle}</p>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }

    if (s.type === 'quiz') {
      const q = s.questions[s.currentIndex];
      const progress = ((s.currentIndex + 1) / s.questions.length) * 100;
      return `
        <section class="max-w-3xl mx-auto space-y-5 animate-view">
          <div class="glass-panel rounded-3xl p-4 flex items-center justify-between gap-4">
            <div>
              <span class="text-xs font-mono text-slate-400">Manche ${s.currentIndex + 1} / ${s.questions.length}</span>
              <div class="w-40 sm:w-56 h-2 bg-night rounded-full overflow-hidden mt-1.5">
                <div class="h-full bg-gradient-to-r from-sakura to-electric transition-all" style="width:${progress}%"></div>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <div class="text-center">
                <p class="text-[10px] font-mono text-slate-400 uppercase">Chrono</p>
                <p class="font-mono font-black text-xl ${s.timeLeft <= 5 ? 'text-sakura' : 'text-white'}">${s.timeLeft}s</p>
              </div>
              <div class="text-center">
                <p class="text-[10px] font-mono text-slate-400 uppercase">Score</p>
                <p class="font-display font-black text-xl text-amberGold">${s.score}</p>
              </div>
            </div>
          </div>

          <div class="glass-panel rounded-3xl p-6 text-center space-y-5 ${boardClasses}">
            <div class="w-40 h-52 mx-auto rounded-2xl overflow-hidden border-2 border-white/15 shadow-2xl bg-night">
              <img src="${q.image}" alt="Mystère" class="w-full h-full object-cover" />
            </div>
            <h2 class="font-display font-extrabold text-xl sm:text-2xl text-white">${q.prompt}</h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              ${q.options.map(opt => {
                let style = 'bg-night/80 border-white/10 hover:border-electric text-white';
                if (s.answered) {
                  if (opt === q.answer) style = 'bg-emerald-500/25 border-emerald-400 text-emerald-200';
                  else if (opt === s.selectedOption) style = 'bg-rose-500/25 border-rose-400 text-rose-200';
                  else style = 'bg-night/40 border-white/5 text-slate-500';
                }
                return `
                  <button data-action="quiz-answer" data-opt="${opt.replace(/"/g, '&quot;')}" ${s.answered ? 'disabled' : ''} class="btn-modern p-4 rounded-2xl border font-semibold text-sm ${style}">
                    ${opt}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </section>
      `;
    }
    return '';
  }
};
