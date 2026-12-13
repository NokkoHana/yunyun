import { Store } from './store.js';

export const AniListService = {
  ENDPOINT: 'https://graphql.anilist.co',
  CACHE_KEY: 'aniverse_arena_v3_cache',

  FALLBACK_CHARACTERS: [
    { id: 40, name: 'Lelouch Lamperouge', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b40-ch3122.jpg', gender: 'Male', favourites: 88000, role: 'MAIN', animeTitle: 'Code Geass', animeYear: 2006, genres: ['Action', 'Drama', 'Mecha'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Jun Fukuyama', description: 'Prince en exil doté du pouvoir du Geass menant une rébellion sous le masque de Zero.' },
    { id: 417, name: 'L Lawliet', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b417-04281.jpg', gender: 'Male', favourites: 84000, role: 'MAIN', animeTitle: 'Death Note', animeYear: 2006, genres: ['Mystery', 'Psychological'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Kappei Yamaguchi', description: 'Le plus grand détective du monde, excentrique, amateur de sucreries et rival de Kira.' },
    { id: 45627, name: 'Levi Ackerman', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b45627-CR68RyZmddgw.png', gender: 'Male', favourites: 95000, role: 'SUPPORTING', animeTitle: 'Shingeki no Kyojin', animeYear: 2013, genres: ['Action', 'Drama'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Hiroshi Kamiya', description: 'Capitaine de l’escouade des opérations spéciales, surnommé le soldat le plus fort de l’humanité.' },
    { id: 127691, name: 'Satoru Gojo', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b127691-9z6h27g4l8r6.png', gender: 'Male', favourites: 92000, role: 'SUPPORTING', animeTitle: 'Jujutsu Kaisen', animeYear: 2020, genres: ['Action', 'Supernatural'], listStatus: 'CURRENT', userScore: 9, seiyuu: 'Yuuichi Nakamura', description: 'Exorciste de classe S aux yeux bleus perçants héritiers du Sixième Œil.' },
    { id: 62, name: 'Zoro Roronoa', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b62-WEvQS236323.png', gender: 'Male', favourites: 89000, role: 'MAIN', animeTitle: 'One Piece', animeYear: 1999, genres: ['Action', 'Adventure'], listStatus: 'CURRENT', userScore: 9, seiyuu: 'Kazuya Nakai', description: 'Épéiste à trois sabres de l’équipage du Chapeau de Paille rêvant de devenir le meilleur sabreur.' },
    { id: 17, name: 'Naruto Uzumaki', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b17-IazBUAI1572.png', gender: 'Male', favourites: 76000, role: 'MAIN', animeTitle: 'Naruto', animeYear: 2002, genres: ['Action', 'Adventure'], listStatus: 'COMPLETED', userScore: 8, seiyuu: 'Junko Takeuchi', description: 'Ninja hyperactif de Konoha abritant le démon renard à neuf queues.' },
    { id: 126156, name: 'Frieren', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b126156-22582852.png', gender: 'Female', favourites: 64000, role: 'MAIN', animeTitle: 'Sousou no Frieren', animeYear: 2023, genres: ['Adventure', 'Fantasy'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Atsumi Tanezaki', description: 'Mage elfe quasi immortelle qui entreprend un voyage pour comprendre les humains.' },
    { id: 13701, name: 'Mikasa Ackerman', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b13701-234234.png', gender: 'Female', favourites: 68000, role: 'MAIN', animeTitle: 'Shingeki no Kyojin', animeYear: 2013, genres: ['Action', 'Drama'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Yui Ishikawa', description: 'Combattante d’élite portant toujours une écharpe rouge, dévouée à la protection d’Eren.' },
    { id: 73935, name: 'Rem', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b73935-2342.png', gender: 'Female', favourites: 62000, role: 'SUPPORTING', animeTitle: 'Re:Zero', animeYear: 2016, genres: ['Drama', 'Fantasy'], listStatus: 'COMPLETED', userScore: 8, seiyuu: 'Inori Minase', description: 'Servante démon aux cheveux bleus du manoir Roswaal maniant une masse d’armes.' },
    { id: 127222, name: 'Makima', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b127222-324234.png', gender: 'Female', favourites: 58000, role: 'MAIN', animeTitle: 'Chainsaw Man', animeYear: 2022, genres: ['Action', 'Supernatural'], listStatus: 'COMPLETED', userScore: 8, seiyuu: 'Tomori Kusunoki', description: 'Chasseuse de démons de la Sécurité Publique au regard hypnotique.' },
    { id: 138101, name: 'Anya Forger', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b138101-3242.png', gender: 'Female', favourites: 59000, role: 'MAIN', animeTitle: 'SPY x FAMILY', animeYear: 2022, genres: ['Action', 'Comedy'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Atsumi Tanezaki', description: 'Petite télépathe espiègle adorant les cacahuètes et les dessins animés d’espionnage.' },
    { id: 88572, name: 'Violet Evergarden', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b88572-23423.png', gender: 'Female', favourites: 67000, role: 'MAIN', animeTitle: 'Violet Evergarden', animeYear: 2018, genres: ['Drama', 'Fantasy'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Yui Ishikawa', description: 'Ancienne enfant-soldat devenue poupée de souvenirs automates.' },
    { id: 11, name: 'Edward Elric', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b11-2342.png', gender: 'Male', favourites: 74000, role: 'MAIN', animeTitle: 'Fullmetal Alchemist: Brotherhood', animeYear: 2009, genres: ['Action', 'Fantasy'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Romi Park', description: 'Le plus jeune Alchimiste d’État de l’histoire, équipé d’automails en acier.' },
    { id: 1, name: 'Spike Spiegel', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b1-2342.png', gender: 'Male', favourites: 71000, role: 'MAIN', animeTitle: 'Cowboy Bebop', animeYear: 1998, genres: ['Action', 'Sci-Fi'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Kouichi Yamadera', description: 'Chasseur de primes nonchalant voyageant à bord du Bebop.' },
    { id: 35252, name: 'Rintarou Okabe', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b35252-2342.png', gender: 'Male', favourites: 73000, role: 'MAIN', animeTitle: 'Steins;Gate', animeYear: 2011, genres: ['Sci-Fi', 'Thriller'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Mamoru Miyano', description: 'Savant fou autoproclamé Hououin Kyouma envoyant des messages dans le passé.' },
    { id: 36828, name: 'Killua Zoldyck', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b36828-2342.png', gender: 'Male', favourites: 86000, role: 'MAIN', animeTitle: 'Hunter x Hunter (2011)', animeYear: 2011, genres: ['Action', 'Adventure'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Mariya Ise', description: 'Héritier prodige d’une famille d’assassins maîtrisant l’électricité du Nen.' },
    { id: 126071, name: 'Tanjiro Kamado', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b126071-2342.png', gender: 'Male', favourites: 61000, role: 'MAIN', animeTitle: 'Kimetsu no Yaiba', animeYear: 2019, genres: ['Action', 'Supernatural'], listStatus: 'COMPLETED', userScore: 8, seiyuu: 'Natsuki Hanae', description: 'Pourfendeur de démons au cœur pur doté d’un odorat surhumain.' },
    { id: 127518, name: 'Nezuko Kamado', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b127518-2342.png', gender: 'Female', favourites: 56000, role: 'MAIN', animeTitle: 'Kimetsu no Yaiba', animeYear: 2019, genres: ['Action', 'Supernatural'], listStatus: 'COMPLETED', userScore: 8, seiyuu: 'Akari Kitou', description: 'Sœur cadette de Tanjiro transformée en démon mais protégeant les humains.' },
    { id: 88844, name: 'Kaguya Shinomiya', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b88844-2342.png', gender: 'Female', favourites: 54000, role: 'MAIN', animeTitle: 'Kaguya-sama wa Kokurasetai', animeYear: 2019, genres: ['Comedy', 'Romance'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Aoi Koga', description: 'Vice-présidente géniale et fière du conseil des élèves de Shuchiin.' },
    { id: 40882, name: 'Eren Yeager', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b40882-2342.png', gender: 'Male', favourites: 79000, role: 'MAIN', animeTitle: 'Shingeki no Kyojin', animeYear: 2013, genres: ['Action', 'Drama'], listStatus: 'COMPLETED', userScore: 9, seiyuu: 'Yuuki Kaji', description: 'Jeune homme obsédé par la liberté capable de se transformer en Titan Assaillant.' },
    { id: 13, name: 'Alphonse Elric', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b13-2342.png', gender: 'Male', favourites: 43000, role: 'MAIN', animeTitle: 'Fullmetal Alchemist: Brotherhood', animeYear: 2009, genres: ['Action', 'Fantasy'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Rie Kugimiya', description: 'Âme liée à une armure géante suite à une transmutation humaine interdite.' },
    { id: 120649, name: 'Zero Two', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b120649-2342.png', gender: 'Female', favourites: 65000, role: 'MAIN', animeTitle: 'DARLING in the FRANXX', animeYear: 2018, genres: ['Action', 'Mecha', 'Sci-Fi'], listStatus: 'COMPLETED', userScore: 7, seiyuu: 'Haruka Tomatsu', description: 'Pilote d’élite mystérieuse aux cornes rouges.' },
    { id: 63, name: 'Nami', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b63-2342.png', gender: 'Female', favourites: 42000, role: 'MAIN', animeTitle: 'One Piece', animeYear: 1999, genres: ['Action', 'Adventure'], listStatus: 'CURRENT', userScore: 9, seiyuu: 'Akemi Okamura', description: 'Navigatrice experte de l’équipage du Chapeau de Paille.' },
    { id: 30, name: 'Gon Freecss', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b30-2342.png', gender: 'Male', favourites: 49000, role: 'MAIN', animeTitle: 'Hunter x Hunter (2011)', animeYear: 2011, genres: ['Action', 'Adventure'], listStatus: 'COMPLETED', userScore: 10, seiyuu: 'Megumi Han', description: 'Garçon optimiste élevé sur l’Île de la Baleine qui devient Hunter.' },
    { id: 126635, name: 'Power', image: 'https://s4.anilist.co/file/anilistcdn/character/large/b126635-2342.png', gender: 'Female', favourites: 57000, role: 'MAIN', animeTitle: 'Chainsaw Man', animeYear: 2022, genres: ['Action', 'Comedy'], listStatus: 'COMPLETED', userScore: 8, seiyuu: 'Fairouz Ai', description: 'Homme-démon du Sang extravagante et amoureuse de son chat Miaou.' }
  ],

  async queryGraphQL(query, variables = {}) {
    const res = await fetch(this.ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ query, variables })
    });
    const json = await res.json();
    if (!res.ok || json.errors) {
      throw new Error(json.errors?.[0]?.message || `Erreur HTTP ${res.status}`);
    }
    return json.data;
  },

  async loadPopularPool(forceRefresh = false) {
    const cached = this.getCache('popular_pool_100');
    if (cached && !forceRefresh) {
      this.setPoolData(cached.characters, 'popular', cached.timestamp);
      return cached.characters;
    }

    const query = `
      query {
        p1: Page(page: 1, perPage: 50) {
          characters(sort: FAVOURITES_DESC) {
            id
            name { full }
            image { large }
            gender
            favourites
            description
            media(sort: POPULARITY_DESC, perPage: 1) {
              edges {
                characterRole
                voiceActors(language: JAPANESE) { name { full } }
                node {
                  title { romaji english }
                  seasonYear
                  genres
                }
              }
            }
          }
        }
        p2: Page(page: 2, perPage: 50) {
          characters(sort: FAVOURITES_DESC) {
            id
            name { full }
            image { large }
            gender
            favourites
            description
            media(sort: POPULARITY_DESC, perPage: 1) {
              edges {
                characterRole
                voiceActors(language: JAPANESE) { name { full } }
                node {
                  title { romaji english }
                  seasonYear
                  genres
                }
              }
            }
          }
        }
      }
    `;

    try {
      const data = await this.queryGraphQL(query);
      const rawList = [...(data.p1?.characters || []), ...(data.p2?.characters || [])];
      const normalized = rawList
        .map(c => this.normalizeCharacter(c))
        .filter(c => c && c.image && !c.image.includes('default.jpg'));

      if (normalized.length >= 20) {
        this.setCache('popular_pool_100', normalized);
        this.setPoolData(normalized, 'popular', Date.now());
        return normalized;
      }
      throw new Error('Pool insuffisant');
    } catch (_) {
      this.setPoolData(this.FALLBACK_CHARACTERS, 'popular', Date.now());
      return this.FALLBACK_CHARACTERS;
    }
  },

  async importUserList(username) {
    const cleanName = (username || '').trim();
    if (!cleanName) throw new Error('Veuillez entrer un pseudo AniList.');

    const query = `
      query ($userName: String) {
        MediaListCollection(userName: $userName, type: ANIME, status_in: [COMPLETED, CURRENT, PLANNING]) {
          lists {
            status
            entries {
              score
              media {
                title { romaji english }
                seasonYear
                genres
                characters(sort: [ROLE, FAVOURITES_DESC], perPage: 6) {
                  edges {
                    role
                    voiceActors(language: JAPANESE) { name { full } }
                    node {
                      id
                      name { full }
                      image { large }
                      gender
                      favourites
                      description
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    const data = await this.queryGraphQL(query, { userName: cleanName });
    const lists = data?.MediaListCollection?.lists || [];
    const map = new Map();

    lists.forEach(list => {
      (list.entries || []).forEach(entry => {
        const media = entry.media;
        if (!media) return;
        const animeTitle = media.title?.english || media.title?.romaji || 'Anime Inconnu';
        (media.characters?.edges || []).forEach(edge => {
          const node = edge.node;
          if (!node || !node.image?.large || node.image.large.includes('default.jpg')) return;
          if (!map.has(node.id)) {
            map.set(node.id, {
              id: node.id,
              name: node.name?.full || 'Personnage',
              image: node.image.large,
              gender: node.gender || 'Unknown',
              favourites: node.favourites || 0,
              role: edge.role || 'SUPPORTING',
              animeTitle,
              animeYear: media.seasonYear || 2015,
              genres: media.genres || [],
              listStatus: list.status || 'COMPLETED',
              userScore: entry.score || 0,
              seiyuu: edge.voiceActors?.[0]?.name?.full || 'Seiyuu Japonais',
              description: this.cleanDescription(node.description, animeTitle)
            });
          }
        });
      });
    });

    const chars = Array.from(map.values()).sort((a, b) => b.favourites - a.favourites);
    if (chars.length < 16) {
      throw new Error(`Seulement ${chars.length} personnages trouvés (16 minimum requis).`);
    }

    Store.state.player.anilistUser = cleanName;
    Store.save();
    this.setPoolData(chars, 'anilist', Date.now());
    return chars;
  },

  normalizeCharacter(c) {
    const edge = c.media?.edges?.[0];
    const media = edge?.node;
    const animeTitle = media?.title?.english || media?.title?.romaji || 'Anime Célèbre';
    return {
      id: c.id,
      name: c.name?.full || 'Inconnu',
      image: c.image?.large || '',
      gender: c.gender || 'Unknown',
      favourites: c.favourites || 0,
      role: edge?.characterRole || 'MAIN',
      animeTitle,
      animeYear: media?.seasonYear || 2015,
      genres: media?.genres || ['Action'],
      listStatus: 'COMPLETED',
      userScore: 8,
      seiyuu: edge?.voiceActors?.[0]?.name?.full || 'Inconnu',
      description: this.cleanDescription(c.description, animeTitle)
    };
  },

  cleanDescription(raw, animeTitle) {
    if (!raw) return `Personnage marquant de l'univers ${animeTitle}.`;
    const stripped = raw
      .replace(/~!.*?!~/gs, '')
      .replace(/<[^>]*>/g, '')
      .replace(/__|\*\*|~~/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return stripped.length > 165 ? stripped.slice(0, 162) + '...' : (stripped || `Héros de ${animeTitle}.`);
  },

  setPoolData(characters, source, timestamp) {
    Store.state.pool.rawCharacters = characters;
    Store.state.pool.source = source;
    Store.state.pool.lastUpdated = timestamp;
    this.applyFilters();
  },

  applyFilters() {
    const { rawCharacters, filters } = Store.state.pool;
    let list = rawCharacters.filter(c => {
      if (filters.status !== 'ALL' && c.listStatus !== filters.status) return false;
      if (filters.role !== 'ALL' && c.role !== filters.role) return false;
      if (c.animeYear && (c.animeYear < filters.yearMin || c.animeYear > filters.yearMax)) return false;
      if (c.favourites < filters.minFavourites) return false;
      return true;
    });

    if (list.length < 16) list = [...rawCharacters];

    const uniqueAnimes = new Set(list.map(c => c.animeTitle));
    Store.state.pool.filteredCharacters = list;
    Store.state.pool.animeCount = uniqueAnimes.size;
  },

  getCache(key) {
    try {
      const raw = localStorage.getItem(`${this.CACHE_KEY}_${key}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.timestamp > 1000 * 60 * 60 * 12) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  },

  setCache(key, characters) {
    try {
      localStorage.setItem(`${this.CACHE_KEY}_${key}`, JSON.stringify({
        timestamp: Date.now(),
        characters
      }));
    } catch (_) {}
  }
};
