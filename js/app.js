import { Store, AudioFX, ACHIEVEMENTS_CATALOG } from './store.js';
import { FirebaseService } from './firebase.js';
import { AniListService } from './anilist.js';
import { GameEngine, MODIFIERS_CATALOG } from './games.js';

const UI = {
  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = {
      info: 'border-electric/40 bg-card/95 text-slate-100',
      success: 'border-emerald-400/50 bg-emerald-950/90 text-emerald-100',
      error: 'border-sakura/60 bg-rose-950/90 text-rose-100'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-xl text-xs sm:text-sm font-semibold animate-view ${colors[type] || colors.info}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 250);
    }, 3400);
  },

  toggleSettingsModal(open) {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.toggle('hidden', !open);
  },

  navigate(screen) {
    AudioFX.play('click');
    if (Store.state.screen === 'game' && screen !== 'game') {
      GameEngine.clearTimer();
    }
    Store.state.screen = screen;
    this.render();
  },

  updateHeader() {
    const { filteredCharacters, animeCount, source } = Store.state.pool;
    const textEl = document.getElementById('header-pool-text');
    const avatarsEl = document.getElementById('header-pool-avatars');
    const roomBadge = document.getElementById('nav-room-badge');

    if (textEl) {
      const label = source === 'anilist' ? `Liste @${Store.state.player.anilistUser}` : 'Top AniList';
      textEl.textContent = `${label} • ${filteredCharacters.length} persos (${animeCount} animes)`;
    }
    if (avatarsEl) {
      avatarsEl.innerHTML = filteredCharacters.slice(0, 4).map(c =>
        `<img src="${c.image}" alt="" class="w-6 h-6 rounded-full object-cover ring-2 ring-night" />`
      ).join('');
    }
    if (roomBadge) {
      roomBadge.classList.toggle('hidden', !Store.state.online.roomCode);
    }

    document.querySelectorAll('.nav-btn').forEach(btn => {
      const active = btn.dataset.nav === Store.state.screen;
      btn.classList.toggle('bg-white/10', active);
      btn.classList.toggle('text-white', active);
    });
  },

  render() {
    this.updateHeader();
    const root = document.getElementById('app-root');
    if (!root) return;

    const screen = Store.state.screen;
    if (screen === 'menu') root.innerHTML = this.renderMenu();
    else if (screen === 'lobby') root.innerHTML = this.renderLobby();
    else if (screen === 'game') root.innerHTML = GameEngine.render();
    else if (screen === 'results') root.innerHTML = this.renderResults();
    else if (screen === 'profile') root.innerHTML = this.renderProfile();
    else if (screen === 'docs') root.innerHTML = this.renderDocs();
  },

  renderMenu() {
    const games = [
      { id: 'guess_who', title: 'Qui est-ce ? Anime', tag: 'Déduction 1v1', desc: 'Éliminez les suspects par questions ciblées et démasquez le personnage secret adverse.', color: 'from-sakura/25 to-rose-900/10 border-sakura/30' },
      { id: 'codenames', title: 'Codenames Anime', tag: 'Équipes & Indices', desc: 'Reliez plusieurs personnages d’anime avec un seul mot-indice sans toucher l’Assassin.', color: 'from-electric/25 to-sky-900/10 border-electric/30' },
      { id: 'quiz', title: 'Quiz & Blind-Charades', tag: 'Rapidité & Culture', desc: 'Identifiez le personnage, son anime ou son seiyuu japonais avant la fin du chrono.', color: 'from-amberGold/25 to-amber-900/10 border-amberGold/30' }
    ];

    const publicRooms = Store.state.online.publicRooms || [];

    return `
      <div class="space-y-8 animate-view">
        <!-- Hero + Import AniList -->
        <section class="glass-panel rounded-3xl p-6 sm:p-8 manga-dots relative overflow-hidden">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div class="lg:col-span-7 space-y-4">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sakura/15 border border-sakura/30 text-sakura text-xs font-mono font-bold">
                <span>● LIVE ARENA</span>
                <span>•</span>
                <span>ANILIST + FIREBASE MULTIPLAYER</span>
              </div>
              <h1 class="font-display font-black text-3xl sm:text-5xl text-white leading-tight">
                Les jeux de soirée ultime pour fans d’<span class="text-transparent bg-clip-text bg-gradient-to-r from-sakura via-indigoGlow to-electric">Anime</span>.
              </h1>
              <p class="text-slate-300 text-sm sm:text-base max-w-2xl">
                Jouez en solo contre l’IA ou créez un salon multijoueur en ligne en un clic avec vos personnages favoris ou votre propre liste AniList.
              </p>

              <!-- Actions Multijoueur En Ligne -->
              <div class="pt-2 flex flex-wrap items-center gap-3">
                <button data-action="create-online-room" data-public="true" class="btn-modern px-5 py-3 rounded-2xl bg-gradient-to-r from-sakura to-indigoGlow text-white font-bold text-sm shadow-lg shadow-sakura/25">
                  🌐 Créer un salon public
                </button>
                <button data-action="create-online-room" data-public="false" class="btn-modern px-4 py-3 rounded-2xl bg-card border border-white/15 hover:border-electric text-white font-bold text-sm">
                  🔒 Salon privé
                </button>
                <form id="join-room-form" class="flex items-center gap-2">
                  <input type="text" name="code" maxlength="6" placeholder="CODE (ex: KIRA7)" class="w-36 px-3.5 py-3 rounded-2xl bg-night/90 border border-white/15 text-xs font-mono uppercase text-white placeholder:text-slate-500 focus:outline-none focus:border-electric" />
                  <button type="submit" class="btn-modern px-4 py-3 rounded-2xl bg-electric text-night font-bold text-sm">Rejoindre</button>
                </form>
              </div>
            </div>

            <!-- Panneau Source AniList -->
            <div class="lg:col-span-5 glass-card rounded-3xl p-5 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="font-display font-bold text-base text-white">Source des Personnages</h2>
                <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-mono font-bold">
                  ${Store.state.pool.filteredCharacters.length} prêts
                </span>
              </div>

              <form id="anilist-import-form" class="flex gap-2">
                <input type="text" name="username" value="${Store.state.player.anilistUser}" placeholder="Pseudo AniList (ex: Josh)..." class="flex-1 px-3.5 py-2.5 rounded-xl bg-night border border-white/10 text-sm text-white focus:outline-none focus:border-electric" />
                <button type="submit" ${Store.state.importingAniList ? 'disabled' : ''} class="btn-modern px-4 py-2.5 rounded-xl bg-indigoGlow text-night font-bold text-xs sm:text-sm">
                  ${Store.state.importingAniList ? 'Import...' : 'Importer'}
                </button>
              </form>

              <div class="flex items-center justify-between text-xs text-slate-400">
                <span>Actif : <strong class="text-slate-200">${Store.state.pool.source === 'anilist' ? '@' + Store.state.player.anilistUser : 'Top 100 AniList'}</strong></span>
                <button data-action="reset-popular-pool" class="text-electric hover:underline">Revenir au Top 100</button>
              </div>
            </div>
          </div>
        </section>

        <!-- Sélection des Mini-Jeux -->
        <section class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-display font-extrabold text-xl text-white">Choisir un Mini-Jeu</h2>
            <span class="text-xs text-slate-400">Cliquez pour configurer le salon</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            ${games.map(g => `
              <button data-action="select-game-solo" data-game="${g.id}" class="glass-card rounded-3xl p-6 text-left bg-gradient-to-br ${g.color} flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <span class="inline-block px-2.5 py-1 rounded-lg bg-night/70 text-[11px] font-mono font-bold text-slate-200">${g.tag}</span>
                  <h3 class="font-display font-black text-xl text-white">${g.title}</h3>
                  <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${g.desc}</p>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-bold text-white">
                  <span>Ouvrir le salon</span>
                  <span>→</span>
                </div>
              </button>
            `).join('')}
          </div>
        </section>

        <!-- Navigateur de Salons Publics En Ligne -->
        <section class="glass-panel rounded-3xl p-6 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-display font-extrabold text-lg text-white flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Salons Publics Ouverts (${publicRooms.length})
              </h2>
              <p class="text-xs text-slate-400">Rejoignez une partie multijoueur en temps réel</p>
            </div>
          </div>

          ${publicRooms.length === 0 ? `
            <div class="p-6 rounded-2xl bg-night/60 border border-white/5 text-center text-sm text-slate-400">
              Aucun salon public ouvert pour le moment. Créez le premier avec le bouton <strong>Créer un salon public</strong> ci-dessus !
            </div>
          ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${publicRooms.map(r => `
                <div class="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono font-black text-sm text-electric">${r.code}</span>
                      <span class="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-slate-200">${r.selectedGame}</span>
                    </div>
                    <p class="text-xs text-slate-300 mt-1">Hôte : <strong>${r.hostName}</strong> • ${(r.players || []).length}/8 joueurs</p>
                  </div>
                  <button data-action="join-public-room" data-code="${r.code}" class="btn-modern px-3.5 py-2 rounded-xl bg-emerald-500 text-night font-bold text-xs">
                    Rejoindre
                  </button>
                </div>
              `).join('')}
            </div>
          `}
        </section>
      </div>
    `;
  },

  renderLobby() {
    const isOnline = Store.state.lobby.mode === 'online' && Store.state.online.roomData;
    const room = Store.state.online.roomData;
    const isHost = !isOnline || FirebaseService.isHost();
    const players = isOnline ? (room.players || []) : Store.state.lobby.players;
    const chat = isOnline ? (room.chat || []) : [];

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-view">
        <!-- Colonne Configuration & Modificateurs -->
        <div class="lg:col-span-8 space-y-5">
          <div class="glass-panel rounded-3xl p-6 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div class="flex items-center gap-2">
                  <h1 class="font-display font-black text-2xl text-white">
                    ${isOnline ? `Salon En Ligne #${room.code}` : 'Salon Solo / Local'}
                  </h1>
                  ${isOnline ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono font-bold">${room.isPublic ? 'PUBLIC' : 'PRIVÉ'}</span>` : ''}
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Configurez le mode de jeu et les modificateurs avant de lancer.</p>
              </div>

              ${isOnline ? `
                <div class="flex items-center gap-2">
                  <button data-action="copy-room-code" class="btn-modern px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-mono font-bold text-white">
                    📋 Copier le code
                  </button>
                  <button data-action="leave-online-room" class="btn-modern px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold">
                    Quitter
                  </button>
                </div>
              ` : ''}
            </div>

            <!-- Choix du jeu -->
            <div class="grid grid-cols-3 gap-2.5">
              ${[
                { id: 'guess_who', label: 'Qui est-ce ?' },
                { id: 'codenames', label: 'Codenames' },
                { id: 'quiz', label: 'Quiz Anime' }
              ].map(g => `
                <button data-action="lobby-set-game" data-game="${g.id}" ${!isHost ? 'disabled' : ''} class="p-3 rounded-2xl border text-xs sm:text-sm font-bold transition ${Store.state.lobby.selectedGame === g.id ? 'bg-sakura/20 border-sakura text-white' : 'bg-night/60 border-white/10 text-slate-400'}">
                  ${g.label}
                </button>
              `).join('')}
            </div>

            <!-- Modificateurs de Chaos -->
            <div class="space-y-3">
              <h2 class="font-display font-bold text-sm text-white">Modificateurs de Chaos (${Store.state.activeModifiers.length} actifs)</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${MODIFIERS_CATALOG.map(m => {
                  const active = Store.state.activeModifiers.includes(m.id);
                  return `
                    <button data-action="toggle-modifier" data-mod="${m.id}" ${!isHost ? 'disabled' : ''} class="p-3 rounded-2xl border text-left flex items-start gap-3 transition ${active ? 'bg-indigoGlow/20 border-indigoGlow text-white' : 'bg-night/60 border-white/10 text-slate-400'}">
                      <span class="text-xl">${m.icon}</span>
                      <div>
                        <p class="font-bold text-xs text-white">${m.name}</p>
                        <p class="text-[11px] text-slate-400">${m.desc}</p>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="pt-2 flex justify-end">
              ${isHost ? `
                <button data-action="launch-match" class="btn-modern w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-sakura to-electric text-white font-display font-black text-base shadow-xl shadow-sakura/20">
                  🚀 Lancer la partie
                </button>
              ` : `
                <p class="text-xs text-amberGold font-semibold">En attente que l’hôte (${room.hostName}) lance la partie...</p>
              `}
            </div>
          </div>
        </div>

        <!-- Colonne Joueurs & Chat Temps Réel -->
        <div class="lg:col-span-4 space-y-5">
          <div class="glass-panel rounded-3xl p-5 space-y-3">
            <h2 class="font-display font-bold text-base text-white">Joueurs (${players.length})</h2>
            <div class="space-y-2">
              ${players.map(p => `
                <div class="p-3 rounded-2xl bg-night/70 border border-white/10 flex items-center justify-between">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-xl bg-gradient-to-tr from-sakura to-electric flex items-center justify-center font-display font-black text-xs text-white">
                      ${(p.name || 'J')[0].toUpperCase()}
                    </div>
                    <div>
                      <p class="text-xs font-bold text-white">${p.name}</p>
                      <p class="text-[10px] text-slate-400">${p.isBot ? 'IA Tactique' : (isOnline && p.uid === room.hostUid ? 'Hôte du salon' : 'Prêt')}</p>
                    </div>
                  </div>
                  <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                </div>
              `).join('')}
            </div>
          </div>

          ${isOnline ? `
            <div class="glass-panel rounded-3xl p-5 space-y-3">
              <h2 class="font-display font-bold text-base text-white">Chat du Salon</h2>
              <div class="h-48 overflow-y-auto space-y-2 pr-1 text-xs">
                ${chat.map(msg => `
                  <div class="p-2.5 rounded-xl bg-night/80 border border-white/5">
                    <span class="font-bold text-electric">${msg.sender} :</span>
                    <span class="text-slate-200">${msg.text}</span>
                  </div>
                `).join('')}
              </div>
              <form id="lobby-chat-form" class="flex gap-2">
                <input type="text" name="message" placeholder="Écrire un message..." class="flex-1 px-3 py-2 rounded-xl bg-night border border-white/10 text-xs text-white focus:outline-none focus:border-electric" />
                <button type="submit" class="px-3.5 py-2 rounded-xl bg-electric text-night font-bold text-xs">Envoyer</button>
              </form>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  },

  renderResults() {
    const res = Store.state.lastResult || { won: true, title: 'Partie terminée', subtitle: '', score: 0 };
    return `
      <div class="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 animate-view">
        <div class="text-5xl">${res.won ? '🏆' : '🎯'}</div>
        <div class="space-y-2">
          <h1 class="font-display font-black text-2xl sm:text-3xl text-white">${res.title}</h1>
          <p class="text-sm text-slate-300">${res.subtitle}</p>
        </div>
        <div class="p-5 rounded-2xl bg-night/80 border border-white/10">
          <p class="text-xs font-mono text-slate-400 uppercase">Score remporté</p>
          <p class="font-display font-black text-4xl text-amberGold mt-1">+${res.score} PTS</p>
        </div>
        <div class="flex flex-wrap justify-center gap-3">
          <button data-action="launch-match" class="btn-modern px-6 py-3 rounded-2xl bg-sakura text-white font-bold text-sm">Rejouer</button>
          <button data-nav="lobby" class="nav-trigger btn-modern px-6 py-3 rounded-2xl bg-card border border-white/15 text-white font-bold text-sm">Retour au salon</button>
        </div>
      </div>
    `;
  },

  renderProfile() {
    const { player } = Store.state;
    const s = player.stats;
    return `
      <div class="space-y-6 animate-view">
        <div class="glass-panel rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sakura to-electric flex items-center justify-center font-display font-black text-2xl text-white">
              ${player.name[0].toUpperCase()}
            </div>
            <div>
              <form id="profile-name-form" class="flex items-center gap-2">
                <input type="text" name="name" value="${player.name}" maxlength="20" class="px-3 py-1.5 rounded-xl bg-night border border-white/15 font-display font-bold text-lg text-white" />
                <button type="submit" class="px-3 py-1.5 rounded-xl bg-electric text-night font-bold text-xs">Renommer</button>
              </form>
              <p class="text-xs text-slate-400 mt-1">Pseudo AniList lié : ${player.anilistUser || 'Aucun'}</p>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="px-4 py-2.5 rounded-2xl bg-night/80 border border-white/10">
              <p class="text-[10px] font-mono text-slate-400">PARTIES</p>
              <p class="font-display font-black text-xl text-white">${s.gamesPlayed}</p>
            </div>
            <div class="px-4 py-2.5 rounded-2xl bg-night/80 border border-white/10">
              <p class="text-[10px] font-mono text-slate-400">VICTOIRES</p>
              <p class="font-display font-black text-xl text-emerald-400">${s.wins}</p>
            </div>
            <div class="px-4 py-2.5 rounded-2xl bg-night/80 border border-white/10">
              <p class="text-[10px] font-mono text-slate-400">SCORE TOTAL</p>
              <p class="font-display font-black text-xl text-amberGold">${s.totalScore}</p>
            </div>
          </div>
        </div>

        <div class="glass-panel rounded-3xl p-6 space-y-4">
          <h2 class="font-display font-extrabold text-lg text-white">Succès (${player.achievements.length} / ${ACHIEVEMENTS_CATALOG.length})</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${ACHIEVEMENTS_CATALOG.map(a => {
              const unlocked = player.achievements.includes(a.id);
              return `
                <div class="p-4 rounded-2xl border ${unlocked ? 'bg-indigoGlow/15 border-indigoGlow/40' : 'bg-night/50 border-white/5 opacity-50'} flex items-start gap-3">
                  <span class="text-2xl">${a.icon}</span>
                  <div>
                    <p class="font-bold text-sm text-white">${a.title}</p>
                    <p class="text-xs text-slate-400">${a.desc}</p>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  },

  renderDocs() {
    return `
      <div class="max-w-3xl mx-auto glass-panel rounded-3xl p-6 sm:p-8 space-y-4 animate-view text-sm text-slate-300">
        <h1 class="font-display font-black text-2xl text-white">Architecture Modulaire & Modding</h1>
        <p><strong>ANIVERSE // ARENA</strong> est découpé en modules ES indépendants :</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li><code>js/store.js</code> : État global, sauvegarde <code>localStorage</code>, synthèse audio Tone.js et système de succès.</li>
          <li><code>js/firebase.js</code> : Synchronisation Firestore temps réel, gestion des salons publics/privés et chat intégré.</li>
          <li><code>js/anilist.js</code> : Requêtes GraphQL vers AniList (Top 100 populaire ou import de liste utilisateur) avec cache local 12h.</li>
          <li><code>js/games.js</code> : Moteurs des 3 mini-jeux et catalogue extensible de modificateurs (<code>MODIFIERS_CATALOG</code>).</li>
        </ul>
      </div>
    `;
  },

  bindEvents() {
    document.addEventListener('click', async (e) => {
      const navBtn = e.target.closest('.nav-trigger');
      if (navBtn) {
        this.navigate(navBtn.dataset.nav);
        return;
      }

      const actEl = e.target.closest('[data-action]');
      if (!actEl) return;
      const action = actEl.dataset.action;

      if (action === 'select-game-solo') {
        Store.state.lobby.selectedGame = actEl.dataset.game;
        if (Store.state.lobby.mode !== 'online') {
          Store.state.lobby.mode = 'solo';
        }
        this.navigate('lobby');
      }

      if (action === 'create-online-room') {
        const isPublic = actEl.dataset.public === 'true';
        const ok = await FirebaseService.createRoom(isPublic);
        if (ok) this.navigate('lobby');
      }

      if (action === 'join-public-room') {
        const ok = await FirebaseService.joinRoom(actEl.dataset.code);
        if (ok) this.navigate('lobby');
      }

      if (action === 'leave-online-room') {
        await FirebaseService.leaveRoom();
        this.navigate('menu');
      }

      if (action === 'copy-room-code') {
        const code = Store.state.online.roomCode;
        if (code && navigator.clipboard) {
          await navigator.clipboard.writeText(code);
          this.toast(`Code ${code} copié dans le presse-papiers !`, 'success');
        }
      }

      if (action === 'lobby-set-game') {
        const game = actEl.dataset.game;
        Store.state.lobby.selectedGame = game;
        if (Store.state.lobby.mode === 'online' && FirebaseService.isHost()) {
          await FirebaseService.updateRoom({ selectedGame: game });
        }
        this.render();
      }

      if (action === 'toggle-modifier') {
        const mod = actEl.dataset.mod;
        const list = Store.state.activeModifiers;
        const idx = list.indexOf(mod);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(mod);
        Store.save();
        if (Store.state.lobby.mode === 'online' && FirebaseService.isHost()) {
          await FirebaseService.updateRoom({ activeModifiers: list });
        }
        this.render();
      }

      if (action === 'reset-popular-pool') {
        await AniListService.loadPopularPool(false);
        this.toast('Pool Top 100 AniList restauré.', 'info');
        this.render();
      }

      if (action === 'launch-match') {
        await GameEngine.startMatch();
      }

      if (action === 'toggle-guess-mode' && GameEngine.session) {
        GameEngine.session.guessMode = !GameEngine.session.guessMode;
        this.render();
      }

      if (action === 'gw-ask') {
        await GameEngine.askGuessWhoQuestion(actEl.dataset.q);
      }

      if (action === 'gw-card') {
        GameEngine.toggleGuessWhoCard(Number(actEl.dataset.id));
      }

      if (action === 'cn-toggle-spy' && GameEngine.session) {
        GameEngine.session.spymasterView = !GameEngine.session.spymasterView;
        this.render();
      }

      if (action === 'cn-card') {
        await GameEngine.revealCodenamesCard(Number(actEl.dataset.idx));
      }

      if (action === 'quiz-answer') {
        await GameEngine.answerQuiz(actEl.dataset.opt);
      }
    });

    document.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;

      if (form.id === 'anilist-import-form') {
        const username = form.username.value;
        Store.state.importingAniList = true;
        this.render();
        try {
          const chars = await AniListService.importUserList(username);
          this.toast(`${chars.length} personnages importés depuis @${username} !`, 'success');
          if (Store.state.lobby.mode === 'online' && FirebaseService.isHost()) {
            await FirebaseService.updateRoom({
              poolSource: 'anilist',
              poolCharacters: chars.slice(0, 48)
            });
          }
        } catch (err) {
          this.toast(err.message, 'error');
        } finally {
          Store.state.importingAniList = false;
          this.render();
        }
      }

      if (form.id === 'join-room-form') {
        const ok = await FirebaseService.joinRoom(form.code.value);
        if (ok) this.navigate('lobby');
      }

      if (form.id === 'lobby-chat-form') {
        await FirebaseService.sendChatMessage(form.message.value);
        form.reset();
      }

      if (form.id === 'cn-clue-form') {
        await GameEngine.updateCodenamesClue(form.word.value, form.count.value);
        form.reset();
      }

      if (form.id === 'profile-name-form') {
        const newName = form.name.value.trim();
        if (newName) {
          Store.state.player.name = newName;
          Store.state.lobby.players[0].name = newName;
          Store.save();
          this.toast('Pseudo mis à jour !', 'success');
          this.render();
        }
      }
    });

    // Modale Paramètres & Accessibilité
    document.getElementById('btn-open-settings')?.addEventListener('click', () => this.toggleSettingsModal(true));
    document.getElementById('btn-footer-settings')?.addEventListener('click', () => this.toggleSettingsModal(true));
    document.getElementById('btn-close-settings')?.addEventListener('click', () => this.toggleSettingsModal(false));
    document.getElementById('btn-save-settings')?.addEventListener('click', () => this.toggleSettingsModal(false));

    document.getElementById('chk-sound')?.addEventListener('change', (e) => AudioFX.setMuted(!e.target.checked));
    document.getElementById('chk-motion')?.addEventListener('change', (e) => {
      Store.state.accessibility.reduceMotion = e.target.checked;
      Store.applyAccessibilityClasses();
      Store.save();
    });
    document.getElementById('chk-contrast')?.addEventListener('change', (e) => {
      Store.state.accessibility.highContrast = e.target.checked;
      Store.applyAccessibilityClasses();
      Store.save();
    });
  }
};

// Initialisation de l'application
async function bootstrap() {
  Store.load();
  Store.onAchievement = (title) => UI.toast(`🏆 Succès débloqué : ${title}`, 'success');

  GameEngine.onRender = () => UI.render();

  FirebaseService.onNotify = (msg, type) => UI.toast(msg, type);
  FirebaseService.onUpdateUI = (roomData) => {
    if (roomData && roomData.status === 'playing') {
      GameEngine.syncFromOnlineRoom(roomData);
    }
    UI.render();
  };

  UI.bindEvents();
  UI.render();

  await Promise.all([
    AniListService.loadPopularPool(),
    FirebaseService.init()
  ]);

  UI.render();
}

bootstrap();
