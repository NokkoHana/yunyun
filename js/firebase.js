import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-analytics.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, updateDoc, deleteDoc,
  onSnapshot, collection, query, where, arrayUnion
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import { Store, AudioFX } from './store.js';

const firebaseConfig = {
  apiKey: "AIzaSyA-QvRHFmkEsBQsEqErLTdyB2cYEX2ZeIQ",
  authDomain: "anime-f0cfe.firebaseapp.com",
  projectId: "anime-f0cfe",
  storageBucket: "anime-f0cfe.firebasestorage.app",
  messagingSenderId: "355373046622",
  appId: "1:355373046622:web:5a443ff478717530654dcf",
  measurementId: "G-5S4XMRYBYG"
};

export const FirebaseService = {
  app: null,
  analytics: null,
  auth: null,
  db: null,
  appId: 'aniverse-arena-prod',
  onUpdateUI: null,
  onNotify: null,

  async init() {
    try {
      const config = (typeof window.__firebase_config !== 'undefined')
        ? JSON.parse(window.__firebase_config)
        : firebaseConfig;

      if (typeof window.__app_id !== 'undefined') {
        this.appId = window.__app_id;
      }

      this.app = initializeApp(config);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app);

      isSupported().then((ok) => {
        if (ok) this.analytics = getAnalytics(this.app);
      }).catch(() => {});

      onAuthStateChanged(this.auth, (user) => {
        if (user) {
          Store.state.online.uid = user.uid;
          Store.state.online.connected = true;
          this.listenPublicRooms();
          if (this.onUpdateUI) this.onUpdateUI();
        }
      });

      if (typeof window.__initial_auth_token !== 'undefined' && window.__initial_auth_token) {
        await signInWithCustomToken(this.auth, window.__initial_auth_token);
      } else {
        await signInAnonymously(this.auth);
      }
    } catch (err) {
      console.warn('Erreur d’initialisation Firebase :', err.message);
      this.onNotify?.('Connexion Firebase impossible : vérifiez Authentication (Anonyme) et Firestore dans la console.', 'error');
    }
  },

  getRoomsCollection() {
    return collection(this.db, 'artifacts', this.appId, 'public', 'data', 'rooms');
  },

  getRoomRef(code) {
    return doc(this.db, 'artifacts', this.appId, 'public', 'data', 'rooms', code.toUpperCase());
  },

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let res = '';
    for (let i = 0; i < 5; i++) res += chars[Math.floor(Math.random() * chars.length)];
    return res;
  },

  listenPublicRooms() {
    if (!this.db || !Store.state.online.uid) return;
    if (Store.state.online.unsubscribePublic) Store.state.online.unsubscribePublic();

    const q = query(this.getRoomsCollection(), where('status', '==', 'lobby'));
    Store.state.online.unsubscribePublic = onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach(d => {
        const data = d.data();
        if (data.isPublic !== false && data.players && data.players.length > 0) {
          list.push(data);
        }
      });
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      Store.state.online.publicRooms = list;
      if (this.onUpdateUI && Store.state.screen === 'menu') {
        this.onUpdateUI();
      }
    }, (err) => {
      console.warn('Écoute salons publics interrompue :', err.message);
    });
  },

  async createRoom(isPublic = true) {
    if (!Store.state.online.connected) {
      this.onNotify?.('Connexion Firebase requise pour créer un salon en ligne.', 'error');
      return false;
    }

    const code = this.generateCode();
    const uid = Store.state.online.uid;
    const poolSample = Store.state.pool.filteredCharacters.slice(0, 48).map(c => ({
      id: c.id,
      name: c.name,
      image: c.image,
      gender: c.gender,
      favourites: c.favourites,
      role: c.role,
      animeTitle: c.animeTitle,
      animeYear: c.animeYear,
      genres: c.genres,
      seiyuu: c.seiyuu,
      description: c.description
    }));

    const roomPayload = {
      code,
      hostUid: uid,
      hostName: Store.state.player.name,
      isPublic: !!isPublic,
      status: 'lobby',
      selectedGame: Store.state.lobby.selectedGame,
      settings: { ...Store.state.lobby.settings },
      activeModifiers: [...Store.state.activeModifiers],
      poolSource: Store.state.pool.source,
      poolCharacters: poolSample,
      players: [
        {
          uid,
          name: Store.state.player.name,
          ready: true,
          score: 0,
          remainingCount: Store.state.lobby.settings.gridSize
        }
      ],
      chat: [
        {
          sender: 'Système',
          text: `Salon ${code} créé (${isPublic ? 'Public' : 'Privé'}).`,
          ts: Date.now()
        }
      ],
      gameState: null,
      createdAt: Date.now()
    };

    try {
      await setDoc(this.getRoomRef(code), roomPayload);
      this.subscribeToRoom(code);
      Store.state.lobby.mode = 'online';
      Store.state.lobby.roomCode = code;
      Store.state.lobby.isPublic = isPublic;
      AudioFX.play('success');
      this.onNotify?.(`Salon en ligne ${code} créé !`, 'success');
      return true;
    } catch (err) {
      this.onNotify?.('Impossible de créer le salon : ' + err.message, 'error');
      return false;
    }
  },

  async joinRoom(rawCode) {
    if (!Store.state.online.connected) {
      this.onNotify?.('Connexion Firebase non disponible.', 'error');
      return false;
    }
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) return false;

    try {
      const ref = this.getRoomRef(code);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        this.onNotify?.(`Salon "${code}" introuvable.`, 'error');
        AudioFX.play('error');
        return false;
      }

      const data = snap.data();
      const uid = Store.state.online.uid;
      const alreadyIn = (data.players || []).some(p => p.uid === uid);

      if (!alreadyIn) {
        if (data.status !== 'lobby') {
          this.onNotify?.('Cette partie est déjà en cours.', 'error');
          return false;
        }
        if ((data.players || []).length >= 8) {
          this.onNotify?.('Ce salon est complet (8 joueurs max).', 'error');
          return false;
        }

        const updatedPlayers = [
          ...(data.players || []),
          {
            uid,
            name: Store.state.player.name,
            ready: true,
            score: 0,
            remainingCount: data.settings?.gridSize || 16
          }
        ];

        await updateDoc(ref, {
          players: updatedPlayers,
          chat: arrayUnion({
            sender: 'Système',
            text: `${Store.state.player.name} a rejoint l’arène.`,
            ts: Date.now()
          })
        });
      }

      this.subscribeToRoom(code);
      Store.state.lobby.mode = 'online';
      Store.state.lobby.roomCode = code;
      AudioFX.play('success');
      return true;
    } catch (err) {
      this.onNotify?.('Erreur lors de la connexion au salon : ' + err.message, 'error');
      return false;
    }
  },

  subscribeToRoom(code) {
    if (Store.state.online.unsubscribeRoom) {
      Store.state.online.unsubscribeRoom();
    }
    Store.state.online.roomCode = code;

    Store.state.online.unsubscribeRoom = onSnapshot(this.getRoomRef(code), (snap) => {
      if (!snap.exists()) {
        this.leaveRoomLocal();
        this.onNotify?.('Le salon a été fermé.', 'info');
        return;
      }

      const data = snap.data();
      Store.state.online.roomData = data;
      Store.state.lobby.selectedGame = data.selectedGame || 'guess_who';
      Store.state.lobby.settings = { ...Store.state.lobby.settings, ...(data.settings || {}) };
      Store.state.activeModifiers = data.activeModifiers || [];

      if (this.onUpdateUI) this.onUpdateUI(data);
    });
  },

  async updateRoom(patch) {
    const code = Store.state.online.roomCode;
    if (!code || !this.db) return;
    try {
      await updateDoc(this.getRoomRef(code), patch);
    } catch (err) {
      console.error('Erreur updateRoom:', err);
    }
  },

  async sendChatMessage(text) {
    const clean = (text || '').trim();
    if (!clean || !Store.state.online.roomCode) return;
    await this.updateRoom({
      chat: arrayUnion({
        sender: Store.state.player.name,
        uid: Store.state.online.uid,
        text: clean.slice(0, 180),
        ts: Date.now()
      })
    });
  },

  async leaveRoom() {
    const code = Store.state.online.roomCode;
    const data = Store.state.online.roomData;
    const uid = Store.state.online.uid;

    if (code && data && this.db) {
      try {
        const remaining = (data.players || []).filter(p => p.uid !== uid);
        if (remaining.length === 0) {
          await deleteDoc(this.getRoomRef(code));
        } else {
          const newHost = data.hostUid === uid ? remaining[0] : null;
          await updateDoc(this.getRoomRef(code), {
            players: remaining,
            ...(newHost ? { hostUid: newHost.uid, hostName: newHost.name } : {}),
            chat: arrayUnion({
              sender: 'Système',
              text: `${Store.state.player.name} a quitté le salon.`,
              ts: Date.now()
            })
          });
        }
      } catch (_) {}
    }

    this.leaveRoomLocal();
  },

  leaveRoomLocal() {
    if (Store.state.online.unsubscribeRoom) {
      Store.state.online.unsubscribeRoom();
    }
    Store.state.online.unsubscribeRoom = null;
    Store.state.online.roomCode = null;
    Store.state.online.roomData = null;
    Store.state.lobby.mode = 'solo';
    Store.state.lobby.roomCode = '';
    if (this.onUpdateUI) this.onUpdateUI();
  },

  isHost() {
    const data = Store.state.online.roomData;
    if (!data) return true;
    return data.hostUid === Store.state.online.uid;
  }
};
