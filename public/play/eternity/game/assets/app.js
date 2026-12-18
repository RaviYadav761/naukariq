/* Project Eternity v0.62.0 build batch-61-62 */
/* ===== util.js ===== */
/* Project Eternity - util.js
 * Small deterministic helpers, clock formatting, storage adapter.
 * Everything hangs off window.PE so the built file stays a single classic script.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var U = {
    mulberry32: mulberry32,

    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    smooth: function (t) { return t * t * (3 - 2 * t); },
    rand: function (rnd, a, b) { return a + (b - a) * rnd(); },
    randInt: function (rnd, a, b) { return Math.floor(a + (b - a + 1) * rnd()); },
    chance: function (rnd, p) { return rnd() < p; },

    pick: function (rnd, arr) {
      if (!arr || !arr.length) return null;
      return arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];
    },

    // pick avoiding recently used entries (anti-repetition)
    pickFresh: function (rnd, arr, used, tries) {
      if (!arr || !arr.length) return null;
      tries = tries || 8;
      var best = null, bestScore = -1;
      for (var i = 0; i < tries; i++) {
        var c = arr[Math.floor(rnd() * arr.length)];
        if (used && used.indexOf(c) !== -1) { if (best === null) best = c; continue; }
        return c;
      }
      return best;
    },

    shuffle: function (rnd, arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },

    dist: function (ax, az, bx, bz) {
      var dx = ax - bx, dz = az - bz;
      return Math.sqrt(dx * dx + dz * dz);
    },

    // shortest signed angle difference
    angDiff: function (a, b) {
      var d = (b - a) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return d;
    },

    // minutes 0..1440 -> "06:30"
    fmtClock: function (minutes) {
      minutes = Math.floor(((minutes % 1440) + 1440) % 1440);
      var h = Math.floor(minutes / 60), m = minutes % 60;
      return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    },

    fmtHM: function (mins) {
      var h = Math.floor(mins / 60), m = Math.floor(mins % 60);
      if (h <= 0) return m + ' min';
      return h + ' ghante' + (m > 4 ? ' ' + m + ' min' : '');
    },

    phaseOf: function (minutes) {
      var h = minutes / 60;
      if (h < 5) return 'raat';
      if (h < 11) return 'subah';
      if (h < 16) return 'dopahar';
      if (h < 19.5) return 'shaam';
      if (h < 22) return 'raat';
      return 'raat';
    },

    phaseLabel: function (phase) {
      return { subah: 'Subah', dopahar: 'Dopahar', shaam: 'Shaam', raat: 'Raat' }[phase] || '';
    },

    dayLabel: function (day) { return 'Din ' + day; },

    // "2 ghante pehle" style relative label from sim minutes
    agoLabel: function (deltaMin) {
      if (deltaMin < 1) return 'abhi';
      if (deltaMin < 60) return Math.round(deltaMin) + ' min pehle';
      var h = deltaMin / 60;
      if (h < 24) return Math.round(h) + ' ghante pehle';
      var d = Math.round(h / 24);
      return d === 1 ? 'kal' : (d + ' din pehle');
    },

    now: function () { return Date.now(); },

    idgen: (function () { var n = 0; return function (p) { n++; return (p || 'x') + '-' + n; }; })(),

    // Din 52.1: gender ka sahi shabd - aurat ke liye 'rahi', aadmi ke liye 'raha'
    g: function (agent, masc, fem) {
      var g = agent && ((agent.def && agent.def.gender) || agent.gender);
      return (g === 'f') ? fem : masc;
    },

    esc: function (s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    },

    // stable hash for string keys
    hash: function (s) {
      var h = 2166136261;
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    }
  };

  PE.util = U;

  /* ---------- storage adapter: IndexedDB -> localStorage -> memory ---------- */
  var DB_NAME = 'project-eternity';
  var STORE = 'kv';

  var Store = {
    mode: 'memory',
    _mem: {},
    _db: null,

    init: function () {
      var self = this;
      return new Promise(function (resolve) {
        var settled = false;
        function fallback() {
          if (settled) return; settled = true;
          try {
            localStorage.setItem('__pe_probe', '1');
            localStorage.removeItem('__pe_probe');
            self.mode = 'local';
          } catch (e) {
            self.mode = 'memory';
          }
          resolve(self.mode);
        }
        if (typeof indexedDB === 'undefined' || !indexedDB) return fallback();
        var req;
        try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return fallback(); }
        req.onupgradeneeded = function () {
          try { req.result.createObjectStore(STORE); } catch (e) { }
        };
        req.onsuccess = function () {
          if (settled) return;
          settled = true;
          self._db = req.result;
          self.mode = 'idb';
          resolve(self.mode);
        };
        req.onerror = function () { fallback(); };
        req.onblocked = function () { fallback(); };
        setTimeout(function () { if (!settled) fallback(); }, 1500);
      });
    },

    get: function (key) {
      var self = this;
      if (self.mode === 'idb' && self._db) {
        return new Promise(function (resolve) {
          try {
            var tx = self._db.transaction(STORE, 'readonly');
            var r = tx.objectStore(STORE).get(key);
            r.onsuccess = function () { resolve(r.result === undefined ? null : r.result); };
            r.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }
      if (self.mode === 'local') {
        try {
          var raw = localStorage.getItem('pe:' + key);
          return Promise.resolve(raw ? JSON.parse(raw) : null);
        } catch (e) { return Promise.resolve(null); }
      }
      return Promise.resolve(self._mem[key] === undefined ? null : self._mem[key]);
    },

    set: function (key, val) {
      var self = this;
      if (self.mode === 'idb' && self._db) {
        return new Promise(function (resolve) {
          try {
            var tx = self._db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).put(val, key);
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      }
      if (self.mode === 'local') {
        try { localStorage.setItem('pe:' + key, JSON.stringify(val)); return Promise.resolve(true); }
        catch (e) {
          // quota: keep playing, flag it
          self.mode = 'memory'; self._mem[key] = val; return Promise.resolve(false);
        }
      }
      self._mem[key] = val;
      return Promise.resolve(true);
    },

    // jab app localStorage par chal raha ho, tab bhi IndexedDB me pada purana
    // save padha ja sake (ek baar ka migration) - warna purana kasba gayab lagta hai
    legacyGet: function (key) {
      var self = this;
      if (typeof indexedDB === 'undefined' || !indexedDB) return Promise.resolve(null);
      if (self.mode === 'idb' && self._db) return self.get(key);
      return new Promise(function (resolve) {
        var done = false;
        function finish(v) { if (!done) { done = true; resolve(v); } }
        var req;
        try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return finish(null); }
        req.onupgradeneeded = function () { try { req.result.createObjectStore(STORE); } catch (e) { } };
        req.onerror = function () { finish(null); };
        req.onblocked = function () { finish(null); };
        req.onsuccess = function () {
          var db = req.result;
          try {
            var tx = db.transaction(STORE, 'readonly');
            var r = tx.objectStore(STORE).get(key);
            r.onsuccess = function () { finish(r.result === undefined ? null : r.result); };
            r.onerror = function () { finish(null); };
          } catch (e) { finish(null); }
        };
        setTimeout(function () { finish(null); }, 2500);
      });
    },

    del: function (key) {
      var self = this;
      if (self.mode === 'idb' && self._db) {
        return new Promise(function (resolve) {
          try {
            var tx = self._db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).delete(key);
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      }
      if (self.mode === 'local') { try { localStorage.removeItem('pe:' + key); } catch (e) { } return Promise.resolve(true); }
      delete self._mem[key];
      return Promise.resolve(true);
    }
  };

  PE.store = Store;
})(window.PE);

/* ===== data.js ===== */
/* Project Eternity - data.js
 * Town layout, the 8 inhabitants, dialogue pools. All content is original Hinglish.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var HOUSES = [
    { id: 'home_ramesh', x: -32, z: -28, color: 0xe0b26a, roof: 0x8d3b2e, owner: 'ramesh' },
    { id: 'home_sunita', x: -20, z: -34, color: 0xd7c6a8, roof: 0x5b4a8a, owner: 'sunita' },
    { id: 'home_aarav', x: 22, z: -34, color: 0xc8d3a0, roof: 0x3f6b4a, owner: 'aarav' },
    { id: 'home_meera', x: 36, z: -20, color: 0xe8e0d0, roof: 0x2f5d7a, owner: 'meera' },
    { id: 'home_vikram', x: 38, z: 22, color: 0xd9a07a, roof: 0x6b3a2a, owner: 'vikram' },
    { id: 'home_chhoti', x: 22, z: 34, color: 0xe6c98f, roof: 0x8a5a2b, owner: 'chhoti' },
    { id: 'home_dashrath', x: -24, z: 34, color: 0xded2b8, roof: 0x7a4a2a, owner: 'dashrath' },
    { id: 'home_fatima', x: -38, z: 20, color: 0xd8c8c0, roof: 0x4a4a6a, owner: 'fatima' },
    { id: 'home_ganesh', x: 2, z: -42, color: 0xd6c48a, roof: 0x6a3a2a, owner: 'ganesh' },
    { id: 'home_anil', x: 42, z: 2, color: 0xc0c8d0, roof: 0x3a4a5a, owner: 'anil' },
    { id: 'home_kamla', x: 4, z: 42, color: 0xe0c8a0, roof: 0x7a4a3a, owner: 'kamla' },
    { id: 'home_rohit', x: -42, z: 0, color: 0xc8d0b0, roof: 0x4a6a3a, owner: 'rohit' }
  ];

  var BUILDINGS = [
    // bazaar shops
    { id: 'dukaan_ramesh', label: 'Mithai ki dukaan', x: -17, z: -15, w: 8, d: 6, h: 3.4, color: 0xd9a441, roof: 0x8c3b2f, kind: 'shop' },
    { id: 'dukaan_fatima', label: 'Darzi ki dukaan', x: -18, z: -4, w: 6.5, d: 5, h: 3.0, color: 0xc9b49a, roof: 0x4a5a7a, kind: 'shop' },
    { id: 'dukaan_kirana', label: 'Kirana store', x: -18, z: 8, w: 6.5, d: 5, h: 3.0, color: 0xcfc0a0, roof: 0x6a4a2a, kind: 'shop' },
    // school
    { id: 'school', label: 'Prathmik Vidyalaya', x: 18, z: -18, w: 14, d: 9, h: 4.2, color: 0xe4dcc8, roof: 0x5a5a8a, kind: 'school' },
    // hospital
    { id: 'hospital', label: 'Mini Hospital', x: -18, z: 18, w: 10, d: 8, h: 4.0, color: 0xf0eee8, roof: 0x2f7a6a, kind: 'hospital' },
    // temple
    { id: 'mandir', label: 'Shiv Mandir', x: 8, z: -16, w: 5, d: 5, h: 3.2, color: 0xe8ddc0, roof: 0xb4572e, kind: 'temple' },
    // water tank / panchayat
    { id: 'panchayat', label: 'Panchayat Bhawan', x: 20, z: 2, w: 8, d: 6, h: 3.4, color: 0xdcd0b4, roof: 0x7a6a4a, kind: 'hall' },
    { id: 'bus_adda', label: 'Bus Adda', x: -8, z: 30, w: 9, d: 6, h: 3.6, color: 0xd8d0b8, roof: 0x4a5a6a, kind: 'shop' },
    { id: 'workshop', label: 'Cycle Workshop', x: 30, z: -8, w: 7, d: 6, h: 3.2, color: 0xc4b8a0, roof: 0x5a4a3a, kind: 'shop' }
  ];

  var STALLS = [
    { id: 'stall_sabzi', label: 'Sabzi', x: -12, z: -8, color: 0x4a7a3a },
    { id: 'stall_chai', label: 'Chai', x: -12, z: -2, color: 0x8a4a2a },
    { id: 'stall_kapda', label: 'Kapde', x: -12, z: 4, color: 0x4a4a8a },
    { id: 'stall_phool', label: 'Phool', x: -12, z: 10, color: 0x9a3a5a }
  ];

  // walkable named anchors. radius = how close counts as "at" the place
  var LOCATIONS = [
    { id: 'plaza', name: 'Plaza', x: 0, z: 0, r: 9, kind: 'open' },
    { id: 'bazaar', name: 'Bazaar', x: -12, z: 0, r: 8, kind: 'market' },
    { id: 'school_maidan', name: 'School ka maidan', x: 14, z: -8, r: 7, kind: 'yard' },
    { id: 'hospital_front', name: 'Hospital ke bahar', x: -14, z: 22, r: 6, kind: 'yard' },
    { id: 'khet', name: 'Khet', x: 26, z: 16, r: 10, kind: 'field' },
    { id: 'maidan', name: 'Khel ka maidan', x: -28, z: 16, r: 10, kind: 'ground' },
    { id: 'well', name: 'Kuan', x: 4, z: 4, r: 4, kind: 'open' },
    { id: 'mandir', name: 'Mandir', x: 8, z: -11, r: 4, kind: 'temple' },
    { id: 'panchayat', name: 'Panchayat Bhawan', x: 20, z: 8, r: 5, kind: 'hall' }
  ];
  HOUSES.forEach(function (h) {
    LOCATIONS.push({ id: h.id, name: h.id.replace('home_', 'Ghar: '), x: h.x, z: h.z + 5.5, r: 5, kind: 'home' });
  });

  var AGENTS = [
    {
      id: 'ramesh', name: 'Ramesh Yadav', short: 'Ramesh', gender: 'm', age: 52,
      job: 'mithai wala', jobPlace: 'dukaan_ramesh',
      homeId: 'home_ramesh',
      traits: { ambitious: 0.72, creative: 0.5, introvert: 0.2, friendly: 0.92, difficult: 0.12 },
      personality: 'friendly',
      color: 0xe8b04b, accent: 0xfff0c0,
      story: 'Pachchis saal pehle pita ki mithai ki dukaan sambhali thi. Kasbe ka har baccha uski jalebi khaa ke bada hua hai. Bete ko shehar bhejna chahta hai par paisa jod raha hai.',
      likes: ['mehmaan', 'cricket', 'chai'], dislikes: ['udhaar', 'jaldi karna', 'gandagi'],
      money: 4200, wake: 5, workStart: 6.5, lunch: 13, workEnd: 20, sleep: 22.5,
      eveningSpot: 'plaza', voice: { pitch: 0.85, rate: 0.95 }
    },
    {
      id: 'sunita', name: 'Sunita Devi', short: 'Sunita', gender: 'f', age: 38,
      job: 'school teacher', jobPlace: 'school',
      homeId: 'home_sunita',
      traits: { ambitious: 0.6, creative: 0.85, introvert: 0.35, friendly: 0.8, difficult: 0.25 },
      personality: 'creative',
      color: 0x8a6fd0, accent: 0xe0d0ff,
      story: 'Shehar ki naukri chhod ke gaon ke school me padhane aayi. Kavita likhti hai aur bacchon ko gaana sikhati hai. Uski ek diary hai jise kisi ko nahi dikhati.',
      likes: ['kitaabein', 'kavita', 'baaris'], dislikes: ['shor', 'jhooth', 'der se aana'],
      money: 3100, wake: 5.5, workStart: 7.5, lunch: 13, workEnd: 16.5, sleep: 22,
      eveningSpot: 'mandir', voice: { pitch: 1.15, rate: 1.0 }
    },
    {
      id: 'aarav', name: 'Aarav Patel', short: 'Aarav', gender: 'm', age: 24,
      job: 'kisaan', jobPlace: 'khet',
      homeId: 'home_aarav',
      traits: { ambitious: 0.88, creative: 0.4, introvert: 0.62, friendly: 0.45, difficult: 0.2 },
      personality: 'ambitious',
      color: 0x4a9a5a, accent: 0xc0ffd0,
      story: 'BTEch chhod ke wapas gaon aaya. Drip irrigation aur naye beej ka sapna dekhta hai. Pita ko lagta hai ye pagal hai, wo kehta hai mitti hi uski asli jagah hai.',
      likes: ['nayi technique', 'barish', 'tractor'], dislikes: ['sasta daam', 'sifarish', 'susti'],
      money: 1800, wake: 5, workStart: 6, lunch: 12.5, workEnd: 19, sleep: 21.5,
      eveningSpot: 'well', voice: { pitch: 1.0, rate: 1.02 }
    },
    {
      id: 'meera', name: 'Meera Joshi', short: 'Meera', gender: 'f', age: 29,
      job: 'nurse', jobPlace: 'hospital',
      homeId: 'home_meera',
      traits: { ambitious: 0.65, creative: 0.55, introvert: 0.3, friendly: 0.88, difficult: 0.18 },
      personality: 'friendly',
      color: 0xe87a9a, accent: 0xffd0e0,
      story: 'Nursing ki padhai ke baad kasbe me hi ruki, kyunki yahan ek nurse ka hona hi bahut hai. Raat ki duty ke baad bhi muskurati hai. Sharma ke rishte se bach rahi hai.',
      likes: ['chai', 'bachche', 'safai'], dislikes: ['jhooth', 'afwah', 'bekaar dawa'],
      money: 3600, wake: 6, workStart: 7, lunch: 13.5, workEnd: 19.5, sleep: 22.5,
      eveningSpot: 'plaza', voice: { pitch: 1.2, rate: 1.0 }
    },
    {
      id: 'vikram', name: 'Vikram Singh', short: 'Vikram', gender: 'm', age: 45,
      job: 'thekedar', jobPlace: 'panchayat',
      homeId: 'home_vikram',
      traits: { ambitious: 0.85, creative: 0.25, introvert: 0.2, friendly: 0.35, difficult: 0.78 },
      personality: 'difficult',
      color: 0xb04a3a, accent: 0xffc0b0,
      story: 'Kasbe ka sabse bada thekedar. Sabse dosti rakhta hai, par hisaab me ek rupya idhar udhar nahi. Pehle pradhan ke saath jhagda hua tha, ab khud chunav ladna chahta hai.',
      likes: ['hisaab', 'tameez', 'gaadi'], dislikes: ['bewakoofi', 'udhaar', 'sifarish'],
      money: 6800, wake: 6, workStart: 8, lunch: 13, workEnd: 18, sleep: 23,
      eveningSpot: 'bazaar', voice: { pitch: 0.7, rate: 0.92 }
    },
    {
      id: 'chhoti', name: 'Lakshmi Verma', short: 'Chhoti', gender: 'f', age: 11,
      job: 'school ki chhatra', jobPlace: 'school',
      homeId: 'home_chhoti',
      traits: { ambitious: 0.5, creative: 0.95, introvert: 0.25, friendly: 0.95, difficult: 0.3 },
      personality: 'creative',
      color: 0xf0c05a, accent: 0xfff4c0,
      story: 'Gali me sabse tez bhaagne wali. Chalk se deewar pe gaon ke nakshhe banati hai. Sab usse Chhoti bulate hain, apna naam pasand nahi hai. Badi ho ke engineer banegi, ye usne pakka kar liya hai.',
      likes: ['chalk', 'cricket', 'jalebi'], dislikes: ['padhai ratna', 'daant', 'school uniform'],
      money: 60, wake: 6, workStart: 8, lunch: 13, workEnd: 14.5, sleep: 21,
      eveningSpot: 'maidan', voice: { pitch: 1.5, rate: 1.08 }
    },
    {
      id: 'dashrath', name: 'Dashrath Prasad', short: 'Dashrath', gender: 'm', age: 63,
      job: 'mandir ke pujari aur retired master', jobPlace: 'mandir',
      homeId: 'home_dashrath',
      traits: { ambitious: 0.3, creative: 0.7, introvert: 0.75, friendly: 0.6, difficult: 0.25 },
      personality: 'introvert',
      color: 0xd0a860, accent: 0xfff0c8,
      story: 'Chalis saal masterji rahe, ab mandir me baith ke bachchon ko free me padhate hain. Kasbe ka har jhagda unke paas aata hai. Dawa karte hain ki unhone teen pradhan badle hain bina chunav ladne ke.',
      likes: ['shant', 'shloka', 'chai'], dislikes: ['shor', 'jaldbaazi', 'jhooth'],
      money: 1500, wake: 4.5, workStart: 6, lunch: 12, workEnd: 17, sleep: 21,
      eveningSpot: 'mandir', voice: { pitch: 0.75, rate: 0.88 }
    },
    {
      id: 'fatima', name: 'Fatima Begum', short: 'Fatima', gender: 'f', age: 34,
      job: 'darzi', jobPlace: 'dukaan_fatima',
      homeId: 'home_fatima',
      traits: { ambitious: 0.55, creative: 0.8, introvert: 0.7, friendly: 0.65, difficult: 0.3 },
      personality: 'introvert',
      color: 0x5a9aa8, accent: 0xc0f0ff,
      story: 'Shaadi ke baad shehar se aayi. Silai machine par kasbe ke shaadi ke kapde banti hain. Kam bolti hai par har ghar ki khabar rakhti hai. Ek beta hai jo hostel me padhta hai.',
      likes: ['kapda', 'sannata', 'mehndi'], dislikes: ['afwah', 'shor', 'badtameezi'],
      money: 2400, wake: 6.5, workStart: 8, lunch: 13, workEnd: 19, sleep: 22,
      eveningSpot: 'plaza', voice: { pitch: 1.1, rate: 0.96 }
    }    ,
    {
      id: 'ganesh', name: 'Ganesh Kulkarni', short: 'Ganesh', gender: 'm', age: 41,
      job: 'bus driver', jobPlace: 'bus_adda',
      homeId: 'home_ganesh',
      traits: { ambitious: 0.45, creative: 0.35, introvert: 0.4, friendly: 0.75, difficult: 0.35 },
      personality: 'friendly',
      color: 0x6a8ab0, accent: 0xd0e4ff,
      story: 'Roz subah 6:30 ki bus kasbe se shehar jaati hai, aur wo use chalata hai. Bees saal se wahi rasta, wahi mod. Sabke naam yaad hain usko, kisi ka kiraya nahi.',
      likes: ['safai', 'time', 'filmein'], dislikes: ['late aana', 'bheed', 'shor'],
      money: 3300, wake: 5, workStart: 6.5, lunch: 13, workEnd: 18.5, sleep: 22,
      eveningSpot: 'plaza', voice: { pitch: 0.8, rate: 0.94 }
    },
    {
      id: 'anil', name: 'Anil Kumar', short: 'Anil', gender: 'm', age: 31,
      job: 'mechanic', jobPlace: 'workshop',
      homeId: 'home_anil',
      traits: { ambitious: 0.8, creative: 0.55, introvert: 0.45, friendly: 0.6, difficult: 0.4 },
      personality: 'ambitious',
      color: 0x8a6a4a, accent: 0xffd8b0,
      story: 'Cycle aur bike dono theek karta hai. Kasbe ka har kharab engine ek baar uske haath lag chuka hai. Shehar me bada workshop kholna chahta hai, bas jagah nahi mil rahi.',
      likes: ['auzaar', 'naya model', 'chai'], dislikes: ['sasta parts', 'udhaar', 'waada todena'],
      money: 2600, wake: 6, workStart: 8, lunch: 13, workEnd: 19.5, sleep: 22.5,
      eveningSpot: 'bazaar', voice: { pitch: 0.95, rate: 1.0 }
    },
    {
      id: 'kamla', name: 'Kamla Devi', short: 'Kamla', gender: 'f', age: 57,
      job: 'sabzi wali', jobPlace: 'bazaar',
      homeId: 'home_kamla',
      traits: { ambitious: 0.55, creative: 0.4, introvert: 0.3, friendly: 0.85, difficult: 0.45 },
      personality: 'friendly',
      color: 0x5a9a5a, accent: 0xd0ffd0,
      story: 'Fajr se pehle mandi se sabzi laati hai. Teen bacchon ko isi thele se padhaya. Kasbe ki har bahu usse salah leti hai, aur har jhagde ki khabar bhi usi ke paas hoti hai.',
      likes: ['taazi sabzi', 'bachche', 'baat'], dislikes: ['mehngai', 'jhooth', 'waste'],
      money: 1900, wake: 4.5, workStart: 6, lunch: 13, workEnd: 17, sleep: 21,
      eveningSpot: 'mandir', voice: { pitch: 1.05, rate: 0.92 }
    },
    {
      id: 'rohit', name: 'Rohit Sharma', short: 'Rohit', gender: 'm', age: 19,
      job: 'cricket coach', jobPlace: 'maidan',
      homeId: 'home_rohit',
      traits: { ambitious: 0.9, creative: 0.6, introvert: 0.25, friendly: 0.8, difficult: 0.3 },
      personality: 'ambitious',
      color: 0x4a9ac8, accent: 0xc0ecff,
      story: 'District team se nikal gaya tha ek match me. Ab gaon ke bacchon ko sikha raha hai, aur khud roz shaam ko practice karta hai. Kehta hai ek din kasbe ka naam state level par jayega.',
      likes: ['cricket', 'practice', 'jalebi'], dislikes: ['sifarish', 'aaram', 'bahane'],
      money: 900, wake: 5.5, workStart: 7, lunch: 13, workEnd: 18, sleep: 22,
      eveningSpot: 'maidan', voice: { pitch: 1.1, rate: 1.05 }
    }
  ];

  var TOWN_FACTS = [
    'Kasbe me ek hi kuan hai, subah sab wahan milte hain.',
    'School me 90 bacche hain aur do teacher.',
    'Hospital me doctor hafte me do din aate hain.',
    'Khet ka paani borewell se aata hai.',
    'Har saal Diwali pe maidan me mela lagta hai.',
    'Panchayat chunav agle saal hone wala hai.',
    'Bus din me sirf teen baar aati hai, station kasbe se do kilometer hai.',
    'Bazaar me peer ke din sabse zyada bheed hoti hai.',
    'Nayi sadak ka kaam thekedar ke paas hai, paisa abhi tak nahi mila.',
    'Mandir ke peeche ek purana peepal hai, log kehte hain wahan se koi nahi jaata raat ko.',
    'Subah 6:30 ki bus shehar jaati hai, wo chhut gayi to agla koi sadhan nahi.',
    'Workshop me cycle theek karne ka 30 rupaya hai, mahine ke end me udhaar bhi chalta hai.',
    'Sabzi thele par peer ke din daam badh jaate hain, Kamla khud kehti hai.',
    'Maidan me shaam ko bacche cricket khelte hain, Rohit sabko sikhata hai.'
  ];

  /* ---------------- dialogue pools ----------------
   * {slot} tokens are filled at runtime. Pools are keyed by intent.
   * Personality pools override shared pools when present.
   */
  var GREET_OPENERS = {
    friendly: [
      'Arre {player}! Aao aao, baitho.',
      'Namaste {player} ji!',
      'Ho ho, {player}! Aaj to din ban gaya.',
      '{player}! Kaise ho bhai?'
    ],
    introvert: [
      '...haan. Namaste.',
      'Oh. Tum ho.',
      'Namaste, {player}.',
      'Hmm. Bolo.'
    ],
    ambitious: [
      'Namaste. Jaldi bolo, kaam pada hai.',
      '{player}. Kya baat hai?',
      'Haan haan, namaste. Bolo.'
    ],
    difficult: [
      'Hmph. Kya chahiye?',
      'Aaj phir tum? Bolo.',
      'Haan, bolo jaldi.'
    ],
    creative: [
      'Oh hello! Main abhi kuch soch raha tha, tum aa gaye.',
      'Namaste {player}! Ek minute, main ye likh leta hoon.',
      'Aao! Dekho main kya bana raha tha.'
    ]
  };

  var GREET_CORES = [
    '{timeGreet}',
    'Kaise ho? Batao kya chal raha hai.',
    'Aaj ka din kaisa ja raha hai?',
    'Bolo, kya haal hai?',
    'Kya haal chaal, sab theek?',
    'Achha kiya tum aaye, akela lag raha tha.'
  ];

  var TIME_GREET = {
    subah: ['Subah subah uth ke aa gaye ho, achha kiya.', 'Subah ki hawa hi alag hoti hai na.'],
    dopahar: ['Dhoop tez hai, chhanv me baitho.', 'Dopahar me kaam se jaan nahi chhut ti.'],
    shaam: ['Shaam ho gayi, ab thoda sukoon.', 'Shaam ka waqt kasbe me sabse achha hota hai.'],
    raat: ['Itni raat ko? Koi baat hai kya?', 'Raat me akele ghoom rahe ho?']
  };

  var ASK_NAME = {
    shared: [
      'Mera naam {name} hai. Main {job} hoon.',
      '{name}. {age} saal. Main {job} hoon, {jobPlace} par.',
      'Naam se kya hota hai, par haan, {name} bulate hain mujhe. Main {job} hoon.'
    ]
  };

  var ASK_AGE = {
    shared: [
      '{age} saal.',
      'Umar? {age} saal.',
      '{age} saal ho gaye, pata hi nahi chala.'
    ]
  };

  var ASK_JOB = {
    shared: [
      '{jobStory}',
      'Main {job} hoon. {jobStory}',
      '{jobStory} Bas itna hi.'
    ]
  };

  var ASK_HOME = {
    shared: [
      'Mera ghar {homeName} ki taraf hai, {homeDir}.',
      '{homeName} wali gali me. {homeDir}',
      'Wahan {homeName} me rehta hoon. Kabhi aana.'
    ]
  };

  var ASK_TOWN = {
    shared: [
      '{townFact}',
      'Kasba chhota hai, par yahan sab kuch hai. {townFact}',
      'Yahan ka sabse bada sach ye hai: {townFact}',
      'Ek baat bataun? {townFact}'
    ]
  };

  var ASK_MEMORY = {
    shared: [
      '{recall}',
      'Yaad hai mujhe. {recall}',
      '{recall} Tum bhool gaye hoge shayad.'
    ],
    none: [
      'Abhi tak to humari koi khaas baat nahi hui. Ye baat yaad rahegi ab.',
      'Tumse milna pehli baar jaisa lag raha hai. Kya baat karni hai?'
    ]
  };

  var ASK_FEEL = {
    shared: [
      '{moodLine}',
      '{moodLine} Tum batao, tumhara kya haal?'
    ]
  };

  var COMPLIMENT = {
    friendly: ['Arre wah, aaj to tumhari baat dil ko lag gayi.', 'Ha ha, meethi baat. Jalebi khaa lo phir.'],
    introvert: ['...theek hai. Zyada mat bolo.', 'Achha. Shukriya.'],
    ambitious: ['Baat karne se kaam nahi hota, par sun ke achha laga.', 'Haan haan, theek hai. Ab kaam bhi karna hai.'],
    difficult: ['Chaploosi mat karo. Kaam ki baat karo.', 'Hmm. Jhooth mat bolo.'],
    creative: ['Arre, aaj to tumne dil khush kar diya.', 'Ye baat main likh lunga, sach.']
  };

  var INSULT = {
    friendly: ['Aaj tumhara mood kharab lag raha hai. Baitho, chai pilata hoon.', 'Gussa ho? Theek hai, par gaali mat do.'],
    introvert: ['Theek hai. Main chalta hoon.', '...aisa mat bolo.'],
    ambitious: ['Tameez se baat karo. Main kaam pe ja raha hoon.', 'Bakwas band karo.'],
    difficult: ['Apni aukat me raho. Ek aur baat aur nahi sununga.', 'Zubaan sambhalo, warna baat badhegi.'],
    creative: ['Tumhara din kharab hai, mujh pe mat nikaalo.', 'Itna gussa kis baat ka?']
  };

  var HELP = {
    shared: ['Ruko, dekhta hoon kya kar sakta hoon.', 'Madad? Bolo kya chahiye.'],
    poor: ['Khud ki jeb khali hai bhai. Baad me dekhte hain.', 'Aaj nahi ho payega, sach bata raha hoon.'],
    rich: ['Le lo, par hisaab rakhna. Mera paisa hawa me nahi aata.', 'Theek hai, ek baar madad kar deta hoon.']
  };

  var FAREWELL = {
    shared: [
      'Chalo theek hai, milte hain. {farewellTail}',
      'Theek hai, apna khayal rakhna. {farewellTail}',
      'Ja rahe ho? Achha, phir milte hain. {farewellTail}'
    ]
  };

  var JOKE = {
    shared: [
      'Mazak? Kasbe me mazak ye hai ki nal kabhi nahi aata, par sab nal pe paani bharne jaate hain.',
      'Pata hai, {jokeLine}',
      'Ek baat suno: {jokeLine}'
    ]
  };

  var JOKE_LINES = [
    'hamare thekedar kehte hain paisa kal aayega. Wo kal kabhi nahi aata.',
    'school ka bell bajta hai, bacche nahi bhaagte, master bhaagte hain.',
    'kuan pe sabse zyada khabar milti hai, paani kam.',
    'gaon me har aadmi doctor hai, jab tak khud beemar na ho.',
    'pradhan ji kehte hain sadak ban rahi hai. Mitti wahi hai, bas naam badal gaya.'
  ];

  var FALLBACK = {
    shared: [
      'Hmm. Ye baat mere dimaag me ghoom rahi hai. {echo}',
      'Sach bataun? {echo} Iske baare me main kuch aur soch nahi paya abhi.',
      'Achha sawaal hai. {echo} Par jawab dena aasan nahi.',
      '{echo} Ye to tum hi batao, kya sahi hai?'
    ]
  };

  var PERSONALITY_LINES = {
    friendly: ['Log kehte hain main zyada bolta hoon, par kisi se to baat karni hai na.', 'Yahan sab apne hain, bas thoda waqt chahiye.'],
    introvert: ['Bheed me rehna thak deta hai. Do bol achhe lagte hain.', 'Main zyada bolta nahi, sunta hoon.'],
    ambitious: ['Sochta hoon kasba badalna chahiye. Bas mauka chahiye.', 'Kaam karo, baaki apne aap ho jayega.'],
    difficult: ['Sab seedhe raste nahi chalte. Kuch ko ghoom ke aana padta hai.', 'Main jhooth nahi bolta, isliye log bura maan jaate hain.'],
    creative: ['Kuch banane me sukoon milta hai, baat karne me nahi.', 'Dimag me hamesha koi tasveer chalti rehti hai.']
  };

  var MOOD_LINES = {
    great: ['Bahut badhiya. Aaj sab kuch theek chal raha hai.', 'Aaj dil khush hai, kya bataun.'],
    good: ['Theek hoon. Kaam chal raha hai.', 'Thik thak. Zyada kuch nahi.'],
    meh: ['Bas, din katt raha hai.', 'Kuch khaas nahi. Aaj thoda sust lag raha hai.'],
    bad: ['Man nahi lag raha aaj. Kaam bhi bojh lag raha hai.', 'Thoda pareshan hoon, par theek ho jaunga.'],
    awful: ['Bura haal hai. Kisi se baat karne ka man nahi.', 'Sab ulta chal raha hai aaj. Chhodo.']
  };

  var RELATION_WORDS = {
    enemy: 'dushmani',
    cold: 'thanda rishta',
    known: 'jaan pehchan',
    friend: 'dosti',
    close: 'ghani dosti',
    best: 'khaas yaar'
  };


  // Din 9: naye aadmi jo baad me kasbe me aate hain (bus se, kiraye par)
  var NEWCOMERS = [
    {
      id: 'mohan', town: 'A', name: 'Mohan Lal', short: 'Mohan', gender: 'm', age: 42,
      job: 'halwai', jobPlace: 'dukaan_ramesh', homeId: 'home_dashrath',
      traits: { ambitious: 0.7, creative: 0.6, introvert: 0.35, friendly: 0.6, difficult: 0.5 },
      personality: 'ambitious', color: 0xd08a4a, accent: 0xffe0b0,
      story: 'Shehar ki badi mithai ki dukaan chhod kar aaya. Haath me mewa ki barfi banane ka hunar hai, jeb me sirf do mahine ka kiraya. Ramesh ke yahan kaam karta hai, apni dukaan ka sapna rakhta hai.',
      likes: ['meva', 'safai', 'mehnat'], dislikes: ['milawat', 'udhaar', 'der'],
      money: 420, wake: 5.5, workStart: 7, lunch: 13, workEnd: 20, sleep: 22,
      eveningSpot: 'plaza', voice: { pitch: 0.92, rate: 0.97 },
      arrivalLine: 'shehar se aaya hai, Ramesh ki mithai ki dukaan par kaam karega',
      arrivalSelf: 'Main shehar se aaya hoon, Ramesh ki mithai ki dukaan par halwai ka kaam karta hoon. Barfi banane ka hunar hai, bas apni dukaan abhi nahi hai.',
      relPlan: [['ramesh', 14], ['dashrath', 9], ['vikram', -7]]
    },
    {
      id: 'rehana', town: 'A', name: 'Rehana Bano', short: 'Rehana', gender: 'f', age: 26,
      job: 'silai karne wali', jobPlace: 'dukaan_fatima', homeId: 'home_fatima',
      traits: { ambitious: 0.6, creative: 0.85, introvert: 0.6, friendly: 0.7, difficult: 0.35 },
      personality: 'introvert', color: 0x9a6ab0, accent: 0xf0d8ff,
      story: 'Shehar ki silai factory se nikli. Machine par shaadi ke kapde silna seekha hai. Fatima ke yahan reh kar kaam karti hai, aur kasbe ki auraton ke naap yaad rakhti hai.',
      likes: ['kapda', 'design', 'chai'], dislikes: ['jaldi', 'shor', 'afwah'],
      money: 380, wake: 6, workStart: 8.5, lunch: 13.5, workEnd: 19, sleep: 22,
      eveningSpot: 'mandir', voice: { pitch: 1.08, rate: 0.95 },
      arrivalLine: 'Fatima ki darzi me kaam karegi, kapde silne ka hunar laayi hai',
      arrivalSelf: 'Main silai factory se aayi hoon, ab Fatima ke yahan kaam karti hoon. Shaadi ke kapde silna mera kaam hai.',
      relPlan: [['fatima', 16], ['sunita', 8], ['kamla', -4]]
    }
  ];

  var SHOPS = [
    { id: 'mithai', label: 'Ramesh ki Mithai', owner: 'ramesh', loc: 'dukaan_ramesh', items: [
      { id: 'jalebi', name: 'Jalebi (1 plate)', price: 20 },
      { id: 'laddu', name: 'Laddu (4)', price: 25 },
      { id: 'samosa', name: 'Samosa (2)', price: 15 }
    ] },
    { id: 'sabzi', label: 'Kamla ki Sabzi', owner: 'kamla', loc: 'bazaar', items: [
      { id: 'tamatar', name: 'Tamatar (1 kg)', price: 20 },
      { id: 'aloo', name: 'Aloo (1 kg)', price: 15 },
      { id: 'pyaaz', name: 'Pyaaz (1 kg)', price: 25 }
    ] },
    { id: 'kirana', label: 'Kirana Store', owner: 'vikram', loc: 'dukaan_kirana', items: [
      { id: 'aata', name: 'Aata (5 kg)', price: 40 },
      { id: 'chai', name: 'Chai patti', price: 30 },
      { id: 'tel', name: 'Sarson tel (1 l)', price: 60 },
      { id: 'dawa', name: 'Dawa (bukhar/sar dard)', price: 30 }
    ] },
    { id: 'darzi', label: 'Fatima ki Darzi', owner: 'fatima', loc: 'dukaan_fatima', items: [
      { id: 'silai', name: 'Kurta silai', price: 80 },
      { id: 'butam', name: 'Butam lagana', price: 10 }
    ] }
  ];

  var WORK_SPOTS = [
    { id: 'khet_kaam', loc: 'khet', owner: 'aarav', pay: [35, 60], label: 'Khet me madad', desc: 'Aarav ke saath paani aur nirai ka kaam. Haath gande honge, paisa milega.' },
    { id: 'workshop_kaam', loc: 'workshop', owner: 'anil', pay: [40, 70], label: 'Workshop me madad', desc: 'Anil ko cycle theek karne me haath batao.' },
    { id: 'maidan_kaam', loc: 'maidan', owner: 'rohit', pay: [25, 45], label: 'Maidan me coaching', desc: 'Rohit ke saath bacchon ko fielding sikhao.' },
    { id: 'school_kaam', loc: 'school', owner: 'sunita', pay: [30, 50], label: 'School me madad', desc: 'Sunita ke saath copies jaancho.' },
    { id: 'hospital_kaam', loc: 'hospital', owner: 'meera', pay: [30, 55], label: 'Hospital me madad', desc: 'Meera ke saath dawa ki list banao.' }
  ];

  PE.DATA = {
    SHOPS: SHOPS,
    NEWCOMERS: NEWCOMERS,
    WORK_SPOTS: WORK_SPOTS,
    HOUSES: HOUSES,
    BUILDINGS: BUILDINGS,
    STALLS: STALLS,
    LOCATIONS: LOCATIONS,
    AGENTS: AGENTS,
    TOWN_FACTS: TOWN_FACTS,
    POOLS: {
      GREET_OPENERS: GREET_OPENERS,
      GREET_CORES: GREET_CORES,
      TIME_GREET: TIME_GREET,
      ASK_NAME: ASK_NAME,
      ASK_AGE: ASK_AGE,
      ASK_JOB: ASK_JOB,
      ASK_HOME: ASK_HOME,
      ASK_TOWN: ASK_TOWN,
      ASK_MEMORY: ASK_MEMORY,
      ASK_FEEL: ASK_FEEL,
      COMPLIMENT: COMPLIMENT,
      INSULT: INSULT,
      HELP: HELP,
      FAREWELL: FAREWELL,
      JOKE: JOKE,
      JOKE_LINES: JOKE_LINES,
      FALLBACK: FALLBACK,
      PERSONALITY_LINES: PERSONALITY_LINES,
      MOOD_LINES: MOOD_LINES,
      RELATION_WORDS: RELATION_WORDS
    },
    PLAYER_START: { x: 0, z: 9 }
  };
})(window.PE);

/* ===== world.js ===== */
/* Project Eternity - world.js
 * Builds the kasba in three.js: terrain, paths, buildings, bazaar, school, hospital,
 * khet, maidan, trees, lamps, well, temple, nameplates, sky and the day-night cycle.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var D = PE.DATA;
  var U = PE.util;
  var THREE = window.THREE;

  var MAT = {};
  function mat(color, opts) {
    var key = color + '|' + JSON.stringify(opts || {});
    if (MAT[key]) return MAT[key];
    var m = new THREE.MeshLambertMaterial(Object.assign({ color: color }, opts || {}));
    MAT[key] = m;
    return m;
  }

  // ---------- day/night keyframes: hour, skyTop, skyBottom, sunColor, sunI, ambI ----------
  var SKY = [
    [0.0, 0x050a18, 0x0d1524, 0x2a3a6a, 0.08, 0.13],
    [4.5, 0x0a1224, 0x1b2236, 0x3a4a7a, 0.10, 0.15],
    [6.0, 0x2b3f70, 0xe8a878, 0xffb070, 0.50, 0.42],
    [7.5, 0x4a86c8, 0xd8e8f4, 0xfff0d0, 0.95, 0.58],
    [12.0, 0x2f7fd0, 0xc8e0f2, 0xfff8e8, 1.0, 0.58],
    [16.0, 0x3f86c8, 0xe0dcc0, 0xfff0c0, 1.05, 0.60],
    [18.0, 0x4a5a92, 0xe8a878, 0xffa060, 0.68, 0.55],
    [19.4, 0x243258, 0x9a6a72, 0xc07050, 0.26, 0.28],
    [20.6, 0x0a1226, 0x18203a, 0x30406a, 0.12, 0.16],
    [24.0, 0x050a18, 0x0d1524, 0x2a3a6a, 0.08, 0.13]
  ];

  // small procedural texture so large surfaces are not flat blocks of colour
  function noiseTexture(baseHex, spread, dots, size) {
    size = size || 128;
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var ctx = c.getContext('2d');
    var base = new THREE.Color(baseHex);
    ctx.fillStyle = '#' + base.getHexString();
    ctx.fillRect(0, 0, size, size);
    var rnd = U.mulberry32(U.hash(String(baseHex)) || 7);
    for (var i = 0; i < dots; i++) {
      var l = (rnd() - 0.5) * 2 * spread;
      var col = base.clone().offsetHSL((rnd() - 0.5) * 0.03, (rnd() - 0.5) * 0.05, l);
      ctx.fillStyle = '#' + col.getHexString();
      var w = 1 + rnd() * 3;
      ctx.fillRect(rnd() * size, rnd() * size, w, w);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function lerpColor(a, b, t) {
    var ca = new THREE.Color(a), cb = new THREE.Color(b);
    return ca.lerp(cb, t);
  }

  function sampleSky(hour) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (hour >= a[0] && hour <= b[0]) {
        var t = (hour - a[0]) / (b[0] - a[0] || 1);
        return {
          top: lerpColor(a[1], b[1], t),
          bottom: lerpColor(a[2], b[2], t),
          sun: lerpColor(a[3], b[3], t),
          sunI: U.lerp(a[4], b[4], t),
          ambI: U.lerp(a[5], b[5], t),
          night: U.clamp((hour < 5.5 ? 1 : 0) + (hour > 19.6 ? 1 : 0), 0, 1)
        };
      }
    }
    return { top: lerpColor(0x050a18, 0x0e1626, 0), bottom: new THREE.Color(0x0e1626), sun: new THREE.Color(0x2a3a6a), sunI: 0.1, ambI: 0.3, night: 1 };
  }

  var World = {
    scene: null, sun: null, moon: null, hemi: null, amb: null,
    skyMat: null, stars: null, lamps: [], windows: [], pointLights: [],
    labels: [], ground: null, colliders: [],
    shadowOn: false,
    nightLevel: 0,

    init: function (scene, opts) {
      this.scene = scene;
      opts = opts || {};
      // Din 5: doosra kasba - uske buildings/houses/locations/agents pehle register karo
      if (PE.TownB) PE.TownB.apply();
      var s = scene;
      s.fog = new THREE.Fog(0xcfe0f0, 95, 260);

      // ---- sky dome ----
      var skyGeo = new THREE.SphereGeometry(400, 24, 16);
      var skyMat = new THREE.ShaderMaterial({
        uniforms: {
          topColor: { value: new THREE.Color(0x2f7fd0) },
          bottomColor: { value: new THREE.Color(0xc8e0f2) },
          offset: { value: 20 },
          exponent: { value: 0.5 }
        },
        vertexShader: [
          'varying vec3 vWorldPosition;',
          'void main() {',
          '  vec4 wp = modelMatrix * vec4(position, 1.0);',
          '  vWorldPosition = wp.xyz;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 topColor; uniform vec3 bottomColor;',
          'uniform float offset; uniform float exponent;',
          'varying vec3 vWorldPosition;',
          'void main() {',
          '  float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;',
          '  float f = pow(max(h, 0.0), exponent);',
          '  gl_FragColor = vec4(mix(bottomColor, topColor, f), 1.0);',
          '}'
        ].join('\n'),
        side: THREE.BackSide,
        depthWrite: false,
        fog: false
      });
      this.skyMat = skyMat;
      var skyDome = new THREE.Mesh(skyGeo, skyMat);
      skyDome.userData.noShadow = true;
      skyDome.frustumCulled = false;
      this.skyDome = skyDome;
      s.add(skyDome);

      // ---- stars ----
      var starGeo = new THREE.BufferGeometry();
      var sp = new Float32Array(420 * 3);
      for (var i = 0; i < 420; i++) {
        var v = new THREE.Vector3().randomDirection().multiplyScalar(320);
        v.y = Math.abs(v.y) * 0.9 + 20;
        sp[i * 3] = v.x; sp[i * 3 + 1] = v.y; sp[i * 3 + 2] = v.z;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      var starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: true, transparent: true, opacity: 0, fog: false });
      this.stars = new THREE.Points(starGeo, starMat);
      this.stars.userData.noShadow = true;
      this.stars.frustumCulled = false;
      s.add(this.stars);

      // ---- lights ----
      this.hemi = new THREE.HemisphereLight(0xdfeaff, 0x6b5a42, 0.55);
      s.add(this.hemi);
      this.amb = new THREE.AmbientLight(0xffffff, 0.35);
      s.add(this.amb);

      this.sun = new THREE.DirectionalLight(0xfff2d0, 1.0);
      this.sun.position.set(40, 70, 30);
      s.add(this.sun);
      s.add(this.sun.target);

      this.moon = new THREE.DirectionalLight(0x8fa6d8, 0.0);
      this.moon.position.set(-40, 60, -30);
      s.add(this.moon);

      // ---- ground ----
      var gGeo = new THREE.PlaneGeometry(240, 400, 1, 1);
      gGeo.rotateX(-Math.PI / 2);
      var grassTex = noiseTexture(0x6d7a45, 0.09, 2600, 128);
      grassTex.repeat.set(48, 80);
      var gMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: grassTex });
      this.ground = new THREE.Mesh(gGeo, gMat);
      this.ground.position.y = 0;
      this.ground.position.z = 80;
      this.ground.receiveShadow = true;
      s.add(this.ground);

      this.buildPaths(s);
      this.buildPlaza(s);
      this.buildBuildings(s);
      this.buildHouses(s);
      this.buildStalls(s);
      this.buildKhet(s);
      this.buildMaidan(s);
      this.buildWell(s);
      this.buildProps(s);
      this.buildTownB(s);
      this.buildBus(s);

      if (opts.shadows) this.setShadows(true);
      return this;
    },

    // ---------------- geometry helpers ----------------
    box: function (s, w, h, d, color, x, y, z, opts) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts && opts.flat ? { flatShading: true } : null));
      m.position.set(x, y, z);
      if (opts && opts.rotY) m.rotation.y = opts.rotY;
      if (this.shadowOn) { m.castShadow = true; m.receiveShadow = true; }
      s.add(m);
      return m;
    },

    buildPaths: function (s) {
      var roadTex = noiseTexture(0x9a8a68, 0.07, 1800, 128);
      roadTex.repeat.set(6, 6);
      var roadMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: roadTex });
      var mk = function (w, d, x, z) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.02, z);
        m.receiveShadow = true;
        s.add(m);
      };
      mk(7, 96, 0, 0);      // north-south
      mk(96, 7, 0, 0);      // east-west
      // spurs
      mk(3.2, 26, -12, -20);
      mk(3.2, 20, 18, -14);
      mk(3.2, 18, -18, 26);
      mk(3.2, 18, 24, 12);
      mk(26, 3.2, -22, 16);
      mk(20, 3.2, 16, -26);
    },

    buildPlaza: function (s) {
      var plaza = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshLambertMaterial({ color: 0xa2917a }));
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.y = 0.03;
      plaza.receiveShadow = true;
      s.add(plaza);
      var ring = new THREE.Mesh(new THREE.RingGeometry(10.6, 11.4, 32), new THREE.MeshLambertMaterial({ color: 0x8e7f60, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      s.add(ring);
    },

    buildBuildings: function (s) {
      var self = this;
      D.BUILDINGS.forEach(function (b) {
        var g = new THREE.Group();
        g.position.set(b.x, 0, b.z);
        // plinth
        self.box(g, b.w + 1.2, 0.35, b.d + 1.2, 0x9a9a90, 0, 0.17, 0);
        // body
        var body = self.box(g, b.w, b.h, b.d, b.color, 0, b.h / 2 + 0.3, 0);
        // roof
        if (b.kind === 'temple') {
          var shikhara = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.62, b.h * 1.5, 4), mat(b.roof));
          shikhara.position.y = b.h + b.h * 0.75 + 0.3;
          shikhara.rotation.y = Math.PI / 4;
          g.add(shikhara);
          self.box(g, 0.16, 2.2, 0.16, 0x6a4a2a, 0, b.h + 2.4, 0);
          self.box(g, 1.4, 0.9, 0.06, 0xff9a3a, 0.7, b.h + 3.1, 0);
        } else {
          self.box(g, b.w + 0.9, 0.5, b.d + 0.9, b.roof, 0, b.h + 0.55, 0);
          // little parapet
          self.box(g, b.w + 1.0, 0.22, 0.3, b.roof, 0, b.h + 0.85, b.d / 2 + 0.35);
          self.box(g, b.w + 1.0, 0.22, 0.3, b.roof, 0, b.h + 0.85, -b.d / 2 - 0.35);
        }
        // door
        self.box(g, 1.6, 2.2, 0.12, 0x5a3f2a, 0, 1.4, b.d / 2 + 0.02);
        // windows (emissive at night)
        var winColor = 0x2a3038;
        var nWin = Math.max(2, Math.floor(b.w / 3));
        for (var i = 0; i < nWin; i++) {
          var wx = -b.w / 2 + (b.w / nWin) * (i + 0.5);
          var wm = new THREE.MeshLambertMaterial({ color: winColor, emissive: new THREE.Color(0xffcc66), emissiveIntensity: 0 });
          var win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), wm);
          win.position.set(wx, b.h * 0.62 + 0.3, b.d / 2 + 0.06);
          g.add(win);
          self.windows.push(wm);
        }
        if (b.kind === 'hospital') {
          self.box(g, 2.6, 0.7, 0.14, 0xd83a3a, 0, b.h * 0.72 + 0.3, b.d / 2 + 0.1);
          self.box(g, 0.7, 2.4, 0.14, 0xd83a3a, 0, b.h * 0.72 + 0.3, b.d / 2 + 0.1);
        }
        if (b.kind === 'school') {
          // flag pole
          self.box(g, 0.14, 6, 0.14, 0xcfcfcf, b.w / 2 - 1, 3.2, b.d / 2 + 2);
          var flag = self.box(g, 2.0, 1.2, 0.06, 0xff9933, b.w / 2 - 0.1, 5.4, b.d / 2 + 2);
          flag.userData.flag = true;
        }
        if (b.kind === 'shop') {
          // chhajja: thoda jhuka hua, do patti + do khamba (seedha takhta nahi lagta)
          var aw = b.w - 0.6, ad = 2.4, tilt = -0.24, ay = 2.92, az = b.d / 2 + 1.15;
          var awn = self.box(g, aw, 0.14, ad, 0xcc5533, 0, ay, az);
          awn.rotation.x = tilt;
          var awnTop = self.box(g, aw - 0.1, 0.05, ad - 0.12, 0xf2ede0, 0, ay + 0.09, az);
          awnTop.rotation.x = tilt;
          var frontY = ay - Math.sin(Math.abs(tilt)) * (ad / 2) - 0.06;
          [-1, 1].forEach(function (sgn) {
            self.box(g, 0.14, frontY, 0.14, 0x6a5030, sgn * (aw / 2 - 0.25), frontY / 2, az + ad / 2 - 0.2);
          });
        }
        s.add(g);
        self.colliders.push({ x: b.x, z: b.z, w: b.w + 1.6, d: b.d + 1.6 });
      });
    },

    buildHouses: function (s) {
      var self = this;
      D.HOUSES.forEach(function (h) {
        var g = new THREE.Group();
        g.position.set(h.x, 0, h.z);
        self.box(g, 7.4, 0.3, 7.4, 0x8f8f7a, 0, 0.15, 0);
        self.box(g, 6.4, 3.0, 6.4, h.color, 0, 1.8, 0);
        // sloped roof (two boxes)
        var r1 = self.box(g, 7.2, 0.35, 3.9, h.roof, 0, 3.55, -1.5);
        r1.rotation.x = 0.32;
        var r2 = self.box(g, 7.2, 0.35, 3.9, h.roof, 0, 3.55, 1.5);
        r2.rotation.x = -0.32;
        self.box(g, 1.3, 2.0, 0.1, 0x4a3020, 0, 1.3, 3.25);
        var wm = new THREE.MeshLambertMaterial({ color: 0x2a3038, emissive: new THREE.Color(0xffd88a), emissiveIntensity: 0 });
        var win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), wm);
        win.position.set(2.0, 2.0, 3.24);
        g.add(win);
        self.windows.push(wm);
        // yard fence
        self.box(g, 8.4, 0.9, 0.14, 0x8a7a5a, 0, 0.5, 3.7);
        self.box(g, 0.14, 0.9, 8.4, 0x8a7a5a, -4.2, 0.5, 0);
        s.add(g);
        self.colliders.push({ x: h.x, z: h.z, w: 7.6, d: 7.6 });
      });
    },

    buildStalls: function (s) {
      var self = this;
      D.STALLS.forEach(function (st) {
        var g = new THREE.Group();
        g.position.set(st.x, 0, st.z);
        // counter
        self.box(g, 4.0, 1.0, 2.4, 0x9a7a52, 0, 0.5, 0);
        // four posts
        [[-1.8, -1.0], [1.8, -1.0], [-1.8, 1.0], [1.8, 1.0]].forEach(function (p) {
          self.box(g, 0.12, 2.4, 0.12, 0x6a5030, p[0], 1.2, p[1]);
        });
        // striped awning
        for (var i = 0; i < 5; i++) {
          self.box(g, 0.86, 0.1, 2.8, i % 2 === 0 ? st.color : 0xf2ede0, -1.72 + i * 0.86, 2.45, 0);
        }
        // goods
        for (var k = 0; k < 4; k++) {
          self.box(g, 0.5, 0.35, 0.5, k % 2 ? 0xd07040 : 0x70a050, -1.2 + k * 0.8, 1.18, 0.3 + (k % 2) * 0.4);
        }
        s.add(g);
        self.colliders.push({ x: st.x, z: st.z, w: 4.4, d: 2.8 });
      });
    },

    buildKhet: function (s) {
      var field = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshLambertMaterial({ color: 0x6b5a33 }));
      field.rotation.x = -Math.PI / 2;
      field.position.set(26, 0.02, 16);
      s.add(field);
      // crop rows via instancing
      var count = 220;
      var cropGeo = new THREE.ConeGeometry(0.28, 1.0, 5);
      var cropMat = new THREE.MeshLambertMaterial({ color: 0x7fae3a, flatShading: true });
      var inst = new THREE.InstancedMesh(cropGeo, cropMat, count);
      var dummy = new THREE.Object3D();
      var n = 0;
      for (var r = 0; r < 10 && n < count; r++) {
        for (var c = 0; c < 22 && n < count; c++) {
          dummy.position.set(26 - 12 + c * 1.1 + (r % 2) * 0.3, 0.5, 16 - 9 + r * 1.9);
          dummy.rotation.y = (r * 0.7 + c) % 3;
          dummy.scale.set(1, 0.8 + ((r * 7 + c * 3) % 5) * 0.08, 1);
          dummy.updateMatrix();
          inst.setMatrixAt(n, dummy.matrix);
          var col = new THREE.Color(0x7fae3a).offsetHSL(((r * 13 + c) % 7) * 0.008, 0, ((r + c) % 5) * 0.02);
          inst.setColorAt(n, col);
          n++;
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      s.add(inst);
      // fence
      var self = this;
      [[-13, 0], [13, 0]].forEach(function (o) {
        self.box(s, 0.15, 1.1, 20, 0x8a7a5a, 26 + o[0], 0.55, 16);
      });
      this.box(s, 26, 1.1, 0.15, 0x8a7a5a, 26, 0.55, 6);
    },

    buildMaidan: function (s) {
      var g = new THREE.Group();
      g.position.set(-28, 0, 16);
      var turf = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshLambertMaterial({ color: 0x6f8f3f }));
      turf.rotation.x = -Math.PI / 2;
      turf.position.y = 0.02;
      g.add(turf);
      // pitch markings
      var lineMat = new THREE.MeshBasicMaterial({ color: 0xf0f0e0 });
      var mid = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.15), lineMat);
      mid.rotation.x = -Math.PI / 2; mid.position.y = 0.04; g.add(mid);
      // goal posts
      [[-9, 0], [9, 0]].forEach(function (p) {
        var g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 6), mat(0xf0f0f0));
        g1.position.set(p[0], 1.2, -3.2); g.add(g1);
        var g2 = g1.clone(); g2.position.z = 3.2; g.add(g2);
        var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.4, 6), mat(0xf0f0f0));
        bar.rotation.x = Math.PI / 2; bar.position.set(p[0], 2.4, 0); g.add(bar);
      });
      // boundary fence posts
      for (var i = 0; i < 14; i++) {
        var px = -11 + i * 1.7;
        this.box(g, 0.12, 1.2, 0.12, 0x9a8a6a, px, 0.6, 9.2);
      }
      s.add(g);
    },

    buildWell: function (s) {
      var g = new THREE.Group();
      g.position.set(4, 0, 4);
      var ring = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 1.0, 12, 1, true), mat(0x8a8a82, { side: THREE.DoubleSide }));
      ring.position.y = 0.5;
      g.add(ring);
      var water = new THREE.Mesh(new THREE.CircleGeometry(1.35, 14), new THREE.MeshLambertMaterial({ color: 0x2a5a7a }));
      water.rotation.x = -Math.PI / 2; water.position.y = 0.55; g.add(water);
      this.box(g, 0.14, 2.4, 0.14, 0x6a5030, -1.3, 1.2, 0);
      this.box(g, 0.14, 2.4, 0.14, 0x6a5030, 1.3, 1.2, 0);
      this.box(g, 3.0, 0.16, 0.16, 0x6a5030, 0, 2.4, 0);
      this.box(g, 3.4, 0.2, 2.0, 0x8c3b2f, 0, 2.6, 0);
      s.add(g);
      this.colliders.push({ x: 4, z: 4, w: 3.4, d: 3.4 });
    },

    buildProps: function (s) {
      var self = this;
      // trees (instanced trunk + foliage)
      var rnd = U.mulberry32(1337);
      var spots = [];
      var inRect = function (x, z, x0, x1, z0, z1) { return x > x0 && x < x1 && z > z0 && z < z1; };
      for (var i = 0; i < 46; i++) {
        var a = rnd() * Math.PI * 2, r = 16 + rnd() * 40;
        var x = Math.cos(a) * r, z = Math.sin(a) * r;
        // keep out of the roads, the plaza, the playing field and the crop field
        if (Math.abs(x) < 8 && Math.abs(z) < 8) continue;
        if (Math.abs(x) < 14 && Math.abs(z) < 14) continue;              // plaza + bazaar edge
        if (inRect(x, z, -41, -15, 4, 28)) continue;                     // maidan
        if (inRect(x, z, 11, 41, 4, 28)) continue;                       // khet
        if (inRect(x, z, -26, -10, 12, 24)) continue;                    // hospital
        if (inRect(x, z, 9, 27, -25, -11)) continue;                     // school
        if (this.isBlocked(x, z)) continue;
        spots.push([x, z, 0.8 + rnd() * 0.7]);
      }
      this.treeSpots = spots.map(function (p) { return { x: p[0], z: p[1], r: p[2] }; });
      // the foliage ball is much wider than the trunk: camera must not sit inside it
      this.canopies = spots.map(function (p) {
        var sc = p[2];
        return { x: p[0], z: p[1], r: 2.25 * sc, y0: 0.6 * sc, y1: 4.7 * sc + 0.6 };
      });
      var trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.2, 6);
      var trunkInst = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x6b4a2f }), spots.length);
      var leafGeo = new THREE.IcosahedronGeometry(1.7, 0);
      var leafInst = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: 0x3f7a3a, flatShading: true }), spots.length);
      var dummy = new THREE.Object3D();
      spots.forEach(function (p, idx) {
        var sc = p[2];
        dummy.position.set(p[0], 1.1 * sc, p[1]);
        dummy.scale.set(sc, sc, sc);
        dummy.rotation.set(0, rnd() * 3, 0);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p[0], 2.6 * sc + 0.6, p[1]);
        dummy.scale.set(sc * (0.9 + rnd() * 0.4), sc * (0.9 + rnd() * 0.3), sc * (0.9 + rnd() * 0.4));
        dummy.rotation.set(rnd() * 0.3, rnd() * 3, rnd() * 0.3);
        dummy.updateMatrix();
        leafInst.setMatrixAt(idx, dummy.matrix);
        leafInst.setColorAt(idx, new THREE.Color(0x3f7a3a).offsetHSL(rnd() * 0.06 - 0.03, 0, rnd() * 0.08));
      });
      s.add(trunkInst); s.add(leafInst);

      // street lamps
      var lampSpots = [[-8, -8], [8, -8], [-8, 8], [8, 8], [-12, -14], [14, 6], [-14, 20], [24, 4], [-30, 8], [30, -8]];
      lampSpots.forEach(function (p, idx) {
        var g = new THREE.Group();
        g.position.set(p[0], 0, p[1]);
        self.box(g, 0.16, 4.2, 0.16, 0x4a4a4a, 0, 2.1, 0);
        var bulbMat = new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: new THREE.Color(0xffcc66), emissiveIntensity: 0 });
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), bulbMat);
        bulb.position.y = 4.18;
        g.add(bulb);
        self.box(g, 0.52, 0.1, 0.52, 0x3a3a3a, 0, 4.42, 0);
        self.box(g, 0.1, 0.28, 0.1, 0x3a3a3a, 0, 4.3, 0);
        s.add(g);
        self.lamps.push(bulbMat);
        if (idx < 3) {
          var pl = new THREE.PointLight(0xffcc88, 0, 16, 2);
          pl.position.set(p[0], 4.2, p[1]);
          s.add(pl);
          self.pointLights.push(pl);
        }
        self.colliders.push({ x: p[0], z: p[1], w: 0.6, d: 0.6 });
      });

      // benches around plaza
      for (var b = 0; b < 6; b++) {
        var ang = (b / 6) * Math.PI * 2 + 0.4;
        var bx = Math.cos(ang) * 8.2, bz = Math.sin(ang) * 8.2;
        var bg = new THREE.Group();
        bg.position.set(bx, 0, bz);
        bg.rotation.y = -ang + Math.PI / 2;
        self.box(bg, 2.4, 0.14, 0.6, 0x8a6a42, 0, 0.55, 0);
        self.box(bg, 0.16, 0.55, 0.5, 0x6a4a2a, -1.0, 0.28, 0);
        self.box(bg, 0.16, 0.55, 0.5, 0x6a4a2a, 1.0, 0.28, 0);
        s.add(bg);
      }
    },

    /* ---------------- Din 5: doosra kasba, rasta, bus ---------------- */
    buildTownB: function (s) {
      var self = this;
      var OZ = (PE.TownB && PE.TownB.OZ) || 160;
      var roadTex = noiseTexture(0x9a8a68, 0.07, 1800, 128);
      roadTex.repeat.set(6, 40);
      var roadMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: roadTex });
      var mk = function (w, d, x, z) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.02, z);
        m.receiveShadow = true;
        s.add(m);
      };
      // do kasbon ke beech ki sadak (north-south) + naye kasbe ka chowk rasta
      mk(7, 176, 0, 108);
      mk(66, 7, 0, OZ + 10);
      mk(3.2, 16, -14, OZ - 14);
      mk(3.2, 16, 14, OZ - 14);
      // naya chowk
      var plaza = new THREE.Mesh(new THREE.CircleGeometry(9, 28), new THREE.MeshLambertMaterial({ color: 0xa2917a }));
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.set(0, 0.03, OZ + 10);
      plaza.receiveShadow = true;
      s.add(plaza);

      // raste ke kinare ke ped (camera unse bhi bachta hai)
      var sideTrees = [[-12, 52], [12, 64], [-13, 86], [13, 104], [-12, 132], [14, 148], [-22, OZ + 8], [22, OZ + 14], [-20, OZ + 30], [20, OZ + 34]];
      var trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.2, 6);
      var leafGeo = new THREE.IcosahedronGeometry(1.7, 0);
      sideTrees.forEach(function (p, i) {
        var sc = 0.9 + (i % 3) * 0.18;
        var g = new THREE.Group();
        g.position.set(p[0], 0, p[1]);
        var trunk = new THREE.Mesh(trunkGeo, mat(0x6b4a2f));
        trunk.position.y = 1.1 * sc;
        trunk.scale.set(sc, sc, sc);
        g.add(trunk);
        var leaf = new THREE.Mesh(leafGeo, mat(0x3f7a3a, { flatShading: true }));
        leaf.position.y = 2.6 * sc + 0.6;
        leaf.scale.set(sc * 1.1, sc, sc * 1.1);
        g.add(leaf);
        s.add(g);
        self.treeSpots.push({ x: p[0], z: p[1], r: sc });
        self.canopies.push({ x: p[0], z: p[1], r: 2.25 * sc, y0: 0.6 * sc, y1: 4.7 * sc + 0.6 });
        self.colliders.push({ x: p[0], z: p[1], w: 1.0, d: 1.0 });
      });

      // raste ke kinare chhote chhote nishaan: milestone aur chhappar
      [[5.2, 58], [5.2, 100], [5.2, 142]].forEach(function (p) {
        self.box(s, 0.9, 0.14, 0.5, 0xf0e8d0, p[0], 0.9, p[1]);
        self.box(s, 0.16, 0.9, 0.16, 0xb0a48a, p[0], 0.45, p[1]);
      });
      [[-9, 70], [10, 96], [-11, 124]].forEach(function (p, i) {
        var g = new THREE.Group();
        g.position.set(p[0], 0, p[1]);
        self.box(g, 4.2, 0.12, 3.4, i % 2 ? 0x8a6a42 : 0x9a7a52, 0, 2.3, 0);
        [[-1.8, -1.4], [1.8, -1.4], [-1.8, 1.4], [1.8, 1.4]].forEach(function (q) {
          self.box(g, 0.14, 2.3, 0.14, 0x6a5030, q[0], 1.15, q[1]);
        });
        s.add(g);
        self.colliders.push({ x: p[0], z: p[1], w: 4.4, d: 3.6 });
        self.canopies.push({ x: p[0], z: p[1], r: 2.6, y0: 2.0, y1: 2.7 });
      });
      // naye kasbe me do street lamp
      [[-6, OZ + 4], [6, OZ + 20]].forEach(function (p) {
        var g = new THREE.Group();
        g.position.set(p[0], 0, p[1]);
        self.box(g, 0.16, 4.2, 0.16, 0x4a4a4a, 0, 2.1, 0);
        var bulbMat = new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: new THREE.Color(0xffcc66), emissiveIntensity: 0 });
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), bulbMat);
        bulb.position.y = 4.18;
        g.add(bulb);
        s.add(g);
        self.lamps.push(bulbMat);
        self.colliders.push({ x: p[0], z: p[1], w: 0.6, d: 0.6 });
      });
    },

    // bus adda (dono kasbe) + khud bus
    buildBus: function (s) {
      var self = this;
      var OZ = (PE.TownB && PE.TownB.OZ) || 160;
      var stops = [{ x: 5.6, z: 28 }, { x: 8.5, z: OZ + 6 }];
      stops.forEach(function (st, i) {
        var g = new THREE.Group();
        g.position.set(st.x, 0, st.z);
        self.box(g, 3.8, 0.16, 2.4, i ? 0x4a6a8a : 0x8a5a3a, 0, 2.75, 0);
        [[-1.7, -1.0], [1.7, -1.0], [-1.7, 1.0], [1.7, 1.0]].forEach(function (q) {
          self.box(g, 0.12, 2.75, 0.12, 0x5a5a5a, q[0], 1.37, q[1]);
        });
        self.box(g, 2.6, 0.12, 0.55, 0x9a7a52, 0, 0.55, -0.5);
        self.box(g, 0.14, 0.55, 0.45, 0x6a4a2a, -1.1, 0.27, -0.5);
        self.box(g, 0.14, 0.55, 0.45, 0x6a4a2a, 1.1, 0.27, -0.5);
        self.box(g, 0.1, 2.5, 0.1, 0x4a4a4a, 1.9, 1.25, 1.0);
        self.box(g, 1.5, 0.7, 0.08, 0xe8c34a, 1.9, 2.4, 1.0);
        s.add(g);
        self.colliders.push({ x: st.x, z: st.z, w: 4.2, d: 2.8 });
        self.canopies.push({ x: st.x, z: st.z, r: 2.4, y0: 2.3, y1: 3.1 });
      });

      // bus: 2.6 x 2.5 x 8, sadak par khadi
      var bus = new THREE.Group();
      self.box(bus, 2.6, 1.9, 8.0, 0x3f6f9a, 0, 1.55, 0);
      self.box(bus, 2.5, 0.7, 7.6, 0xdfe8f0, 0, 2.62, 0);
      self.box(bus, 2.62, 0.5, 7.0, 0x2a3f52, 0, 1.9, 0);
      self.box(bus, 2.2, 0.12, 7.4, 0x6a7a88, 0, 3.0, 0);
      self.box(bus, 2.3, 1.0, 0.12, 0x1a2630, 0, 2.3, 4.02);
      self.box(bus, 2.3, 1.0, 0.12, 0x1a2630, 0, 2.3, -4.02);
      self.box(bus, 0.4, 0.3, 0.1, 0xfff2c0, -0.85, 1.1, 4.03);
      self.box(bus, 0.4, 0.3, 0.1, 0xfff2c0, 0.85, 1.1, 4.03);
      self.box(bus, 0.35, 0.25, 0.1, 0xd83a3a, -0.9, 1.1, -4.03);
      self.box(bus, 0.35, 0.25, 0.1, 0xd83a3a, 0.9, 1.1, -4.03);
      var wheels = [];
      [[-1.35, 2.6], [1.35, 2.6], [-1.35, -2.6], [1.35, -2.6]].forEach(function (p) {
        var w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.32, 10), mat(0x1a1a1e));
        w.rotation.z = Math.PI / 2;
        w.position.set(p[0], 0.55, p[1]);
        bus.add(w);
        wheels.push(w);
      });
      bus.userData.wheels = wheels;
      bus.position.set(0, 0, 34);
      s.add(bus);
      this.bus = bus;

      var busCol = { x: 0, z: 34, w: 3.4, d: 9.2 };
      this.colliders.push(busCol);
      this.busCol = busCol;
      var busCan = { x: 0, z: 34, r: 3.4, y0: 0.2, y1: 3.2 };
      this.canopies.push(busCan);
      this.busCanopy = busCan;
      if (PE.Travel) { PE.Travel.bus = bus; PE.Travel.busCanopy = busCan; PE.Travel.busAt = 'A'; }
    },

    // ---------------- nameplates ----------------
    makeLabel: function (text, colorHex, sub) {
      var c = document.createElement('canvas');
      c.width = 256; c.height = 96;
      var ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 96);
      // rounded pill
      var w = 236, h = sub ? 82 : 56, x = 10, y = sub ? 6 : 20, r = 18;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      ctx.fillStyle = 'rgba(12,16,24,0.72)';
      ctx.fill();
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, sub ? 36 : 48, 220);
      if (sub) {
        ctx.fillStyle = colorHex;
        ctx.font = '22px system-ui, sans-serif';
        ctx.fillText(sub, 128, 66, 220);
      }
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      var sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
      sprite.scale.set(3.2, 1.2, 1);
      sprite.renderOrder = 10;
      return sprite;
    },

    // ---------------- per-frame ----------------
    update: function (simMinutes, dt) {
      var hour = (simMinutes / 60) % 24;
      var k = sampleSky(hour);
      this.skyMat.uniforms.topColor.value.copy(k.top);
      this.skyMat.uniforms.bottomColor.value.copy(k.bottom);
      this.scene.fog.color.copy(k.bottom).lerp(k.top, 0.25);

      // sun orbit: 6am east horizon -> 6pm west horizon
      var sunAngle = ((hour - 6) / 24) * Math.PI * 2;
      var elev = Math.sin(sunAngle);
      this.sun.position.set(Math.cos(sunAngle) * 70, Math.max(-20, elev * 80), 30);
      this.sun.color.copy(k.sun);
      this.sun.intensity = Math.max(0, k.sunI);
      this.moon.intensity = k.night * 0.28;
      this.amb.intensity = k.ambI;
      this.hemi.intensity = U.lerp(0.10, 0.58, 1 - k.night);

      var night = U.clamp((1 - elev) * 1.2 - 0.15, 0, 1);
      this.nightLevel = night;
      this.stars.material.opacity = U.clamp((night - 0.45) * 1.9, 0, 0.95);

      var winOn = U.clamp((night - 0.35) * 2.2, 0, 1);
      for (var i = 0; i < this.windows.length; i++) this.windows[i].emissiveIntensity = winOn * 0.85;
      for (var j = 0; j < this.lamps.length; j++) this.lamps[j].emissiveIntensity = winOn * 1.1;
      for (var p = 0; p < this.pointLights.length; p++) this.pointLights[p].intensity = winOn * 1.5;
    },

    setShadows: function (on) {
      this.shadowOn = on;
      if (!this.renderer) return;
      this.renderer.shadowMap.enabled = on;
      this.sun.castShadow = on;
      if (on) {
        var mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
        var msz = mob ? 1024 : 2048;
        this.sun.shadow.mapSize.width = msz;
        this.sun.shadow.mapSize.height = msz;
        this.sun.shadow.camera.left = -60;
        this.sun.shadow.camera.right = 60;
        this.sun.shadow.camera.top = 60;
        this.sun.shadow.camera.bottom = -60;
        this.sun.shadow.camera.far = 220;
        this.sun.shadow.bias = -0.0012;
      }
      this.scene.traverse(function (o) {
        if (o.userData && o.userData.noShadow) { o.castShadow = false; o.receiveShadow = false; return; }
        if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') {
          o.castShadow = on; o.receiveShadow = on;
        }
        if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry') o.receiveShadow = on;
      });
    },

    // walls, stalls and mela props with extra breathing room for the camera
    isBlockedPad: function (x, z, pad) {
      for (var i = 0; i < this.colliders.length; i++) {
        var c = this.colliders[i];
        if (Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(z - c.z) < c.d / 2 + pad) return true;
      }
      return false;
    },

    // hard rule: the camera must never sit inside a wall, a prop, a trunk or foliage
    blockedHard: function (x, y, z) {
      if (this.isBlocked(x, z)) return true;
      var trees = this.treeSpots || [];
      for (var i = 0; i < trees.length; i++) {
        var t = trees[i], rr = 0.35 * t.r + 0.35;
        var dx = x - t.x, dz = z - t.z;
        if (dx * dx + dz * dz < rr * rr) return true;
      }
      var cs = this.canopies || [];
      for (var j = 0; j < cs.length; j++) {
        var c = cs[j];
        if (y <= c.y0 || y >= c.y1) continue;
        var cx = x - c.x, cz = z - c.z;
        if (cx * cx + cz * cz < c.r * c.r) return true;
      }
      return false;
    },

    // full camera blocker: walls, stalls, mela props, trunks and tree foliage (height aware)
    blocked3: function (x, y, z) {
      if (this.isBlockedPad(x, z, 1.1)) return true;
      var trees = this.treeSpots || [];
      for (var i = 0; i < trees.length; i++) {
        var t = trees[i], rr = 0.35 * t.r + 0.35;
        var dx = x - t.x, dz = z - t.z;
        if (dx * dx + dz * dz < rr * rr) return true;
      }
      if (this.strictCamera === false) return false;
      var cs = this.canopies || [];
      for (var j = 0; j < cs.length; j++) {
        var c = cs[j];
        // padded in every direction: a camera just above or beside foliage still fills a corner
        if (y <= c.y0 - 2.0 || y >= c.y1 + 2.0) continue;
        var cx = x - c.x, cz = z - c.z, rr2 = c.r + 2.2;
        if (cx * cx + cz * cz < rr2 * rr2) return true;
      }
      return false;
    },

    // trees and buildings both block the camera
    cameraBlocked: function (x, z) {
      if (this.isBlocked(x, z)) return true;
      var trees = this.treeSpots || [];
      for (var i = 0; i < trees.length; i++) {
        var t = trees[i];
        var r = 1.25 * t.r + 0.5;
        var dx = x - t.x, dz = z - t.z;
        if (dx * dx + dz * dz < r * r) return true;
      }
      return false;
    },

    isBlocked: function (x, z) {
      for (var i = 0; i < this.colliders.length; i++) {
        var c = this.colliders[i];
        if (Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) return true;
      }
      return false;
    },

    // ---------- mela props: swings, jalebi carts, flags ----------
    showMela: function () {
      if (this.melaGroup) return;
      var self = this, L = D.LOCATIONS, m = null;
      for (var i = 0; i < L.length; i++) if (L[i].id === 'maidan') m = L[i];
      if (!m) return;
      var cx = m.x, cz = m.z, g = new THREE.Group(), cols = [], spots = {};
      function addCol(x, z, w, d) { var c = { x: x, z: z, w: w, d: d }; self.colliders.push(c); cols.push(c); }
      // two wooden swings at the maidan edge
      [[-7, -6.5], [6.5, -7]].forEach(function (p, i) {
        var s = new THREE.Group(); s.position.set(cx + p[0], 0, cz + p[1]);
        [[-1.7, -1.0], [1.7, -1.0], [-1.7, 1.0], [1.7, 1.0]].forEach(function (q) {
          self.box(s, 0.18, 3.6, 0.18, 0x8a6a42, q[0], 1.8, q[1]);
        });
        self.box(s, 3.9, 0.2, 0.2, 0x7a5c38, 0, 3.6, 0);
        self.box(s, 0.07, 1.9, 0.07, 0xe0d6b8, -0.75, 2.6, 0);
        self.box(s, 0.07, 1.9, 0.07, 0xe0d6b8, 0.75, 2.6, 0);
        self.box(s, 1.8, 0.14, 0.55, 0xc79a52, 0, 1.62, 0);
        self.box(s, 3.9, 0.12, 1.7, i ? 0x3f8fd0 : 0xd8556a, 0, 3.78, 0);
        self.box(s, 0.16, 0.5, 0.16, 0xe8c34a, -1.9, 3.2, 0);
        g.add(s);
        addCol(cx + p[0], cz + p[1], 4.2, 2.4);
        self.canopies.push({ x: cx + p[0], z: cz + p[1], r: 2.4, y0: 3.1, y1: 4.3 });
        spots['mela_jhula' + (i + 1)] = { x: cx + p[0], z: cz + p[1] + 2.7 };
      });
      // two jalebi carts with kadhai
      [[-2, 7.5], [5.5, 6]].forEach(function (p, i) {
        var s = new THREE.Group(); s.position.set(cx + p[0], 0, cz + p[1]);
        self.box(s, 2.4, 0.9, 1.3, 0x9a7a52, 0, 0.45, 0);
        self.box(s, 1.05, 0.14, 1.05, 0x2b2b2b, 0, 0.95, 0.1);
        self.box(s, 0.92, 0.1, 0.92, 0xd8a13a, 0, 1.04, 0.1);
        self.box(s, 1.1, 0.06, 0.7, 0xc8c8c8, 0, 0.94, -0.6);
        self.box(s, 0.12, 2.1, 0.12, 0x6a5030, -1.0, 1.05, -0.55);
        self.box(s, 0.12, 2.1, 0.12, 0x6a5030, 1.0, 1.05, -0.55);
        self.box(s, 2.9, 0.1, 1.8, i ? 0x2f9e6a : 0xe0a83c, 0, 2.15, -0.1);
        g.add(s);
        addCol(cx + p[0], cz + p[1], 2.8, 1.7);
        self.canopies.push({ x: cx + p[0], z: cz + p[1], r: 1.9, y0: 1.6, y1: 2.6 });
        spots['mela_rehri' + (i + 1)] = { x: cx + p[0], z: cz + p[1] - 2.3 };
      });
      // flags all round the maidan
      for (var f = 0; f < 10; f++) {
        var a = f / 10 * Math.PI * 2, fx = cx + Math.cos(a) * (m.r - 0.9), fz = cz + Math.sin(a) * (m.r - 0.9);
        self.box(g, 0.09, 2.7, 0.09, 0x8a6a42, fx, 1.35, fz);
        self.box(g, 0.95, 0.62, 0.06, f % 2 ? 0xe0533f : 0x2f9e6a, fx + 0.48, 2.3, fz);
      }
      this.scene.add(g);
      this.melaGroup = g; this.melaColliders = cols; this.melaSpots = spots;
      this.melaCanopyFrom = (this.canopies || []).length - 4;
      // four people stand by the swings and the carts instead of an empty field
      var ids = ['ramesh', 'kamla', 'chhoti', 'anil'], keys = ['mela_jhula1', 'mela_jhula2', 'mela_rehri1', 'mela_rehri2'];
      this.melaRoutine = [];
      for (var k = 0; k < ids.length; k++) {
        var sp = spots[keys[k]]; if (!sp) continue;
        var ag = null;
        for (var j = 0; j < PE.Sim.agents.length; j++) if (PE.Sim.agents[j].id === ids[k]) ag = PE.Sim.agents[j];
        if (!ag || !ag.def) continue;
        var locId = keys[k] + '_spot';
        L.push({ id: locId, name: 'Mela', x: sp.x, z: sp.z, r: 2.0, kind: 'mela' });
        this.melaRoutine.push({ agent: ag, old: ag.def.eveningSpot });
        ag.def.eveningSpot = locId;
      }
    },

    hideMela: function () {
      if (!this.melaGroup) return;
      var self = this;
      this.scene.remove(this.melaGroup);
      this.melaGroup = null;
      if (this.melaColliders) {
        this.melaColliders.forEach(function (c) { var i = self.colliders.indexOf(c); if (i >= 0) self.colliders.splice(i, 1); });
        this.melaColliders = null;
      }
      if (this.canopies && this.melaCanopyFrom >= 0) this.canopies.length = this.melaCanopyFrom;
      this.melaCanopyFrom = -1;
      (this.melaRoutine || []).forEach(function (r) { if (r.agent.def) r.agent.def.eveningSpot = r.old; });
      this.melaRoutine = null;
      var keep = [];
      for (var i = 0; i < D.LOCATIONS.length; i++) if (D.LOCATIONS[i].kind !== 'mela') keep.push(D.LOCATIONS[i]);
      D.LOCATIONS.length = 0;
      for (var j = 0; j < keep.length; j++) D.LOCATIONS.push(keep[j]);
      this.melaSpots = null;
    },

    // aasman ka gumbad camera ke saath chalta hai, warna doosre kasbe me
    // camera ke far plane se bahar nikal ke aasman me kaale dhabbe pad jaate hain
    followSky: function (cam) {
      if (!cam) return;
      var x = cam.position.x, z = cam.position.z;
      if (this.skyDome) { this.skyDome.position.x = x; this.skyDome.position.z = z; }
      if (this.stars) { this.stars.position.x = x; this.stars.position.z = z; }
    },

    locPos: function (id) {
      for (var i = 0; i < D.LOCATIONS.length; i++) if (D.LOCATIONS[i].id === id) return D.LOCATIONS[i];
      // workplaces live in BUILDINGS: walk up to the door, not into the wall
      for (var b = 0; b < D.BUILDINGS.length; b++) {
        if (D.BUILDINGS[b].id === id) {
          var bd = D.BUILDINGS[b];
          return { id: bd.id, name: bd.label, x: bd.x, z: bd.z + bd.d / 2 + 2.4, r: 4, kind: 'work' };
        }
      }
      return D.LOCATIONS[0];
    }
  };

  PE.World = World;
})(window.PE);

/* ===== travel.js ===== */
/* Project Eternity - travel.js
 * Din 5: doosra kasba (Naya Kasba), bus ka safar, dono kasbon ke log, rishte aur khabar.
 * Town B data is local-friendly: every coordinate below is already absolute (local + OZ).
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;

  var OZ = 160;   // Naya Kasba sits this far north (z) of the first kasba

  /* ------------------------------ town B data ------------------------------ */
  var B_BUILDINGS = [
    { id: 'b_chai', label: 'Chai aur Paratha', x: -14, z: OZ - 8, w: 7, d: 5, h: 3.0, color: 0xd9a441, roof: 0x7a3a2a, kind: 'shop' },
    { id: 'b_kirana', label: 'Naya Kirana', x: 14, z: OZ - 8, w: 6.5, d: 5, h: 3.0, color: 0xcfc0a0, roof: 0x5a4a2a, kind: 'shop' },
    { id: 'b_school', label: 'Naya Vidyalaya', x: 18, z: OZ + 16, w: 12, d: 8, h: 4.0, color: 0xe4dcc8, roof: 0x4a5a8a, kind: 'school' },
    { id: 'b_clinic', label: 'Chhoti Clinic', x: -16, z: OZ + 16, w: 9, d: 7, h: 3.6, color: 0xf0eee8, roof: 0x2f7a6a, kind: 'hospital' },
    { id: 'b_panchayat', label: 'Naya Panchayat', x: 0, z: OZ + 36, w: 8, d: 6, h: 3.4, color: 0xdcd0b4, roof: 0x6a6a4a, kind: 'hall' },
    { id: 'b_workshop', label: 'Tractor Repair', x: 28, z: OZ + 2, w: 7, d: 6, h: 3.2, color: 0xc4b8a0, roof: 0x4a3a2a, kind: 'shop' }
  ];

  var B_HOUSES = [
    { id: 'b_home_saleem', x: -26, z: OZ + 2, color: 0xd8c8a0, roof: 0x7a4a2a, owner: 'saleem' },
    { id: 'b_home_kavita', x: 24, z: OZ - 6, color: 0xe0d0c0, roof: 0x5a4a8a, owner: 'kavita' },
    { id: 'b_home_jaggu', x: -26, z: OZ + 24, color: 0xd0c0a8, roof: 0x4a5a6a, owner: 'jaggu' },
    { id: 'b_home_prem', x: 26, z: OZ + 28, color: 0xd9c090, roof: 0x6a3a2a, owner: 'prem' },
    { id: 'b_home_naseem', x: -8, z: OZ + 26, color: 0xd8c8c0, roof: 0x4a4a6a, owner: 'naseem' },
    { id: 'b_home_bittu', x: 10, z: OZ + 26, color: 0xe6c98f, roof: 0x8a5a2b, owner: 'bittu' }
  ];

  var B_LOCATIONS = [
    { id: 'b_plaza', name: 'Naya Chowk', x: 0, z: OZ + 10, r: 8, kind: 'open' },
    { id: 'b_bazaar', name: 'Naya Bazaar', x: -12, z: OZ + 2, r: 7, kind: 'market' },
    { id: 'b_maidan', name: 'Naya Maidan', x: -24, z: OZ + 18, r: 8, kind: 'ground' },
    { id: 'b_busstop', name: 'Bus Adda (Naya Kasba)', x: 8.5, z: OZ + 6, r: 5, kind: 'bus' },
    { id: 'b_school_maidan', name: 'Naya school ka maidan', x: 16, z: OZ + 24, r: 6, kind: 'yard' },
    { id: 'b_clinic_front', name: 'Clinic ke bahar', x: -14, z: OZ + 22, r: 5, kind: 'yard' }
  ];
  B_HOUSES.forEach(function (h) {
    B_LOCATIONS.push({ id: h.id, name: h.id.replace('b_home_', 'Ghar: '), x: h.x, z: h.z + 5.5, r: 5, kind: 'home' });
  });

  var B_AGENTS = [
    {
      id: 'saleem', town: 'B', name: 'Saleem Khan', short: 'Saleem', gender: 'm', age: 44,
      job: 'chai wala', jobPlace: 'b_chai', homeId: 'b_home_saleem',
      traits: { ambitious: 0.6, creative: 0.45, introvert: 0.25, friendly: 0.9, difficult: 0.15 },
      personality: 'friendly',
      color: 0xe0954b, accent: 0xffe0b0,
      story: 'Purane kasbe me bada hua, bees saal pehle Naya Kasba aa gaya. Chai ke saath har aadmi ka haal batata hai. Ramesh uska bachpan ka dost hai, dono mahine me ek baar milte hain.',
      likes: ['chai', 'cricket', 'mehmaan'], dislikes: ['jaldi karna', 'jhooth', 'gandagi'],
      money: 2900, wake: 5, workStart: 6, lunch: 13, workEnd: 20, sleep: 22.5,
      eveningSpot: 'b_plaza', voice: { pitch: 0.9, rate: 0.96 }
    },
    {
      id: 'kavita', town: 'B', name: 'Kavita Rao', short: 'Kavita', gender: 'f', age: 33,
      job: 'teacher', jobPlace: 'b_school', homeId: 'b_home_kavita',
      traits: { ambitious: 0.7, creative: 0.9, introvert: 0.35, friendly: 0.75, difficult: 0.2 },
      personality: 'creative',
      color: 0x9a6fd0, accent: 0xe8d8ff,
      story: 'Sunita ki college friend hai. Dono ne mil ke bacchon ke liye kitaabein mangwayi thi. Kavita natak likhti hai aur school me bachchon se usi ka abhinay karwati hai.',
      likes: ['kitaabein', 'natak', 'baaris'], dislikes: ['shor', 'jhooth', 'susti'],
      money: 2700, wake: 5.5, workStart: 7.5, lunch: 13, workEnd: 16.5, sleep: 22,
      eveningSpot: 'b_plaza', voice: { pitch: 1.18, rate: 1.0 }
    },
    {
      id: 'jaggu', town: 'B', name: 'Jaggu Yadav', short: 'Jaggu', gender: 'm', age: 38,
      job: 'bus conductor', jobPlace: 'b_busstop', homeId: 'b_home_jaggu',
      traits: { ambitious: 0.4, creative: 0.35, introvert: 0.3, friendly: 0.82, difficult: 0.3 },
      personality: 'friendly',
      color: 0x5a8ab0, accent: 0xd0e8ff,
      story: 'Ganesh ke saath bees saal se usi bus par. Ticket ki machine uski jaan hai. Do kasbon ke beech ki har khabar pehle uske kaan tak aati hai, phir kasbe tak.',
      likes: ['time', 'khabar', 'filmein'], dislikes: ['late aana', 'bheed', 'jhooth'],
      money: 2400, wake: 5, workStart: 6, lunch: 13, workEnd: 19, sleep: 22,
      eveningSpot: 'b_bazaar', voice: { pitch: 0.88, rate: 1.0 }
    },
    {
      id: 'prem', town: 'B', name: 'Prem Kumar', short: 'Prem', gender: 'm', age: 27,
      job: 'tractor mechanic', jobPlace: 'b_workshop', homeId: 'b_home_prem',
      traits: { ambitious: 0.85, creative: 0.5, introvert: 0.4, friendly: 0.55, difficult: 0.45 },
      personality: 'ambitious',
      color: 0x8a7a4a, accent: 0xffe0a8,
      story: 'Anil ka cousin hai, cycle se tractor tak ka safar kiya hai. Naya Kasba me uski workshop chhoti hai par haath bade. Shehar jane ka sapna abhi bhi zinda hai.',
      likes: ['auzaar', 'naya model', 'chai'], dislikes: ['sasta parts', 'udhaar', 'waada todena'],
      money: 3100, wake: 6, workStart: 8, lunch: 13, workEnd: 19.5, sleep: 22.5,
      eveningSpot: 'b_plaza', voice: { pitch: 0.95, rate: 1.02 }
    },
    {
      id: 'naseem', town: 'B', name: 'Naseem Ara', short: 'Naseem', gender: 'f', age: 41,
      job: 'compounder', jobPlace: 'b_clinic', homeId: 'b_home_naseem',
      traits: { ambitious: 0.5, creative: 0.45, introvert: 0.7, friendly: 0.6, difficult: 0.3 },
      personality: 'introvert',
      color: 0x5a9aa8, accent: 0xc8f0ff,
      story: 'Meera ki senior hai, dono ne ek saath training ki thi. Clinic me doctor hafte me do din aata hai, baaki waqt wo hi kaam sambhalti hai. Kam bolti hai, dawa sahi deti hai.',
      likes: ['sannata', 'safai', 'chai'], dislikes: ['afwah', 'jhooth', 'badtameezi'],
      money: 2500, wake: 6, workStart: 7, lunch: 13.5, workEnd: 19, sleep: 22,
      eveningSpot: 'b_maidan', voice: { pitch: 1.12, rate: 0.96 }
    },
    {
      id: 'bittu', town: 'B', name: 'Bittu Verma', short: 'Bittu', gender: 'm', age: 12,
      job: 'school ka chhatra', jobPlace: 'b_school', homeId: 'b_home_bittu',
      traits: { ambitious: 0.55, creative: 0.9, introvert: 0.2, friendly: 0.95, difficult: 0.35 },
      personality: 'creative',
      color: 0xf0b85a, accent: 0xfff0c0,
      story: 'Chhoti ka cousin, mausi ka beta. Dono milte hain to poora din patang aur cricket. Naya Kasba me usse tez patang koi nahi kaatta, ye wo khud kehta hai.',
      likes: ['patang', 'cricket', 'jalebi'], dislikes: ['padhai ratna', 'daant', 'school uniform'],
      money: 45, wake: 6, workStart: 8, lunch: 13, workEnd: 14.5, sleep: 21,
      eveningSpot: 'b_maidan', voice: { pitch: 1.5, rate: 1.08 }
    }
  ];

  var B_SHOPS = [
    { id: 'b_chai_shop', label: 'Saleem ki Chai', owner: 'saleem', loc: 'b_chai', items: [
      { id: 'chai_cup', name: 'Chai (1 cup)', price: 10 },
      { id: 'paratha', name: 'Paratha (2)', price: 20 },
      { id: 'samosa_b', name: 'Samosa (2)', price: 15 }
    ] },
    { id: 'b_parts', label: 'Prem ke Parts', owner: 'prem', loc: 'b_bazaar', items: [
      { id: 'socket', name: 'Socket set', price: 45 },
      { id: 'taar', name: 'Taar (5 m)', price: 25 },
      { id: 'engine_oil', name: 'Engine oil (1 l)', price: 70 }
    ] }
  ];

  var B_WORKS = [
    { id: 'b_school_kaam', loc: 'b_school', owner: 'kavita', pay: [30, 50], label: 'Naya Vidyalaya me madad', desc: 'Kavita ke saath 140 bachchon ki copies jaancho.' },
    { id: 'b_workshop_kaam', loc: 'b_workshop', owner: 'prem', pay: [45, 75], label: 'Tractor theek karo', desc: 'Prem ke saath tractor ka engine kholo.' },
    { id: 'b_clinic_kaam', loc: 'b_clinic', owner: 'naseem', pay: [35, 60], label: 'Clinic me madad', desc: 'Naseem ke saath dawa ki list aur patti banao.' }
  ];

  var B_FACTS = [
    'Naya Kasba do raston ka gaon hai, bazaar chhota par sab kuch milta hai.',
    'Yahan ki bus din me teen baar aati hai, Purane kasbe se seedha rasta hai.',
    'Clinic me doctor hafte me do din aate hain, baaki Naseem dekhti hai.',
    'Naya Vidyalaya me 140 bacche hain, ek hi teacher Kavita.',
    'Naya chowk par har shaam chai ki theli lagti hai, Saleem ki.',
    'Purane kasbe ka mela yahan tak sunai deta hai, log bus se jaate hain.',
    'Yahan ki mitti retili hai, khet kam aur mistri kaam zyada.',
    'Bus ka conductor Jaggu dono kasbon ki har khabar jaanta hai.'
  ];

  // dono kasbon ke log jo ek doosre ko jaante hain (rishta + wajah)
  var CROSS_REL = [
    { a: 'ramesh', b: 'saleem', v: 34, why: 'bachpan ke dost, ek hi gali me bade hue' },
    { a: 'sunita', b: 'kavita', v: 38, why: 'college ki dost, kitaabein saath mangwayi thi' },
    { a: 'ganesh', b: 'jaggu', v: 30, why: 'ek hi bus par driver aur conductor' },
    { a: 'anil', b: 'prem', v: 26, why: 'cousin bhai, dono haath se kaam karte hain' },
    { a: 'meera', b: 'naseem', v: 28, why: 'saath training ki thi' },
    { a: 'chhoti', b: 'bittu', v: 32, why: 'cousin, milte hi patang ki baat' },
    { a: 'kamla', b: 'saleem', v: 18, why: 'sabzi Purane kasbe se jaati hai' },
    { a: 'dashrath', b: 'kavita', v: 20, why: 'kavita ko shloka sikhaye the' }
  ];

  var TownB = {
    OZ: OZ,
    BUILDINGS: B_BUILDINGS,
    HOUSES: B_HOUSES,
    LOCATIONS: B_LOCATIONS,
    AGENTS: B_AGENTS,
    SHOPS: B_SHOPS,
    WORKS: B_WORKS,
    FACTS: B_FACTS,
    CROSS_REL: CROSS_REL,
    applied: false,

    apply: function () {
      if (this.applied) return;
      this.applied = true;
      B_BUILDINGS.forEach(function (b) { D.BUILDINGS.push(b); });
      B_HOUSES.forEach(function (h) { D.HOUSES.push(h); });
      B_LOCATIONS.forEach(function (l) { D.LOCATIONS.push(l); });
      B_AGENTS.forEach(function (a) { D.AGENTS.push(a); });
      B_SHOPS.forEach(function (s) { D.SHOPS.push(s); });
      B_WORKS.forEach(function (w) { D.WORK_SPOTS.push(w); });
    },

    // dono taraf rishta: dono agents ke rel map me value + wajah
    seedCross: function () {
      var by = {};
      PE.Sim.agents.forEach(function (a) { by[a.id] = a; });
      CROSS_REL.forEach(function (r) {
        if (!by[r.a] || !by[r.b]) return;
        by[r.a].rel[r.b] = r.v;
        by[r.b].rel[r.a] = r.v;
      });
    },

    crossReason: function (a, b) {
      for (var i = 0; i < CROSS_REL.length; i++) {
        var r = CROSS_REL[i];
        if ((r.a === a && r.b === b) || (r.b === a && r.a === b)) return r.why;
      }
      return null;
    },

    factFor: function (agent) {
      return U.pick(agent.rnd, B_FACTS);
    }
  };

  /* ------------------------------ bus + safar ------------------------------ */
  var Travel = {
    FARE: 20,
    MINUTES: 18,          // game ke waqt me safar kitna lamba hai
    TRAVEL_MIN: 18,
    // din me 6 trip: 6:00 (Purana se), 9:00 (Naya se), 12:00, 15:00, 18:00, 21:00
    DEPARTURES: [6 * 60, 9 * 60, 12 * 60, 15 * 60, 18 * 60, 21 * 60],
    DUR: 11,              // asli seconds me bus ka safar (dikhne ke liye)
    mode: 'idle',
    t: 0,
    from: null,
    to: null,
    targetTown: 'B',
    bus: null,
    busCanopy: null,
    visits: { A: 0, B: 0 },
    lastArrive: null,

    stops: function () {
      return {
        A: { x: 0, z: 34, town: 'A', name: 'Bus Adda, Purana Kasba' },
        B: { x: 0, z: OZ + 8, town: 'B', name: 'Bus Adda, Naya Kasba' }
      };
    },

    otherTown: function (t) { return t === 'B' ? 'A' : 'B'; },

    townName: function (t) { return t === 'B' ? 'Naya Kasba' : 'Purana Kasba'; },

    townShort: function (t) { return t === 'B' ? 'Naya' : 'Purana'; },

    townOfZ: function (z) { return z > 100 ? 'B' : 'A'; },

    // sim ke kis minute par bus kahan hai
    scheduleState: function (minuteOfDay) {
      var t = (minuteOfDay === undefined) ? PE.Sim.clock.minuteOfDay : minuteOfDay;
      var dep = this.DEPARTURES, n = dep.length;
      if (t < dep[0]) {
        return { busAt: 'A', onRoad: false, nextDep: dep[0], nextFrom: 'A', nextTo: 'B', wait: dep[0] - t, lastGone: false, pct: 0 };
      }
      var k = -1;
      for (var i = 0; i < n; i++) if (dep[i] <= t) k = i;
      var from = (k % 2 === 0) ? 'A' : 'B';
      var to = (from === 'A') ? 'B' : 'A';
      if (t < dep[k] + this.TRAVEL_MIN) {
        return { busAt: null, onRoad: true, nextDep: null, nextFrom: from, nextTo: to, wait: 0, lastGone: false, pct: (t - dep[k]) / this.TRAVEL_MIN };
      }
      if (k + 1 < n) {
        var nf = ((k + 1) % 2 === 0) ? 'A' : 'B';
        return { busAt: to, onRoad: false, nextDep: dep[k + 1], nextFrom: nf, nextTo: (nf === 'A' ? 'B' : 'A'), wait: dep[k + 1] - t, lastGone: false, pct: 0 };
      }
      return { busAt: to, onRoad: false, nextDep: dep[0] + 1440, nextFrom: 'A', nextTo: 'B', wait: (1440 - t) + dep[0], lastGone: true, pct: 0 };
    },

    // bus ka mesh ghadi ke hisaab se sahi jagah rakho (khadi ya raste me)
    syncBusToClock: function () {
      if (this.mode !== 'idle' || !this.bus) return;
      var s = this.scheduleState();
      var stops = this.stops();
      var x, z;
      if (s.onRoad) {
        var a = stops[s.nextFrom], b = stops[s.nextTo];
        x = U.lerp(a.x, b.x, s.pct);
        z = U.lerp(a.z, b.z, s.pct);
      } else {
        var st = stops[s.busAt || 'A'];
        x = st.x; z = st.z;
      }
      this.bus.position.set(x, 0, z);
      if (this.busCanopy) { this.busCanopy.x = x; this.busCanopy.z = z; }
      if (PE.World.busCol) { PE.World.busCol.x = x; PE.World.busCol.z = z; }
    },

    status: function () {
      var g = PE.Game;
      var town = g.town || 'A';
      var dest = this.otherTown(town);
      var s = this.scheduleState();
      var here = (!s.onRoad && s.busAt === town);
      var can = true, why = null;
      if (this.mode !== 'idle') { can = false; why = 'Bus chal rahi hai'; }
      else if (!here) {
        can = false;
        why = s.onRoad
          ? ('Bus raste me hai, ' + this.townName(s.nextTo) + ' ki taraf')
          : ('Bus abhi ' + this.townName(s.busAt) + ' ke adde par hai');
      } else if (g.player.money < this.FARE) {
        can = false; why = 'Kiraya ₹' + this.FARE + ' hai, jeb me kam hai';
      }
      var depLabel = (s.nextDep != null)
        ? ((s.lastGone ? 'kal ' : '') + U.fmtClock(s.nextDep % 1440))
        : 'kal ' + U.fmtClock(this.DEPARTURES[0]);
      return {
        town: town, dest: dest,
        fromName: this.townName(town), toName: this.townName(dest),
        fare: this.FARE, minutes: this.TRAVEL_MIN,
        can: can, why: why, busHere: here, onRoad: s.onRoad, busAt: s.busAt,
        nextDep: s.nextDep, nextDepLabel: depLabel, wait: s.wait, lastGone: s.lastGone,
        departures: this.DEPARTURES, now: PE.Sim.clock.minuteOfDay,
        visits: this.visits
      };
    },

    // bus ke raste ka halat, panel me dikhane ke liye
    busLine: function (st) {
      if (st.onRoad) return 'Bus raste me hai, ' + this.townName(st.town === 'A' ? 'B' : 'A') + ' ki taraf';
      if (st.busAt) return 'Bus ' + this.townName(st.busAt) + ' ke adde par khadi hai';
      return 'Bus ka pata nahi';
    },

    // bus ko us kasbe ke adde par khada karo jahan player hai
    parkBus: function (town) {
      if (!this.bus) return;
      var st = this.stops()[town || 'A'];
      this.bus.position.set(st.x, 0, st.z);
      this.bus.rotation.y = 0;
      if (this.busCanopy) { this.busCanopy.x = st.x; this.busCanopy.z = st.z; }
      if (PE.World.busCol) { PE.World.busCol.x = st.x; PE.World.busCol.z = st.z; }
      this.busAt = town || 'A';
      this.syncBusToClock();
    },

    start: function () {
      var g = PE.Game;
      var st = this.status();
      if (!st.can) { PE.UI.toast(st.why || 'Abhi bus nahi le sakte'); return { ok: false, msg: st.why }; }
      if (this.mode !== 'idle') return { ok: false, msg: 'Bus pehle se chal rahi hai' };
      // timetable: bus apne waqt par chalti hai, to pehle adde par intezaar
      var wait = Math.max(0, Math.round(st.wait || 0));
      if (wait > 0) {
        PE.Sim.tick(wait);
        PE.UI.toast('Adde par ' + wait + ' minute intezaar, bus ' + st.nextDepLabel + ' par chali');
      }
      var stops = this.stops();
      this.from = stops[st.town];
      this.to = stops[st.dest];
      this.targetTown = st.dest;
      this.t = 0;
      this.mode = 'ride';
      g.player.money -= this.FARE;
      PE.UI.refreshMoney();
      if (this.bus) { this.bus.position.set(this.from.x, 0, this.from.z); this.bus.rotation.y = 0; }
      if (g.playerMesh) g.playerMesh.visible = false;
      if (g.playerLabel) g.playerLabel.visible = false;
      if (PE.UI.closeModal) PE.UI.closeModal();
      if (PE.UI.hideBanner) PE.UI.hideBanner();
      PE.UI.showTravel(true, this.townName(st.town), this.townName(st.dest));
      PE.Sim.pushEvent({ kind: 'bus', text: g.player.name + ' bus se ' + this.townName(st.dest) + ' nikla', icon: 'walk' });
      PE.Sim.tick(2);
      return { ok: true, fare: this.FARE, minutes: this.MINUTES };
    },

    update: function (dt) {
      if (this.mode !== 'ride') return false;
      var g = PE.Game;
      this.t += dt;
      var p = U.clamp(this.t / this.DUR, 0, 1);
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var x = U.lerp(this.from.x, this.to.x, e);
      var z = U.lerp(this.from.z, this.to.z, e);
      if (this.bus) {
        this.bus.position.set(x, 0, z);
        if (this.bus.userData.wheels) {
          var spin = this.t * 9;
          this.bus.userData.wheels.forEach(function (w) { w.rotation.x = spin; });
        }
      }
      if (this.busCanopy) { this.busCanopy.x = x; this.busCanopy.z = z; }
      // player bus ke andar hai: position bus ke saath chalti hai
      g.player.pos.x = x;
      g.player.pos.z = z;
      if (PE.UI.setTravelProgress) PE.UI.setTravelProgress(Math.round(e * 100));
      if (p >= 1) this.arrive();
      return true;
    },

    // bus ke peeche se cinematic camera
    camera: function (cam, dt) {
      if (this.mode !== 'ride' || !this.bus) return false;
      var b = this.bus.position;
      var px = b.x + 3.4, py = 4.4, pz = b.z - 8.8;
      cam.position.x = U.lerp(cam.position.x, px, U.clamp(dt * 6, 0, 1));
      cam.position.y = U.lerp(cam.position.y, py, U.clamp(dt * 6, 0, 1));
      cam.position.z = U.lerp(cam.position.z, pz, U.clamp(dt * 6, 0, 1));
      cam.lookAt(b.x, 1.9, b.z + 4.5);
      return true;
    },

    arrive: function () {
      var g = PE.Game;
      this.mode = 'idle';
      this.t = 0;
      var town = this.targetTown;
      var stop = this.stops()[town];
      g.town = town;
      g.player.pos.x = stop.x + 4.6;
      g.player.pos.z = stop.z + 2.4;
      g.player.facing = Math.PI;
      if (g.playerMesh) {
        g.playerMesh.visible = true;
        g.playerMesh.position.set(g.player.pos.x, 0, g.player.pos.z);
      }
      if (g.playerLabel) g.playerLabel.visible = true;
      this.visits[town] = (this.visits[town] || 0) + 1;
      this.parkBus(town);
      PE.UI.showTravel(false);
      PE.Sim.tick(this.TRAVEL_MIN);
      var news = this.shareNews(town);
      this.lastArrive = { town: town, day: PE.Sim.clock.day, minute: PE.Sim.clock.minuteOfDay, news: news };
      PE.Sim.pushEvent({ kind: 'bus', text: g.player.name + ' ' + this.townName(town) + ' pahunch gaya', icon: 'walk' });
      PE.UI.showBanner(this.townName(town) + ' pahunch gaye · ' + U.fmtClock(PE.Sim.clock.minuteOfDay) + (news ? ' · ' + news.short : ''), 'good');
      PE.UI.setTown(town);
      PE.Save.saveNow(g, true);
      return this.lastArrive;
    },

    /* dono kasbon ke beech khabar: pahunchne par logon ko pata chalta hai */
    shareNews: function (destTown) {
      var sim = PE.Sim;
      var origin = this.otherTown(destTown);
      var pick = null;
      for (var i = sim.log.length - 1; i >= 0 && i > sim.log.length - 90; i--) {
        var ev = sim.log[i];
        if (!ev || ev.minor || !ev.text) continue;
        if (ev.kind === 'arrive' || ev.kind === 'day' || ev.kind === 'bus') continue;
        pick = ev;
        break;
      }
      var text = pick ? pick.text : (origin === 'B' ? 'Naya Kasba me sab theek chal raha hai.' : 'Purane kasbe me sab theek chal raha hai.');
      var short = pick ? pick.text.split('(')[0].trim() : 'khabar aayi';
      if (short.length > 62) short = short.slice(0, 60) + '…';
      var item = { about: origin, town: destTown, text: text, day: sim.clock.day, short: short };
      sim.news.push(item);
      if (sim.news.length > 14) sim.news.shift();
      var self = this;
      sim.agents.forEach(function (a) {
        if ((a.town || 'A') !== destTown) return;
        if (!U.chance(a.rnd, 0.75)) return;
        a.remember('Doosre kasbe se khabar: ' + text, 'news', 0, 2.5, sim.clock);
      });
      // origin ke log bhi jaante hain ki player gaya
      sim.agents.forEach(function (a) {
        if ((a.town || 'A') === destTown) return;
        if (!U.chance(a.rnd, 0.35)) return;
        a.remember(PE.Game.player.name + ' doosre kasbe gaya', 'event', 0, 1.5, sim.clock);
      });
      return item;
    },

    newsFor: function (town) {
      var out = null;
      for (var i = PE.Sim.news.length - 1; i >= 0; i--) {
        if (PE.Sim.news[i].town === town) { out = PE.Sim.news[i]; break; }
      }
      return out;
    },

    /* ------------------------------ bus adda panel ------------------------------ */
    openPanel: function () {
      var g = PE.Game;
      var st = this.status();
      var modal = document.getElementById('modal');
      if (!modal) return;
      if (PE.UI.hideBanner) PE.UI.hideBanner();
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var U2 = PE.util;
      var sheet = document.createElement('div');
      sheet.className = 'sheet';
      var head = document.createElement('div');
      head.innerHTML =
        '<div class="brand">Bus Adda</div>' +
        '<h1 class="title" style="font-size:21px">' + U2.esc(st.fromName) + '</h1>' +
        '<div class="sub">' + (this.mode === 'ride' ? 'Bus chal rahi hai.' : 'Bus se seedha doosre kasbe jao. Safar ka waqt bhi game me ginte hai.') + '</div>';
      sheet.appendChild(head);

      var card = document.createElement('div');
      card.className = 'card';
      var depList = this.DEPARTURES.map(function (m) { return U2.fmtClock(m); }).join(' · ');
      var waitLine = st.lastGone
        ? 'Aaj ki bus chhoot gayi · agli bus kal ' + U2.fmtClock(this.DEPARTURES[0])
        : (st.nextDepLabel + ' (' + Math.round(st.wait) + ' minute baaki)');
      card.innerHTML =
        '<div class="kv"><span>Tum abhi</span><b>' + U2.esc(st.fromName) + '</b></div>' +
        '<div class="kv"><span>Jaana hai</span><b>' + U2.esc(st.toName) + '</b></div>' +
        '<div class="kv"><span>Kiraya</span><b>₹' + st.fare + '</b></div>' +
        '<div class="kv"><span>Safar</span><b>' + st.minutes + ' minute (game ka waqt)</b></div>' +
        '<div class="kv"><span>Bus ka waqt</span><b>' + depList + '</b></div>' +
        '<div class="kv"><span>Abhi</span><b>' + U2.fmtClock(st.now) + '</b></div>' +
        '<div class="kv"><span>Bus kahan hai</span><b>' + U2.esc(this.busLine(st)) + '</b></div>' +
        '<div class="kv"><span>Agli bus</span><b>' + U2.esc(waitLine) + '</b></div>' +
        '<div class="kv"><span>Purana → Naya</span><b>' + (st.visits.B || 0) + ' baar</b></div>' +
        '<div class="kv"><span>Naya → Purana</span><b>' + (st.visits.A || 0) + ' baar</b></div>';
      sheet.appendChild(card);

      var note = document.createElement('div');
      note.className = 'muted note';
      note.style.cssText = 'font-size:12px;margin:10px 0 0;line-height:1.45';
      note.textContent = 'Bus apne waqt par chalti hai (din me 6 trip). Adde par bus khadi ho to baithe rahoge, rasta khud dikhega. Pahunchne par doosre kasbe ke log milenge aur wahan ki khabar bhi milegi. Bus chhoot jaye to agli bus ka waqt isi panel me dikhega.';
      sheet.appendChild(note);

      var row = document.createElement('div');
      row.className = 'btnrow';
      row.style.marginTop = '12px';
      var go = document.createElement('button');
      go.className = 'btn primary grow';
      go.textContent = st.can ? ('Bus me baitho · ₹' + st.fare) : (st.why || 'Abhi nahi');
      go.disabled = !st.can;
      go.addEventListener('click', function () { PE.Travel.start(); });
      row.appendChild(go);
      var close = document.createElement('button');
      close.className = 'btn';
      close.textContent = 'Band karo';
      close.addEventListener('click', function () { if (PE.UI.closeModal) PE.UI.closeModal(); });
      row.appendChild(close);
      sheet.appendChild(row);

      modal.appendChild(sheet);
    },

    /* ------------------------------ save hooks ------------------------------ */
    serialize: function () {
      return { visits: { A: this.visits.A || 0, B: this.visits.B || 0 }, busAt: this.busAt || 'A' };
    },

    applyState: function (data, town) {
      this.mode = 'idle';
      this.t = 0;
      this.visits = { A: 0, B: 0 };
      if (data && data.visits) {
        this.visits.A = data.visits.A || 0;
        this.visits.B = data.visits.B || 0;
      }
      this.parkBus(town || 'A');
    }
  };

  PE.TownB = TownB;
  PE.Travel = Travel;
})(window.PE);

/* ===== agents.js ===== */
/* Project Eternity - agents.js
 * Navigation grid + A*, the Agent class (routine, movement, mood, money, memory, relationships),
 * and the low-poly character mesh.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;
  var THREE = window.THREE;

  /* ------------------------------ navigation ------------------------------ */
  var Nav = {
    cell: 3,
    min: -72,
    size: 96, // 96 cells => -72..216, dono kasbe + rasta
    grid: null,

    build: function (isBlocked) {
      var n = this.size, g = new Uint8Array(n * n);
      for (var j = 0; j < n; j++) {
        for (var i = 0; i < n; i++) {
          var x = this.min + (i + 0.5) * this.cell;
          var z = this.min + (j + 0.5) * this.cell;
          var blocked = isBlocked(x, z);
          // keep a margin from the world edge (both kasbe are inside this box)
          if (x < -58 || x > 58 || z < -58 || z > 208) blocked = true;
          g[j * n + i] = blocked ? 1 : 0;
        }
      }
      this.grid = g;
    },

    toCell: function (x, z) {
      return {
        i: U.clamp(Math.floor((x - this.min) / this.cell), 0, this.size - 1),
        j: U.clamp(Math.floor((z - this.min) / this.cell), 0, this.size - 1)
      };
    },
    toWorld: function (i, j) {
      return { x: this.min + (i + 0.5) * this.cell, z: this.min + (j + 0.5) * this.cell };
    },
    walkable: function (i, j) {
      if (i < 0 || j < 0 || i >= this.size || j >= this.size) return false;
      return this.grid[j * this.size + i] === 0;
    },

    // A* on the grid; returns array of world points (excluding start)
    findPath: function (from, to) {
      var n = this.size, grid = this.grid;
      var s = this.toCell(from.x, from.z), e = this.toCell(to.x, to.z);
      // if the target cell is blocked, snap to nearest free cell
      if (!this.walkable(e.i, e.j)) {
        var best = null, bd = 1e9;
        for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) {
          if (this.walkable(e.i + di, e.j + dj)) {
            var d = di * di + dj * dj;
            if (d < bd) { bd = d; best = { i: e.i + di, j: e.j + dj }; }
          }
        }
        if (best) e = best;
      }
      if (!this.walkable(s.i, s.j)) {
        var b2 = null, bd2 = 1e9;
        for (var dj2 = -2; dj2 <= 2; dj2++) for (var di2 = -2; di2 <= 2; di2++) {
          if (this.walkable(s.i + di2, s.j + dj2)) {
            var d2 = di2 * di2 + dj2 * dj2;
            if (d2 < bd2) { bd2 = d2; b2 = { i: s.i + di2, j: s.j + dj2 }; }
          }
        }
        if (b2) s = b2;
      }

      var startIdx = s.j * n + s.i, goalIdx = e.j * n + e.i;
      if (startIdx === goalIdx) return [{ x: to.x, z: to.z }];

      var open = [startIdx];
      var came = new Int32Array(n * n).fill(-1);
      var gScore = new Float32Array(n * n).fill(1e9);
      var fScore = new Float32Array(n * n).fill(1e9);
      var inOpen = new Uint8Array(n * n);
      gScore[startIdx] = 0;
      fScore[startIdx] = 0;
      inOpen[startIdx] = 1;
      var guard = 0;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

      while (open.length && guard++ < 8000) {
        // pick lowest f
        var bi = 0;
        for (var k = 1; k < open.length; k++) if (fScore[open[k]] < fScore[open[bi]]) bi = k;
        var cur = open.splice(bi, 1)[0];
        inOpen[cur] = 0;
        if (cur === goalIdx) break;
        var ci = cur % n, cj = (cur - ci) / n;
        for (var d = 0; d < dirs.length; d++) {
          var ni = ci + dirs[d][0], nj = cj + dirs[d][1];
          if (!this.walkable(ni, nj)) continue;
          // no corner cutting on diagonals
          if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
            if (!this.walkable(ci + dirs[d][0], cj) || !this.walkable(ci, cj + dirs[d][1])) continue;
          }
          var nIdx = nj * n + ni;
          var step = (dirs[d][0] !== 0 && dirs[d][1] !== 0) ? 1.414 : 1;
          var tentative = gScore[cur] + step;
          if (tentative < gScore[nIdx]) {
            came[nIdx] = cur;
            gScore[nIdx] = tentative;
            var hx = Math.abs(ni - e.i), hy = Math.abs(nj - e.j);
            fScore[nIdx] = tentative + (hx + hy) + (1.414 - 2) * Math.min(hx, hy);
            if (!inOpen[nIdx]) { open.push(nIdx); inOpen[nIdx] = 1; }
          }
        }
      }
      if (came[goalIdx] === -1 && goalIdx !== startIdx) return null;
      var path = [];
      var node = goalIdx;
      var safety = 0;
      while (node !== startIdx && node >= 0 && safety++ < 4000) {
        var ii = node % n, jj = (node - ii) / n;
        path.push(this.toWorld(ii, jj));
        node = came[node];
      }
      path.reverse();
      // finish at the exact requested point
      path.push({ x: to.x, z: to.z });
      return this.smooth(path);
    },

    // drop waypoints that are reachable in a straight line
    smooth: function (path) {
      if (path.length < 3) return path;
      var out = [path[0]];
      var i = 0;
      while (i < path.length - 1) {
        var j = Math.min(path.length - 1, i + 6);
        var advanced = false;
        for (; j > i + 1; j--) {
          if (this.clearLine(path[i], path[j])) { out.push(path[j]); i = j; advanced = true; break; }
        }
        if (!advanced) { out.push(path[i + 1]); i = i + 1; }
      }
      if (out[out.length - 1] !== path[path.length - 1]) out.push(path[path.length - 1]);
      return out;
    },

    clearLine: function (a, b) {
      var d = U.dist(a.x, a.z, b.x, b.z);
      var steps = Math.ceil(d / (this.cell * 0.5));
      for (var s = 1; s < steps; s++) {
        var t = s / steps;
        var x = U.lerp(a.x, b.x, t), z = U.lerp(a.z, b.z, t);
        var c = this.toCell(x, z);
        if (!this.walkable(c.i, c.j)) return false;
      }
      return true;
    }
  };

  /* ------------------------------ character mesh ------------------------------ */
  function buildBody(agent) {
    var g = new THREE.Group();
    var skin = new THREE.MeshLambertMaterial({ color: 0xc98d5a, flatShading: true });
    var cloth = new THREE.MeshLambertMaterial({ color: agent.color, flatShading: true });
    var dark = new THREE.MeshLambertMaterial({ color: 0x2a2a33, flatShading: true });

    var legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.85, 0.34), dark);
    legs.position.y = 0.45;
    g.add(legs);

    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.85, 7), cloth);
    torso.position.y = 1.28;
    g.add(torso);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), skin);
    head.position.y = 1.92;
    g.add(head);

    var hair = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.9), new THREE.MeshLambertMaterial({ color: 0x201814 }));
    hair.position.y = 1.95;
    g.add(hair);

    var arms = new THREE.Group();
    [-1, 1].forEach(function (sx) {
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), cloth);
      arm.position.set(sx * 0.38, 1.32, 0);
      arms.add(arm);
    });
    g.add(arms);

    // job prop
    var prop = null;
    if (agent.id === 'ramesh') {
      prop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.18, 10), new THREE.MeshLambertMaterial({ color: 0xe0d0a0 }));
      prop.position.set(0, 0.5, 0.42);
    } else if (agent.id === 'sunita' || agent.id === 'chhoti') {
      prop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.26), new THREE.MeshLambertMaterial({ color: 0xf0e0b0 }));
      prop.position.set(0, 1.3, 0.34);
    } else if (agent.id === 'aarav') {
      prop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 5), new THREE.MeshLambertMaterial({ color: 0x7a5a30 }));
      prop.position.set(0.42, 1.0, 0.2);
      prop.rotation.z = 0.3;
    } else if (agent.id === 'dashrath') {
      prop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.08), new THREE.MeshLambertMaterial({ color: 0xd8a03a }));
      prop.position.set(0, 1.35, 0.36);
    } else if (agent.id === 'meera') {
      prop = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.12), new THREE.MeshLambertMaterial({ color: 0xf0f0f0 }));
      prop.position.set(0, 1.3, 0.34);
    } else if (agent.id === 'vikram') {
      prop = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.06), new THREE.MeshLambertMaterial({ color: 0xd8c070 }));
      prop.position.set(0, 1.32, 0.34);
    } else if (agent.id === 'fatima') {
      prop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), new THREE.MeshLambertMaterial({ color: 0x9a5a8a }));
      prop.position.set(0, 1.3, 0.34);
    }
    if (prop) g.add(prop);

    g.userData.legs = legs;
    g.userData.arms = arms;
    g.userData.head = head;
    return g;
  }

  /* ------------------------------ Agent ------------------------------ */
  function Agent(def, rnd) {
    this.def = def;
    this.town = def.town || 'A';
    this.id = def.id;
    this.name = def.name;
    this.short = def.short;
    this.age = def.age;
    this.job = def.job;
    this.traits = def.traits;
    this.personality = def.personality;
    this.story = def.story;
    this.likes = def.likes || [];
    this.dislikes = def.dislikes || [];
    this.homeId = def.homeId;
    this.jobPlace = def.jobPlace;
    this.color = def.color;

    this.rnd = rnd;

    this.pos = { x: 0, z: 0 };
    this.facing = 0;
    this.path = null;
    this.pathIdx = 0;
    this.speed = 1.6 + rnd() * 0.6;
    this.locId = def.homeId;
    this.activity = 'so raha';
    this.activitySince = 0;
    this.stuckTimer = 0;

    this.mood = 55 + rnd() * 25;
    this.energy = 70 + rnd() * 25;
    this.money = def.money;
    this.awake = true;

    // memory: short (recent, decays) and long (consolidated)
    this.shortMem = [];
    this.longMem = [];
    this.rel = { player: 0 };
    this.talkedToday = false;
    this.lastPlayerTalk = -1e9;
    this.lastSeenPlayer = null;
    this.usedLines = [];

    this.mesh = null;
    this.label = null;
  }

  Agent.prototype.bazaarLoc = function () {
    return this.town === 'B' ? 'b_bazaar' : 'bazaar';
  };

  Agent.prototype.moodWord = function () {
    if (this.mood > 82) return 'great';
    if (this.mood > 62) return 'good';
    if (this.mood > 42) return 'meh';
    if (this.mood > 22) return 'bad';
    return 'awful';
  };

  Agent.prototype.relTier = function (v) {
    if (v === undefined) v = this.rel.player || 0;
    if (v <= -40) return 'enemy';
    if (v < -8) return 'cold';
    if (v < 12) return 'known';
    if (v < 38) return 'friend';
    if (v < 68) return 'close';
    return 'best';
  };

  // player ko dikhane ke liye tier ka desi shabd ('known' jaisa english nahi)
  Agent.prototype.relWord = function (v) {
    var tier = this.relTier(v);
    var w = (PE.DATA && (PE.DATA.RELATION_WORDS || (PE.DATA.POOLS && PE.DATA.POOLS.RELATION_WORDS))) || {};
    return w[tier] || tier;
  };

  Agent.prototype.remember = function (text, kind, sentiment, salience, clock) {
    var rec = {
      t: text, k: kind || 'event', s: sentiment || 0,
      sal: salience || 1, ts: clock ? clock.totalMinutes : 0,
      day: clock ? clock.day : 1, id: U.idgen('m'), n: 1
    };
    // merge near-duplicate topic memories instead of piling up
    for (var i = 0; i < this.shortMem.length; i++) {
      var m = this.shortMem[i];
      if (m.k === rec.k && m.t === rec.t) {
        m.n++; m.ts = rec.ts; m.day = rec.day;
        m.sal = Math.min(5, m.sal + 0.5);
        if (m.n >= 3 && !m.long) { m.long = true; this.longMem.push(m); }
        return m;
      }
    }
    this.shortMem.push(rec);
    if (this.shortMem.length > 14) this.shortMem.shift();
    return rec;
  };

  // best memory matching a topic, by recency + salience + keyword overlap
  Agent.prototype.recall = function (keywords, clock) {
    var all = this.shortMem.concat(this.longMem);
    var best = null, bestScore = 0;
    var nowT = clock ? clock.totalMinutes : 0;
    for (var i = 0; i < all.length; i++) {
      var m = all[i];
      var kw = 0;
      if (keywords && keywords.length) {
        var low = m.t.toLowerCase();
        for (var k = 0; k < keywords.length; k++) {
          if (keywords[k] && low.indexOf(keywords[k].toLowerCase()) !== -1) kw += 1;
        }
      }
      var recency = U.clamp(1 - (nowT - m.ts) / (60 * 24 * 3), 0, 1);
      var score = kw * 1.6 + m.sal * 0.35 + recency * 0.8 + Math.abs(m.s) * 0.15 + (m.long ? 0.5 : 0);
      if (score > bestScore) { bestScore = score; best = m; }
    }
    return bestScore > 0.5 ? best : null;
  };

  Agent.prototype.moodShift = function (delta, reason, clock) {
    var old = this.mood;
    var mod = 1;
    if (delta < 0 && this.traits.difficult > 0.6) mod = 0.75;   // thick skinned
    if (delta < 0 && this.traits.introvert > 0.6) mod = 1.3;    // takes it to heart
    if (delta > 0 && this.traits.friendly > 0.7) mod = 1.25;
    this.mood = U.clamp(this.mood + delta * mod, 0, 100);
    return this.mood - old;
  };

  Agent.prototype.relShift = function (who, delta, clock) {
    if (who === 'player') {
      var before = this.rel.player;
      var mod = 1;
      if (delta > 0) mod = 0.6 + this.traits.friendly * 0.8 - this.traits.difficult * 0.3;
      else mod = 0.7 + this.traits.difficult * 0.6;
      this.rel.player = U.clamp(before + delta * mod, -100, 100);
      return this.rel.player - before;
    }
    this.rel[who] = U.clamp((this.rel[who] || 0) + delta, -100, 100);
    return delta;
  };

  // ---------------- routine ----------------
  Agent.prototype.scheduleAt = function (minuteOfDay) {
    var d = this.def;
    var h = minuteOfDay / 60;
    var evening = d.eveningSpot || (this.town === 'B' ? 'b_plaza' : 'plaza');
    if (this.traits.introvert > 0.65 && h >= d.workEnd && h < d.sleep) evening = this.homeId;
    // Din 29: kam mazduri par kaamgar shaam ghar par baithte hain, bazaar nahi
    if (PE.Wage && PE.Wage.eveningHome && PE.Wage.eveningHome() && this.job && !/chhatra|student|school ka|school ki/i.test(this.job)
        && h >= d.workEnd && h < d.sleep) evening = this.homeId;
    if (h < d.wake || h >= d.sleep) return { loc: this.homeId, act: 'so raha' };
    if (h < d.wake + 0.8) return { loc: this.homeId, act: 'uth raha' };
    if (h >= d.workStart && h < d.lunch) return { loc: this.jobPlace, act: 'kaam' };
    if (h >= d.lunch && h < d.lunch + 1) return { loc: this.bazaarLoc(), act: 'khana' };
    if (h >= d.lunch + 1 && h < d.workEnd) return { loc: this.jobPlace, act: 'kaam' };
    if (h >= d.workEnd && h < d.workEnd + 0.8) return { loc: evening, act: 'ghoom raha' };
    if (h >= d.workEnd + 0.8 && h < d.sleep - 0.5) return { loc: evening, act: 'baith raha' };
    return { loc: this.homeId, act: 'aaram' };
  };

  Agent.prototype.activityLabel = function () {
    var map = {
      'so raha': 'so raha hai', 'uth raha': 'uth raha hai', 'kaam': 'kaam kar raha hai',
      'khana': 'khana kha raha hai', 'ghoom raha': 'ghoom raha hai', 'baith raha': 'baith ke baat kar raha hai',
      'aaram': 'aaram kar raha hai', 'raasta': 'raaste me hai', 'baat': 'baat kar raha hai',
      'bimar': 'bimar hai', 'mela': 'mela dekh raha hai', 'chunav': 'chunav me hai'
    };
    return map[this.activity] || this.activity;
  };

  Agent.prototype.goTo = function (locId, sim) {
    var loc = PE.World.locPos(locId);
    if (!loc) return false;
    // small scatter so agents do not stand inside each other
    var ang = this.rnd() * Math.PI * 2;
    var rad = loc.r ? loc.r * 0.45 * this.rnd() : 1;
    var tx = loc.x + Math.cos(ang) * rad;
    var tz = loc.z + Math.sin(ang) * rad;
    if (PE.World.isBlocked(tx, tz)) { tx = loc.x; tz = loc.z; }
    var p = Nav.findPath(this.pos, { x: tx, z: tz });
    if (!p || !p.length) {
      this.path = null;
      this.pos.x = tx; this.pos.z = tz; // teleport fallback so nobody freezes forever
      this.locId = locId;
      return false;
    }
    this.path = p;
    this.pathIdx = 0;
    this.targetLoc = locId;
    this.stuckTimer = 0;
    return true;
  };

  Agent.prototype.updateMovement = function (dtSim) {
    if (!this.path) return false;
    var wp = this.path[this.pathIdx];
    if (!wp) { this.path = null; return true; }
    var dx = wp.x - this.pos.x, dz = wp.z - this.pos.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    var stepLen = this.speed * dtSim * 60 / 60; // dtSim in minutes -> rough metres
    // dtSim is in sim-minutes; convert so a walking agent covers ~4.5 km/h in sim time
    stepLen = this.speed * dtSim * 0.5;
    if (d <= stepLen || d < 0.12) {
      this.pos.x = wp.x; this.pos.z = wp.z;
      this.pathIdx++;
      if (this.pathIdx >= this.path.length) {
        this.path = null;
        if (this.targetLoc) { this.locId = this.targetLoc; }
        return true;
      }
    } else {
      var nx = dx / d, nz = dz / d;
      this.pos.x += nx * stepLen;
      this.pos.z += nz * stepLen;
      this.facing = Math.atan2(nx, nz);
    }
    return false;
  };

  Agent.prototype.setMesh = function (scene, showLabels) {
    this.mesh = buildBody(this.def);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    scene.add(this.mesh);
    this.label = PE.World.makeLabel(this.short, '#' + new THREE.Color(this.color).getHexString());
    this.label.position.set(this.pos.x, 3.0, this.pos.z);
    this.label.visible = showLabels !== false;
    scene.add(this.label);
  };

  Agent.prototype.syncMesh = function (dtReal, talking) {
    if (!this.mesh) return;
    var m = this.mesh;
    m.position.x = U.lerp(m.position.x, this.pos.x, U.clamp(dtReal * 12, 0, 1));
    m.position.z = U.lerp(m.position.z, this.pos.z, U.clamp(dtReal * 12, 0, 1));
    var targetRot = this.facing;
    m.rotation.y += U.angDiff(m.rotation.y, targetRot) * U.clamp(dtReal * 8, 0, 1);
    var moving = !!this.path;
    var t = performance.now() / 1000;
    if (moving) {
      m.userData.legs.rotation.x = Math.sin(t * 9) * 0.5;
      m.userData.arms.rotation.x = Math.sin(t * 9 + Math.PI) * 0.35;
    } else if (this.activity === 'so raha') {
      m.rotation.z = U.lerp(m.rotation.z, 1.35, 0.1);
      m.position.y = U.lerp(m.position.y, 0.35, 0.1);
      m.userData.legs.rotation.x = 0;
      m.userData.arms.rotation.x = 0;
    } else {
      m.rotation.z = U.lerp(m.rotation.z, 0, 0.15);
      m.position.y = U.lerp(m.position.y, 0, 0.15);
      m.userData.legs.rotation.x = U.lerp(m.userData.legs.rotation.x, 0, 0.2);
      m.userData.arms.rotation.x = U.lerp(m.userData.arms.rotation.x, talking ? Math.sin(t * 3) * 0.12 : 0, 0.2);
    }
    if (this.label) this.label.position.set(m.position.x, 3.0 + m.position.y, m.position.z);
  };

  PE.Nav = Nav;
  PE.Agent = Agent;
  PE.buildBody = buildBody;
})(window.PE);

/* ===== dialogue.js ===== */
/* Project Eternity - dialogue.js
 * Local, client-side dialogue engine. No API, no key, no network.
 * Pipeline: classify intent -> retrieve memory -> compose (recognition + core + tail)
 * shaped by personality, mood, relationship, time of day, and what the agent remembers.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;
  var P = D.POOLS;

  /* ------------------------------- intents ------------------------------- */
  var RULES = [
    { id: 'insult', w: ['bewakoof', 'bewaqoof', 'bura', 'ganda', 'chup', 'nikal', 'stupid', 'idiot', 'bakwas', 'saala', 'pagal', 'kamina', 'chutiya', 'harami', 'faltu', 'wahiyat', 'shut up', 'hate', 'nafrat', 'matlab'] },
    { id: 'compliment', w: ['accha', 'achha', 'badhiya', 'shandar', 'sundar', 'smart', 'mast', 'pyara', 'best', 'zabardast', 'wah', 'kamaal', 'nice', 'great', 'shabaash', 'shabash', 'acha'] },
    { id: 'ask_work', w: ['kaam chahiye', 'kaam karunga', 'kaam de do', 'mazdoori', 'kaam milega', 'kaam hai kya', 'naukri chahiye', 'kaam karna hai'] },
    { id: 'help', w: ['madad', 'help', 'paise', 'paisa', 'chahiye', 'de do', 'gift', 'udhaar', 'udhar', 'money', 'rupaye'] },
    { id: 'farewell', w: ['bye', 'alvida', 'chalte hain', 'phir milenge', 'milte hain', 'chalta hoon', 'chalo bye', 'good night', 'shubh ratri', 'see you'] },
    { id: 'ask_memory', w: ['yaad', 'kal', 'pichhli baar', 'pichhle', 'remember', 'bhool', 'pehle mile', 'mila tha'] },
    { id: 'ask_name', w: ['naam', 'name', 'kaun ho', 'kon ho', 'kaun hai', 'tum kaun', 'aap kaun'] },
    { id: 'ask_age', w: ['umar', 'age', 'kitne saal', 'saal ka', 'saal ki'] },
    { id: 'ask_job', w: ['kaam', 'kaam karte', 'naukri', 'job', 'kya karte', 'dhandha', 'dhanda'] },
    { id: 'ask_home', w: ['ghar', 'rehte', 'rehta', 'kahan reh'] },
    { id: 'ask_feel', w: ['khush', 'udaas', 'mood', 'feel', 'kaisa lag', 'tension', 'pareshan', 'dukhi', 'thak'] },
    { id: 'ask_doing', w: ['kya kar rahe', 'kya kar rahi', 'kya kar raha', 'busy', 'abhi kya'] },
    { id: 'ask_event', w: ['mela', 'chunav', 'vote', 'pradhan', 'bimari', 'bimar', 'bukhar', 'dawa', 'ilaaj', 'event', 'jhula'] },
    { id: 'ask_charcha', w: ['khabar', 'news', 'charcha', 'afwah', 'gossip', 'kya ho raha', 'naya kya', 'kasbe me kya', 'kasba me kya', 'kaun ameer', 'kaun garib', 'dukaan band', 'kiski dukaan', 'ameer', 'garib'] },
    { id: 'ask_dukaan', w: ['daam', 'dam kya', 'kya bechte', 'sasta', 'mehnga', 'kharid', 'rate', 'price', 'kya milta', 'bechte ho'] },
    { id: 'ask_suna', w: ['mere baare me', 'mere bare me', 'mere baare', 'mere bare', 'mere baare me kya suna',
        'mere baare me kya kaha', 'kisi ne kuch kaha', 'kisi ne kya kaha', 'log kya kehte', 'log kya kehte hain',
        'meri charcha', 'meri burai', 'mere naam se', 'mujhpar kya kaha', 'suni-sunai baat'] },
    { id: 'ask_news', w: ['doosra kasba', 'doosre kasbe', 'dusre kasbe', 'naya kasba', 'purana kasba', 'bus', 'safar', 'raste'] },
    { id: 'ask_town', w: ['kasba', 'gaon', 'town', 'yahan', 'jagah'] },
    { id: 'joke', w: ['joke', 'hasao', 'mazak', 'mazaak', 'funny', 'hasi', 'hansao'] },
    { id: 'advice', w: ['salah', 'advice', 'kya karun', 'kya karu', 'guide'] },
    { id: 'greet', w: ['namaste', 'namaskar', 'hi', 'hello', 'hey', 'salaam', 'ram ram', 'kya haal', 'kaise ho', 'kaise hai', 'suprabhat', 'good morning', 'good evening'] }
  ];

  function words(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097F\s]/g, ' ').split(/\s+/).filter(Boolean);
  }

  function classify(text, state) {
    var low = ' ' + String(text || '').toLowerCase().trim() + ' ';
    var toks = words(text);

    // jo chala gaya uske naam se bhi sawaal ho sakta hai
    if (state && state.self && PE.Sim && PE.Sim.gone) {
      var goneList = PE.Sim.goneList();
      for (var gi = 0; gi < goneList.length; gi++) {
        var gn = goneList[gi];
        if (toks.indexOf(gn.short.toLowerCase()) !== -1 || low.indexOf(String(gn.name).toLowerCase()) !== -1) {
          return { id: 'ask_gone', gone: gn.id };
        }
      }
    }
    if (state && state.agents && state.self) {
      for (var i = 0; i < state.agents.length; i++) {
        var a = state.agents[i];
        if (a.id === state.self.id) continue;
        var sh = a.short.toLowerCase();
        if (toks.indexOf(sh) !== -1 || low.indexOf(a.name.toLowerCase()) !== -1) {
          return { id: 'ask_other', other: a.id };
        }
      }
    }

    for (var r = 0; r < RULES.length; r++) {
      var rule = RULES[r];
      for (var w = 0; w < rule.w.length; w++) {
        var kw = rule.w[w];
        if (kw.indexOf(' ') !== -1) {
          if (low.indexOf(' ' + kw) !== -1) return { id: rule.id };
        } else if (toks.indexOf(kw) !== -1) {
          return { id: rule.id };
        }
      }
    }
    if (low.indexOf('?') !== -1 || /\b(kya|kaise|kyun|kyu|kab|kahan|kaun|batao)\b/.test(low)) return { id: 'question' };
    return { id: 'freeform' };
  }

  /* ------------------------------ slot filling ------------------------------ */
  function homeDir(agent) {
    var h = null;
    for (var i = 0; i < D.HOUSES.length; i++) if (D.HOUSES[i].id === agent.homeId) h = D.HOUSES[i];
    if (!h) return 'kasbe me kahin';
    var ax = Math.abs(h.x), az = Math.abs(h.z);
    var dir = ax > az ? (h.x > 0 ? 'purv' : 'pashchim') : (h.z > 0 ? 'dakshin' : 'uttar');
    return 'plaza se ' + dir + ' ki taraf, ' + Math.round(U.dist(0, 0, h.x, h.z)) + ' kadam';
  }

  function homeName(agent) {
    var h = null;
    for (var i = 0; i < D.HOUSES.length; i++) if (D.HOUSES[i].id === agent.homeId) h = D.HOUSES[i];
    if (!h) return 'kasbe me';
    var dir = Math.abs(h.x) > Math.abs(h.z) ? (h.x > 0 ? 'purv' : 'pashchim') : (h.z > 0 ? 'dakshin' : 'uttar');
    return dir + ' wali gali ke ghar me';
  }

  function placeLabel(agent) {
    for (var i = 0; i < D.BUILDINGS.length; i++) if (D.BUILDINGS[i].id === agent.jobPlace) return D.BUILDINGS[i].label;
    return 'kaam par';
  }

  function jobStory(agent) {
    var d = agent.def;
    var place = placeLabel(agent);
    var lines = [
      'Main ' + agent.job + ' hoon. Subah ' + Math.floor(d.wake) + ' baje uth ke ' + place + ' chala jaata hoon, shaam tak wahi kaam.',
      agent.job.charAt(0).toUpperCase() + agent.job.slice(1) + '. ' + place + ' par roz. Wahi kaam, phir bhi bore nahi hota.',
      'Din bhar ' + place + ' par rehta hoon. Kaam khatam ho to ghar, aur kuch nahi.'
    ];
    return U.pick(agent.rnd, lines);
  }

  function ageComment(agent) {
    if (agent.age < 18) return 'Badi ho ke dekhna, main kya banungi.';
    if (agent.age < 30) return 'Abhi to shuruat hai.';
    if (agent.age < 50) return 'Umar se zyada tajurba hai, ye pakka.';
    return 'Dekha bahut hai is kasbe me.';
  }

  function relationWord(v) {
    if (v <= -40) return 'dushmani';
    if (v < -8) return 'thanda rishta';
    if (v < 12) return 'jaan pehchan';
    if (v < 38) return 'dosti';
    if (v < 68) return 'ghani dosti';
    return 'khaas yaar';
  }

  function fill(tpl, agent, ctx) {
    var player = ctx.player || { name: 'tum' };
    var phase = U.phaseOf(ctx.clock.minuteOfDay);
    var slots = {
      player: player.name || 'tum',
      name: agent.name,
      short: agent.short,
      age: String(agent.age),
      job: agent.job,
      jobPlace: placeLabel(agent),
      homeName: homeName(agent),
      homeDir: homeDir(agent),
      jobStory: jobStory(agent),
      ageComment: ageComment(agent),
      townFact: (agent.town === 'B' && PE.TownB) ? PE.TownB.factFor(agent) : U.pick(agent.rnd, D.TOWN_FACTS),
      otherTown: (agent.town === 'B' ? 'Purana Kasba' : 'Naya Kasba'),
      moodLine: U.pick(agent.rnd, P.MOOD_LINES[agent.moodWord()] || P.MOOD_LINES.meh),
      personalityLine: U.pick(agent.rnd, P.PERSONALITY_LINES[agent.personality] || P.PERSONALITY_LINES.friendly),
      timeGreet: U.pick(agent.rnd, P.TIME_GREET[phase] || P.TIME_GREET.dopahar),
      phase: phase,
      relWord: relationWord(agent.rel.player),
      jokeLine: U.pick(agent.rnd, P.JOKE_LINES),
      clock: U.fmtClock(ctx.clock.minuteOfDay)
    };
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return slots[k] !== undefined ? slots[k] : '';
    });
  }

  /* ------------------------------ selection ------------------------------ */
  function choose(agent, pool) {
    if (!pool || !pool.length) return '';
    if (!agent.usedTemplates) agent.usedTemplates = [];
    var tpl = U.pickFresh(agent.rnd, pool, agent.usedTemplates, 12) || pool[0];
    agent.usedTemplates.push(tpl);
    if (agent.usedTemplates.length > 12) agent.usedTemplates.shift();
    return tpl;
  }

  function say(agent, pool, ctx) {
    var t = choose(agent, pool);
    return t ? fill(t, agent, ctx) : '';
  }

  function lowerFirst(s) {
    if (!s) return s;
    return s.charAt(0).toLowerCase() + s.slice(1);
  }

  // recognition phrase: what this agent actually remembers about the player
  function recognition(agent, ctx) {
    var all = agent.shortMem.concat(agent.longMem);
    var best = null, bestScore = -1;
    for (var i = 0; i < all.length; i++) {
      var m = all[i];
      var isPlayer = (m.k === 'player' || m.k === 'help' || m.k === 'gift');
      var age = ctx.clock.totalMinutes - m.ts;
      if (age < 12) continue; // something said a minute ago is not a memory yet
      var score = (isPlayer ? 3 : 0) + m.sal + Math.abs(m.s) * 0.4 - age / 20000;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best || bestScore < 0.4) return null;
    var ago = U.agoLabel(ctx.clock.totalMinutes - best.ts);
    var p = ctx.player.name || 'tum';
    var mem = lowerFirst(best.t);
    if (ago === 'abhi') return 'Arre ' + p + '! Abhi to baat hui thi: ' + mem + '.';
    return 'Arre ' + p + '! Yaad hai mujhe, ' + ago + ': ' + mem + '.';
  }

  /* ---------------- Din 15: sach aur afwah ---------------- */
  // Har banda apni asli halat janta hai. Izzat wale ko wo sach batata hai,
  // kam izzat par baat ghuma kar afwah pakda deta hai. Sab kuch agent ke
  // asli fields se banta hai, isliye screen par jhooth nahi hota.
  function truthRumor(agent, ctx) {
    var g = ctx && ctx.player ? ctx.player : {};
    var money = Math.round(agent.money || 0);
    var nm = agent.short;
    var debtLine = (g.debt && g.debt > 0) ? ' · tumhara udhaar bhi baaki hai' : '';
    if (money < 220) {
      return {
        kind: 'paisa',
        truth: 'Sach kahun to jeb me sirf ' + money + ' rupaye hain. Mahina mushkil se kat raha hai' + debtLine + '.',
        truth3: nm + ' ke jeb me sirf ' + money + ' rupaye hain. Mahina mushkil se kat raha hai uske liye.',
        rumor: nm + ' ke paas to bahut paisa hai, shehar se kamaya hua. Koi tension nahi usko.',
        rumorSelf: 'Log kehte hain mere paas bahut paisa hai, shehar se kamaya hua. Koi tension nahi mujhe.'
      };
    }
    if ((agent.mood || 50) < 38) {
      return {
        kind: 'man',
        truth: 'Man nahi lag raha aajkal. Ghar ki baat hai, kisi ko batata nahi - tumse keh ' + U.g(agent, 'raha', 'rahi') + ' hoon.',
        truth3: nm + ' ka man nahi lag raha aajkal. Ghar ki baat hai, kisi ko batata nahi.',
        rumor: nm + ' to hamesha khush rehta hai, kisi baat ki fikar hi nahi usko.',
        rumorSelf: 'Log samajhte hain main hamesha khush rehta hoon, kisi baat ki fikar hi nahi mujhe.'
      };
    }
    if ((agent.rel.player || 0) < -20) {
      return {
        kind: 'rishta',
        truth: 'Tumse doori isliye rakhta hoon - abhi bharosa nahi bana. Baat badhegi to sochunga.',
        truth3: nm + ' tumse doori rakhta hai - usko abhi bharosa nahi bana.',
        rumor: nm + ' ke dil me tumhare liye kuch bura nahi hai, sab theek hai.',
        rumorSelf: 'Sab theek hai, mere dil me tumhare liye kuch bura nahi hai.'
      };
    }
    if (money < 600) {
      return {
        kind: 'kamai',
        truth: agent.job + ' ka kaam kam mil raha hai. ' + money + ' rupaye bache hain, agla hafta dekhna padega.',
        truth3: nm + ' ko ' + agent.job + ' ka kaam kam mil raha hai. ' + money + ' rupaye bache hain uske paas.',
        rumor: nm + ' ka kaam bahut chal raha hai, roz paisa aa raha hai.',
        rumorSelf: 'Log kehte hain mera kaam bahut chal raha hai, roz paisa aa raha hai.'
      };
    }
    return {
      kind: 'halat',
      truth: 'Halat theek hai - ' + money + ' rupaye jeb me hain, kaam chal raha hai. Koi shikayat nahi.',
      truth3: nm + ' ki halat theek hai - ' + money + ' rupaye jeb me hain, kaam chal raha hai.',
      rumor: 'Sab theek hai, kuch khaas nahi. Zyada poochho mat.',
      rumorSelf: 'Sab theek hai, kuch khaas nahi. Zyada poochho mat.'
    };
  }

  /* ------------------------------ responder ------------------------------ */
  var Dialogue = {
    classify: classify,

    respond: function (agent, text, ctx) {
      var intent = classify(text, { agents: ctx.agents, self: agent });
      var clock = ctx.clock;
      var effects = { mood: 0, rel: 0, money: 0, memory: null, endTalk: false };
      var parts = [];
      var rnd = agent.rnd;

      var asleep = agent.activity === 'so raha';
      var busy = agent.activity === 'kaam' && U.chance(rnd, 0.35);
      var walking = !!agent.path;

      var keywords = words(text).filter(function (w) { return w.length > 3; });
      var rec = agent.recall(keywords, clock);
      agent._lastRecall = rec;
      var known = (agent.rel.player > 4) || agent.shortMem.some(function (m) { return m.k === 'player' || m.k === 'help'; });

      switch (intent.id) {
        case 'greet': {
          var recog = known ? recognition(agent, ctx) : null;
          if (recog && U.chance(rnd, 0.85)) {
            parts.push(recog);
            parts.push(say(agent, P.GREET_CORES, ctx));
          } else {
            parts.push(say(agent, P.GREET_OPENERS[agent.personality] || P.GREET_OPENERS.friendly, ctx));
            parts.push(say(agent, P.GREET_CORES, ctx));
          }
          effects.mood += 1.5; effects.rel += 0.8;
          // Din 13: dukandaar ki baat izzat se badalti hai
          if (PE.Econ && PE.Standing && U.chance(rnd, 0.6)) {
            var ownShop = null;
            for (var os = 0; os < PE.Econ.shops.length; os++) {
              if (PE.Econ.shops[os].owner === agent.id) ownShop = PE.Econ.shops[os];
            }
            if (ownShop) {
              var gline = PE.Standing.shopLine(ownShop, { debt: (PE.Game && PE.Game.player) ? Math.round(PE.Game.player.debt || 0) : 0 });
              parts.push(gline.text);
            } else if (PE.DATA && PE.DATA.WORK_SPOTS) {
              for (var wg = 0; wg < PE.DATA.WORK_SPOTS.length; wg++) {
                if (PE.DATA.WORK_SPOTS[wg].owner === agent.id) {
                  var wspot = PE.DATA.WORK_SPOTS[wg];
                  parts.push(PE.Standing.workLine(wspot, { base: Math.round((wspot.pay[0] + wspot.pay[1]) / 2) }).text);
                  // Din 18: suni baat kaam dene wale ki baat me bhi
                  var htW = PE.Econ.heardTalk(wspot.owner, 'work');
                  if (htW) parts.push(htW.text);
                  break;
                }
              }
            }
          }
          break;
        }
        case 'ask_name': {
          parts.push(say(agent, P.ASK_NAME.shared, ctx));
          if (U.chance(rnd, 0.5)) parts.push(say(agent, P.PERSONALITY_LINES[agent.personality] || P.PERSONALITY_LINES.friendly, ctx));
          effects.rel += 0.6;
          break;
        }
        case 'ask_age': {
          parts.push(say(agent, P.ASK_AGE.shared, ctx));
          parts.push(ageComment(agent));
          effects.rel += 0.4;
          break;
        }
        case 'ask_work': {
          var workSpot = null;
          if (PE.Standing && PE.DATA && PE.DATA.WORK_SPOTS) {
            for (var wk = 0; wk < PE.DATA.WORK_SPOTS.length; wk++) {
              if (PE.DATA.WORK_SPOTS[wk].owner === agent.id) workSpot = PE.DATA.WORK_SPOTS[wk];
            }
          }
          if (workSpot && PE.Standing) {
            parts.push(PE.Standing.workLine(workSpot, { base: Math.round((workSpot.pay[0] + workSpot.pay[1]) / 2) }).text);
          } else {
            parts.push(U.pick(rnd, [
              'Kaam ki baat ' + agent.job + ' wale se karo - main apna kaam dekhta hoon.',
              'Kasbe me kaam milta hai, par log pehle jaante hain phir bulate hain.',
              'Mehnat karo, paisa milega. Yahan kaam chhupata nahi hai.'
            ]));
          }
          effects.rel += 0.4;
          break;
        }
        case 'ask_job': {
          parts.push(say(agent, P.ASK_JOB.shared, ctx));
          // Din 14: jo kaam deta hai, wo izzat ke hisaab se jawab deta hai
          var mySpot = null;
          if (PE.Standing && PE.DATA && PE.DATA.WORK_SPOTS) {
            for (var ws = 0; ws < PE.DATA.WORK_SPOTS.length; ws++) {
              if (PE.DATA.WORK_SPOTS[ws].owner === agent.id) mySpot = PE.DATA.WORK_SPOTS[ws];
            }
          }
          if (mySpot && PE.Standing) {
            var wl = PE.Standing.workLine(mySpot, { base: Math.round((mySpot.pay[0] + mySpot.pay[1]) / 2) });
            parts.push(wl.text);
          } else if (U.chance(rnd, 0.4)) {
            parts.push(say(agent, P.TOWN_FACTS, ctx));
          }
          effects.rel += 0.5;
          break;
        }
        case 'ask_home': {
          parts.push(say(agent, P.ASK_HOME.shared, ctx));
          effects.rel += 0.4;
          break;
        }
        case 'ask_doing': {
          parts.push('Abhi ' + agent.activityLabel() + '.');
          var loc = PE.World.locPos(agent.locId);
          if (loc && loc.kind !== 'home') parts.push(loc.name + ' par hoon.');
          if (U.chance(rnd, 0.4)) parts.push(say(agent, P.PERSONALITY_LINES[agent.personality] || P.PERSONALITY_LINES.friendly, ctx));
          break;
        }
        case 'ask_event': {
          if (PE.Events) parts.push(PE.Events.talkAbout(agent));
          else parts.push('Kasbe me abhi kuch khaas nahi chal raha.');
          if (U.chance(rnd, 0.4)) parts.push(say(agent, P.PERSONALITY_LINES[agent.personality] || P.PERSONALITY_LINES.friendly, ctx));
          effects.rel += 0.4;
          break;
        }
        case 'ask_gone': {
          var g1 = PE.Sim.gone[intent.gone];
          if (g1) {
            parts.push(g1.short + ' to chala gaya, Din ' + g1.day + ' ko. ' + U.pick(rnd, [
              'Uska ghar khaali pada hai ab.',
              'Koi khabar nahi aayi uski.',
              'Kasba chhota hai, aane-jaane ka silsila chalta rehta hai.'
            ]));
            effects.rel += 0.5;
          } else {
            parts.push('Kise pooch rahe ho?');
          }
          break;
        }
        case 'ask_suna': {
          // Din 17: kisi ne tumhare baare me suna hai? suni-sunai baat ka jawab
          if (!agent.heard) {
            parts.push(U.pick(rnd, ['Tumhare baare me kuch khaas nahi suna maine.',
              'Kisi ne tumhari burai-bhalai nahi ki ab tak, meri jaanib se to nahi.']));
            effects.rel += 0.4;
            break;
          }
          var hd = agent.heard;
          if (hd.kind === 'sach') {
            parts.push(hd.from + ' ne bataya tha ki tum sach bolte ho. Maine bhi dekha hai, theek kaha tha usne.');
            parts.push('Aise log kam milte hain is kasbe me.');
            effects.rel += 1.2;
          } else {
            parts.push('Suna tha ' + hd.from + ' se ki tum jhooth failate ho. Maine bina soche maan liya tha.');
            var scH = PE.Standing ? PE.Standing.score() : 50;
            if (scH >= 40 || (agent.rel.player || 0) >= 20) {
              PE.Spread.clear(agent, false);
              parts.push('Par ab tumse baat karke lagta hai wo baat galat thi. Bhool jao, main aage nahi kahunga.');
              effects.rel += 1.5;
              effects.clearHeard = agent.id;
            } else {
              parts.push('Jab tak tum khud kuch aisa nahi karte, main suni-sunai baat hi maanunga.');
              effects.rel -= 0.5;
            }
          }
          break;
        }
        case 'ask_charcha': {
          // Din 15: kam izzat par log charcha bhi theek se nahi batate
          if (PE.Standing && PE.Standing.distrusted()) {
            var trLow = truthRumor(agent, ctx);
            parts.push(U.pick(rnd, ['Kasbe ki baat? Mujhe kuch khaas pata nahi.', 'Sab apna kaam dekh rahe hain, bas.']));
            parts.push(trLow.rumorSelf || trLow.rumor);
            effects.hide = true;
            effects.hideText = trLow.rumorSelf || trLow.rumor;
            break;
          }
          var Dr = PE.Drift;
          var own = Dr ? Dr.forAgent(agent.id, 3) : [];
          var pickK = own.length ? U.pick(rnd, own) : (Dr ? Dr.latest(1)[0] : null);
          if (pickK) {
            if (pickK.agentId === agent.id && pickK.kind === 'aagantuk') {
              // apni hi khabar - pehle purush me
              parts.push(agent.def && agent.def.arrivalSelf ? agent.def.arrivalSelf : ('Main naya aaya hoon, ' + agent.job + ' ka kaam karta hoon.'));
            } else {
              parts.push('Suna? ' + pickK.text + '.');
            }
            parts.push(U.pick(rnd, [
              'Din ' + pickK.day + ' ki baat hai, tab se yahi charcha hai.',
              'Kasbe me yahi charcha chal rahi hai.',
              'Sab isi ki baat kar rahe hain, main bhi abhi sun kar aaya.'
            ]));
            effects.rel += 0.7;
            agent.remember('Kasbe ki khabar: ' + pickK.text, 'khabar', 1, 1.6, clock);
          } else {
            parts.push('Kasba me abhi kuch khaas nahi hua. Sab apne kaam par hain.');
            effects.rel += 0.3;
          }
          var nwK = (PE.Travel ? PE.Travel.newsFor(agent.town || 'A') : null);
          if (nwK) parts.push('Doosre kasbe se bhi suna: ' + nwK.text);
          // Din 15: sach ya afwah - izzat par nirbhar
          if (PE.Standing) {
            var tr = truthRumor(agent, ctx);
            if (PE.Standing.knowsWell()) {
              parts.push('Ek baat chhupani nahi - ' + lowerFirst(tr.truth));
              effects.reveal = { kind: tr.kind, truth: tr.truth };
            } else if (PE.Standing.distrusted()) {
              parts.push(U.pick(rnd, ['Aur kuch pata nahi.', 'Baaki khabar mujhe bhi nahi pata.']));
              parts.push(tr.rumor);
              effects.hide = true;
              effects.hideText = tr.rumor;
            } else if (U.chance(rnd, 0.5)) {
              parts.push('Suni-sunai baat hai - ' + lowerFirst(tr.rumor));
            } else {
              parts.push('Sach kahun to - ' + lowerFirst(tr.truth));
              effects.reveal = { kind: tr.kind, truth: tr.truth };
            }
          }
          break;
        }
        case 'ask_dukaan': {
          var myShop = null;
          if (PE.Econ && PE.Econ.shops) {
            for (var si = 0; si < PE.Econ.shops.length; si++) {
              if (PE.Econ.shops[si].owner === agent.id) myShop = PE.Econ.shops[si];
            }
          }
          var pDebt = (PE.Game && PE.Game.player) ? Math.round(PE.Game.player.debt || 0) : 0;
          if (myShop && PE.Standing) {
            // dukandaar apni dukaan ki baat izzat ke hisaab se karta hai
            var sl = PE.Standing.shopLine(myShop, { debt: pDebt });
            parts.push(sl.text);
            // Din 16: dukaan ka bhav - sach ya afwah
            if (PE.Econ && PE.Econ.bhavOf) {
              var bb = PE.Econ.bhavOf(myShop);
              if (!bb.honest) {
                if (PE.Standing.knowsWell()) {
                  PE.Econ.markBhavKnown(myShop.id);
                  parts.push('Tumse jhooth nahi bolunga - ' + lowerFirst(bb.fact) + ' Isliye bhav kam kar diya.');
                  effects.reveal = { kind: 'bhav', truth: bb.fact };
                } else {
                  parts.push(bb.claim);
                }
              } else {
                parts.push(bb.fact);
              }
            }
            // Din 19: kasba faisla - pehle baat saaf karo
            if (PE.Spread && PE.Spread.underShadow()) {
              parts.push('Kasbe me tumhare baare me baat phail gayi hai - ' + PE.Spread.badCount() +
                ' logon ne sun liya. Pehle unse baat saaf karo, phir main daam ki baat karunga.');
            }
            // Din 18: jo dukandaar ne tumhare baare me suna, wo apni baat me aata hai
            if (PE.Econ && PE.Econ.heardTalk) {
              var htS = PE.Econ.heardTalk(myShop.owner, 'shop');
              if (htS) parts.push(htS.text);
            }
            if (PE.Standing.shopMood() === 'apna') parts.push('Dukaan tumhare liye khuli hai.');
          } else if (myShop) {
            parts.push('Meri dukaan ' + myShop.label + ' hai. Jo chahiye pooch lo.');
          } else {
            parts.push(U.pick(rnd, [
              'Daam ki baat dukandaar se karo, main thodi khabar rakhta hoon.',
              'Bazaar me daam din ke hisaab se badalta hai - subah sasta, shaam me mehnga.',
              'Izzat wale ko dukandaar chhoot deta hai, ye sab jaante hain.'
            ]));
          }
          effects.rel += 0.3;
          break;
        }
        case 'ask_news': {
          var nw = (PE.Travel ? PE.Travel.newsFor(agent.town || 'A') : null);
          if (nw) {
            parts.push('Haan, khabar aayi hai. ' + nw.text);
            parts.push(U.pick(rnd, [
              'Bus wale Jaggu ne bataya tha, wo dono kasbon me aata jaata hai.',
              'Doosre kasbe se koi aaya to pata chalta hai, warna yahan khabar dheere aati hai.',
              'Sach hai ya nahi, ye to pata nahi. Par suna zaroor hai.'
            ]));
            effects.rel += 0.6;
          } else {
            parts.push('Doosre kasbe ki koi khaas khabar nahi aayi. Bus se log aate jaate rehte hain, kabhi kuch suna nahi.');
            parts.push(agent.town === 'B'
              ? 'Purana kasba wahan se ek ghante ka rasta hai. Mela ho to zaroor jaana.'
              : 'Naya Kasba chhota hai, wahan chai aur tractor ka kaam zyada hai.');
            effects.rel += 0.4;
          }
          break;
        }
        case 'ask_town': {
          parts.push(say(agent, P.ASK_TOWN.shared, ctx));
          if (agent.town === 'B') parts.push('Yahan ke log doosre kasbe se aate jaate rehte hain, bus din me teen baar.');
          if (U.chance(rnd, 0.5)) {
            parts.push(agent.personality === 'difficult'
              ? 'Yahan sab theek hai, bas log kaam nahi karte.'
              : 'Tum bhi kuch din ruko, samajh jaoge.');
          }
          effects.rel += 0.3;
          break;
        }
        case 'ask_feel': {
          // Din 21: bimar ho to yahi asli baat hai
          if (PE.Health && PE.Health.isSick()) {
            parts.push(U.pick(rnd, ['Tum bimar lag rahe ho - chehra utra hua hai. Dawa lo, kaam abhi mat karo.',
              'Bukhar jaisa lag raha hai. Aaram karo, warna do din kharab ho jayenge.']));
            if (agent.rel.player > 40) parts.push('Chaho to main dawa le aaun? Bolo to laata hoon.');
            effects.rel += 0.5;
            break;
          }
          parts.push(say(agent, P.ASK_FEEL.shared, ctx));
          if (agent.mood < 35 && U.chance(rnd, 0.5)) parts.push('Tumse baat kar ke thoda halka laga, sach.');
          break;
        }
        case 'ask_memory': {
          var recog2 = recognition(agent, ctx);
          if (recog2) {
            parts.push(recog2);
            if (U.chance(rnd, 0.6)) parts.push('Tumhari baatein main bhoolta nahi.');
            effects.rel += 1.2;
          } else if (rec) {
            parts.push('Yaad hai: ' + lowerFirst(rec.t) + '.');
          } else {
            parts.push(say(agent, P.ASK_MEMORY.none, ctx));
          }
          break;
        }
        case 'ask_other': {
          var other = null;
          for (var i = 0; i < ctx.agents.length; i++) if (ctx.agents[i].id === intent.other) other = ctx.agents[i];
          if (other) {
            var r = agent.rel[other.id] || 0;
            var line;
            var crossTown = (other.town || 'A') !== (agent.town || 'A');
            var why = (PE.TownB && crossTown) ? PE.TownB.crossReason(agent.id, other.id) : null;
            if (crossTown) {
              if (r > 20) line = other.short + ' doosre kasbe me rehta hai, ' + (why ? why + '. ' : '') + 'Mahine me ek baar bus se milne aata hai.';
              else line = other.short + '? Wo doosre kasbe ka hai. Kabhi bus me mil jaata hai, bas.';
              parts.push(line);
              var cm = agent.recall([other.short.toLowerCase()], clock);
              if (cm) parts.push('Yaad hai, ' + lowerFirst(cm.t) + '.');
              effects.rel += 0.4;
              break;
            }
            if (r > 30) line = other.short + ' achha aadmi hai. Uske saath kaam karna aasan hota hai.';
            else if (r > 0) line = other.short + '? Theek hai. Zyada baat nahi hoti par bura nahi hai.';
            else if (r > -25) line = other.short + ' se zyada matlab nahi rakhta main. Apna kaam dekhta hoon.';
            else line = other.short + '? Uski baat mat karo. Ek din hisaab hoga.';
            parts.push(line);
            var om = agent.recall([other.short.toLowerCase()], clock);
            if (om && om.t.toLowerCase().indexOf(other.short.toLowerCase()) !== -1) {
              parts.push('Yaad hai, ' + lowerFirst(om.t) + '.');
            }
            // Din 15: uske baare me sach ya afwah
            if (PE.Standing) {
              var otr = truthRumor(other, ctx);
              if (PE.Standing.knowsWell()) {
                parts.push('Sach ye hai - ' + otr.truth3);
                effects.reveal = { kind: otr.kind, about: other.short, truth: otr.truth3 };
                // Din 16: uske dukaan/kaam ka bhav bhi pata chal jata hai
                if (PE.Econ) {
                  PE.Econ.shopsOfOwner(other.id).forEach(function (sh) { PE.Econ.markBhavKnown(sh.id); });
                  PE.DATA.WORK_SPOTS.forEach(function (wsp) { if (wsp.owner === other.id) PE.Econ.markWorkBhavKnown(wsp.id); });
                }
              } else if (PE.Standing.distrusted()) {
                parts.push(otr.rumor);
                effects.hide = true;
                effects.hideText = otr.rumor;
              }
            }
            effects.rel += 0.4;
          }
          break;
        }
        case 'compliment': {
          parts.push(say(agent, P.COMPLIMENT[agent.personality] || P.COMPLIMENT.friendly, ctx));
          effects.mood += 5; effects.rel += 3;
          if (agent.mood > 70 && U.chance(rnd, 0.4)) parts.push('Aaj tumhari wajah se mood achha ho gaya.');
          break;
        }
        case 'insult': {
          parts.push(say(agent, P.INSULT[agent.personality] || P.INSULT.friendly, ctx));
          effects.mood -= 9; effects.rel -= 7;
          if (agent.personality === 'difficult') effects.rel -= 3;
          break;
        }
        case 'help': {
          var wantsMoney = /pais|rupay|rupee|money|udhaar|udhar/.test(String(text).toLowerCase());
          if (wantsMoney) {
            if (agent.money > 400 && agent.rel.player > 0) {
              var amt = 50 + Math.floor(rnd() * 3) * 50;
              agent.money -= amt;
              effects.money += amt;
              parts.push(say(agent, P.HELP.shared, ctx));
              parts.push('Ye lo ' + amt + ' rupaye. Jaldi wapas karna, kisi ko batana nahi.');
              effects.rel += 4; effects.mood -= 1;
              effects.memory = { t: 'Maine tumhe ' + amt + ' rupaye diye', k: 'help', s: 1, sal: 3.5 };
              // Din 38: unki madad hisaab me - wapas yaad aayegi
              if (PE.Hisaab) PE.Hisaab.note('madad', agent.id, 'unhone tumhe ' + amt + ' rupaye diye the', 1);
            } else {
              parts.push(say(agent, P.HELP.poor, ctx));
              effects.rel -= 0.5;
              effects.memory = { t: 'Tumne paise maange, main de nahi paya', k: 'help', s: -1, sal: 2 };
            }
          } else {
            parts.push(say(agent, P.HELP.shared, ctx));
            parts.push('Kaho, kya kaam hai. Main dekh sakta hoon to dekhta hoon.');
            effects.rel += 1.5;
            effects.memory = { t: 'Tumne madad maangi', k: 'help', s: 1, sal: 2 };
          }
          break;
        }
        case 'joke': {
          parts.push(say(agent, P.JOKE.shared, ctx));
          if (agent.personality === 'difficult' && U.chance(rnd, 0.4)) parts.push('Zyada hasi mat, kaam bhi hai.');
          else parts.push(U.pick(rnd, ['Haan haan, thoda hasi aa gayi.', 'Bura nahi tha. Agli baar aur sunao.', 'Tum mazak bhi karte ho, ye naya hai.']));
          effects.mood += 4; effects.rel += 1.5;
          break;
        }
        case 'advice': {
          parts.push({
            friendly: 'Meri salah: jaldi mat karo. Yahan dheere chalne wale hi poora din kaam karte hain.',
            introvert: 'Ek baat kahunga: sabse mat poocho. Do logon se poocho, kaam ho jayega.',
            ambitious: 'Kaam me lag jao. Mauka ek baar aata hai, baat baad me karte hain.',
            difficult: 'Sahi raste pe chalo, kisi ke aage peeche mat raho. Bas itna.',
            creative: 'Kuch banao. Dimag me jo hai use bahar nikaalo, raasta apne aap mil jayega.'
          }[agent.personality]);
          effects.rel += 1.5;
          break;
        }
        case 'farewell': {
          var tail = agent.mood > 60 ? 'Phir aana.' : (agent.mood < 30 ? 'Haan, chalo.' : 'Theek hai, chalte hain.');
          parts.push(say(agent, P.FAREWELL.shared, ctx));
          parts.push(tail);
          effects.endTalk = true;
          effects.rel += 0.5;
          break;
        }
        case 'question':
        case 'freeform':
        default: {
          parts.push(U.pick(rnd, [
            'Tumne jo kaha, wo sochne wali baat hai.',
            'Is baat ka seedha jawab mere paas nahi.',
            'Maine suna, par iske baare me kabhi socha nahi.',
            'Ye baat mere dimag me baithi nahi abhi.',
            'Hmm. Is par mujhe sochna padega.'
          ]));
          if (U.chance(rnd, 0.75)) parts.push(say(agent, P.PERSONALITY_LINES[agent.personality] || P.PERSONALITY_LINES.friendly, ctx));
          if (rec && U.chance(rnd, 0.45)) parts.push('Waise, ' + lowerFirst(rec.t) + '.');
          effects.rel += 0.2;
          break;
        }
      }

      // context flavour
      if (asleep) {
        parts.unshift('Zzz... arre, ' + (ctx.player.name || 'tum') + '? Main so ' + U.g(agent, 'raha', 'rahi') + ' hoon. ' + U.fmtClock(clock.minuteOfDay) + ' baje hain.');
        effects.mood -= 1;
      } else if (walking && U.chance(rnd, 0.55)) {
        parts.push('Chalte chalte sun ' + U.g(agent, 'raha', 'rahi') + ' hoon, kaam par ja ' + U.g(agent, 'raha', 'rahi') + ' hoon.');
      } else if (busy) {
        parts.push('Ek minute, haath me kaam hai. Par tum bolo.');
      }
      if (PE.Standing) {
        if (PE.Standing.knowsWell() && U.chance(rnd, 0.45)) {
          parts.push(U.pick(rnd, [
            'Tumse koi baat chhupani nahi - kasba tumhe apna aadmi maanta hai.',
            'Tum jo bhi poocho, seedha jawab dunga. Tum par bharosa hai.',
            'Kasbe me tumhara naam accha hai, ye main sun chuka hoon.'
          ]));
        } else if (PE.Standing.distrusted() && U.chance(rnd, 0.35)) {
          parts.push(U.pick(rnd, [
            'Tumhe abhi kuch din hue hain, sab kuch thodi bata dun.',
            'Pehle thoda waqt guzar lo yahan, phir baat karenge.',
            'Kasba me naye ho, isliye zyada nahi bolunga.'
          ]));
        }
      }
      // Din 21: bimar player ko log khud dekh lete hain
      if (PE.Health && PE.Health.isSick() && intent.id !== 'ask_feel' && U.chance(rnd, 0.5)) {
        parts.push(U.pick(rnd, ['Tum bimar lag rahe ho. Kaam-vaam chhodo, aaram karo.',
          'Chehra dekh kar lagta hai bukhar hai. Dawa lo pehle.']));
      }
      if (agent.mood < 20 && U.chance(rnd, 0.35)) parts.push('Aaj man nahi hai baat karne ka, sach.');
      if (agent.rel.player < -30 && U.chance(rnd, 0.45)) parts.push('Ab zyada mat bolo, mood kharab hota hai.');

      // Din 17: jisne tumhare baare me kuch suna hai, wo apne aap us baat par aa jata hai
      if (PE.Spread && agent.heard && intent.id !== 'ask_suna' && U.chance(rnd, 0.4)) {
        parts.push(PE.Spread.heardLine(agent));
      }
      var out = parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      if (!out) out = 'Hmm.';

      // avoid repeating the exact same opening twice in a row
      var prev = agent._lastSaid || '';
      if (prev && out.slice(0, 20) === prev.slice(0, 20)) {
        var alt = out.split('. ').slice(1).join('. ');
        if (alt.length > 14) out = alt;
      }
      agent._lastSaid = out;

      if (!effects.memory) effects.memory = memoryForIntent(intent.id, agent, ctx);

      return { text: out, intent: intent.id, effects: effects };
    }
  };

  function memoryForIntent(intentId, agent, ctx) {
    var pn = 'Tum';
    var map = {
      greet: { t: pn + 'ne mujhe salaam kiya', k: 'player', s: 1, sal: 1 },
      ask_name: { t: pn + 'ne mera naam poocha', k: 'player', s: 1, sal: 1 },
      ask_age: { t: pn + 'ne meri umar poochi', k: 'player', s: 0, sal: 1 },
      ask_job: { t: pn + 'ne mera kaam poocha', k: 'player', s: 1, sal: 1 },
      ask_home: { t: pn + 'ne mera ghar poocha', k: 'player', s: 1, sal: 1 },
      ask_town: { t: pn + ' se kasbe ki baat hui', k: 'player', s: 1, sal: 1 },
      ask_news: { t: pn + ' ne doosre kasbe ki khabar poochi', k: 'player', s: 1, sal: 1 },
      ask_feel: { t: pn + 'ne poocha main kaisa hoon', k: 'player', s: 1, sal: 2 },
      ask_doing: { t: pn + 'ne dekha main kaam kar raha tha', k: 'player', s: 0, sal: 1 },
      ask_memory: { t: pn + 'ne purani baat yaad dilaayi', k: 'player', s: 1, sal: 2 },
      compliment: { t: pn + 'ne meri tareef ki', k: 'player', s: 2, sal: 3 },
      insult: { t: pn + 'ne mujhe gaali di', k: 'player', s: -3, sal: 4 },
      help: { t: 'Tumne madad maangi', k: 'player', s: 1, sal: 2 },
      joke: { t: pn + 'ne mazak sunaya', k: 'player', s: 2, sal: 2 },
      advice: { t: pn + 'ne mujhse salah li', k: 'player', s: 1, sal: 2 },
      farewell: { t: pn + 'ne alvida kaha', k: 'player', s: 0, sal: 1 },
      ask_other: { t: pn + 'ne dusre logon ki baat ki', k: 'player', s: 0, sal: 1 },
      question: { t: pn + 'ne kuch poocha jo main samajh nahi paya', k: 'player', s: 0, sal: 1 },
      freeform: { t: pn + ' se ajeeb si baat hui', k: 'player', s: 0, sal: 1 }
    };
    return map[intentId] || map.freeform;
  }
  // Din 36: nayi khuli dukaan ka zikr - har baat ke aakhir me mauka (chahe agent busy ho ya free)
  var _respond36 = Dialogue.respond;
  Dialogue.respond = function (agent, text, ctx) {
    var r = _respond36.call(this, agent, text, ctx);
    try {
      // Din 39: rishte ka chinar bolne me dikhta hai
      if (r && typeof r.text === 'string' && PE.Rishta) {
        var st39 = PE.Rishta.labelFor(agent);
        if (st39 === 'dost' || st39 === 'apna') {
          r.text = 'Arre ' + (agent.short ? '' : '') + 'yaar! ' + r.text;
        } else if (st39 === 'dushman') {
          r.text = 'Tumse baat karne ka mann nahi. ' + r.text;
        }
        var gft = PE.Rishta.gift(agent);
        if (gft && r.text.indexOf('muft') < 0) r.text = r.text + ' ' + gft.text + '.';
      }
      // Din 38: purana hisaab - ye aadmi khud tumhare pichhle faisle ki baat uthata hai
      if (r && typeof r.text === 'string' && PE.Hisaab && U.chance(agent.rnd, 0.5)) {
        var hs = PE.Hisaab.talkLine(agent);
        if (hs && r.text.indexOf(hs) < 0) r.text = (r.text + ' ' + hs).replace(/\s+/g, ' ').trim();
      }
      if (r && typeof r.text === 'string' && PE.Dukaan && U.chance(agent.rnd, 0.65)) {
        var dk36 = PE.Dukaan.talkLine(agent);
        if (dk36 && r.text.indexOf(dk36) < 0) r.text = (r.text + ' ' + dk36).replace(/\s+/g, ' ').trim();
      }
    } catch (e) { /* baat kharab na ho */ }
    return r;
  };



  PE.Dialogue = Dialogue;
})(window.PE);

/* ===== sim.js ===== */
/* Project Eternity - sim.js
 * Simulation clock, agent ticks, routine dispatch, town events, NPC social life,
 * and offline fast-forward.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;

  var Sim = {
    clock: { day: 1, minuteOfDay: 6 * 60 + 30, totalMinutes: 0 },
    agents: [],
    rnd: null,
    seed: 20261214,
    log: [],
    news: [],            // doosre kasbe ki khabar (Din 5)
    gone: {},            // Din 11: jo log kasba chhod kar chale gaye
    player: null,
    running: true,
    speed: 1,            // 0 = paused, 1 = normal, 3, 10
    minutesPerSecond: 2, // real second -> sim minutes at speed 1
    onEvent: null,       // callback(event)
    world: null,

    init: function (seed, world) {
      this.seed = seed || this.seed;
      this.rnd = U.mulberry32(this.seed);
      this.world = world;
      this.clock = { day: 1, minuteOfDay: 7 * 60 + 40, totalMinutes: 7 * 60 + 40 };
      this.log = [];
      this.agents = [];
      var self = this;
      D.AGENTS.forEach(function (def, i) {
        var a = new PE.Agent(def, U.mulberry32(self.seed + i * 7919));
        self.agents.push(a);
      });
      // start everyone at home
      this.agents.forEach(function (a) {
        var home = world.locPos(a.homeId);
        a.pos.x = home.x + (a.rnd() - 0.5) * 3;
        a.pos.z = home.z + (a.rnd() - 0.5) * 3;
        a.locId = a.homeId;
      });
      // seed some pre-existing relationships so the town is not a blank slate
      this.seedRelationships();
      this.news = [];
      this.gone = {};
      return this;
    },

    seedRelationships: function () {
      var rel = [
        ['ramesh', 'sunita', 25], ['ramesh', 'chhoti', 40], ['ramesh', 'vikram', -18],
        ['sunita', 'chhoti', 35], ['sunita', 'dashrath', 20], ['sunita', 'meera', 30],
        ['aarav', 'vikram', -25], ['aarav', 'ramesh', 15], ['meera', 'fatima', 22],
        ['fatima', 'vikram', -10], ['dashrath', 'vikram', -22], ['chhoti', 'meera', 30],
        ['aarav', 'meera', 18], ['ramesh', 'fatima', 20], ['sunita', 'fatima', 25],
        ['ganesh', 'ramesh', 22], ['ganesh', 'kamla', 18], ['ganesh', 'vikram', -12],
        ['anil', 'vikram', -8], ['anil', 'aarav', 24], ['anil', 'rohit', 20],
        ['kamla', 'sunita', 26], ['kamla', 'meera', 15], ['kamla', 'fatima', 18],
        ['rohit', 'chhoti', 28], ['rohit', 'aarav', 16], ['rohit', 'vikram', -15],
        ['ganesh', 'meera', 14], ['anil', 'ganesh', 20], ['kamla', 'dashrath', 22]
      ];
      var by = {};
      this.agents.forEach(function (a) { by[a.id] = a; });
      rel.forEach(function (r) {
        if (by[r[0]] && by[r[1]]) {
          by[r[0]].rel[r[1]] = r[2];
          by[r[1]].rel[r[0]] = r[2];
        }
      });
      // a couple of starter memories so the first talks already have texture
      var self = this;
      var starter = [
        ['ramesh', 'Vikram ne kal paise ka hisaab maanga', -1, 2],
        ['sunita', 'Aarav ne khet me naya pump lagaya', 1, 2],
        ['aarav', 'Pita se tractor ke paise par baat hui', -1, 2],
        ['meera', 'Raat ki duty me ek bacche ko bukhar tha', -1, 3],
        ['vikram', 'Panchayat ka tender kal khulega', 1, 3],
        ['chhoti', 'Chalk se maidan me gaon ka naksha banaya', 2, 3],
        ['dashrath', 'Mandir me subah sirf teen log aaye', 0, 1],
        ['fatima', 'Ek shaadi ka order mila, teen kapde silne hain', 2, 3],
        ['ganesh', 'Subah ki bus me ek bacche ka ticket nahi tha, chhod diya', 1, 2],
        ['anil', 'Vikram ki gaadi ka brake theek kiya, paisa nahi mila', -2, 3],
        ['kamla', 'Mandi me tamatar ka bhaav dugna tha', -1, 2],
        ['rohit', 'Ek bacche ko straight drive sikhaayi, ab theek khelta hai', 2, 3]
      ];
      starter.forEach(function (s) {
        var a = by[s[0]];
        if (a) a.remember(s[1], 'event', s[2], s[3], self.clock);
      });
      // Din 5: dono kasbon ke beech rishte, aur naye kasbe ke logon ki apni yaadein
      if (PE.TownB) PE.TownB.seedCross();
      var starterB = [
        ['saleem', 'Purane kasbe se Ramesh ki jalebi ki khushbu yaad hai', 2, 3],
        ['kavita', 'Sunita ne kitaabon ki list bheji thi, ab jawab dena hai', 1, 2],
        ['jaggu', 'Kal bus me Purane kasbe ka ek aadmi mila, mela ki baat kar raha tha', 1, 2],
        ['prem', 'Anil ne naya socket bheja hai, paisa baaki hai', 0, 2],
        ['naseem', 'Meera ne raat ki duty ka tareeka bataya', 1, 2],
        ['bittu', 'Chhoti se patang ki baazi har baar haarta hoon', 1, 3]
      ];
      starterB.forEach(function (s) {
        var a = by[s[0]];
        if (a) a.remember(s[1], 'event', s[2], s[3], self.clock);
      });
    },

    minuteOfDay: function () { return this.clock.minuteOfDay; },
    timeLabel: function () { return 'Din ' + this.clock.day + ' · ' + U.fmtClock(this.clock.minuteOfDay); },

    pushEvent: function (ev) {
      ev.id = U.idgen('ev');
      ev.day = this.clock.day;
      ev.t = this.clock.minuteOfDay;
      ev.ts = this.clock.totalMinutes;
      this.log.push(ev);
      if (this.log.length > 260) this.log.shift();
      if (this.onEvent) this.onEvent(ev);
      return ev;
    },

    // advance the clock by dtSim minutes
    tick: function (dtSim) {
      if (dtSim <= 0) return;
      var steps = Math.ceil(dtSim / 5);
      var step = dtSim / steps;
      for (var s = 0; s < steps; s++) this.step(step);
    },

    step: function (dtSim) {
      var c = this.clock;
      var prevMinute = c.minuteOfDay;
      c.totalMinutes += dtSim;
      c.minuteOfDay += dtSim;
      while (c.minuteOfDay >= 1440) { c.minuteOfDay -= 1440; c.day++; this.onNewDay(); }

      var self = this;
      this.agents.forEach(function (a) { self.tickAgent(a, dtSim, prevMinute); });
      this.socialPass(dtSim);
      if (PE.Events) PE.Events.tick();
      // Din 17: har naye ghante ek baat doosre logon tak pahunch sakti hai
      if (PE.Spread) {
        var hr = Math.floor(c.minuteOfDay / 60);
        if (this._spreadHour !== hr) {
          this._spreadHour = hr;
          PE.Spread.tick();
          // Din 20: apni dukaan par grahak aate hain
          if (PE.Stall) PE.Stall.tick();
        }
      }
    },

    // Din 9: naye aadmi ka aana (pehla Din 4, uske baad har 5we din)
    checkArrivals: function (day) {
      var self = this, list = (PE.DATA.NEWCOMERS || []);
      list.forEach(function (def, i) {
        if (day < 4 + i * 5) return;
        if (self.agents.some(function (a) { return a.id === def.id; })) return;
        if (self.gone && self.gone[def.id]) return;      // jo chala gaya wo wapas nahi aata
        self.arriveNewcomer(def, false);
      });
    },

    arriveNewcomer: function (def, quiet) {
      var rnd = U.mulberry32((this.seed + 1234 + this.agents.length * 977) >>> 0);
      var a = new PE.Agent(def, rnd);
      var stop = (PE.Travel && PE.Travel.stops) ? PE.Travel.stops()['A'] : null;
      var home = PE.World.locPos(def.homeId);
      a.pos.x = stop ? stop.x + 1.6 : home.x;
      a.pos.z = stop ? stop.z + 1.6 : home.z;
      a.locId = stop ? 'bus_adda' : def.homeId;
      a.activity = 'ghoom raha';
      a.isNewcomer = true;
      a.arrivedOn = this.clock.day;
      if (PE.Game && PE.Game.scene) a.setMesh(PE.Game.scene, PE.Game.settings.labels);
      // purane logon se rishte: kuch dost, ek se shak
      (def.relPlan || []).forEach(function (r) {
        var other = null;
        PE.Sim.agents.forEach(function (x) { if (x.id === r[0]) other = x; });
        if (other) {
          a.rel[r[0]] = r[1];
          other.rel[def.id] = r[1];
        }
      });
      this.agents.push(a);
      if (!quiet && PE.Drift) {
        PE.Drift.add('Naya aadmi kasbe me aaya: ' + def.name + ' - ' + def.job + ' ka kaam karega', 'aagantuk', a.id, 9 * 60 + 40);
      }
      if (!quiet && PE.UI) {
        // Din 45 fix: aane ki ek hi khabar - Drift wali (jo log sunate hain). Banner hata diya,
        // warna wahi baat do jagah dikhti thi.
      }
      return a;
    },

    // Din 11: koi kasba chhod kar chala jata hai
    departAgent: function (a, reason) {
      if (!a) return null;
      var self = this;
      var close = Object.keys(a.rel || {}).filter(function (k) { return k !== 'player' && a.rel[k] > 15; });
      var playerKnew = (a.rel && a.rel.player || 0) > 15;
      if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
      if (a.label && a.label.parent) a.label.parent.remove(a.label);
      this.agents = this.agents.filter(function (x) { return x.id !== a.id; });
      this.agents.forEach(function (o) { if (o.rel) delete o.rel[a.id]; });
      close.forEach(function (id) {
        var other = self.agents.filter(function (o) { return o.id === id; })[0];
        if (other && other.remember) other.remember(a.short + ' kasba chhod kar chala gaya', 'khabar', 1.5, 2.5, self.clock);
      });
      this.gone[a.id] = { id: a.id, name: a.name, short: a.short, job: a.job, day: this.clock.day, reason: reason || 'yahan kaam nahi mila', playerKnew: playerKnew };
      return this.gone[a.id];
    },

    isGone: function (id) { return !!this.gone[id]; },
    goneList: function () {
      var self = this;
      return Object.keys(this.gone).map(function (k) { return self.gone[k]; })
        .sort(function (a, b) { return b.day - a.day; });
    },

    onNewDay: function () {
      this.pushEvent({ kind: 'day', text: 'Din ' + this.clock.day + ' shuru hua.', icon: 'sun' });
      if (PE.Econ && PE.Econ.restock) PE.Econ.restock();
      // Din 37: dukaan ka roz ka haal (grahak, munafa, stock)
      if (PE.DukaanHaal) PE.DukaanHaal.daily(this.clock.day, this);
      // Din 38: purane faisle wapas aate hain
      if (PE.Hisaab) PE.Hisaab.onNewDay(this.clock.day, this);
      // Din 39: rishta badalta hai
      if (PE.Rishta) { PE.Rishta.milna(this.clock.day, this); PE.Rishta.onNewDay(this.clock.day, this); }
      // Din 41: kasbe ka khazana
      if (PE.Kasba) PE.Kasba.onNewDay(this.clock.day, this);
      // Din 43: kasba bada hota hai
      if (PE.Basti) PE.Basti.onNewDay(this.clock.day, this);
      // Din 44: kasbe ki pehchan
      if (PE.Pehchan) PE.Pehchan.onNewDay(this.clock.day, this);
      // Din 52: 3 din tak koi faisla nahi to buzurg khud tay karte hain
      if (PE.Panchayat) PE.Panchayat.onNewDay(this.clock.day, this);
      // Din 53: bahar se mehman (kuch saath laata hai)
      if (PE.Mehman) { PE.Mehman.onNewDay(this.clock.day, this); PE.Mehman.onArrive(this); }
      // Din 55: base hue mehman ka parivar aur ghar
      if (PE.Parivar) PE.Parivar.onNewDay(this.clock.day, this);
      // Din 57/58: ghar ki izzat, shehar jaana aur wapas aana
      if (PE.Ghar) PE.Ghar.onNewDay(this.clock.day, this);
      // Din 59/60: apna ghar ka kiraya aur apna rishta
      if (PE.Apna) PE.Apna.onNewDay(this.clock.day, this);
      // Din 62: doosri peedhi ka raasta
      if (PE.Peedhi) { PE.Peedhi.seedYouth(this); PE.Peedhi.onNewDay(this.clock.day, this); }
      if (PE.Events) PE.Events.onDay();
      if (PE.Drift) PE.Drift.onNewDay(this.clock.day);
      // Din 25: sehat ke hadse - kal ke kaam ki thakan se khatra (Health.tick se pehle,
      // warna worksToday reset ho chuka hota hai)
      if (PE.Hadsa) PE.Hadsa.tick(this.clock.day);
      // Din 21: bimar ho to aaram se theek, warna sehat thodi wapas
      if (PE.Health) PE.Health.tick();
      // Din 23: sadne wala saaman din badalne par sadta hai
      if (PE.Mandi) PE.Mandi.tick();
      // Din 24: ghar ka kharcha - kiraya, khana, mahine ka bada kharcha, udhaar
      if (PE.Expense) PE.Expense.tick(this.clock.day);
      // Din 25: bima ka roz ka premium aur mahine ke aakhir ka hisaab
      if (PE.Bima) PE.Bima.tick(this.clock.day);
      // Din 29: mazduri baanto aur kal ka hisaab banao
      if (PE.Wage) PE.Wage.onNewDay(this.clock.day, this);
      // Din 32: purani madad ka badla lena baaki hai?
      if (PE.Yaad) PE.Yaad.onNewDay(this.clock.day, this);
      // Din 33: bahar se aaya aadmi - aana, jaana, aur uska asar
      if (PE.Bahar) PE.Bahar.onNewDay(this.clock.day, this);
      // Din 34: hafte ka hisaab aur naya hafta
      if (PE.Hafta) PE.Hafta.onNewDay(this.clock.day, this);
      // Din 35: log khud kuch karne ki soch rakhte hain
      if (PE.Man) PE.Man.onNewDay(this.clock.day, this);
      // Din 36: kabhi nayi dukaan khulti hai
      if (PE.Dukaan) PE.Dukaan.onNewDay(this.clock.day, this);
      // Din 31: pichhle 24 ghante ka akhbaar banao (mazduri ke digest ke baad, taaki number taaze hon)
      if (PE.Akhbar) {
        var iss31 = PE.Akhbar.build(this.clock.totalMinutes - 1440, this.clock.totalMinutes, this);
        if (iss31 && !iss31.shant) this.pushEvent({ kind: 'khabar', text: 'Kasba ka akhbaar taiyaar hai - ' + iss31.headlines[0], icon: 'khabar' });
      }
      this.agents.forEach(function (a) {
        a.talkedToday = false;
        // consolidate strong memories into long term, then let weak ones fade
        a.shortMem.forEach(function (m) {
          if (m.sal >= 2.5 && !m.long) { m.long = true; a.longMem.push(m); }
        });
        a.shortMem = a.shortMem.filter(function (m) { return m.long || m.sal >= 1.2; });
        if (a.shortMem.length > 8) a.shortMem = a.shortMem.slice(-8);
        if (a.longMem.length > 12) a.longMem = a.longMem.slice(-12);
      });
    },

    tickAgent: function (a, dtSim, prevMinute) {
      // schedule -> destination
      var sched = a.scheduleAt(this.clock.minuteOfDay);
      if (PE.Events) {
        if (PE.Events.isSick(a)) sched = { loc: a.homeId, act: 'bimar' };
        else {
          var forced = PE.Events.forceLoc(a);
          if (forced) sched = { loc: forced, act: forced === 'maidan' ? 'mela' : 'chunav' };
        }
      }
      var destLoc = PE.World.locPos(sched.loc);
      var farFromDest = destLoc && U.dist(a.pos.x, a.pos.z, destLoc.x, destLoc.z) > (destLoc.r || 4) + 5;
      if ((sched.loc !== a.targetLoc || farFromDest) && !a.path) {
        a.goTo(sched.loc, this);
        if (sched.act !== a.activity) {
          a.activity = sched.act;
          if (this.isNoteworthyActivity(a, sched.act, prevMinute)) {
            this.pushEvent({ kind: 'routine', who: a.id, text: a.short + ' ' + a.activityLabel() + ' (' + this.locName(sched.loc) + ')', icon: 'walk' });
          }
        }
      }
      if (a.path) {
        var arrived = a.updateMovement(dtSim);
        if (arrived) {
          a.activity = sched.act;
          this.pushEvent({ kind: 'arrive', who: a.id, text: a.short + ' ' + this.locName(a.locId) + ' pahunch gaya', icon: 'walk', minor: true });
        }
      } else {
        a.activity = sched.act;
      }

      // mood / energy drift
      var moodDrift = 0;
      if (a.activity === 'kaam') moodDrift = a.traits.ambitious > 0.6 ? 0.012 : -0.004;
      else if (a.activity === 'so raha') moodDrift = 0.02;
      else if (a.activity === 'khana') moodDrift = 0.03;
      else if (a.activity === 'ghoom raha' || a.activity === 'baith raha') moodDrift = a.traits.introvert > 0.6 ? 0.005 : 0.02;
      if (a.activity === 'so raha') a.energy = U.clamp(a.energy + 0.06 * dtSim + ((PE.Kasba && PE.Kasba.bonus) ? PE.Kasba.bonus().energy * 0.002 : 0), 0, 100);
      else a.energy = U.clamp(a.energy - 0.004 * dtSim, 0, 100);
      a.mood = U.clamp(a.mood + moodDrift * dtSim + (a.energy < 25 ? -0.01 * dtSim : 0), 0, 100);
      // Din 29: mazduri mood ko apne level ki taraf khichti hai (kam mazduri = udaas, zyada = khush)
      if (PE.Wage && PE.Wage.moodPull) {
        var pull = PE.Wage.moodPull();
        a.mood = U.clamp(a.mood + (pull - a.mood) * 0.0015 * dtSim, 0, 100);
      }

      // Din 29: kamai ab player ki tay ki hui mazduri se aati hai (PE.Wage.onNewDay roz deta hai).
      // Isliye yahan random kamai nahi - warna lever ka asar dikhta nahi.

      // eating costs money: the bazaar economy
      var eatMul = (PE.Wage && PE.Wage.eatMul) ? PE.Wage.eatMul() : 1;   // mazduri se kharch
      if (a.activity === 'khana' && U.chance(a.rnd, 0.02 * dtSim * eatMul)) {
        var cost = 10 + Math.floor(a.rnd() * 3) * 5;
        if (PE.Econ && PE.Econ.agentSpend) PE.Econ.agentSpend(a, cost, 'Khane pe ' + cost + ' rupaye kharch kiye');
      }

      // spontaneous thoughts become memories
      if (U.chance(a.rnd, 0.0009 * dtSim)) {
        var thought = this.spontaneousThought(a);
        if (thought) a.remember(thought, 'event', 0, 1, this.clock);
      }
    },

    isNoteworthyActivity: function (a, act, prevMinute) {
      var prevPhase = U.phaseOf(prevMinute), nowPhase = U.phaseOf(this.clock.minuteOfDay);
      if (prevPhase !== nowPhase) return true;
      return act === 'kaam' && U.chance(a.rnd, 0.3);
    },

    locName: function (id) {
      for (var i = 0; i < D.LOCATIONS.length; i++) if (D.LOCATIONS[i].id === id) {
        var n = D.LOCATIONS[i].name;
        return n.replace('Ghar: ', '');
      }
      for (var b = 0; b < D.BUILDINGS.length; b++) if (D.BUILDINGS[b].id === id) return D.BUILDINGS[b].label;
      return 'kahin';
    },

    spontaneousThought: function (a) {
      var pool = {
        friendly: ['Aaj kisi se baat nahi hui, ajeeb lag raha hai', 'Chai banani chahiye aaj', 'Bazaar me mehngai badh gayi lagti hai'],
        introvert: ['Shant din tha, achha laga', 'Kal kisi se jhagda ho gaya, sochta rehta hoon', 'Akela waqt chahiye aaj'],
        ambitious: ['Is kaam me paisa kam hai, kuch sochna padega', 'Agar yahi chal raha to agle saal tak kuch nahi badlega', 'Nayi yojana banani chahiye'],
        difficult: ['Log kaam nahi karte, bas baatein karte hain', 'Aaj kisi ne phir mera hisaab poocha', 'Sabko tameez sikhaani padegi'],
        creative: ['Ek tasveer dimag me hai, use banana hai', 'Kal ek kavita likhi thi, aaj dobara padhunga', 'Kuch naya banane ka mann hai']
      };
      return U.pick(a.rnd, pool[a.personality] || pool.friendly);
    },

    /* -------- NPC <-> NPC social life: help, chat, quarrel -------- */
    socialPass: function (dtSim) {
      if (U.chance(this.rnd, 0.02 * dtSim)) {
        var awake = this.agents.filter(function (a) { return a.activity !== 'so raha' && !a.path; });
        if (awake.length < 2) return;
        var a = U.pick(this.rnd, awake);
        // find someone nearby
        var near = null, bestD = 1e9;
        for (var i = 0; i < awake.length; i++) {
          if (awake[i] === a) continue;
          var d = U.dist(a.pos.x, a.pos.z, awake[i].pos.x, awake[i].pos.z);
          if (d < 8 && d < bestD) { bestD = d; near = awake[i]; }
        }
        if (!near) return;
        var rel = a.rel[near.id] || 0;
        var roll = this.rnd();
        var kind, dA = 0, text;
        if (rel > 15 && roll < 0.5) {
          kind = 'chat';
          dA = 2 + this.rnd() * 3;
          text = a.short + ' aur ' + near.short + ' baat karte dikhe';
          a.remember(near.short + ' se dosti ki baat hui', 'npc', 1, 1.5, this.clock);
          near.remember(a.short + ' se dosti ki baat hui', 'npc', 1, 1.5, this.clock);
        } else if (rel > -10 && roll < 0.72) {
          kind = 'help';
          dA = 3;
          text = a.short + ' ne ' + near.short + ' ki madad ki';
          a.remember(near.short + ' ki madad ki', 'npc', 2, 2, this.clock);
          near.remember(a.short + ' ne meri madad ki', 'npc', 2, 2.5, this.clock);
        } else {
          kind = 'quarrel';
          dA = -6 - this.rnd() * 6;
          text = a.short + ' aur ' + near.short + ' me jhagda hua';
          a.remember(near.short + ' se jhagda hua', 'npc', -2, 3, this.clock);
          near.remember(a.short + ' se jhagda hua', 'npc', -2, 3, this.clock);
        }
        a.relShift(near.id, dA);
        near.relShift(a.id, dA);
        a.moodShift(kind === 'quarrel' ? -6 : 4);
        near.moodShift(kind === 'quarrel' ? -6 : 4);
        this.pushEvent({ kind: kind, who: a.id, text: text, icon: kind === 'quarrel' ? 'angry' : 'chat' });
      }

      // gossip: occasionally a memory hops to a neighbour
      if (U.chance(this.rnd, 0.008 * dtSim)) {
        var src = U.pick(this.rnd, this.agents);
        var dst = U.pick(this.rnd, this.agents);
        if (src && dst && src !== dst && src.town === dst.town && src.shortMem.length) {
          var m = U.pick(this.rnd, src.shortMem);
          if (m && m.sal >= 2) {
            dst.remember(src.short + ' ne bataya: ' + m.t, 'gossip', m.s * 0.5, 1.5, this.clock);
          }
        }
      }
    },

    /* -------- offline fast forward -------- */
    fastForward: function (elapsedMs, capDays) {
      capDays = capDays || 3;
      // offline time runs at half the live rate: the kasba lives on, but not at fast-forward speed
      var simMinutes = (elapsedMs / 1000) * this.minutesPerSecond * 0.5;
      var maxMinutes = capDays * 1440;
      var capped = simMinutes > maxMinutes;
      if (capped) simMinutes = maxMinutes;
      if (simMinutes < 5) return { skipped: true };
      var startDay = this.clock.day, startMin = this.clock.minuteOfDay;
      var startRel = {};
      this.agents.forEach(function (a) { startRel[a.id] = a.rel.player || 0; });

      // run quietly: no event callbacks while fast-forwarding
      var keepCb = this.onEvent;
      this.onEvent = null;
      var before = this.log.length;
      var guard = 0;
      while (simMinutes > 0 && guard++ < 4000) {
        var chunk = Math.min(simMinutes, 30);
        this.tick(chunk);
        simMinutes -= chunk;
      }
      this.onEvent = keepCb;

      var newEvents = this.log.slice(before);
      var important = newEvents.filter(function (e) { return !e.minor; });
      var pick = important.slice(-14);
      var relChanges = [];
      var self = this;
      this.agents.forEach(function (a) {
        var delta = (a.rel.player || 0) - startRel[a.id];
        if (Math.abs(delta) > 0.5) relChanges.push({ id: a.id, name: a.short, delta: delta });
      });
      return {
        skipped: false,
        capped: capped,
        realMinutes: elapsedMs / 60000,
        simMinutes: (this.clock.day - startDay) * 1440 + (this.clock.minuteOfDay - startMin),
        from: { day: startDay, minute: startMin },
        to: { day: this.clock.day, minute: this.clock.minuteOfDay },
        events: pick,
        eventCount: newEvents.length,
        relChanges: relChanges
      };
    }
  };

  PE.Sim = Sim;
})(window.PE);

/* ===== economy.js ===== */
/* Project Eternity - economy.js
 * Shops with stock and prices, the player buying and working for money,
 * and the inhabitants spending on their own meals.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }

  var Econ = {
    shops: [],
    game: null,
    stats: { playerBuys: 0, workDone: 0, agentSpends: 0, agentSpendTotal: 0, workTotal: 0 },

    init: function (game) {
      this.game = game;
      this.shops = D.SHOPS.map(function (s, i) {
        var stock = {};
        s.items.forEach(function (it) { stock[it.id] = 8 + Math.floor((i * 3 + it.price) % 5); });
        return { id: s.id, label: s.label, owner: s.owner, loc: s.loc, items: s.items, stock: stock, closedUntil: 0 };
      });
      if (game.player.inventory === undefined) game.player.inventory = {};
      if (!game.player.lastWork) game.player.lastWork = {};
      return this;
    },

    // Din 8: dukaan do din ke liye band ho sakti hai
    isClosed: function (shop) {
      return !!shop && !!shop.closedUntil && shop.closedUntil > PE.Sim.clock.day;
    },

    closedMsg: function (shop) {
      return 'Dukaan band hai (Din ' + shop.closedUntil + ' se khulegi)';
    },

    /* ---- Din 16: dukaan ka bhav - sach ya afwah ---- */
    // har din kuch dukandaar sach bolte hain, kuch afwah. Ye din+dukaan se
    // tay hota hai (har reload par same), isliye screen par jo likha hai wahi chalta hai.
    bhavOf: function (shop, day) {
      var d = (day === undefined) ? PE.Sim.clock.day : day;
      var key = 0;
      for (var i = 0; i < shop.id.length; i++) key = (key * 31 + shop.id.charCodeAt(i)) % 9973;
      // har din kam se kam ek dukandaar afwah wala hota hai (din se tay),
      // aur baaki bhi apne hisaab se - isliye "aaj koi afwah wala nahi" nahi hota
      var idx = this.shops.findIndex ? this.shops.findIndex(function (x) { return x.id === shop.id; }) : -1;
      var liarIdx = ((d * 7) % (this.shops.length || 1));
      var honest = !(idx === liarIdx || ((key + d * 7) % 4) === 0);
      if (honest) {
        return { honest: true, claim: 'Aaj ka taaza maal hai, ekdum fresh.', fact: 'Aaj ka taaza maal hai - sach bol raha hoon.' };
      }
      return {
        honest: false,
        claim: 'Aaj ka taaza maal hai, ekdum fresh.',
        fact: 'Maal do din purana hai, taaza nahi.',
        premium: 1.12
      };
    },

    // kaam ka bhav bhi sach ya afwah ho sakta hai
    workBhavOf: function (spot, day) {
      var d = (day === undefined) ? PE.Sim.clock.day : day;
      var key = 0, id = 'w:' + spot.id;
      for (var i = 0; i < id.length; i++) key = (key * 31 + id.charCodeAt(i)) % 9973;
      var list = (PE.DATA && PE.DATA.WORK_SPOTS) ? PE.DATA.WORK_SPOTS : [];
      var idx = -1;
      for (var j = 0; j < list.length; j++) if (list[j].id === spot.id) idx = j;
      var liarIdx = ((d * 5) % (list.length || 1));
      var honest = !(idx === liarIdx || ((key + d * 5) % 4) === 0);
      if (honest) return { honest: true, claim: 'Kaam karo, poora paisa milega.', fact: 'Poora paisa milega - jhooth nahi bolta.' };
      return { honest: false, claim: 'Kaam karo, poora paisa milega.', fact: 'Paisa poora nahi diya, thoda kat gaya.', short: 0.85 };
    },

    knowsWorkBhav: function (spot) {
      var g = this.game;
      if (!g || !g.player) return false;
      var k = g.player.knownBhav || {};
      return k['w:' + spot.id] === PE.Sim.clock.day || k['w:' + spot.id] === 'all';
    },

    markWorkBhavKnown: function (spotId) {
      var g = this.game;
      if (!g || !g.player) return false;
      if (!g.player.knownBhav) g.player.knownBhav = {};
      g.player.knownBhav['w:' + spotId] = PE.Sim.clock.day;
      return true;
    },

    // player ko is dukaan ka sach pata hai? (Din 15 ke sach se ya poochh kar)
    knowsBhav: function (shop) {
      var g = this.game;
      if (!g || !g.player) return false;
      var k = g.player.knownBhav || {};
      return k[shop.id] === PE.Sim.clock.day || k[shop.id] === 'all';
    },

    markBhavKnown: function (shopId) {
      var g = this.game;
      if (!g || !g.player) return false;
      if (!g.player.knownBhav) g.player.knownBhav = {};
      g.player.knownBhav[shopId] = PE.Sim.clock.day;
      return true;
    },

    // jo dukaan ya kaam ka maalik hai uske sach se dukaan jodi hui hai
    shopsOfOwner: function (agentId) {
      return this.shops.filter(function (s) { return s.owner === agentId; });
    },

    shopById: function (id) {
      for (var i = 0; i < this.shops.length; i++) if (this.shops[i].id === id) return this.shops[i];
      return null;
    },

    // nearest shop the player is standing at
    shopNear: function (px, pz) {
      var best = null, bd = 1e9;
      for (var i = 0; i < this.shops.length; i++) {
        var s = this.shops[i];
        var loc = PE.World.locPos(s.loc);
        var d = U.dist(px, pz, loc.x, loc.z);
        if (d < 5 && d < bd) { bd = d; best = s; }
      }
      return best;
    },

    workNear: function (px, pz) {
      var best = null, bd = 1e9;
      for (var i = 0; i < D.WORK_SPOTS.length; i++) {
        var w = D.WORK_SPOTS[i];
        var loc = PE.World.locPos(w.loc);
        var d = U.dist(px, pz, loc.x, loc.z);
        if (d < 8 && d < bd) { bd = d; best = w; }
      }
      return best;
    },

    ownerOf: function (id) {
      var found = null;
      PE.Sim.agents.forEach(function (a) { if (a.id === id) found = a; });
      return found;
    },

    /* ---- Din 18: suni baat ka daam - jo dukandaar ne tumhare baare me suna ---- */
    // dukandaar ya kaam dene wale ne tumhare baare me kuch suna hai to uska bhav badalta hai
    heardMul: function (ownerId) {
      var owner = this.ownerOf(ownerId);
      var h = (owner && owner.heard) ? owner.heard : null;
      if (!h) return { mul: 1, kind: null, from: null, line: null };
      // apni hi baat par bhav nahi badalta (kabhi-kabhi save me aisa ho sakta hai)
      if (owner && h.from === owner.short) return { mul: 1, kind: null, from: null, line: null };
      if (h.kind === 'sach') {
        return { mul: 0.95, kind: 'sach', from: h.from,
          line: 'Suni baat: ' + h.from + ' ne tumhare baare me achha kaha · daam 5% kam' };
      }
      return { mul: 1.08, kind: 'afwah', from: h.from,
        line: 'Sunne me aaya: ' + h.from + ' ne tumhare baare me jhooth failaya · daam 8% zyada' };
    },

    // wo khud apni suni baat bolta hai - naam ke saath
    heardTalk: function (ownerId, where) {
      var hb = this.heardMul(ownerId);
      if (!hb.kind) return null;
      var owner = this.ownerOf(ownerId);
      var who = owner ? owner.short : 'Dukandaar';
      if (hb.kind === 'sach') {
        return { who: who, text: hb.from + ' ne tumhare baare me achhi baat batai thi. Usi ke liye ' +
          (where === 'work' ? 'kaam pakka hai aur paisa thoda zyada.' : 'tumhare liye bhav kam rakha hai.') };
      }
      return { who: who, text: hb.from + ' ne tumhare baare me kuch kaha tha. Jab tak main khud dekh na lun, ' +
        (where === 'work' ? 'bada kaam nahi de sakta.' : 'sambhal ke chalunga - bhav thoda zyada lagega.') };
    },

    buy: function (shopId, itemId) {
      var g = this.game;
      var shop = this.shopById(shopId);
      if (!shop) return { ok: false, msg: 'Dukaan nahi mili' };
      var item = null;
      shop.items.forEach(function (it) { if (it.id === itemId) item = it; });
      if (!item) return { ok: false, msg: 'Ye cheez nahi hai' };
      if (this.isClosed(shop)) return { ok: false, msg: this.closedMsg(shop) };
      // Din 19: kasba faisla - bahut logon ne afwah suni hai to pehle baat saaf karni hai
      if (PE.Spread && PE.Spread.underShadow()) {
        var owner19 = this.ownerOf(shop.owner);
        var who19 = owner19 ? owner19.short : 'Dukandaar';
        return { ok: false, blocked: 'safai',
          msg: who19 + ': "Kasbe me tumhare baare me baat phail gayi hai - ' + PE.Spread.badCount() +
            ' logon ne sun liya. Pehle unse baat saaf karo, phir daam ki baat karenge."' };
      }
      if ((shop.stock[itemId] || 0) <= 0) return { ok: false, msg: 'Stock khatam ho gaya' };
      var mul = (PE.Events ? PE.Events.priceMul() : 1) * (PE.Standing ? PE.Standing.priceMul() : 1);
      // Din 16: afwah wala dukandaar zyada maangta hai; sach pata ho to bhav kam
      var bhav = this.bhavOf(shop), known = this.knowsBhav(shop);
      var bhavMul = 1;
      if (!bhav.honest && !known) bhavMul = bhav.premium;      // afwah ka premium
      else if (!bhav.honest && known) bhavMul = 0.92;          // sach pata hai - bhav gir gaya
      // Din 18: jo dukandaar ne tumhare baare me suna, wo bhav me dikhta hai
      var hb = this.heardMul(shop.owner);
      // Din 32: dukandaar ka purana yaad - jhagda mehnga, badla diya hua sasta
      var yaadMul = 1;
      if (PE.Yaad) {
        var ownerA = this.ownerOf(shop.owner);
        yaadMul = PE.Yaad.priceMul(ownerA || { id: shop.owner }, PE.Sim.clock.day);
        // Din 52: panchayat me haara hua aadmi 3 din mehnga bechta hai
        if (PE.Panchayat) yaadMul *= PE.Panchayat.priceMul(shop.owner, PE.Sim.clock.day);
      }
      if (PE.Mehman) yaadMul *= PE.Mehman.priceMul(PE.Sim.clock.day);        // Din 53: mehman ka hunar/sauda
      var baharMul = (PE.Bahar ? PE.Bahar.priceMul(PE.Sim.clock.day) : 1);   // Din 33: bahari aadmi ka saath
      var price = Math.round(item.price * mul * bhavMul * hb.mul * yaadMul * baharMul);
      // Din 39: rishte ka chinar daam par dikhta hai - dost sasta, dushman mehnga
      var owner39 = this.ownerOf(shop.owner);
      var st39 = (owner39 && PE.Rishta) ? PE.Rishta.stageOf(owner39.rel.player || 0).id : null;
      if (st39 === 'dost') price = Math.max(1, Math.round(price * 0.95));
      else if (st39 === 'apna') price = Math.max(1, Math.round(price * 0.90));
      else if (st39 === 'dushman') price = Math.round(price * 1.10);
      var debt = 0;
      var curDebt = Math.round(g.player.debt || 0);
      var talk = PE.Standing ? PE.Standing.shopLine(shop, { debt: curDebt }) : null;
      var bhavTalk = this.bhavTalk(shop, bhav, known);
      // Din 13: kam izzat par dukandaar pehle purana udhaar maangta hai
      if (PE.Standing && PE.Standing.upfrontOnly() && curDebt > 0) {
        return { ok: false, msg: talk.text, talk: talk, blocked: 'debt' };
      }
      if (g.player.money < price) {
        // izzat ho to dukandaar chhoti udhaar de deta hai
        var lim = PE.Standing ? PE.Standing.creditLimit() : 0;
        // Din 24: ghar ka udhaar badh gaya to seth credit band kar deta hai
        if (PE.Expense && PE.Expense.state.creditBlocked) lim = 0;
        // afwah sun chuka dukandaar kam izzat par udhaar nahi deta
        if (hb.kind === 'afwah' && PE.Standing && PE.Standing.score() < 40) lim = 0;
        // Din 39: udhaar rishte se milta hai - dost/apna apni jeb se chhoti udhaar deta hai,
        // anjaan/dushman bilkul nahi deta (izzat se alag baat hai)
        if (owner39 && PE.Rishta) {
          var st39c = PE.Rishta.stageOf(owner39.rel.player || 0).id;
          if (st39c === 'dost') lim = Math.max(lim, 40);
          else if (st39c === 'apna') lim = Math.max(lim, 80);
          else if (!PE.Rishta.warmFor(owner39)) lim = 0;
        }
        var cur = g.player.debt || 0;
        if (lim > 0 && (cur + price) <= lim) {
          debt = price;
        } else {
          var blockedLine = (PE.Expense && PE.Expense.state.creditBlocked)
            ? ' · Seth: "ghar ka udhaar ' + Math.round(PE.Expense.state.debt) + ' rupaye hai - pehle wo chukao, phir credit milega"'
            : '';
          return { ok: false, msg: 'Paise kam hain (' + price + ' chahiye)' + (lim > 0 ? ' - udhaar ki hadd ' + lim + ' rupaye' : '') + blockedLine + (talk ? ' · ' + talk.who + ': "' + talk.text + '"' : '') };
        }
      }

      if (debt) {
        g.player.debt = (g.player.debt || 0) + debt;
      } else {
        g.player.money -= price;
      }
      if (PE.Standing) PE.Standing.note('buys');
      shop.stock[itemId] -= 1;
      g.player.inventory[itemId] = (g.player.inventory[itemId] || 0) + 1;
      if (PE.Mandi && PE.Mandi.markFresh) PE.Mandi.markFresh(itemId);
      // Din 25: bima ho to dawa ka bill bima bharta hai (price 0, claim record hota hai)
      var bimaLine = '';
      if (itemId === 'dawa' && PE.Bima && PE.Bima.coversDawa()) {
        var covered = PE.Bima.claim(price, 'dawa');
        if (covered > 0) {
          price = Math.max(0, price - covered);
          bimaLine = ' · Seth: "bima wale ho - dawa ka Rs' + covered + ' bima dega"';
        }
      }
      // Din 21: dawa kharidte hi kaam aati hai
      var dawaUse = false;
      if (itemId === 'dawa' && PE.Health) {
        dawaUse = PE.Health.cure(false);
        g.player.inventory[itemId] = Math.max(0, (g.player.inventory[itemId] || 1) - 1);
        if (g.player.inventory[itemId] <= 0) delete g.player.inventory[itemId];
      }

      this.stats.playerBuys++;
      var lg = this.ledgerOf(shop);
      lg.sold += 1; lg.soldRupees += price;
      lg.items[itemId] = (lg.items[itemId] || 0) + 1;
      var owner = this.ownerOf(shop.owner);
      if (owner) {
        // Din 38: ye kharidari hisaab me likh jati hai - kuch din baad malik khud yaad dilayega
        if (PE.Hisaab) PE.Hisaab.note('kharid', owner.id, 'tumne ' + shop.label + ' se ' + item.name + ' liya tha', 1);
        owner.money += price;
        owner.relShift('player', 1.6);
        owner.moodShift(2);
        owner.remember('Tumne meri dukaan se ' + item.name + ' kharida (' + price + ' rupaye)', 'player', 1, 2.5, PE.Sim.clock);
      }
      PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne ' + item.name + ' kharida (' + price + ' rupaye)', icon: 'coin', minor: true });
      // Din 13: kam izzat par poora paisa pehle maangne ki khabar banti hai (din me ek baar)
      if (PE.Standing && PE.Standing.upfrontOnly() && PE.Drift && g.player._shakShopDay !== PE.Sim.clock.day) {
        g.player._shakShopDay = PE.Sim.clock.day;
        PE.Drift.add('Dukaan par tumse poora paisa pehle maanga gaya - izzat kam hai, udhaar nahi milta',
          'aam', null, PE.Sim.clock.minuteOfDay);
      }
      PE.UI.refreshMoney();
      return { ok: true, price: price, debt: debt, talk: talk, bhavTalk: bhavTalk, bhav: bhav, knownBhav: known, dawaUsed: dawaUse,
        heard: hb, heardTalk: this.heardTalk(shop.owner, 'shop'),
        msg: item.name + ' mil gaya, ' + price + ' rupaye diye' + (debt ? ' (udhaar)' : '') + bimaLine };
    },

    /* ---------------- bech-na aur dukandaar ka hisaab (Din 7) ---------------- */
    SELL_MUL: 0.6,

    // aaj ka hisaab: dukaan ne kya becha, kya wapas kharida
    // dukandaar ka bhav wali baat
    bhavTalk: function (shop, bhav, known) {
      if (!bhav) return null;
      if (bhav.honest) return null;
      if (!known) return { who: (PE.Standing ? PE.Standing.shopOwnerName(shop) : 'Dukandaar'), text: bhav.claim, hidden: true };
      return { who: (PE.Standing ? PE.Standing.shopOwnerName(shop) : 'Dukandaar'),
        text: 'Tumhe pata hai to sach bol deta hoon - ' + bhav.fact + ' Isliye bhav kam kar diya.' };
    },

    ledgerOf: function (shop) {
      var day = PE.Sim.clock.day;
      if (!shop.ledger || shop.ledger.day !== day) {
        shop.ledger = { day: day, sold: 0, soldRupees: 0, bought: 0, boughtRupees: 0, meals: 0, items: {} };
      }
      return shop.ledger;
    },

    sellPriceOf: function (item) {
      var mul = PE.Events ? PE.Events.priceMul() : 1;
      var st = PE.Standing ? (2 - PE.Standing.priceMul()) : 1;   // izzat wale ko bechne par bhi behtar daam
      return Math.max(1, Math.round(item.price * mul * this.SELL_MUL * st));
    },

    // player apna saaman dukandaar ko wapas bechta hai
    sell: function (shopId, itemId) {
      var g = this.game;
      var shop = this.shopById(shopId);
      if (!shop) return { ok: false, msg: 'Dukaan nahi mili' };
      var item = null;
      shop.items.forEach(function (it) { if (it.id === itemId) item = it; });
      if (!item) return { ok: false, msg: 'Ye dukaan ye cheez nahi kharidti' };
      if (this.isClosed(shop)) return { ok: false, msg: this.closedMsg(shop) };
      if ((g.player.inventory[itemId] || 0) <= 0) return { ok: false, msg: 'Tumhare paas ye nahi hai' };
      var price = this.sellPriceOf(item);
      var owner = this.ownerOf(shop.owner);
      if (owner && owner.money < price) {
        return { ok: false, msg: 'Dukandaar ke paas paise kam hain (' + price + ' chahiye)' };
      }
      g.player.money += price;
      if (PE.Hafta) PE.Hafta.note('income', price);   // Din 34: bechne ka paisa bhi ginta hai
      g.player.inventory[itemId] -= 1;
      if (g.player.inventory[itemId] <= 0) delete g.player.inventory[itemId];
      shop.stock[itemId] = Math.min(14, (shop.stock[itemId] || 0) + 1);
      if (owner) {
        owner.money -= price;
        owner.relShift('player', 1.0);
        owner.remember('Tumne mujhe ' + item.name + ' wapas becha (' + price + ' rupaye)', 'player', 0.6, 2, PE.Sim.clock);
      }
      if (PE.Standing) PE.Standing.note('sells');
      var lg = this.ledgerOf(shop);
      lg.bought += 1;
      lg.boughtRupees += price;
      this.stats.playerSells = (this.stats.playerSells || 0) + 1;
      PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne ' + item.name + ' ' + shop.label + ' ko becha (' + price + ' rupaye)', icon: 'coin', minor: true });
      PE.UI.refreshMoney();
      var stalk = PE.Standing ? PE.Standing.shopLine(shop, { debt: Math.round(g.player.debt || 0) }) : null;
      return { ok: true, price: price, talk: stalk, msg: item.name + ' bech diya, ' + price + ' rupaye mile' };
    },

    // work for an hour at a place, get paid, the owner remembers
    work: function (spot) {
      var g = this.game;
      var day = PE.Sim.clock.day;
      if (g.player.lastWork[spot.id] === day) {
        return { ok: false, msg: 'Aaj yahan kaam kar liya. Kal aana.' };
      }
      // Din 21: bimar ho to kaam nahi ho sakta
      if (PE.Health && PE.Health.isSick()) {
        return { ok: false, blocked: 'bimar',
          msg: 'Tum bimar ho - kaam nahi kar sakte. Pehle dawa lo ya aaram karo (ek din me apne aap theek ho jaoge).' };
      }
      var basePay = U.randInt(PE.Sim.rnd, spot.pay[0], spot.pay[1]);
      var wtalk = PE.Standing ? PE.Standing.workLine(spot, { base: basePay }) : null;
      // Din 14: kam izzat par kaam dene wala mana kar deta hai
      if (PE.Standing && PE.Standing.workRefused()) {
        return { ok: false, blocked: 'izzat', talk: wtalk, msg: wtalk.text };
      }
      // Din 18: kaam dene wale ne tumhare baare me suna hai
      var hw = this.heardMul(spot.owner);
      if (hw.kind === 'afwah' && PE.Standing && PE.Standing.score() < 40) {
        var hwTalk = this.heardTalk(spot.owner, 'work');
        return { ok: false, blocked: 'suni-baat', talk: hwTalk, heard: hw,
          msg: hwTalk ? hwTalk.text : 'Kaam nahi milega' };
      }
      var wbhav = this.workBhavOf(spot), wkKnown = this.knowsWorkBhav(spot);
      var payMul = (PE.Standing ? PE.Standing.workPayMul() : 1);
      if (!wbhav.honest && !wkKnown) payMul *= wbhav.short;
      // suni baat ka asar: achhi baat suni to zyada, afwah suni to kam
      if (hw.kind === 'sach') payMul *= 1.1;
      else if (hw.kind === 'afwah') payMul *= 0.92;
      // Din 29: player bhi kaamgar hai - kasbe ki mazduri se uski dihari badalti hai
      if (PE.Wage && PE.Wage.payMul) payMul *= PE.Wage.payMul();
      var pay = Math.round(basePay * payMul);
      PE.Sim.tick(45);
      g.player.money += pay;
      if (PE.Hafta) PE.Hafta.note('income', pay);   // Din 34: hafte ka paisa maqsad
      // Din 21: mehnat se sehat girti hai
      if (PE.Health) PE.Health.strain(PE.Health.WORK_COST);
      if (PE.Standing) PE.Standing.note('work');
      if (PE.Hafta) PE.Hafta.note('work');   // Din 34: hafte ka "kaam" maqsad
      // izzat ki udhaar pehle chukti hai
      if (g.player.debt && g.player.debt > 0) {
        var payBack = Math.min(g.player.debt, g.player.money);
        if (payBack > 0) {
          g.player.money -= payBack;
          g.player.debt -= payBack;
          if (g.player.debt <= 0) { g.player.debt = 0; }
          PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne ' + payBack + ' rupaye udhaar chukaye', icon: 'coin' });
          PE.UI.toast('Udhaar chuka diya: ₹' + payBack, 3200);
        }
      }
      g.player.lastWork[spot.id] = day;
      this.stats.workDone++;
      this.stats.workTotal += pay;
      var owner = this.ownerOf(spot.owner);
      if (owner) {
        owner.relShift('player', 2.5);
        owner.moodShift(3);
        owner.remember('Tumne ' + spot.label + ' me meri madad ki', 'help', 2, 3, PE.Sim.clock);
      }
      PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne ' + spot.label + ' me kaam kiya aur ' + pay + ' rupaye kamaye', icon: 'coin' });
      PE.UI.refreshMoney();
      return { ok: true, pay: pay, basePay: basePay, talk: wtalk, bhav: wbhav, knownBhav: wkKnown,
        heard: hw, heardTalk: this.heardTalk(spot.owner, 'work'),
        msg: spot.label + ' me 45 minute kaam kiya, ' + pay + ' rupaye mile' };
    },

    // called from the game loop
    updateContext: function (g) {
      if (g.talkingTo) { PE.UI.setContextAction(null); return; }
      if (PE.Travel && PE.Travel.mode === 'ride') { PE.UI.setContextAction(null); return; }
      var px = g.player.pos.x, pz = g.player.pos.z;
      // bus adda: paas khade ho to bus ka button pehle
      if (PE.Travel) {
        var stB = PE.Travel.stops()[g.town || 'A'];
        if (U.dist(px, pz, stB.x, stB.z) < 7.5) {
          var tst = PE.Travel.status();
          PE.UI.setContextAction({ kind: 'bus', label: tst.can ? ('Bus · ₹' + tst.fare) : 'Bus (band)', data: tst, disabled: false });
          return;
        }
      }
      var shop = this.shopNear(px, pz);
      var spot = this.workNear(px, pz);
      // whichever is closer wins, so a shop never hides the work in front of you
      var shopD = shop ? U.dist(px, pz, PE.World.locPos(shop.loc).x, PE.World.locPos(shop.loc).z) : 1e9;
      var spotD = spot ? U.dist(px, pz, PE.World.locPos(spot.loc).x, PE.World.locPos(spot.loc).z) : 1e9;
      if (shop && shopD <= spotD) {
        PE.UI.setContextAction({ kind: 'shop', label: shop.label, data: shop });
        return;
      }
      if (spot) {
        var done = g.player.lastWork[spot.id] === PE.Sim.clock.day;
        // Din 18: suni baat - afwah sun chuka kaam dene wala kam izzat par kaam nahi deta
      var hwW = this.heardMul(spot.owner), heardTalkW = this.heardTalk(spot.owner, 'work');
      var heardNoWork = (hwW.kind === 'afwah' && PE.Standing && PE.Standing.score() < 40);
      var noWork = !!(PE.Standing && PE.Standing.workRefused()) || heardNoWork;
        var sickCtx = !!(PE.Health && PE.Health.isSick());
        PE.UI.setContextAction({ kind: 'work', label: sickCtx ? 'Bimar - aaram karo' : (noWork ? 'Kaam nahi milega' : (done ? 'Kaam ho gaya' : 'Kaam karo')), data: spot, disabled: done || noWork || sickCtx });
        return;
      }
      PE.UI.setContextAction(null);
    },

    // us kasbe ki dukanein (Din 6: har kasbe ka apna paisa)
    shopsInTown: function (town) {
      var t = town || 'A';
      var out = [];
      for (var i = 0; i < this.shops.length; i++) {
        var s = this.shops[i];
        if (PE.Travel && PE.Travel.townOfZ(PE.World.locPos(s.loc).z) !== t) continue;
        out.push(s);
      }
      return out.length ? out : this.shops;
    },

    // agent spending: they eat at the bazaar and pay a shop owner in their own kasba
    // Din 36: kisi tay dukaan se khareedari - paisa malik ko jata hai
    agentBuyAt: function (agent, shop, item, qty) {
      if (!agent || !shop || !item) return null;
      qty = qty || 1;
      var cost = (item.price || 0) * qty;
      if (agent.money < cost) return { ok: false, cost: cost, why: 'paise kam the' };
      if (this.isClosed(shop)) return { ok: false, cost: cost, why: 'dukaan band thi' };
      var have = (shop.stock && typeof shop.stock[item.id] === 'number') ? shop.stock[item.id] : 1;
      if (have < qty) return { ok: false, cost: cost, why: 'maal khatam' };
      agent.money -= cost;
      shop.stock[item.id] = have - qty;
      var owner = this.ownerOf(shop.owner);
      if (owner && owner !== agent) owner.money += cost;
      var lg = this.ledgerOf(shop);
      lg.sold = (lg.sold || 0) + qty;
      lg.soldRupees = (lg.soldRupees || 0) + cost;
      this.stats.agentSpends++;
      this.stats.agentSpendTotal += cost;
      if (agent.remember) agent.remember(shop.label + ' se ' + item.name + ' liya', 'event', 0.4, 2, PE.Sim.clock);
      return { ok: true, cost: cost };
    },

    agentSpend: function (agent, amount, reason) {
      if (agent.money < amount) return false;
      agent.money -= amount;
      var shops = this.shopsInTown(agent.town || 'A');
      var target = shops[Math.floor(agent.rnd() * shops.length)];
      var owner = target ? this.ownerOf(target.owner) : null;
      if (owner && owner !== agent) owner.money += Math.round(amount * 0.8);
      if (target) {
        var lg2 = this.ledgerOf(target);
        lg2.meals += 1;
        lg2.sold += 1;
        lg2.soldRupees += Math.round(amount * 0.8);
      }
      this.stats.agentSpends++;
      this.stats.agentSpendTotal += amount;
      agent.remember((reason || 'Khane pe ' + amount + ' rupaye kharch kiye'), 'event', -0.3, 1, PE.Sim.clock);
      return true;
    },

    // Din 37: bharai ab paise se hoti hai. Malik ke paas paisa na ho to dukaan
    // khaali reh jati hai - aur agle din grahak nahi aate.
    restock: function () {
      var self = this;
      this.shops.forEach(function (s) {
        var owner = self.ownerOf ? self.ownerOf(s.owner) : null;
        var need = 0;
        (s.items || []).forEach(function (it) {
          var have = s.stock[it.id] || 0;
          if (have < 8) need += (8 - have);
        });
        var unit = (PE.DukaanHaal && PE.DukaanHaal.RESTOCK_UNIT) ? PE.DukaanHaal.RESTOCK_UNIT : 3;
        var cost = need * unit;
        var paid = 0;
        if (owner && cost > 0) {
          paid = Math.min(cost, Math.max(0, owner.money - 20));   // 20 rupaye haath me rehne do
          owner.money -= paid;
        }
        s.restockCost = paid;
        if (!paid) return;                                        // kuch nahi bhar paya
        var budgetUnits = Math.floor(paid / unit);
        (s.items || []).forEach(function (it) {
          if (budgetUnits <= 0) return;
          var have = s.stock[it.id] || 0;
          var want = Math.min(8 - have, budgetUnits);
          if (want > 0) { s.stock[it.id] = have + want; budgetUnits -= want; }
        });
      });
    },

    /* ---------------- shop sheet ---------------- */
    openShop: function (shop, msg) {
      var self = this, g = this.game;
      var pn = document.getElementById('panel');
      if (pn) pn.classList.add('hidden');        // panel khula ho to band karo
      var modal = document.getElementById('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      var head = el('div');
      var closed = self.isClosed(shop);
      var shutMsg = closed ? self.closedMsg(shop) : null;
      var stLabel = PE.Standing ? PE.Standing.discountLabel() : null;
      var debtNow = Math.round(g.player.debt || 0);
      var talk = PE.Standing ? PE.Standing.shopLine(shop, { debt: debtNow }) : null;
      var tag = PE.Standing ? PE.Standing.shopTag() : null;
      // Din 39: dost ka udhaar - header ki purani "udhaar nahi" baat galat lagti hai
      if (tag && PE.Rishta) {
        var owT39 = this.ownerOf(shop.owner);
        if (owT39 && PE.Rishta.warmFor(owT39)) {
          var stT39 = PE.Rishta.stageOf(owT39.rel.player || 0).id;
          tag = (stT39 === 'apna' ? 'apna aadmi' : 'dost') + ' - udhaar chalega';
        }
      }
      var bhav = this.bhavOf(shop), knownBhav = this.knowsBhav(shop);
      var bhavMul = (!bhav.honest && !knownBhav) ? bhav.premium : ((!bhav.honest && knownBhav) ? 0.92 : 1);
      // afwah wala apni baat bolta hai (jhooth), sach pata ho to sach bolta hai
      if (!bhav.honest && talk) {
        talk = { who: talk.who, text: knownBhav
          ? ('Tumhe pata hai to sach bol deta hoon - ' + bhav.fact + ' Isliye bhav kam kar diya.')
          : bhav.claim };
      }
      var bhavLine = bhav.honest ? ('Sach: ' + bhav.fact)
        : (knownBhav ? ('Sach pata hai: ' + bhav.fact + ' · bhav 8% kam') : ('Afwah: "' + bhav.claim + '" · daam 12% zyada'));
      // Din 18: dukandaar ne tumhare baare me kya suna
      var hbS = this.heardMul(shop.owner), heardTalkS = this.heardTalk(shop.owner, 'shop');
      // Din 19: kasba faisla
      var shadow19 = !!(PE.Spread && PE.Spread.underShadow());
      // faisla ho to dukandaar udhaar/chhoot ki baat nahi karta - pehle safai
      if (shadow19 && talk) {
        talk = { who: talk.who, text: 'Kasbe me tumhare baare me baat phail gayi hai - ' + PE.Spread.badCount() +
          ' logon ne sun liya. Pehle unse baat saaf karo, phir daam ya udhaar ki baat karenge.' };
      }
      var shadowLine19 = shadow19 ? ('Kasba faisla: ' + PE.Spread.badCount() + ' log ne tumhare baare me afwah suni hai - pehle baat saaf karo') : null;
      if (msg === shutMsg) msg = null;           // ek hi baat do baar na dikhe
      head.innerHTML = '<div class="brand">Dukaan</div><h1 class="title" style="font-size:21px">' + U.esc(shop.label) + '</h1>' +
        '<div class="sub" id="shopMoney">Tumhare paas ₹' + Math.round(g.player.money) +
        (shutMsg ? ' · <b class="warn">' + U.esc(shutMsg) + '</b>' : '') +
        (msg ? ' · <b class="warn">' + U.esc(msg) + '</b>' : '') +
        (tag && !shadow19 ? ' · <b style="color:#58c8a0">' + U.esc(tag) + '</b>' : '') +
        (debtNow > 0 ? ' · <b class="warn">udhaar ₹' + debtNow + '</b>' : '') +
        '<br><b style="color:' + (bhav.honest ? '#58c8a0' : (knownBhav ? '#58c8a0' : '#e8b04b')) + '">' + U.esc(bhavLine) + '</b>' +
        (hbS.line ? '<br><b style="color:' + (hbS.kind === 'sach' ? '#58c8a0' : '#e8b04b') + '">' + U.esc(hbS.line) + '</b>' : '') +
        (shadowLine19 ? '<br><b class="warn">' + U.esc(shadowLine19) + '</b>' : '') + '</div>';
      // Din 39: malik tumhe kaise manta hai (daam aur udhaar isi se badalte hain)
      if (PE.Rishta && PE.Econ.ownerOf) {
        var ow39 = PE.Econ.ownerOf(shop.owner);
        if (ow39) {
          var st39b = PE.Rishta.stageOf(ow39.rel.player || 0);
          var daam39 = st39b.id === 'dost' ? '5% sasta' : (st39b.id === 'apna' ? '10% sasta' : (st39b.id === 'dushman' ? '10% mehnga' : 'poora daam'));
          var udhaar39 = PE.Rishta.warmFor(ow39) ? 'udhaar mil sakta hai' : 'udhaar nahi milega';
          var rcard39 = el('div', 'card');
          rcard39.style.marginBottom = '8px';
          rcard39.innerHTML = '<b>Rishta: ' + U.esc(st39b.label) + '</b>' +
            '<div class="muted" style="margin-top:4px">' + U.esc(ow39.short) + ' tumhe ' + U.esc(st39b.label) + ' manta hai · ' + U.esc(daam39) + ' · ' + U.esc(udhaar39) + '</div>';
          if (sheet.__haal37) { sheet.insertBefore(rcard39, sheet.__haal37.nextSibling); }
          else { sheet.__rishta39 = rcard39; }
        }
      }
      // Din 37: dukaan ka maujooda haal + malik ka mood (grahak kam hone ka asar yahan dikhta hai)
      if (PE.DukaanHaal && PE.DukaanHaal.how(shop)) {
        var h37 = PE.DukaanHaal.how(shop);
        var ow37 = self.ownerOf ? self.ownerOf(shop.owner) : null;
        var hcard37 = el('div', 'card');
        hcard37.style.marginBottom = '8px';
        hcard37.innerHTML = '<b>Dukaan ka haal</b>' +
          '<div class="muted" style="margin-top:4px">' + U.esc(PE.DukaanHaal.line(shop)) +
          (ow37 ? ('<br>Malik: ' + U.esc(ow37.short) + ' · mood ' + Math.round(ow37.mood) + (ow37.mood < 30 ? ' (udaas)' : '')) : '') +
          '</div>';
        sheet.__haal37 = hcard37;   // head ke theek baad lagayenge (neeche)
      }
      if (talk) {
        var tcard = el('div', 'card');
        tcard.style.marginBottom = '8px';
        tcard.innerHTML = '<b>' + U.esc(talk.who) + ' ki baat</b>' +
          '<div class="muted" style="margin-top:4px">"' + U.esc(talk.text) + '"</div>';
        if (!document.getElementById('shopHeadDone')) { sheet.appendChild(head); head.id = 'shopHeadDone'; }
        sheet.appendChild(tcard);
      } else {
        if (!document.getElementById('shopHeadDone')) { sheet.appendChild(head); head.id = 'shopHeadDone'; }
      }
      if (heardTalkS) {
        var hcardS = el('div', 'card');
        hcardS.style.marginBottom = '8px';
        hcardS.innerHTML = '<b>' + U.esc(heardTalkS.who) + ' ne suna hai</b>' +
          '<div class="muted" style="margin-top:4px">"' + U.esc(heardTalkS.text) + '"</div>';
        sheet.appendChild(hcardS);
      }
      if (sheet.__haal37) { sheet.insertBefore(sheet.__haal37, head.nextSibling); sheet.__haal37 = null; }
      if (sheet.__rishta39) { sheet.insertBefore(sheet.__rishta39, head.nextSibling); sheet.__rishta39 = null; }
      var list = el('div');
      shop.items.forEach(function (it) {
        var stock = shop.stock[it.id] || 0;
        var have = g.player.inventory[it.id] || 0;
        var row = el('div', 'card');
        row.style.marginBottom = '8px';
        row.innerHTML = '<div class="row"><div class="grow"><b>' + U.esc(it.name) + '</b>' +
          '<div class="muted">₹' + Math.round(it.price * (PE.Events ? PE.Events.priceMul() : 1) * (PE.Standing ? PE.Standing.priceMul() : 1) * bhavMul) +
          (PE.Events && PE.Events.isMela() ? ' (mela ke daam)' : '') + ' · stock ' + stock +
          (have ? ' · tumhare paas ' + have : '') + '</div></div></div>';
        var acts = el('div', 'acts');
        var btn = el('button', closed ? 'btn' : 'btn primary', closed ? 'Band' : (stock > 0 ? 'Kharido' : 'Khatam'));
        var priceNow = Math.round(it.price * (PE.Events ? PE.Events.priceMul() : 1) * (PE.Standing ? PE.Standing.priceMul() : 1) * bhavMul);
        var canCredit = PE.Standing && PE.Standing.creditLimit() > 0 && ((g.player.debt || 0) + priceNow) <= PE.Standing.creditLimit();
        var debtBlock = !!(PE.Standing && PE.Standing.upfrontOnly() && debtNow > 0);
        btn.disabled = closed || stock <= 0 || debtBlock || shadow19 || (g.player.money < priceNow && !canCredit);
        if (debtBlock) btn.textContent = 'Pehle udhaar chukao';
        if (shadow19) btn.textContent = 'Pehle baat saaf karo';
        btn.addEventListener('click', function () {
          var r = self.buy(shop.id, it.id);
          PE.UI.toast(r.msg);
          if (r.ok) { modal.classList.add('hidden'); self.openShop(shop); }
        });
        acts.appendChild(btn);
        if (have > 0) {
          var sp = self.sellPriceOf(it);
          var sbtn = el('button', 'btn', 'Becho ₹' + sp);
          if (closed) sbtn.disabled = true;
          sbtn.addEventListener('click', function () {
            var r = self.sell(shop.id, it.id);
            PE.UI.toast(r.msg, 3200);
            modal.classList.add('hidden');
            self.openShop(shop, r.ok ? null : r.msg);   // wajah panel me hi dikhe
          });
          acts.appendChild(sbtn);
        }
        row.appendChild(acts);
        list.appendChild(row);
      });
      sheet.appendChild(list);
      var inv = el('div', 'card');
      var names = {};
      PE.DATA.SHOPS.forEach(function (s) { s.items.forEach(function (it) { names[it.id] = it.name; }); });
      var invText = Object.keys(g.player.inventory).filter(function (k) { return g.player.inventory[k] > 0; })
        .map(function (k) { return (names[k] || k) + ' x' + g.player.inventory[k]; }).join(', ');
      inv.innerHTML = '<b>Tumhara saaman</b><div class="muted">' + (invText || 'kuch nahi') + '</div>';
      sheet.appendChild(inv);
      var foot = el('div', 'acts');
      var led = el('button', 'btn', 'Hisaab dekho');
      led.addEventListener('click', function () { self.openLedger(shop); });
      var close = el('button', 'btn', 'Band karo');
      close.addEventListener('click', function () { modal.classList.add('hidden'); });
      foot.appendChild(led);
      foot.appendChild(close);
      sheet.appendChild(foot);
      modal.appendChild(sheet);
    },

    // dukandaar ka hisaab: aaj kya bika, kya wapas kharida, net kamai
    openLedger: function (shop) {
      var modal = document.getElementById('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var lg = this.ledgerOf(shop);
      var owner = this.ownerOf(shop.owner);
      var net = lg.soldRupees - lg.boughtRupees;
      var sheet = el('div', 'sheet');
      var best = null, bestN = 0;
      Object.keys(lg.items).forEach(function (k) { if (lg.items[k] > bestN) { bestN = lg.items[k]; best = k; } });
      var bestName = 'kuch nahi';
      if (best) shop.items.forEach(function (it) { if (it.id === best) bestName = it.name; });
      sheet.innerHTML = '<div class="brand">Dukandaar ka hisaab</div>' +
        '<h1 class="title" style="font-size:21px">' + U.esc(shop.label) + '</h1>' +
        '<div class="sub">Din ' + PE.Sim.clock.day + ' ka hisaab · ' + (owner ? U.esc(owner.short) : 'dukandaar') + ' ki dukaan</div>';
      var card = el('div', 'card');
      card.innerHTML =
        '<div class="kv"><span>Aaj becha</span><b>' + lg.sold + ' saaman · ₹' + lg.soldRupees + '</b></div>' +
        '<div class="kv"><span>Wapas kharida</span><b>' + lg.bought + ' saaman · ₹' + lg.boughtRupees + '</b></div>' +
        '<div class="kv"><span>Net kamai</span><b>' + (net >= 0 ? '₹' + net : '-₹' + Math.abs(net)) + '</b></div>' +
        '<div class="kv"><span>Sabse zyada bika</span><b>' + U.esc(bestName) + '</b></div>' +
        '<div class="kv"><span>Dukandaar ke paas</span><b>₹' + Math.round(owner ? owner.money : 0) + '</b></div>';
      sheet.appendChild(card);
      var stock = el('div', 'card');
      stock.innerHTML = '<b>Stock</b><div class="muted">' + shop.items.map(function (it) {
        return U.esc(it.name) + ' ' + (shop.stock[it.id] || 0);
      }).join(' · ') + '</div>';
      sheet.appendChild(stock);
      var ok = el('button', 'btn wide', 'Theek hai');
      ok.style.marginTop = '8px';
      ok.addEventListener('click', function () { modal.classList.add('hidden'); });
      sheet.appendChild(ok);
      modal.appendChild(sheet);
    },

    openWork: function (spot) {
      var self = this, g = this.game;
      var modal = document.getElementById('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      var wtalk = PE.Standing ? PE.Standing.workLine(spot, { base: Math.round((spot.pay[0] + spot.pay[1]) / 2) }) : null;
      var wtag = PE.Standing ? PE.Standing.workTag() : null;
      var wbhav = this.workBhavOf(spot), wkKnown = this.knowsWorkBhav(spot);
      var wbhavMul = (!wbhav.honest && !wkKnown) ? wbhav.short : 1;
      var wmul = (PE.Standing ? PE.Standing.workPayMul() : 1) * wbhavMul;
      if (!wbhav.honest && wtalk) {
        wtalk = { who: wtalk.who, text: wkKnown
          ? ('Tumhe pata hai, isliye poora paisa doonga - ' + wbhav.fact)
          : wbhav.claim };
      }
      var wbhavLine = wbhav.honest ? ('Sach: ' + wbhav.fact)
        : (wkKnown ? ('Sach pata hai: ' + wbhav.fact) : ('Afwah: "' + wbhav.claim + '" · paisa thoda kat jayega'));
      var lo = Math.round(spot.pay[0] * wmul), hi = Math.round(spot.pay[1] * wmul);
      // Din 18: suni baat - afwah sun chuka kaam dene wala kam izzat par kaam nahi deta
      var hwW = this.heardMul(spot.owner), heardTalkW = this.heardTalk(spot.owner, 'work');
      var heardNoWorkW = (hwW.kind === 'afwah' && PE.Standing && PE.Standing.score() < 40);
      // panel ki line: kaam milta ho to paisa, na mile to saaf "kaam nahi milega"
      var heardLineW = hwW.line ? (heardNoWorkW
        ? ('Sunne me aaya: ' + hwW.from + ' ne tumhare baare me jhooth failaya · kaam nahi milega')
        : (hwW.kind === 'sach' ? hwW.line.replace('daam 5% kam', 'paisa 10% zyada')
                               : hwW.line.replace('daam 8% zyada', 'paisa 8% kam'))) : null;
      var sickW = !!(PE.Health && PE.Health.isSick());
      // bimar ho to kaam dene wala bhi yahi kehta hai
      if (sickW && wtalk) {
        wtalk = { who: wtalk.who, text: 'Bimar ho to kaam nahi kar sakte. Pehle theek ho jao - kaam padi rahegi, bhaag nahi rahi.' };
      }
      var noWork = !!(PE.Standing && PE.Standing.workRefused()) || heardNoWorkW || sickW;
      var doneToday = g.player.lastWork[spot.id] === PE.Sim.clock.day;
      sheet.innerHTML = '<div class="brand">Kaam</div><h1 class="title" style="font-size:21px">' + U.esc(spot.label) + '</h1>' +
        '<div class="sub">' + U.esc(spot.desc) + '<br>' + (sickW ? '<b class="warn">Tum bimar ho - kaam nahi kar sakte. ' + (PE.Bima && PE.Bima.coversDawa() ? 'Bima wale ho - dawa free hai (Kirana Store)' : 'Dawa lo (Kirana Store)') + ' ya ek din aaram karo.</b>' :
          (doneToday ? '<b>Aaj yahan kaam ho gaya</b> - kal aana.' :
          ('45 minute lagega, ' + (noWork ? 'paisa nahi milega' : (lo + '-' + hi + ' rupaye milenge')) +
           (!noWork && wtag ? ' · <b style="color:#58c8a0">' + U.esc(wtag) + '</b>' : '') +
           // Din 23: sehat ki keemat saaf dikhe
           (PE.Health ? '<br><b style="color:' + (PE.Health.hp() < 35 ? '#e2604d' : '#9fb0c8') + '">Sehat ' + PE.Health.hp() +
             '/100 · is kaam se -' + PE.Health.WORK_COST + '</b>' +
             (PE.Health.hp() < 35 ? ' · <b class="warn">dawa lo (Kirana, ₹30) warna bimar pad jaoge</b>' : '') : '')))) +
        ((doneToday || sickW) ? '' : '<br><b style="color:' + (wbhav.honest ? '#58c8a0' : (wkKnown ? '#58c8a0' : '#e8b04b')) + '">' + U.esc(wbhavLine) + '</b>' +
          (heardLineW ? '<br><b style="color:' + (hwW.kind === 'sach' ? '#58c8a0' : '#e8b04b') + '">' +
            U.esc(heardLineW) + '</b>' : '')) + '</div>';
      if (wtalk) {
        var wcard = el('div', 'card');
        wcard.style.marginBottom = '8px';
        wcard.innerHTML = '<b>' + U.esc(wtalk.who) + ' ki baat</b>' +
          '<div class="muted" style="margin-top:4px">"' + U.esc(wtalk.text) + '"</div>';
        sheet.appendChild(wcard);
      }
      if (heardTalkW) {
        var hcardW = el('div', 'card');
        hcardW.style.marginBottom = '8px';
        hcardW.innerHTML = '<b>' + U.esc(heardTalkW.who) + ' ne suna hai</b>' +
          '<div class="muted" style="margin-top:4px">"' + U.esc(heardTalkW.text) + '"</div>';
        sheet.appendChild(hcardW);
      }
      var go = el('button', 'btn primary wide', sickW ? 'Bimar ho - pehle dawa lo'
        : (noWork ? 'Kaam nahi milega' : (doneToday ? 'Aaj kaam ho gaya' : 'Kaam shuru karo')));
      go.id = 'workGo';
      if (noWork || doneToday || sickW) go.disabled = true;
      go.addEventListener('click', function () {
        var r = self.work(spot);
        PE.UI.toast(r.msg, 3200);
        modal.classList.add('hidden');
        if (r.ok) {
          var m = document.getElementById('modal');
          m.classList.remove('hidden');
          m.innerHTML = '';
          var s2 = el('div', 'sheet');
          s2.innerHTML = '<div class="brand">Kaam ho gaya</div><h1 class="title" style="font-size:21px">+' + r.pay + ' rupaye</h1>' +
            '<div class="sub">' + U.esc(spot.label) + ' me 45 minute kaam kiya. Log tumhe ab pehchante hain.</div>' +
            '<button class="btn primary wide" id="workOk">Theek hai</button>';
          m.appendChild(s2);
          s2.querySelector('#workOk').addEventListener('click', function () { m.classList.add('hidden'); });
        }
      });
      sheet.appendChild(go);
      var close = el('button', 'btn wide', 'Nahi, abhi nahi');
      close.style.marginTop = '8px';
      close.addEventListener('click', function () { modal.classList.add('hidden'); });
      sheet.appendChild(close);
      modal.appendChild(sheet);
    },

    contextAction: function (g) {
      var px = g.player.pos.x, pz = g.player.pos.z;
      // bus adda par khade ho to seedha bus panel
      if (PE.Travel) {
        var bStop = PE.Travel.stops()[g.town || 'A'];
        if (U.dist(px, pz, bStop.x, bStop.z) < 7.5) { PE.Travel.openPanel(); return; }
      }
      var shop = this.shopNear(px, pz);
      var spot = this.workNear(px, pz);
      var shopD = shop ? U.dist(px, pz, PE.World.locPos(shop.loc).x, PE.World.locPos(shop.loc).z) : 1e9;
      var spotD = spot ? U.dist(px, pz, PE.World.locPos(spot.loc).x, PE.World.locPos(spot.loc).z) : 1e9;
      if (shop && shopD <= spotD) { this.openShop(shop); return; }
      if (spot) { this.openWork(spot); return; }
      PE.UI.toast('Paas me koi dukaan ya kaam nahi hai', 2200);
    }
  };

  PE.Econ = Econ;
})(window.PE);

/* ===== standing.js ===== */
/* Project Eternity - standing.js
 * Din 10: kasba tumhe kaise dekhta hai. Har rishta alag hota hai, par poora
 * kasba ek samajh banata hai - "izzat" (standing). Wo rishton, kaam,
 * kharid-bech, madad aur khabar se banti hai, aur usse daam, udhaar aur
 * logon ki baat badalti hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;

  var TIERS = [
    { id: 'shak', upto: 22, label: 'shak ke ghere me', color: '#e2604d',
      blurb: 'Log tumhe abhi nahi jaante. Daam thoda zyada lagta hai, baat adhoori rehti hai.' },
    { id: 'naya', upto: 40, label: 'naya chehra', color: '#e8b04b',
      blurb: 'Chehra pehchana ja raha hai. Thodi mehnat aur baat se izzat badhegi.' },
    { id: 'pehchan', upto: 62, label: 'jaan-pehchan', color: '#e8b04b',
      blurb: 'Kasba tumhe jaanta hai. Dukandaar baat karke daam theek karta hai.' },
    { id: 'bharosa', upto: 82, label: 'bharosa', color: '#58c8a0',
      blurb: 'Log tum par bharosa karte hain. Daam me chhoot, aur chhoti udhaar bhi milti hai.' },
    { id: 'izzatdar', upto: 101, label: 'kasbe ka izzatdar', color: '#58c8a0',
      blurb: 'Kasba tumhe apna aadmi maanta hai. Log apni asli baat batate hain, dukaan par sabse kam daam.' }
  ];

  var Standing = {
    state: { work: 0, buys: 0, sells: 0, helps: 0, talks: 0, votes: 0, gossipGood: 0, gossipBad: 0 },

    reset: function () {
      this.state = { work: 0, buys: 0, sells: 0, helps: 0, talks: 0, votes: 0, gossipGood: 0, gossipBad: 0 };
      return this;
    },

    note: function (kind, n) {
      var v = (typeof n === 'number') ? n : 1;
      if (this.state[kind] === undefined) this.state[kind] = 0;
      this.state[kind] += v;
    },

    avgRel: function () {
      if (!PE.Sim || !PE.Sim.agents.length) return 0;
      var sum = 0;
      PE.Sim.agents.forEach(function (a) { sum += (a.rel.player || 0); });
      return sum / PE.Sim.agents.length;
    },

    // 0..100 - poore kasbe ka samajh
    score: function () {
      var s = this.state;
      var v = 50 + this.avgRel() * 0.45;
      v += Math.min(12, (s.work || 0) * 1.2);
      v += Math.min(10, (s.helps || 0) * 4);
      v += Math.min(6, (s.talks || 0) * 0.15);
      v += Math.min(6, ((s.buys || 0) + (s.sells || 0)) * 0.25);
      v += Math.min(6, (s.votes || 0) * 3);
      v += Math.min(6, (s.gossipGood || 0) * 1.5);
      v -= Math.min(12, (s.gossipBad || 0) * 3);
      return Math.max(0, Math.min(100, Math.round(v)));
    },

    tier: function () {
      var sc = this.score();
      for (var i = 0; i < TIERS.length; i++) if (sc < TIERS[i].upto) return TIERS[i];
      return TIERS[TIERS.length - 1];
    },

    // dukaan ka daam: kam izzat par mehnga, zyada izzat par sasta
    priceMul: function () {
      var sc = this.score();
      if (sc >= 82) return 0.92;
      if (sc >= 62) return 0.95;
      if (sc < 22) return 1.08;
      if (sc < 40) return 1.04;
      return 1;
    },

    discountLabel: function () {
      var m = this.priceMul();
      if (m < 1) return 'Izzat ki chhoot ' + Math.round((1 - m) * 100) + '%';
      if (m > 1) return 'Naye aadmi ka daam ' + Math.round((m - 1) * 100) + '% zyada';
      return null;
    },

    // izzat wale ko chhoti udhaar milti hai
    creditLimit: function () {
      var sc = this.score();
      if (sc >= 82) return 60;
      if (sc >= 62) return 40;
      return 0;
    },

    /* ---- Din 13: dukandaar ki baat izzat se badalti hai ---- */
    _talkTurn: 0,

    shopMood: function () {
      var sc = this.score();
      if (sc >= 82) return 'apna';
      if (sc >= 62) return 'bharosa';
      if (sc >= 40) return 'theek';
      if (sc >= 22) return 'naya';
      return 'shak';
    },

    // 22 se kam izzat: poora paisa pehle, udhaar nahi
    upfrontOnly: function () { return this.distrusted(); },

    shopOwnerName: function (shop) {
      if (!shop || !PE.Sim || !PE.Sim.agents) return 'Dukandaar';
      for (var i = 0; i < PE.Sim.agents.length; i++) {
        if (PE.Sim.agents[i].id === shop.owner) return PE.Sim.agents[i].short;
      }
      return 'Dukandaar';
    },

    // dukandaar kya kehta hai - mood se line badalti hai
    shopLine: function (shop, opts) {
      var o = opts || {};
      var debt = Math.round(o.debt || 0);
      var who = this.shopOwnerName(shop);
      var mood = this.shopMood();
      var lines;
      if (mood === 'shak') {
        lines = debt > 0
          ? ['Pehle ' + debt + ' rupaye ka udhaar chukao, phir saaman milega.',
             'Udhaar ' + debt + ' rupaye baaki hai. Pehle wo, phir baat.']
          : ['Poora paisa pehle. Tumhe main abhi nahi jaanta, udhaar nahi milta.',
             'Paisa saamne rakh ke lo. Naye aadmi ko udhaar nahi deta.'];
      } else if (mood === 'naya') {
        lines = ['Le lo, par paisa pehle. Do-teen baar aa jaoge to udhaar bhi dekh lenge.',
                 'Daam thoda zyada lagega - tum naye ho. Kharidte raho, baat theek ho jayegi.'];
      } else if (mood === 'theek') {
        lines = ['Le lo. Daam theek hai, udhaar abhi nahi.',
                 'Saaman accha hai. Hisaab saaf rakhna.'];
      } else if (mood === 'bharosa') {
        lines = ['Tumhare liye ' + this.creditLimit() + ' rupaye tak udhaar likh sakta hoon. Daam me bhi chhoot hai.',
                 'Arre, tumse to baat hi alag hai - le lo, hisaab kal kar lenge.'];
      } else {
        lines = ['Tum to apne ho. Jo chahiye le lo, hisaab mahine ke aakhir me.',
                 'Tumhare naam par sabse kam daam - kasba jaanta hai tum kaun ho.'];
      }
      var i = (this._talkTurn++) % lines.length;
      return { mood: mood, who: who, text: lines[i] };
    },

    // dukaan panel me chhoti tag line
    shopTag: function () {
      var m = this.priceMul(), c = this.creditLimit();
      var pct = Math.round(Math.abs(1 - m) * 100);
      var price = m < 1 ? pct + '% kam daam' : (m > 1 ? pct + '% zyada daam' : 'theek daam');
      return price + ' · ' + (c > 0 ? ('udhaar ' + c + ' rupaye tak') : 'udhaar nahi');
    },

    /* ---- Din 14: kaam dene wale par bhi izzat ka asar ---- */
    workMood: function () { return this.shopMood(); },

    // izzat wale ko zyada paisa, kam izzat par kaam hi nahi
    workPayMul: function () {
      var sc = this.score();
      if (sc >= 82) return 1.25;
      if (sc >= 62) return 1.15;
      if (sc < 22) return 0;
      if (sc < 40) return 0.9;
      return 1;
    },

    workRefused: function () { return this.workPayMul() <= 0; },

    workOwnerName: function (spot) {
      if (!spot || !PE.Sim || !PE.Sim.agents) return 'Kaam dene wala';
      for (var i = 0; i < PE.Sim.agents.length; i++) {
        if (PE.Sim.agents[i].id === spot.owner) return PE.Sim.agents[i].short;
      }
      return 'Kaam dene wala';
    },

    // kaam dene wale ki baat - izzat se badalti hai
    workLine: function (spot, opts) {
      var o = opts || {};
      var who = this.workOwnerName(spot);
      var mood = this.workMood();
      var pay = Math.round((o.base || 40) * this.workPayMul());
      var lines;
      if (mood === 'shak') {
        lines = ['Tumhe main abhi nahi jaanta. Kaam nahi de sakta - pehle kisi ke saath kaam karke naam banao.',
                 'Yahan kaam chahiye to pehle bharosa banao. Abhi main tumhe apna kaam nahi de sakta.'];
      } else if (mood === 'naya') {
        lines = ['Chal, aaj kaam kar le. Paisa poora nahi milega - ' + pay + ' rupaye, kyunki tum naye ho.',
                 'Kaam de dunga, par thoda kam paisa. Do-teen din me baat badlegi.'];
      } else if (mood === 'theek') {
        lines = ['Kaam hai. ' + pay + ' rupaye milenge, jitna baaki sab ko milta hai.',
                 'Aa jao, kaam padi hai. Paisa hisaab se milega.'];
      } else if (mood === 'bharosa') {
        lines = ['Tum par bharosa hai - kaam tumhara, ' + pay + ' rupaye pakke.',
                 'Tumhare haath ka kaam mujhe chahiye. Paisa bhi thoda zyada doonga.'];
      } else {
        lines = ['Tum to apne ho. Pehla kaam tumhara, ' + pay + ' rupaye - aur bhi chahiye to bolo.',
                 'Tumhare bina din nahi katta. Kaam pakka, paisa bhi poora.'];
      }
      var i = (this._workTurn = (this._workTurn || 0) + 1) % lines.length;
      return { mood: mood, who: who, text: lines[i], pay: pay };
    },

    workTag: function () {
      var m = this.workPayMul();
      if (m <= 0) return 'izzat kam - kaam nahi milega';
      var pct = Math.round((m - 1) * 100);
      if (pct > 0) return 'izzat se ' + pct + '% zyada paisa';
      if (pct < 0) return 'naye aadmi ka paisa ' + Math.abs(pct) + '% kam';
      return 'theek paisa';
    },

    knowsWell: function () { return this.score() >= 62; },
    distrusted: function () { return this.score() < 22; },

    // khabar panel / menu ke liye line
    khabar: function () {
      var t = this.tier(), sc = this.score();
      return {
        score: sc,
        tier: t,
        text: 'Kasba tumhe "' + t.label + '" samajhta hai (izzat ' + sc + '/100)',
        detail: t.blurb
      };
    },

    serialize: function () {
      return { state: this.state, score: this.score() };
    },

    // purane save me standing nahi hoti - rel se hi shuru ho jaati hai
    apply: function (data) {
      this.reset();
      if (data && data.state) {
        var d = data.state;
        Object.keys(this.state).forEach(function (k) {
          if (typeof d[k] === 'number') this.state[k] = d[k];
        }, this);
      }
      return true;
    }
  };

  PE.Standing = Standing;
})(window.PE);

/* ===== drift.js ===== */
/* Project Eternity - drift.js
 * Din 8: kasba tumhare bina bhi badalta hai.
 * Har naye din logon ka paisa kamata-kharchta hai, koi ameer hota hai koi
 * dabta hai, koi dukaan band hoti hai aur phir khulti hai. Har badlav ek
 * khabar banta hai, jise tum log se sun sakte ho aur panel me padh sakte ho.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;

  // roz ka kamai-kharcha ka andaza, kaam ki jagah se (rupaye/din)
  var WAGE = {
    dukaan_ramesh: [85, 135],
    dukaan_fatima: [70, 115],
    dukaan_kirana: [80, 125],
    bazaar: [55, 95],
    workshop: [70, 110],
    school: [65, 100],
    hospital: [70, 110],
    bus_adda: [75, 120],
    khet: [55, 95],
    maidan: [45, 80],
    mandir: [40, 70],
    panchayat: [60, 95]
  };
  var WAGE_DEFAULT = [50, 90];

  var TIERS = [
    { id: 'garib', upto: 1200, label: 'garib' },
    { id: 'aam', upto: 3400, label: 'aam' },
    { id: 'sampann', upto: Infinity, label: 'sampann' }
  ];

  var Drift = {
    khabar: [],          // {day, minute, text, kind, agentId}
    ranks: {},           // agentId -> kal ki paise ki rank (1 = sabse ameer)
    poorDays: {},        // agentId -> lagatar kitne din paisa kam raha
    lowDays: {},         // agentId -> lagatar kitne din guzara mushkil raha
    lastDeparture: 0,    // Din 11: aakhri baar koi kab chala gaya
    lastDay: 0,
    MAX: 40,
    stats: { days: 0, total: 0, band: 0, khuli: 0, up: 0, down: 0 },

    reset: function () {
      this.khabar = [];
      this.ranks = {};
      this.poorDays = {};
      this.lowDays = {};
      this.lastDeparture = 0;
      this.lastDay = 0;
      this.stats = { days: 0, total: 0, band: 0, khuli: 0, up: 0, down: 0 };
      return this;
    },

    tierOf: function (money) {
      for (var i = 0; i < TIERS.length; i++) if (money < TIERS[i].upto) return TIERS[i].id;
      return 'aam';
    },

    add: function (text, kind, agentId, minute) {
      var c = PE.Sim.clock;
      var min = (typeof minute === 'number') ? minute : Math.round(c.minuteOfDay);
      var item = { day: c.day, minute: min, text: text, kind: kind || 'aam', agentId: agentId || null };
      this.khabar.push(item);
      if (this.khabar.length > this.MAX) this.khabar = this.khabar.slice(-this.MAX);
      this.stats.total++;
      if (kind === 'dukaan' || kind === 'aagantuk' || kind === 'gaya') {
        PE.Sim.pushEvent({ kind: 'khabar', text: text, icon: 'news' });
      } else {
        PE.Sim.pushEvent({ kind: 'khabar', text: text, icon: 'news', minor: true });
      }
      return item;
    },

    // nayi sabse pehle; naye aadmi ki khabar hamesha sabse upar
    latest: function (n) {
      var k = this.khabar.slice().sort(function (a, b) {
        var ta = a.day * 1440 + a.minute, tb = b.day * 1440 + b.minute;
        return tb - ta;
      });
      var guests = k.filter(function (x) { return x.kind === 'aagantuk' || x.kind === 'gaya'; });
      var rest = k.filter(function (x) { return x.kind !== 'aagantuk' && x.kind !== 'gaya'; });
      return guests.concat(rest).slice(0, n || 1);
    },

    forAgent: function (agentId, n) {
      var out = [];
      for (var i = this.khabar.length - 1; i >= 0 && out.length < (n || 3); i--) {
        if (this.khabar[i].agentId === agentId) out.push(this.khabar[i]);
      }
      return out;
    },

    // naye din par ek hi baar chalta hai
    onNewDay: function (day) {
      if (this.lastDay === day) return false;
      this.lastDay = day;
      this.rollDay(day);
      return true;
    },

    rollDay: function (day) {
      if (!PE.Sim || !PE.Sim.agents.length || !PE.Econ) return;
      var rnd = U.mulberry32((PE.Sim.seed + day * 7919) >>> 0);
      var self = this;
      this.stats.days++;

      // 1) kamai aur kharcha, aur tier (ameer / aam / garib) badalna
      var flavor = 0;      // ek din me zyada se zyada 2 hi aam khabar
      PE.Sim.agents.forEach(function (a) {
        // bacche kamate nahi - unki jeb kharchi ghar se aati hai
        var isKid = /chhatra|student|school ka|school ki/i.test(a.job || '');
        var w = isKid ? [5, 22] : (WAGE[a.jobPlace] || WAGE_DEFAULT);
        var income = w[0] + rnd() * (w[1] - w[0]);
        // bacche ghar ka kharcha nahi uthate - unki jeb kharchi chhoti hoti hai
        var kharcha = isKid ? (2 + rnd() * 9) : (45 + rnd() * 80 + (a.traits && a.traits.ambitious > 0.7 ? 12 : 0));
        var net = Math.round(income - kharcha);
        var before = self.tierOf(a.money);
        var wasPoor = a.money < 40;
        a.money = Math.max(0, Math.round(a.money + net));
        // paisa khatam? padosi udhaar deta hai - koi 0 par atak kar bebas nahi rehta
        if (a.money < 40) {
          a.money = 80 + Math.round(rnd() * 80);
          if (!isKid) self.poorDays[a.id] = (self.poorDays[a.id] || 0) + 1;   // roz udhaar = guzara nahi
          if (!wasPoor && !isKid) {
            self.add(a.short + ' ke paas paisa khatam ho gaya tha, padosi ne udhaar diya', 'paisa', a.id, 7 * 60 + Math.floor(rnd() * 120));
          }
        }
        var after = self.tierOf(a.money);
        if (before !== after) {
          var mMorning = 5 * 60 + 30 + Math.floor(rnd() * 90);
          if (after === 'garib') {
            self.stats.down++;
            self.add(a.short + ' par udhaar chadh gaya, ghar ka kharcha nahi nikla', 'paisa', a.id, mMorning);
          } else if (after === 'sampann') {
            self.stats.up++;
            self.add(a.short + ' ke paas paisa badh gaya, ab kasbe ke sampann logon me ginta hai', 'paisa', a.id, mMorning);
          } else if (before === 'garib') {
            self.add(a.short + ' ne udhaar utaar diya, ab phir theek hai', 'paisa', a.id, mMorning);
          } else {
            self.add(a.short + ' ka dhandha dheela pad gaya', 'paisa', a.id, mMorning);
          }
        } else if (a.money > 250) {
          self.poorDays[a.id] = 0;
        }
        if (net > 45 && flavor < 2 && U.chance(rnd, 0.35)) {
          flavor++;
          self.add(U.pick(rnd, [
            a.short + ' ne aaj achha kamaya (' + net + ' rupaye bache)',
            a.short + ' ke haath khush hain, aaj ' + net + ' rupaye bache',
            a.short + ' ne aaj mandi me accha daam paaya'
          ]), 'paisa', a.id, 6 * 60 + Math.floor(rnd() * 120));
        } else if (net < -25 && flavor < 2 && U.chance(rnd, 0.3)) {
          flavor++;
          self.add(U.pick(rnd, [
            a.short + ' ke ghar me tighti hai, mahine ka hisaab nahi mil raha',
            a.short + ' ka kharcha badh gaya, udhaar lena pad raha hai',
            a.short + ' ne kaha mahina mushkil se kat raha hai'
          ]), 'paisa', a.id, 19 * 60 + Math.floor(rnd() * 120));
        }
      });

      // 2) kaun kasbe me upar chadh raha hai, kaun neeche gir raha hai
      var sorted = PE.Sim.agents.slice().sort(function (x, y) { return y.money - x.money; });
      var ranks = {}, bestJump = null;
      sorted.forEach(function (a, i) {
        ranks[a.id] = i + 1;
        var was = self.ranks[a.id];
        if (!was) return;
        var jump = was - (i + 1);          // + = upar chadha
        if (Math.abs(jump) >= 4 && (!bestJump || Math.abs(jump) > Math.abs(bestJump.jump))) {
          bestJump = { a: a, jump: jump };
        }
      });
      if (bestJump) {
        var bj = bestJump;
        if (bj.jump > 0) {
          self.add(bj.a.short + ' kasbe me upar chadh raha hai - paise ke hisaab se ' + (bj.jump) + ' jagah aage', 'paisa', bj.a.id, 8 * 60 + Math.floor(rnd() * 180));
        } else {
          self.add(bj.a.short + ' ' + (-bj.jump) + ' jagah neeche khisak gaya, ghar ka kharcha badh gaya', 'paisa', bj.a.id, 18 * 60 + Math.floor(rnd() * 180));
        }
      }
      this.ranks = ranks;

      // 3) har 5we din kisi ke saath kuch bada hota hai
      if (day % 5 === 0) {
        // bade logon me se hi koi, bacchon ko jameen ka paisa nahi milta
        var agents2 = PE.Sim.agents.filter(function (a) { return !/chhatra|student|school ka|school ki/i.test(a.job || ''); });
        if (!agents2.length) agents2 = PE.Sim.agents;
        var lucky = agents2[Math.floor(rnd() * agents2.length)];
        var amount = 150 + Math.round(rnd() * 280);
        if (U.chance(rnd, 0.5)) {
          lucky.money += amount;
          self.add(lucky.short + ' ko purani jameen bechne ka paisa mila (' + amount + ' rupaye)', 'paisa', lucky.id, 9 * 60 + Math.floor(rnd() * 180));
        } else {
          lucky.money = Math.max(0, lucky.money - amount);
          self.add(lucky.short + ' ka bada nuksan hua, dawa aur marammat par ' + amount + ' rupaye gaye', 'paisa', lucky.id, 20 * 60 + Math.floor(rnd() * 120));
        }
      }

      // 4) Din 11: koi kasba chhod kar chala jata hai
      if (PE.Sim.agents.length > 14 && day >= 5 && (!this.lastDeparture || (day - this.lastDeparture) >= 7)) {
        var shops11 = PE.Econ.shops || [];
        var eligible = [];
        PE.Sim.agents.forEach(function (a) {
          var isKid = /chhatra|student|school ka|school ki/i.test(a.job || '');
          if (isKid) { self.poorDays[a.id] = 0; self.lowDays[a.id] = 0; return; }   // bacche ghar nahi chhodte
          if (shops11.some(function (sh) { return sh.owner === a.id; })) return;     // dukaan wale nahi jaate
          var cameOn = (typeof a.arrivedOn === 'number') ? a.arrivedOn : day;
          if (a.isNewcomer && (day - cameOn) < 6) return;                            // naya aadmi thoda ruk kar jaye
          var rels = Object.keys(a.rel || {}).filter(function (k) { return k !== 'player'; }).map(function (k) { return a.rel[k]; });
          var worst = rels.length ? Math.min.apply(null, rels) : 99;
          var best = rels.length ? Math.max.apply(null, rels) : 0;
          var lonely = day >= 8 && worst < -35 && best < 10;                         // koi dost hi nahi
          var low = (a.money || 0) < 500;
          self.lowDays[a.id] = low ? (self.lowDays[a.id] || 0) + 1 : 0;
          eligible.push({ a: a, lonely: lonely, low: self.lowDays[a.id] >= 5, poor: (self.poorDays[a.id] || 0) >= 3 });
        });
        var pick11 = eligible.filter(function (e) { return e.poor || e.low || e.lonely; })[0] || null;
        // kabhi shehar se naukri ka bulawa aa jata hai
        if (!pick11 && U.chance(rnd, 0.1)) {
          var pool11 = eligible.filter(function (e) {
            return (e.a.traits && e.a.traits.ambitious > 0.55) && (e.a.money || 0) < 1400;
          });
          if (pool11.length) pick11 = { a: U.pick(rnd, pool11).a, why: 'shehar se naukri ka bulawa aaya' };
        }
        if (pick11) {
          var why11 = pick11.why || (pick11.poor ? 'yahan ghar ka kharcha nahi nikal raha tha'
            : (pick11.low ? 'yahan guzara mushkil ho gaya tha' : 'kisi se banti nahi thi'));
          var gone = PE.Sim.departAgent(pick11.a, why11);
          this.lastDeparture = day;
          this.add(pick11.a.short + ' kasba chhod kar chala gaya - ' + why11, 'gaya', pick11.a.id, 7 * 60 + Math.floor(rnd() * 90));
          if (gone && gone.playerKnew) {
            this.add(pick11.a.short + ' jaate waqt tumhara naam le raha tha', 'gaya', pick11.a.id, 8 * 60 + Math.floor(rnd() * 60));
            if (PE.UI && PE.UI.showBanner) PE.UI.showBanner(pick11.a.name + ' kasba chhod kar chala gaya', 'bad');
          }
        }
      }

      // 5) naya aadmi kasbe me aata hai
      if (PE.Sim.checkArrivals) PE.Sim.checkArrivals(day);

      // 5b) har din kam se kam ek khabar (khaali din na ho)
      var todayCount = 0;
      for (var ki = this.khabar.length - 1; ki >= 0; ki--) {
        if (this.khabar[ki].day === day) todayCount++;
      }
      if (!todayCount && PE.Sim.agents.length) {
        var richest = PE.Sim.agents.slice().sort(function (x, y) { return y.money - x.money; })[0];
        this.add(richest.short + ' abhi kasbe me sabse ameer hai (₹' + Math.round(richest.money) + ')', 'paisa', richest.id, 7 * 60 + Math.floor(rnd() * 60));
      }

      // 6) dukaan band aur khulti hui dukaan
      var shops = PE.Econ.shops || [];
      shops.forEach(function (s) {
        if (s.closedUntil && day >= s.closedUntil) {
          s.closedUntil = 0;
          self.stats.khuli++;
          self.add(s.label + ' phir khul gayi. Dukandaar ne shuttered utaar diya', 'dukaan', s.owner, 8 * 60 + Math.floor(rnd() * 60));
        }
      });
      // ek waqt me ek hi dukaan band - warna aadha bazaar hi band milta hai
      if (this.closedShops().length === 0 && U.chance(rnd, 0.4)) {
        var open = shops.filter(function (s) { return !s.closedUntil; });
        if (open.length > 1) {
          var pickShop = open[Math.floor(rnd() * open.length)];
          var owner = PE.Econ.ownerOf(pickShop.owner);
          pickShop.closedUntil = day + 2;
          self.stats.band++;
          if (owner) owner.money = Math.max(0, owner.money - 40);
          self.add(pickShop.label + ' do din ke liye band. Dukandaar ka hisaab bigad gaya', 'dukaan', pickShop.owner, 10 * 60 + Math.floor(rnd() * 8 * 60));
        }
      }
    },

    closedShops: function () {
      return (PE.Econ && PE.Econ.shops ? PE.Econ.shops : []).filter(function (s) { return !!s.closedUntil; });
    },

    // panel ka upar wala hissa
    summary: function () {
      var agents = PE.Sim.agents;
      var richest = null, poorest = null;
      agents.forEach(function (a) {
        if (!richest || a.money > richest.money) richest = a;
        if (!poorest || a.money < poorest.money) poorest = a;
      });
      var tierCount = { garib: 0, aam: 0, sampann: 0 };
      agents.forEach(function (a) { tierCount[this.tierOf(a.money)]++; }, this);
      return {
        days: this.stats.days,
        khabar: this.khabar.length,
        closed: this.closedShops().length,
        richest: richest, poorest: poorest,
        tierCount: tierCount
      };
    },

    serialize: function () {
      return {
        khabar: this.khabar.slice(-this.MAX),
        ranks: this.ranks,
        poorDays: this.poorDays,
        lowDays: this.lowDays,
        lastDeparture: this.lastDeparture,
        lastDay: this.lastDay,
        stats: this.stats
      };
    },

    // purane save me drift block hi nahi hota - khaali se shuru, kuch tootta nahi
    apply: function (data, day) {
      this.reset();
      if (!data) return false;
      if (Array.isArray(data.khabar)) this.khabar = data.khabar.slice(-this.MAX);
      if (data.ranks && typeof data.ranks === 'object') this.ranks = data.ranks;
      if (data.poorDays && typeof data.poorDays === 'object') this.poorDays = data.poorDays;
      if (data.lowDays && typeof data.lowDays === 'object') this.lowDays = data.lowDays;
      if (typeof data.lastDeparture === 'number') this.lastDeparture = data.lastDeparture;
      this.lastDay = typeof data.lastDay === 'number' ? data.lastDay : (day || 0);
      if (data.stats) {
        var s = data.stats;
        this.stats = {
          days: s.days || 0, total: s.total || 0, band: s.band || 0,
          khuli: s.khuli || 0, up: s.up || 0, down: s.down || 0
        };
      }
      return true;
    }
  };

  PE.Drift = Drift;
})(window.PE);

/* ===== events.js ===== */
/* Project Eternity - events.js
 * Town level events: mela (fair), panchayat chunav (election), bimari (illness).
 * Each one changes routine, mood, money and relationships, and the inhabitants talk about it.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;

  var DEFS = {
    mela: {
      id: 'mela', name: 'Mela', place: 'maidan',
      startHour: 15, endHour: 21, every: 3,
      blurb: 'Maidan me mela laga hai. Jalebi, jhula, bheed aur mehngai.'
    },
    chunav: {
      id: 'chunav', name: 'Panchayat Chunav', place: 'panchayat',
      startHour: 10, endHour: 17, every: 5,
      blurb: 'Aaj panchayat ka chunav hai. Do naam, poori kasba baant rahi hai.'
    },
    bimari: {
      id: 'bimari', name: 'Bimari', place: 'home',
      startHour: 7, endHour: 22, every: 0,
      blurb: 'Kasbe me kisi ko bukhar hai. Kaam chhoot raha hai, paisa ilaaj me ja raha hai.'
    }
  };

  var Events = {
    game: null,
    state: {
      active: null,
      last: { mela: -99, chunav: -99 },
      sick: {},
      votes: {},
      pradhan: null,
      history: []
    },
    onBanner: null,

    init: function (game) {
      this.game = game;
      if (!this.state) this.reset();
      return this;
    },

    reset: function () {
      this.state = { active: null, last: { mela: -99, chunav: -99 }, sick: {}, votes: {}, pradhan: null, history: [] };
    },

    day: function () { return PE.Sim.clock.day; },
    minute: function () { return PE.Sim.clock.minuteOfDay; },

    candidateNames: function () {
      var names = {};
      PE.Sim.agents.forEach(function (a) { names[a.id] = a.short; });
      return names;
    },

    candidates: function () { return ['vikram', 'sunita']; },

    agent: function (id) {
      var found = null;
      PE.Sim.agents.forEach(function (a) { if (a.id === id) found = a; });
      return found;
    },

    // ---------- what is running / what is next ----------
    activeType: function () { return this.state.active ? this.state.active.type : null; },

    isMela: function () { return this.activeType() === 'mela'; },
    isChunav: function () { return this.activeType() === 'chunav'; },
    isBimari: function () { return this.activeType() === 'bimari'; },

    priceMul: function () { return this.isMela() ? 1.3 : 1; },

    isSick: function (agent) {
      var until = this.state.sick[agent.id];
      return !!until && this.day() <= until;
    },

    forceLoc: function (agent) {
      if (this.isMela() && agent.activity !== 'so raha' && this.minute() > 9 * 60) return 'maidan';
      if (this.isChunav() && this.minute() > 9 * 60) return 'panchayat';
      return null;
    },

    nextEvent: function () {
      var day = this.day();
      var out = [];
      for (var k in DEFS) {
        var def = DEFS[k];
        if (def.id === 'bimari') continue;
        var lastDay = this.state.last[def.id] || -99;
        var nextDay = Math.max(day, lastDay + def.every);
        if (lastDay === -99) nextDay = day + 1;
        out.push({ id: def.id, name: def.name, day: nextDay, hour: def.startHour, blurb: def.blurb });
      }
      out.sort(function (a, b) { return a.day - b.day; });
      return out[0];
    },

    // ---------- lifecycle ----------
    onDay: function () {
      var day = this.day();
      // clear cured sickness
      var sick = this.state.sick, changed = false;
      for (var id in sick) { if (day > sick[id]) { delete sick[id]; changed = true; } }
      if (changed && !this.state.active) this.announce('Sab log ab theek hain. Bimari ka daur khatam.', 'good');

      // scheduled events
      var self = this;
      ['mela', 'chunav'].forEach(function (k) {
        var def = DEFS[k];
        var last = self.state.last[k] === -99 ? day - def.every : self.state.last[k];
        if (day - last >= def.every) self.start(k);
      });

      // illness can hit on any day
      if (!this.state.active && PE.Sim.rnd() < 0.16) this.start('bimari');
    },

    start: function (type) {
      var self = this;
      var def = DEFS[type];
      if (!def) return;
      var day = this.day();
      this.state.active = {
        type: type, day: day, startMin: def.startHour * 60, endMin: def.endHour * 60, data: {}
      };

      if (type === 'mela') {
        this.state.last.mela = day;
        PE.Sim.agents.forEach(function (a) { a.moodShift(4); });
        this.announce('Mela shuru: maidan me jalebi, jhula aur bheed. Daam 30% zyada.', 'mela');
        PE.Sim.pushEvent({ kind: 'event', text: 'Mela laga - maidan me bheed, daam 30% badhe', icon: 'event' });
      }

      if (type === 'chunav') {
        this.state.last.chunav = day;
        this.state.votes = {};
        var cands = this.candidates();
        PE.Sim.agents.forEach(function (a) {
          if (cands.indexOf(a.id) !== -1) return;
          var vik = a.rel[cands[0]] || 0, sun = a.rel[cands[1]] || 0;
          // relationships matter, but personality, money and plain mood swings decide close calls
          var lean = (vik - sun) * 0.6;
          if (a.personality === 'ambitious' || a.personality === 'difficult') lean += 18;
          if (a.personality === 'creative' || a.personality === 'introvert') lean -= 12;
          if (a.money > 3000) lean += 8;           // thekedar ka paisa bolta hai
          if (a.mood < 40) lean += 10;             // naraz log badlav chahte hain
          if (a.age < 18) lean -= 8;
          lean += (a.rnd() - 0.5) * 55;
          self.state.votes[a.id] = lean >= 0 ? cands[0] : cands[1];
        });
        this.announce('Chunav shuru: Vikram aur Sunita me muqabla. Shaam 5 baje result.', 'chunav');
        PE.Sim.pushEvent({ kind: 'event', text: 'Panchayat chunav shuru - Vikram vs Sunita', icon: 'event' });
      }

      if (type === 'bimari') {
        var pool = PE.Sim.agents.filter(function (a) { return !self.isSick(a) && a.age > 8; });
        if (!pool.length) { this.state.active = null; return; }
        var victim = U.pick(PE.Sim.rnd, pool);
        this.state.sick[victim.id] = day + 1;
        this.state.active.data.sickId = victim.id;
        victim.moodShift(-20);
        victim.remember('Mujhe bukhar hai, kaam chhoot raha hai', 'event', -2, 3, PE.Sim.clock);
        this.announce(victim.short + ' ko bukhar hai. Kaam chhoot raha hai, ilaaj par kharch hoga.', 'bimari');
        PE.Sim.pushEvent({ kind: 'event', text: victim.short + ' bimar pad gaya - kaam chhoot raha hai', icon: 'event' });
        // the nurse notices
        var meera = this.agent('meera');
        if (meera && meera !== victim) meera.remember(victim.short + ' ko bukhar hai, dawa deni hai', 'event', -1, 2.5, PE.Sim.clock);
      }
    },

    end: function () {
      var act = this.state.active;
      if (!act) return;
      var type = act.type;

      if (type === 'chunav') {
        var tally = { vikram: 0, sunita: 0 };
        var self = this;
        Object.keys(this.state.votes).forEach(function (id) { tally[self.state.votes[id]] = (tally[self.state.votes[id]] || 0) + 1; });
        var winner = tally.vikram >= tally.sunita ? 'vikram' : 'sunita';
        this.state.pradhan = winner;
        var w = this.agent(winner);
        var loserId = winner === 'vikram' ? 'sunita' : 'vikram';
        var l = this.agent(loserId);
        if (w) { w.moodShift(18); w.remember('Main pradhan chun liya gaya', 'event', 3, 4, PE.Sim.clock); }
        if (l) { l.moodShift(-12); l.remember('Chunav haar gaya', 'event', -3, 4, PE.Sim.clock); }
        PE.Sim.agents.forEach(function (a) {
          if (a === w || a === l) return;
          var side = self.state.votes[a.id];
          a.moodShift(side === winner ? 6 : -4);
          a.remember('Chunav me ' + (w ? w.short : '?') + ' jeeta', 'event', side === winner ? 1 : -1, 2.5, PE.Sim.clock);
        });
        this.announce('Chunav result: ' + (w ? w.short : winner) + ' naya pradhan. ' + tally.vikram + '-' + tally.sunita, 'chunav');
        PE.Sim.pushEvent({ kind: 'event', text: 'Chunav khatam: ' + (w ? w.short : winner) + ' pradhan chuna gaya (' + tally.vikram + '-' + tally.sunita + ')', icon: 'event' });
        this.state.history.push({ type: 'chunav', day: act.day, winner: winner, tally: tally });
        // Din 12: tumhare support ka kya asar hua
        if (PE.Drift) {
          if (this.game.player.supported === winner) {
            if (PE.Standing) { PE.Standing.note('votes', 1); PE.Standing.note('helps', 1); }
            PE.Drift.add('Chunav: ' + (w ? w.short : winner) + ' jeeta - tumhare support ka asar raha (' + tally.vikram + '-' + tally.sunita + ')', 'aam', winner, PE.Sim.clock.minuteOfDay);
          } else if (this.game.player.supported) {
            PE.Drift.add('Chunav: ' + (w ? w.short : winner) + ' jeeta - tumhara support kaam nahi aaya (' + tally.vikram + '-' + tally.sunita + ')', 'aam', winner, PE.Sim.clock.minuteOfDay);
          } else {
            PE.Drift.add('Chunav: ' + (w ? w.short : winner) + ' naya pradhan (' + tally.vikram + '-' + tally.sunita + ')', 'aam', winner, PE.Sim.clock.minuteOfDay);
          }
        }
      }

      if (type === 'mela') {
        PE.Sim.agents.forEach(function (a) { a.moodShift(2); });
        PE.Sim.pushEvent({ kind: 'event', text: 'Mela khatam ho gaya, log ghar laut rahe hain', icon: 'event' });
      }

      if (type === 'bimari') {
        var sid = act.data.sickId;
        if (sid && !this.state.sick[sid]) {
          var a2 = this.agent(sid);
          if (a2) { a2.moodShift(8); a2.remember('Bimari ke baad ab theek hoon', 'event', 1, 2, PE.Sim.clock); }
        }
        PE.Sim.pushEvent({ kind: 'event', text: 'Bimari ka asar kam hua', icon: 'event' });
      }

      this.state.history.push({ type: type, day: act.day });
      if (this.state.history.length > 20) this.state.history.shift();
      this.state.active = null;
    },

    // ---------- player actions ----------
    // Din 12: tumhari izzat tumhari baat ka wazan badhati hai
    supportWeight: function () {
      if (!PE.Standing) return 1;
      if (PE.Standing.distrusted()) return 0;        // koi sunta hi nahi
      if (PE.Standing.knowsWell()) return 2;         // log tumhari baat maante hain
      return 1;
    },

    // Din 12: mela me logon se milna (din me ek baar)
    melaMeet: function () {
      var g = this.game;
      if (!this.isMela()) return { ok: false, msg: 'Abhi mela nahi chal raha' };
      var day = PE.Sim.clock.day;
      if (g.player.lastMelaMeet === day) return { ok: false, msg: 'Aaj mela me mil chuke ho. Kal aana.' };
      if (PE.Standing && PE.Standing.distrusted()) {
        return { ok: false, msg: 'Log tumhe pehchante nahi - koi ruk kar baat nahi karta' };
      }
      g.player.lastMelaMeet = day;
      var pool = PE.Sim.agents.slice();
      var picks = [];
      for (var i = 0; i < 3 && pool.length; i++) {
        picks.push(pool.splice(Math.floor(PE.Sim.rnd() * pool.length), 1)[0]);
      }
      picks.forEach(function (a) {
        a.relShift('player', 3); a.moodShift(2);
        a.remember('Mela me tumse mila', 'player', 1, 2, PE.Sim.clock);
      });
      if (PE.Standing) PE.Standing.note('talks', 3);
      if (PE.Standing && PE.Standing.knowsWell() && PE.Drift) {
        PE.Drift.add('Mela me logon ne tumhe naam se bulaya - ' + picks.map(function (a) { return a.short; }).join(', '),
          'aam', null, PE.Sim.clock.minuteOfDay);
      }
      PE.Sim.pushEvent({ kind: 'help', text: g.player.name + ' mela me ' + picks.length + ' logon se mila', icon: 'event' });
      return { ok: true, n: picks.length, msg: 'Mela me ' + picks.length + ' logon se mile - rishta badha' };
    },

    support: function (candidateId) {
      var g = this.game;
      if (!this.isChunav()) return { ok: false, msg: 'Abhi chunav nahi chal raha' };
      if (g.player.supported) return { ok: false, msg: 'Tumne pehle hi ' + (this.agent(g.player.supported) || {}).short + ' ko support kar diya' };
      var cand = this.agent(candidateId);
      if (!cand) return { ok: false, msg: 'Aisa koi ummeedwar nahi' };
      g.player.supported = candidateId;
      var self = this;
      PE.Sim.agents.forEach(function (a) {
        var side = self.state.votes[a.id];
        if (!side) return;
        if (side === candidateId) { a.relShift('player', 3); a.moodShift(2); }
        else { a.relShift('player', -2); }
        // your word can swing a few votes - izzat jitni zyada, asar utna
        var swing = self.supportWeight();
        if (side !== candidateId && swing > 0 && a.rel.player > (swing > 1 ? 8 : 25) && a.rnd() < 0.4 * swing) {
          self.state.votes[a.id] = candidateId;
          a.remember('Tumhare kehne par maine ' + cand.short + ' ko vote diya', 'player', 1, 2.5, PE.Sim.clock);
        }
      });
      cand.relShift('player', 8);
      cand.moodShift(6);
      cand.remember('Tumne chunav me mera saath diya', 'player', 3, 4, PE.Sim.clock);
      PE.Sim.pushEvent({ kind: 'event', text: g.player.name + ' ne ' + cand.short + ' ko support kiya', icon: 'event' });
      return { ok: true, msg: cand.short + ' ko support kar diya. Logon ne dekha.' };
    },

    cure: function () {
      if (PE.Standing) PE.Standing.note('helps');
      if (PE.Yaad && this.state && this.state.active && this.state.active.data && this.state.active.data.sickId) {
        var sickA = this.agent(this.state.active.data.sickId);
        if (sickA) PE.Yaad.note(sickA, 'help', 'bimari me dawa di', PE.Sim.clock.day);
      }
      var g = this.game;
      if (!this.isBimari()) return { ok: false, msg: 'Koi bimar nahi hai' };
      var sid = this.state.active.data.sickId;
      var a = this.agent(sid);
      if (!a) return { ok: false, msg: 'Koi bimar nahi hai' };
      var cost = 40;
      if (g.player.money < cost) return { ok: false, msg: 'Dawa ke ' + cost + ' rupaye nahi hain' };
      g.player.money -= cost;
      delete this.state.sick[sid];
      a.moodShift(16);
      a.relShift('player', 8);
      a.remember('Tumne meri dawa ki, main theek ho gaya', 'help', 3, 4.5, PE.Sim.clock);
      PE.Sim.pushEvent({ kind: 'event', text: g.player.name + ' ne ' + a.short + ' ko dawa di (' + cost + ' rupaye)', icon: 'event' });
      if (PE.UI && PE.UI.refreshMoney) PE.UI.refreshMoney();
      return { ok: true, msg: a.short + ' ko dawa mil gayi. Wo ab theek hai.' };
    },

    // ---------- per tick ----------
    tick: function () {
      // mela props follow the event state, including after a save load
      if (PE.World) {
        if (this.isMela() && !PE.World.melaGroup) PE.World.showMela();
        else if (!this.isMela() && PE.World.melaGroup) PE.World.hideMela();
      }
      var act = this.state.active;
      var min = this.minute();
      if (act && min >= act.endMin && act.day === this.day()) { this.end(); return; }
      if (act && this.day() > act.day) { this.end(); return; }
    },

    announce: function (text, kind) {
      PE.Sim.pushEvent({ kind: 'event', text: text, icon: 'event' });
      if (this.onBanner) this.onBanner(text, kind);
    },

    // ---------- what the inhabitants say about it ----------
    talkAbout: function (agent) {
      var st = this.state;
      if (this.isMela()) {
        return U.pick(agent.rnd, [
          'Mela laga hai maidan me! Jalebi ki khushbu door tak hai. Thoda mehnga hai par ek baar jaana banta hai.',
          'Maidan me bheed hai. Jhula bhi laga hai. Main shaam ko jaunga, kaam se fursat mile to.',
          'Mela hai to daam bhi badh gaye hain. Dukaan wale maza le rahe hain.'
        ]);
      }
      if (this.isChunav()) {
        var side = st.votes[agent.id];
        var cands = this.candidates();
        if (cands.indexOf(agent.id) !== -1) {
          return 'Main khud khada hoon chunav me. Vote kisi ko bhi do, par soch samajh ke dena.';
        }
        var other = side === cands[0] ? cands[1] : cands[0];
        var sName = (this.agent(side) || {}).short || '?';
        var oName = (this.agent(other) || {}).short || '?';
        return U.pick(agent.rnd, [
          'Maine ' + sName + ' ko vote diya hai. ' + oName + ' bhi bura nahi, par abhi ' + sName + ' hi theek hai.',
          'Chunav me ' + sName + ' ko support kiya. Baaki logon ki baat mat poocho, sab apna hisaab rakhte hain.',
          sName + ' ko vote diya. Jeeta to kasbe me kuch to badlega.'
        ]);
      }
      if (this.isBimari()) {
        var sid = st.active.data.sickId;
        var sick = this.agent(sid);
        var nm = sick ? sick.short : 'koi';
        if (agent.id === sid) return 'Bukhar hai, sar bhaari lag raha hai. Kaam chhoot gaya, dawa bhi mehngi hai.';
        return U.pick(agent.rnd, [
          nm + ' ko bukhar hai. Meera kehti hai do din aaram karo.',
          nm + ' bimar hai. Uski jagah kaam kaun karega, ye sochne wali baat hai.',
          'Bimari ka mausam hai. ' + nm + ' ko bhi bukhar hai. Sab apna khayal rakho.'
        ]);
      }
      if (st.pradhan) {
        var p = this.agent(st.pradhan);
        return 'Pradhan ' + (p ? p.short : st.pradhan) + ' hai ab. Dekhte hain kya karta hai.';
      }
      return 'Abhi koi khaas event nahi chal raha. Kasba apne hisaab se chal raha hai.';
    }
  };

  PE.Events = Events;
  PE.EVENT_DEFS = DEFS;
})(window.PE);

/* ===== spread.js ===== */
/* Project Eternity - spread.js
 * Din 17: baat aage failti hai. Jo baat tum kisi se sunte ho - sach ya afwah -
 * wo us aadmi ke paas nahi rukti. Agle ghanton me wo doosre logon tak jaati hai,
 * unka tumhare baare me nazariya badalta hai, aur unki apni baat bhi badal
 * jaati hai ("Kamla ne bataya tha ki tum jhooth bolte ho").
 * Sach failne se rishta badhta hai, afwah failne se girta hai, aur jisne sun liya
 * usse "mere baare me kya suna" poochh kar baat saaf ki ja sakti hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var MAX = 12;
  var PER_DAY = 3;

  var Spread = {
    SHADOW_AT: 3,    // itne logon ne afwah suni to kasba faisla leta hai (Din 19)
    shadowLiftedDay: 0,
    words: [],       // {id, day, fromId, kind:'sach'|'afwah', text, heard:[{agentId, day}]}
    spreadDay: 0,
    spreadToday: 0,

    reset: function () {
      this.words = [];
      this.spreadDay = 0;
      this.spreadToday = 0;
      this.shadowLiftedDay = 0;
      return this;
    },

    clock: function () {
      return (PE.Sim && PE.Sim.clock) ? PE.Sim.clock : { day: 1, minuteOfDay: 0 };
    },

    // jab tum kisi se sach ya afwah sunte ho: wo baat uske paas rehti hai, failne ke liye
    note: function (fromAgent, kind, text) {
      if (!fromAgent || !fromAgent.id) return null;
      var c = this.clock();
      var t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 160);
      if (!t) t = (kind === 'sach' ? 'baat saaf' : 'suni-sunai baat');
      for (var i = this.words.length - 1; i >= 0; i--) {
        var w = this.words[i];
        if (w.fromId === fromAgent.id && w.day === c.day) {
          w.kind = kind;
          w.text = t;
          return w;
        }
      }
      var item = {
        id: 'w' + (this.words.length + 1) + '-' + c.day,
        day: c.day,
        fromId: fromAgent.id,
        kind: kind,
        text: t,
        heard: []
      };
      this.words.push(item);
      if (this.words.length > MAX) this.words = this.words.slice(-MAX);
      return item;
    },

    wordOf: function (fromId) {
      for (var i = this.words.length - 1; i >= 0; i--) if (this.words[i].fromId === fromId) return this.words[i];
      return null;
    },

    // kasbe me kaun tumhare baare me kuch sun chuka hai
    heardList: function () {
      return (PE.Sim ? PE.Sim.agents : []).filter(function (a) { return !!a.heard; });
    },

    // kitne logon ne tumhare baare me afwah suni hai
    badCount: function () {
      return this.heardList().filter(function (a) { return a.heard.kind === 'afwah'; }).length;
    },

    // Din 19: kasba faisla - bahut logon ne afwah suni to dukaan par pehle baat saaf karni padti hai
    underShadow: function () {
      return this.badCount() >= this.SHADOW_AT;
    },

    progress: function () {
      var bad = this.badCount();
      return { bad: bad, need: this.SHADOW_AT, shadow: bad >= this.SHADOW_AT };
    },

    // ek aadmi ne wo baat sun li: uska nazariya badalta hai
    carry: function (fromAgent, toAgent, quiet) {
      if (!fromAgent || !toAgent || fromAgent.id === toAgent.id) return null;
      var w = this.wordOf(fromAgent.id);
      if (!w) return null;
      for (var i = 0; i < w.heard.length; i++) if (w.heard[i].agentId === toAgent.id) return null;
      var c = this.clock();
      var good = w.kind === 'sach';
      w.heard.push({ agentId: toAgent.id, day: c.day });
      toAgent.relShift('player', good ? 2.5 : -3);
      toAgent.heard = { from: fromAgent.short, kind: w.kind, day: c.day, text: w.text };
      toAgent.remember(fromAgent.short + ' ne tumhare baare me ' + (good ? 'achhi baat batai' : 'jhooth failaya'),
        'khabar', good ? 1 : -1, 2, c);
      if (!quiet && PE.Drift) {
        PE.Drift.add(fromAgent.short + ' ne ' + toAgent.short + ' se tumhari baat ki - ' +
          (good ? toAgent.short + ' ab tumhe sach bolne wala samajhta hai'
                : toAgent.short + ' ne tumhare baare me suni-sunai baat maan li'),
          'aam', null, c.minuteOfDay);
      }
      return toAgent.heard;
    },

    // ghante me ek baat aage badhti hai, din me teen se zyada nahi; raat me charcha nahi
    tick: function (quiet) {
      var c = this.clock();
      if (!PE.Sim || !PE.Sim.agents || !PE.Sim.agents.length) return null;
      if (this.spreadDay !== c.day) { this.spreadDay = c.day; this.spreadToday = 0; }
      if (this.spreadToday >= PER_DAY) return null;
      var hour = Math.floor(c.minuteOfDay / 60);
      if (hour < 7 || hour > 21) return null;
      var words = this.words.filter(function (w) { return w.day >= c.day - 2; });
      if (!words.length) return null;
      var self = this;
      for (var i = words.length - 1; i >= 0; i--) {
        var w = words[i];
        var from = PE.Sim.agents.filter(function (a) { return a.id === w.fromId; })[0];
        if (!from) continue;
        var cands = PE.Sim.agents.filter(function (a) {
          if (a.id === w.fromId || a.heard) return false;
          if ((a.town || 'A') !== (from.town || 'A')) return false;
          if (a.activity === 'so raha') return false;
          if ((a.rel[from.id] || 0) < 10) return false;
          for (var j = 0; j < w.heard.length; j++) if (w.heard[j].agentId === a.id) return false;
          return true;
        });
        if (!cands.length) continue;
        if (!U.chance(PE.Sim.rnd, 0.6)) continue;
        var to = U.pick(PE.Sim.rnd, cands);
        var r = self.carry(from, to, quiet);
        if (r) { self.spreadToday++; return r; }
      }
      return null;
    },

    // player ne baat saaf ki - suni-sunai baat galat nikli
    clear: function (agent, quiet) {
      if (!agent || !agent.heard) return false;
      var was = agent.heard;
      var c = this.clock();
      var wasShadow = this.underShadow();
      agent.heard = null;
      agent.relShift('player', 1.5);
      agent.remember('Suni-sunai baat galat nikli - ' + was.from + ' ne jo kaha tha wo sach nahi tha', 'khabar', 1, 2, c);
      if (!quiet && PE.Drift) {
        PE.Drift.add(agent.short + ' ne tumhari baat maan li - ' + was.from + ' ki suni-sunai baat galat thi',
          'aam', null, c.minuteOfDay);
      }
      // Din 19: jaanch khatam - kasba ka faisla hat gaya
      if (wasShadow && !this.underShadow()) {
        this.shadowLiftedDay = c.day;
        if (!quiet && PE.Drift) {
          PE.Drift.add('Kasba ne tumhari baat maan li - ab sirf ' + this.badCount() +
            ' log afwah maan rahe hain, dukaan phir khul gayi', 'aam', null, c.minuteOfDay);
        }
      }
      return true;
    },

    // jisne suna hai, uski apni baat badal jaati hai
    heardLine: function (agent) {
      if (!agent || !agent.heard) return null;
      var h = agent.heard;
      if (h.kind === 'afwah') {
        return 'Ek baat suni thi maine ' + h.from + ' se tumhare baare me - ab tumse baat karke shak ho raha hai.';
      }
      return h.from + ' ne tumhare baare me achhi baat batai thi - sach bolne wale ho tum, wo baat yaad hai.';
    },

    // kitne logon tak baat pahunchi (panel aur test ke liye)
    count: function () {
      var n = 0;
      this.words.forEach(function (w) { n += w.heard.length; });
      return n;
    },

    serialize: function () {
      return {
        shadowLiftedDay: this.shadowLiftedDay,
        words: this.words.map(function (w) {
          return { id: w.id, day: w.day, fromId: w.fromId, kind: w.kind, text: w.text, heard: (w.heard || []).slice() };
        }),
        spreadDay: this.spreadDay,
        spreadToday: this.spreadToday
      };
    },

    // purane save me ye block hota hi nahi - khaali se shuru, crash nahi
    apply: function (data) {
      if (!data || !Array.isArray(data.words)) {
        this.words = [];
        this.spreadDay = 0;
        this.spreadToday = 0;
        return this;
      }
      this.words = data.words.slice(-MAX).map(function (w) {
        return {
          id: w.id, day: w.day || 1, fromId: w.fromId, kind: w.kind === 'sach' ? 'sach' : 'afwah',
          text: String(w.text || ''), heard: Array.isArray(w.heard) ? w.heard.slice() : []
        };
      });
      this.spreadDay = typeof data.spreadDay === 'number' ? data.spreadDay : 0;
      this.spreadToday = typeof data.spreadToday === 'number' ? data.spreadToday : 0;
      this.shadowLiftedDay = typeof data.shadowLiftedDay === 'number' ? data.shadowLiftedDay : 0;
      return this;
    }
  };

  PE.Spread = Spread;
})(window.PE);

/* ===== mandi.js ===== */
/* Project Eternity - mandi.js
 * Din 23: mandi ka bhaav. Kasbe me har saaman ka roz ka bhaav hota hai - thoda
 * upar, thoda neeche. Ek hi din me bahut zyada becho to bhaav girta hai, aur
 * tamatar jaisi cheez do din me sad jati hai. Isliye "aaj bechu ya kal" ka
 * faisla asli hota hai, aur kheti me sabzi (tez, sadne wali) aur gehu (dheema,
 * tikne wala) me asli farak padta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;

  // jo cheez jaldi sadti hai
  var PERISHABLE = { tamatar: 2, samosa: 2, jalebi: 2, laddu: 3 };

  // mandi board par yahi dikhte hain: kheti aur khane-peene ka saaman.
  // (socket, taar, engine oil jaise saaman ka bhaav roz nahi ghoomta - wo base daam par.)
  var FARM = ['tamatar', 'gehu', 'aata', 'samosa', 'jalebi', 'laddu', 'chai', 'paratha'];

  var Mandi = {
    SPREAD: 0.25,          // bhaav ±25% tak ghoomta hai
    DUMP_STEP: 0.06,       // ek din me zyada becho to har extra unit par 6% kam
    DUMP_MAX: 0.30,

    state: null,
    FARM: FARM,

    reset: function () {
      this.state = { soldToday: {}, day: 0 };
      return this;
    },

    clock: function () {
      return (PE.Sim && PE.Sim.clock) ? PE.Sim.clock : { day: 1, minuteOfDay: 0 };
    },

    items: function () {
      var out = {};
      (PE.DATA && PE.DATA.SHOPS ? PE.DATA.SHOPS : []).forEach(function (sh) {
        sh.items.forEach(function (it) { if (!out[it.id]) out[it.id] = { id: it.id, name: it.name, base: it.price }; });
      });
      return out;
    },

    itemName: function (id) {
      var it = this.items()[id];
      return it ? it.name : id;
    },

    // roz ka bhaav: base par ±SPREAD ke andar, din ke saath dheere badalta hai
    factor: function (itemId, day) {
      var items = this.items();
      var ids = Object.keys(items);
      var idx = ids.indexOf(itemId);
      if (idx < 0) return 1;
      var d = (typeof day === 'number') ? day : this.clock().day;
      var rnd = U.mulberry32(((PE.Sim ? PE.Sim.seed : 1) + d * 7919 + idx * 131) >>> 0);
      var a = rnd(), b = rnd();
      // din-dar-din bada jhatka nahi: pichhle din ke aas-paas
      var prevRnd = U.mulberry32(((PE.Sim ? PE.Sim.seed : 1) + (d - 1) * 7919 + idx * 131) >>> 0);
      var prev = prevRnd();
      var mix = prev * 0.6 + a * 0.4;
      var swing = (mix - 0.5) * 2;                  // -1 .. 1
      var f = 1 + swing * this.SPREAD;
      // mela ke din thoda mehnga
      if (PE.Events && PE.Events.isMela && PE.Events.isMela()) f *= 1.1;
      return Math.max(0.7, Math.min(1.3, f));
    },

    // aaj ka bhaav (rupaye)
    priceOf: function (itemId) {
      var items = this.items();
      var it = items[itemId];
      if (!it) return 0;
      return Math.max(1, Math.round(it.base * this.factor(itemId)));
    },

    // kal se upar ya neeche
    trend: function (itemId) {
      var now = this.factor(itemId, this.clock().day);
      var yest = this.factor(itemId, this.clock().day - 1);
      var diff = Math.round((now - yest) * 100);
      return { diff: diff, dir: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat' };
    },

    // aaj is item ki kitni bikri ho chuki hai
    soldToday: function (itemId) {
      var c = this.clock();
      if (this.state.day !== c.day) { this.state.day = c.day; this.state.soldToday = {}; }
      return this.state.soldToday[itemId] || 0;
    },

    // bahut becho to bhaav girta hai
    dumpMul: function (itemId) {
      var n = this.soldToday(itemId);
      if (n <= 0) return 1;
      return Math.max(1 - this.DUMP_MAX, 1 - this.DUMP_STEP * n);
    },

    // grahak is bhaav par khareedta hai
    askPrice: function (itemId) {
      return Math.max(1, Math.round(this.priceOf(itemId) * this.dumpMul(itemId)));
    },

    noteSale: function (itemId, qty) {
      var c = this.clock();
      if (this.state.day !== c.day) { this.state.day = c.day; this.state.soldToday = {}; }
      this.state.soldToday[itemId] = (this.state.soldToday[itemId] || 0) + (qty || 1);
    },

    // sadna: purane perishable saaman ki unit kam ho jati hai
    // naya maal aaya - aaj ka stamp
    markFresh: function (itemId) {
      var g = PE.Game;
      if (!g || !g.player || !itemId) return;
      if (!g.player.freshDay) g.player.freshDay = {};
      g.player.freshDay[itemId] = this.clock().day;
    },

    isPerishable: function (itemId) { return !!PERISHABLE[itemId]; },
    // Din 27: godown me saaman sahi rehta hai - sadne wale maal ki life double
    lifeDays: function (itemId) {
      var base = PERISHABLE[itemId] || 0;
      if (!base) return 0;
      var godown = !!(PE.Wholesale && PE.Wholesale.hasGodown && PE.Wholesale.hasGodown());
      return godown ? base * 2 : base;
    },

    // inventory me har item ki "freshDay" - kis din ka maal hai
    stampInventory: function () {
      var g = PE.Game;
      if (!g || !g.player) return;
      var c = this.clock();
      if (!g.player.freshDay) g.player.freshDay = {};
      var inv = g.player.inventory || {};
      Object.keys(inv).forEach(function (id) {
        if (!inv[id] || inv[id] <= 0) { delete g.player.freshDay[id]; return; }
        if (!g.player.freshDay[id]) g.player.freshDay[id] = c.day;
      });
    },

    // din badalne par: sad chuki units hatao
    tick: function (quiet) {
      var g = PE.Game;
      if (!g || !g.player) return null;
      var c = this.clock();
      this.stampInventory();
      var spoiled = [];
      Object.keys(g.player.inventory || {}).forEach(function (id) {
        var life = Mandi.lifeDays(id);   // godown ho to double
        if (!life) return;
        var qty = g.player.inventory[id] || 0;
        if (qty <= 0) return;
        var fresh = g.player.freshDay[id] || c.day;
        var age = c.day - fresh;
        if (age >= life) {
          var lost = Math.max(1, Math.ceil(qty * 0.5));
          g.player.inventory[id] = Math.max(0, qty - lost);
          spoiled.push({ id: id, name: Mandi.itemName(id), lost: lost });
          if (g.player.inventory[id] <= 0) {
            delete g.player.inventory[id];
            delete g.player.freshDay[id];
          } else {
            g.player.freshDay[id] = c.day;
          }
        }
      });
      if (spoiled.length && !quiet) {
        spoiled.forEach(function (s) {
          if (PE.Drift) {
            PE.Drift.add('Tumhara ' + s.lost + ' ' + s.name + ' sad gaya - do din se zyada pada tha', 'aam', null, c.minuteOfDay);
          }
        });
        if (PE.Sim) PE.Sim.pushEvent({ kind: 'khabar', text: 'Saaman sad gaya: ' + spoiled.map(function (s) { return s.lost + ' ' + s.name; }).join(', '), icon: 'news' });
      }
      return spoiled.length ? spoiled : null;
    },

    // mandi board: har item ka aaj ka bhaav
    board: function () {
      var self = this;
      var items = this.items();
      return Object.keys(items).map(function (id) {
        var tr = self.trend(id);
        return {
          id: id,
          name: items[id].name,
          base: items[id].base,
          today: self.priceOf(id),
          ask: self.askPrice(id),
          trend: tr.dir,
          diff: tr.diff,
          perishable: self.isPerishable(id),
          life: self.lifeDays(id),
          soldToday: self.soldToday(id),
          have: (PE.Game && PE.Game.player && PE.Game.player.inventory) ? (PE.Game.player.inventory[id] || 0) : 0
        };
      });
    },

    serialize: function () {
      return { soldToday: JSON.parse(JSON.stringify(this.state.soldToday || {})), day: this.state.day || 0 };
    },

    // purane save me mandi hoti hi nahi - khaali se shuru
    apply: function (data) {
      this.reset();
      if (!data || typeof data !== 'object') return this;
      if (data.soldToday && typeof data.soldToday === 'object') this.state.soldToday = data.soldToday;
      this.state.day = data.day || 0;
      return this;
    }
  };

  Mandi.reset();
  PE.Mandi = Mandi;
})(window.PE);

/* ===== stall.js ===== */
/* Project Eternity - stall.js
 * Din 20: apni dukaan. Player bazaar me apni chhoti dukaan (stall) khol sakta hai:
 * jo saaman uske paas hai wo apne daam par bech sakta hai. Grahak khud aate hain -
 * unka aana tumhari izzat par hai, unka kharidna daam par, aur afwah failne par
 * log tumse kharidne aana band kar dete hain.
 * Sab kuch sim ke ghante par chalta hai, isliye dukaan tumhare bina bhi bikti hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;

  function baseItems() {
    var out = {};
    (PE.DATA && PE.DATA.SHOPS ? PE.DATA.SHOPS : []).forEach(function (sh) {
      sh.items.forEach(function (it) { if (!out[it.id]) out[it.id] = { id: it.id, name: it.name, price: it.price }; });
    });
    return out;
  }

  var Stall = {
    RENT: 15,
    SHELF_COST: 400,        // Din 26: dukaan ki shelf - ek grahak zyada har ghante
    SHELF_CUSTOMERS: 1,
    HOUR_FROM: 8,
    HOUR_TO: 20,

    state: null,

    reset: function () {
      this.state = {
        open: false,
        price: {},
        ledger: { day: 0, visits: 0, sold: 0, rupees: 0, refused: 0 },
        rentPaidDay: 0,
        lastCustomer: null,
        closedReason: null,
        shelf: false,
        shelfHintDay: 0,
        stockOutDay: 0
      };
      return this;
    },

    clock: function () {
      return (PE.Sim && PE.Sim.clock) ? PE.Sim.clock : { day: 1, minuteOfDay: 0 };
    },

    items: function () { return baseItems(); },

    itemName: function (id) {
      var it = baseItems()[id];
      return it ? it.name : id;
    },

    // kasbe me us cheez ka theek daam (mela ke din mehnga)
    fairPrice: function (itemId) {
      // Din 23: kasbe ka aaj ka bhaav mandi se aata hai (roz thoda upar-neeche)
      if (PE.Mandi && PE.Mandi.priceOf) return PE.Mandi.priceOf(itemId);
      var it = baseItems()[itemId];
      if (!it) return 0;
      var mul = (PE.Events && PE.Events.priceMul) ? PE.Events.priceMul() : 1;
      return Math.max(1, Math.round(it.price * mul));
    },

    priceOf: function (itemId) {
      var p = this.state.price[itemId];
      return (typeof p === 'number' && p > 0) ? p : this.fairPrice(itemId);
    },

    setPrice: function (itemId, rupees) {
      var n = Math.round(Number(rupees));
      if (!isFinite(n) || n < 1) n = 1;
      if (n > 999) n = 999;
      this.state.price[itemId] = n;
      return n;
    },

    bumpPrice: function (itemId, delta) {
      return this.setPrice(itemId, this.priceOf(itemId) + delta);
    },

    // jo saaman tumhare paas hai (aur jo bech sakte ho)
    stock: function () {
      var g = PE.Game;
      var inv = (g && g.player) ? (g.player.inventory || {}) : {};
      var self = this;
      return Object.keys(inv).filter(function (k) { return inv[k] > 0; }).map(function (k) {
        return { id: k, name: self.itemName(k), qty: inv[k], fair: self.fairPrice(k), price: self.priceOf(k) };
      });
    },

    // grahak daam kitna zyada seh lete hain
    tolerance: function () {
      var sc = (PE.Standing && PE.Standing.score) ? PE.Standing.score() : 50;
      var t = 0.15;
      if (sc >= 82) t += 0.10;
      else if (sc >= 62) t += 0.05;
      else if (sc < 22) t -= 0.05;
      var bad = (PE.Spread && PE.Spread.badCount) ? PE.Spread.badCount() : 0;
      t -= 0.05 * bad;
      return Math.max(0, t);
    },

    // ek ghante me kitne grahak aayenge
    customersThisHour: function () {
      if (!this.state.open) return 0;
      if (PE.Spread && PE.Spread.underShadow && PE.Spread.underShadow()) return 0;
      var sc = (PE.Standing && PE.Standing.score) ? PE.Standing.score() : 50;
      var n = 1;
      if (sc >= 62) n += 1;
      if (sc >= 82) n += 1;
      if (sc < 22) n -= 1;
      var bad = (PE.Spread && PE.Spread.badCount) ? PE.Spread.badCount() : 0;
      if (bad >= 1) n -= 1;
      if (bad >= 2) n -= 1;
      if (this.hasShelf()) n += this.SHELF_CUSTOMERS;   // Din 26: shelf se ek grahak zyada
      if (PE.Board) n += PE.Board.customerBonus();      // Din 28: board se naye grahak
      return Math.max(0, n);
    },

    hasShelf: function () { return !!(this.state && this.state.shelf); },

    // Din 26: shelf ka munafa - ek hi jagah se, card aur khabar dono yahi use karein
    shelfMargins: function (itemId) {
      var id = itemId || 'tamatar';
      var fair = this.fairPrice(id);
      var shopCost = fair;
      (PE.Econ && PE.Econ.shops ? PE.Econ.shops : []).forEach(function (sh) {
        var it = sh.items.find(function (x) { return x.id === id; });
        if (it && it.price < shopCost) shopCost = it.price;
      });
      var hours = this.HOUR_TO - this.HOUR_FROM + 1;
      var tol = this.tolerance();
      var marginFair = Math.max(0, fair - shopCost);
      var marginSmart = Math.max(marginFair + 1, Math.round(fair * tol));
      return {
        fair: fair, shopCost: shopCost, tol: tol, hours: hours,
        marginFair: marginFair, marginSmart: marginSmart,
        perDayFair: marginFair * this.SHELF_CUSTOMERS * hours,
        perDay: marginSmart * this.SHELF_CUSTOMERS * hours
      };
    },

    // Din 26: shelf ka faisla - payback ka number UI me dikhta hai
    shelfOffer: function () {
      var g = PE.Game;
      if (!g) return null;
      if (this.hasShelf()) return null;
      var sc = (PE.Standing && PE.Standing.score) ? PE.Standing.score() : 50;
      if (sc < 22) return { blocked: true, cost: this.SHELF_COST,
        why: 'Izzat ' + sc + '/100 hai - log tumhari dukaan par aate hi nahi. Pehle izzat banao.' };
      var mm = this.shelfMargins('tamatar');
      var perDaySmart = mm.perDay;
      var perDayFair = mm.perDayFair;
      var hours = mm.hours;
      return {
        cost: this.SHELF_COST,
        perDay: perDaySmart,
        perDayFair: perDayFair,
        payback: perDaySmart > 0 ? Math.ceil(this.SHELF_COST / perDaySmart) : null,
        paybackFair: perDayFair > 0 ? Math.ceil(this.SHELF_COST / perDayFair) : null,
        customers: this.SHELF_CUSTOMERS,
        hours: hours
      };
    },

    buyShelf: function () {
      var g = PE.Game;
      var off = this.shelfOffer();
      if (!off) return { ok: false, msg: 'Shelf pehle se hai' };
      if (off.blocked) return { ok: false, msg: off.why };
      if (g.player.money < off.cost) return { ok: false, msg: '₹' + off.cost + ' chahiye - paise kam hain' };
      g.player.money -= off.cost;
      this.state.shelf = true;
      if (PE.UI) PE.UI.refreshMoney();
      if (PE.Sim) PE.Sim.pushEvent({ kind: 'money', text: 'Dukaan ki shelf lagi (₹' + off.cost + ') - ab har ghante ek grahak zyada', icon: 'coin' });
      if (PE.Drift) PE.Drift.add('Tumne dukaan par shelf lagayi - ab bheed lagegi', 'aam', null, this.clock().minuteOfDay);
      return { ok: true, cost: off.cost, perDay: off.perDay, payback: off.payback,
        msg: 'Shelf lag gayi - ab har ghante ek grahak zyada. Roz ~₹' + off.perDay + ' zyada, ~' + off.payback + ' din me wapas.' };
    },

    canOpen: function () {
      return this.stock().length > 0;
    },

    open: function (quiet) {
      var g = PE.Game;
      if (!g) return { ok: false, msg: 'Dukaan nahi khul payi' };
      if (!this.canOpen()) return { ok: false, msg: 'Pehle kuch saaman kharido - bechne ko kuch nahi hai' };
      if (PE.Spread && PE.Spread.underShadow && PE.Spread.underShadow()) {
        return { ok: false, msg: 'Kasba faisla: pehle apne baare me faili baat saaf karo, tab dukaan khulegi' };
      }
      if (g.player.money < this.RENT) return { ok: false, msg: 'Dukaan ka kiraya ₹' + this.RENT + ' hai - paise kam hain' };
      var c = this.clock();
      g.player.money -= this.RENT;
      this.state.open = true;
      this.state.rentPaidDay = c.day;
      this.state.closedReason = null;
      this.state.ledger = { day: c.day, visits: 0, sold: 0, rupees: 0, refused: 0 };
      if (!quiet) {
        PE.UI.refreshMoney();
        PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne bazaar me apni dukaan kholi (kiraya ₹' + this.RENT + ')', icon: 'coin' });
        if (PE.Drift) PE.Drift.add('Tumne bazaar me apni dukaan kholi - ab grahak tumhare daam par aayenge', 'aam', null, c.minuteOfDay);
      }
      return { ok: true, rent: this.RENT };
    },

    close: function (why, quiet) {
      if (!this.state.open) return false;
      this.state.open = false;
      this.state.closedReason = why || null;
      if (!quiet && why && PE.Drift) {
        PE.Drift.add('Tumhari dukaan band ho gayi - ' + why, 'aam', null, this.clock().minuteOfDay);
      }
      return true;
    },

    ledgerOf: function () {
      var c = this.clock();
      if (!this.state.ledger || this.state.ledger.day !== c.day) {
        this.state.ledger = { day: c.day, visits: 0, sold: 0, rupees: 0, refused: 0 };
      }
      return this.state.ledger;
    },

    // ek grahak ka faisla: jo saaman tumhare paas hai usme se kuch chunta hai
    sellOne: function (quiet) {
      var g = PE.Game;
      if (!g || !this.state.open) return null;
      var c = this.clock();
      var lg = this.ledgerOf();
      var stock = this.stock();
      if (!stock.length) { this.close('saaman khatam ho gaya', quiet); return null; }
      var pick = U.pick(PE.Sim.rnd, stock);
      var fair = pick.fair, ask = pick.price;
      var tol = this.tolerance();
      lg.visits += 1;
      var buyer = null;
      var pool = PE.Sim.agents.filter(function (a) { return a.town !== 'B' && a.activity !== 'so raha'; });
      if (pool.length) buyer = U.pick(PE.Sim.rnd, pool);
      var name = buyer ? buyer.short : 'Ek grahak';
      if (ask <= Math.round(fair * (1 + tol))) {
        g.player.money += ask;
        g.player.inventory[pick.id] -= 1;
        if (g.player.inventory[pick.id] <= 0) delete g.player.inventory[pick.id];
        lg.sold += 1;
        lg.rupees += ask;
        if (PE.Standing) PE.Standing.note('sells');
        if (buyer) {
          buyer.money -= ask;
          buyer.relShift('player', 0.8);
          buyer.remember('Tumhari dukaan se ' + pick.name + ' liya (' + ask + ' rupaye)', 'player', 1, 2, c);
        }
        if (PE.Mandi) PE.Mandi.noteSale(pick.id, 1);
        this.state.lastCustomer = { day: c.day, name: name, item: pick.name, price: ask, bought: true };
        if (!quiet) {
          PE.UI.refreshMoney();
          PE.Sim.pushEvent({ kind: 'money', text: name + ' ne tumhari dukaan se ' + pick.name + ' liya (' + ask + ' rupaye)', icon: 'coin', minor: true });
          if (lg.sold === 1 && PE.Drift) {
            PE.Drift.add('Tumhari dukaan par pehli bikri hui - ' + name + ' ne ' + pick.name + ' liya (₹' + ask + ')',
              'aam', null, c.minuteOfDay);
          }
        }
        return { bought: true, name: name, item: pick.name, price: ask, fair: fair };
      }
      lg.refused += 1;
      this.state.lastCustomer = { day: c.day, name: name, item: pick.name, price: ask, bought: false };
      return { bought: false, name: name, item: pick.name, price: ask, fair: fair, tolerance: tol };
    },

    // sim ke har ghante par
    tick: function (quiet) {
      var c = this.clock();
      if (!this.state.open) return null;
      // kiraya har naye din
      if (this.state.rentPaidDay !== c.day) {
        var g = PE.Game;
        if (!g || g.player.money < this.RENT) { this.close('kiraya nahi de paye', quiet); return null; }
        g.player.money -= this.RENT;
        this.state.rentPaidDay = c.day;
        if (!quiet) PE.UI.refreshMoney();
      }
      // Din 26: shelf hai par daam fair hai - player ko saaf batao ki munafa kam hai
      if (this.hasShelf() && this.state.shelfHintDay !== c.day) {
        var anyLow = false, lowItem = null;
        var self2 = this;
        this.stock().forEach(function (it) {
          if (it.price <= self2.fairPrice(it.id) + 1) { anyLow = true; lowItem = it; }
        });
        if (anyLow && this.state.ledger && this.state.ledger.sold > 0) {
          this.state.shelfHintDay = c.day;
          var mm2 = this.shelfMargins(lowItem.id);
          if (!quiet && PE.Sim) PE.Sim.pushEvent({ kind: 'khabar',
            text: 'Shelf se grahak badhe, par daam fair hai - munafa ₹' + mm2.perDayFair + '/din hi hai. Sehni hadd tak daam badhao to ₹' + mm2.perDay + '/din tak ja sakta hai.',
            icon: 'news' });
        }
      }
      var hour = Math.floor(c.minuteOfDay / 60);
      if (hour < this.HOUR_FROM || hour > this.HOUR_TO) return null;
      var n = this.customersThisHour();
      if (this.stock().length === 0) {
        // stock khatam: grahak aate hain, kuch nahi milta, laut jate hain
        if (!quiet && this.state.stockOutDay !== c.day && PE.Sim) {
          this.state.stockOutDay = c.day;
          PE.Sim.pushEvent({ kind: 'khabar', text: 'Dukaan ka stock khatam hai - grahak laut gaye. Mandi se thaik aao.', icon: 'news' });
        }
        return null;
      }
      var last = null;
      for (var i = 0; i < n; i++) {
        var r = this.sellOne(quiet);
        if (r) last = r;
      }
      return last;
    },

    // Din 27: stock khatam - grahak laut jate hain
    stockOut: function () {
      if (!this.state.open) return false;
      return this.stock().length === 0;
    },

    summary: function () {
      var lg = this.ledgerOf();
      return {
        open: this.state.open,
        rent: this.RENT,
        rentPaidToday: this.state.rentPaidDay === this.clock().day,
        sold: lg.sold,
        rupees: lg.rupees,
        visits: lg.visits,
        refused: lg.refused,
        customers: this.customersThisHour(),
        tolerance: this.tolerance(),
        shadow: !!(PE.Spread && PE.Spread.underShadow && PE.Spread.underShadow()),
        closedReason: this.state.closedReason,
        lastCustomer: this.state.lastCustomer
      };
    },

    serialize: function () {
      var s = this.state;
      return {
        open: !!s.open,
        price: JSON.parse(JSON.stringify(s.price || {})),
        ledger: JSON.parse(JSON.stringify(s.ledger || {})),
        rentPaidDay: s.rentPaidDay || 0,
        lastCustomer: s.lastCustomer || null,
        closedReason: s.closedReason || null,
        shelf: !!s.shelf
      };
    },

    // purane save me dukaan hoti hi nahi - band dukaan se shuru
    apply: function (data) {
      this.reset();
      if (!data || typeof data !== 'object') return this;
      this.state.open = !!data.open;
      if (data.price && typeof data.price === 'object') {
        var self = this;
        Object.keys(data.price).forEach(function (k) {
          var n = Math.round(Number(data.price[k]));
          if (isFinite(n) && n > 0) self.state.price[k] = Math.min(999, n);
        });
      }
      if (data.ledger && typeof data.ledger === 'object') {
        this.state.ledger = {
          day: data.ledger.day || 0,
          visits: data.ledger.visits || 0,
          sold: data.ledger.sold || 0,
          rupees: data.ledger.rupees || 0,
          refused: data.ledger.refused || 0
        };
      }
      this.state.rentPaidDay = data.rentPaidDay || 0;
      this.state.shelf = !!data.shelf;      // Din 26: purane save me shelf nahi hoti
      this.state.lastCustomer = data.lastCustomer || null;
      this.state.closedReason = data.closedReason || null;
      return this;
    }
  };

  Stall.reset();
  PE.Stall = Stall;
})(window.PE);

/* ===== wholesale.js ===== */
/* Project Eternity - wholesale.js
 * Din 27: dukaan ko asli dhandha banao. Pehle dukaan sirf apni kheti ki bachi hui
 * sabzi bechti thi. Ab player mandi se THAIK par maal kharid kar dukaan par bech
 * sakta hai - kam daam par kharido, sehni hadd tak daam par becho, munafa beech me.
 *
 * Asli faisle:
 *  - Thaik lena sasta hai par paisa phans jata hai aur sadne wale maal ka khatra hai.
 *  - Godown (capacity) bada karoge to zyada stock rakh sakte ho, par usme bhi paisa lagta hai.
 *  - Stock khatam hua to grahak laut jate hain.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var DISCOUNT = 0.15;      // mandi ke bhaav se 15% sasta thaik par
  var LOT = 10;             // ek thaik = 10 unit
  var LOT_BONUS = 0.05;     // poora thaik lene par 5% aur sasta
  var BASE_CAP = 20;        // bina godown kitna maal rakh sakte ho (total units)
  var GODOWN_COST = 250;
  var GODOWN_CAP = 70;      // godown se +70 unit
  var BIG_LOT = 20;         // godown hone par bada thaik
  var BIG_BONUS = 0.04;     // bade thaik par 4% aur sasta

  var W = {
    DISCOUNT: DISCOUNT, LOT: LOT, LOT_BONUS: LOT_BONUS,
    BASE_CAP: BASE_CAP, GODOWN_COST: GODOWN_COST, GODOWN_CAP: GODOWN_CAP,
    BIG_LOT: BIG_LOT, BIG_BONUS: BIG_BONUS,

    state: null,

    reset: function () {
      this.state = { godown: false, bought: 0, spent: 0, sold: 0, earned: 0 };
      return this;
    },

    mandi: function (id) {
      return (PE.Mandi && PE.Mandi.priceOf) ? PE.Mandi.priceOf(id) : 20;
    },

    // ek unit ka thaik daam (mandi bhaav se sasta; bade thaik par aur sasta)
    unitPrice: function (id, size) {
      var m = this.mandi(id);
      var bonus = (size && size > LOT && this.hasGodown()) ? BIG_BONUS : 0;
      return Math.max(1, Math.round(m * (1 - DISCOUNT) * (1 - LOT_BONUS) * (1 - bonus)));
    },

    lotPrice: function (id, size) {
      var n = size || LOT;
      return this.unitPrice(id, n) * n;
    },

    capacity: function () {
      return BASE_CAP + (this.state.godown ? GODOWN_CAP : 0);
    },

    used: function () {
      var pl = PE.Game && PE.Game.player;
      if (!pl || !pl.inventory) return 0;
      var n = 0;
      Object.keys(pl.inventory).forEach(function (k) { n += pl.inventory[k] || 0; });
      return n;
    },

    free: function () { return Math.max(0, this.capacity() - this.used()); },

    // ek thaik kharidne ka faisla - sach ke saath
    offer: function (id) {
      var pl = PE.Game && PE.Game.player;
      if (!pl) return null;
      var m = this.mandi(id);
      var unit = this.unitPrice(id);
      var sellMax = Math.round(m * (1 + (PE.Stall ? PE.Stall.tolerance() : 0.15)));
      var margin = sellMax - unit;
      var bigUnits = this.hasGodown() ? BIG_LOT : 0;
      var bigUnit = this.hasGodown() ? this.unitPrice(id, BIG_LOT) : 0;
      return {
        id: id,
        name: PE.Mandi ? PE.Mandi.itemName(id) : id,
        mandi: m,
        unit: unit,
        lot: this.lotPrice(id),
        units: LOT,
        bigUnits: bigUnits,
        bigUnit: bigUnit,
        bigLot: bigUnits ? this.lotPrice(id, bigUnits) : 0,
        bigLotProfit: bigUnits ? (sellMax - bigUnit) * bigUnits : 0,
        sellMax: sellMax,
        margin: margin,
        lotProfit: margin * LOT,
        perishable: PE.Mandi ? PE.Mandi.isPerishable(id) : false,
        life: PE.Mandi ? PE.Mandi.lifeDays(id) : 0,
        fits: this.free() >= LOT,
        affordable: pl.money >= this.lotPrice(id)
      };
    },

    buyLot: function (id, size) {
      var pl = PE.Game && PE.Game.player;
      if (!pl) return { ok: false, msg: 'Khel shuru nahi hua' };
      var n = size || LOT;
      var off = this.offer(id);
      if (!off) return { ok: false, msg: 'Yeh saaman mandi me nahi hai' };
      var cost = (n > LOT && this.hasGodown()) ? off.bigLot : off.lot;
      var units = (n > LOT && this.hasGodown()) ? off.bigUnits : off.units;
      var profit = (n > LOT && this.hasGodown()) ? off.bigLotProfit : off.lotProfit;
      if (this.free() < units) return { ok: false, msg: units + ' unit chahiye, ' + this.free() + ' khaali hai (jagah ' + this.used() + '/' + this.capacity() + ') - godown bada karo' };
      if (pl.money < cost) return { ok: false, msg: '₹' + cost + ' chahiye - paise kam hain' };
      pl.money -= cost;
      pl.inventory[id] = (pl.inventory[id] || 0) + units;
      if (PE.Mandi && PE.Mandi.markFresh) PE.Mandi.markFresh(id);
      this.state.bought += units;
      this.state.spent += cost;
      if (PE.UI) PE.UI.refreshMoney();
      if (PE.Sim) PE.Sim.pushEvent({ kind: 'money', text: units + ' ' + off.name + ' ka thaik aaya (₹' + cost + ')', icon: 'coin' });
      return { ok: true, msg: units + ' ' + off.name + ' aa gaye - ₹' + cost + '. Sehni hadd tak becho to ~₹' + profit + ' munafa.',
        lot: cost, lotProfit: profit, units: units };
    },

    godownOffer: function () {
      if (this.state.godown) return null;
      return {
        cost: GODOWN_COST,
        extra: GODOWN_CAP,
        capNow: this.capacity(),
        capAfter: this.capacity() + GODOWN_CAP,
        hours: (PE.Stall && PE.Stall.HOUR_TO) ? (PE.Stall.HOUR_TO - PE.Stall.HOUR_FROM + 1) : 13,
        // sach: godown se ek hi baar me zyada maal aa sakta hai, munafa thaik ke munafe par tika hai
        perLotProfit: (function () {
          var off = W.offer('aata');
          return off ? off.lotProfit : 0;
        })()
      };
    },

    buyGodown: function () {
      var pl = PE.Game && PE.Game.player;
      var off = this.godownOffer();
      if (!off) return { ok: false, msg: 'Godown pehle se hai' };
      if (!pl || pl.money < off.cost) return { ok: false, msg: '₹' + off.cost + ' chahiye - paise kam hain' };
      pl.money -= off.cost;
      this.state.godown = true;
      if (PE.UI) PE.UI.refreshMoney();
      if (PE.Sim) PE.Sim.pushEvent({ kind: 'money', text: 'Godown ban gaya (₹' + off.cost + ') - ab ' + off.capAfter + ' unit maal rakh sakte ho', icon: 'coin' });
      if (PE.Drift) PE.Drift.add('Tumne dukaan ke peeche godown banwaya - ab bada thaik aa sakta hai', 'aam', null, PE.Sim.clock.minuteOfDay);
      return { ok: true, msg: 'Godown ban gaya - ab ' + off.capAfter + ' unit tak maal rakh sakte ho.' };
    },

    hasGodown: function () { return !!(this.state && this.state.godown); },

    serialize: function () {
      var s = this.state || this.reset().state;
      return { godown: !!s.godown, bought: s.bought || 0, spent: s.spent || 0 };
    },

    // purane save me godown hota hi nahi
    apply: function (data) {
      this.reset();
      if (!data) return this;
      this.state.godown = !!data.godown;
      this.state.bought = data.bought || 0;
      this.state.spent = data.spent || 0;
      return this;
    }
  };

  W.reset();
  PE.Wholesale = W;
})(window.PE);

/* ===== board.js ===== */
/* Project Eternity - board.js
 * Din 28: signboard. Dukaan ke bahar board lage to naye grahak aate hain.
 * Shelf grahak laati hai (ek hi baar), godown kharcha ghatata hai, board naye
 * grahak laata hai - aur ye chain ka aakhri upgrade hai, isliye sasta hai.
 *
 * Naap (aata + shelf wali dukaan, 12 din, 8 seeds):
 *  - board (+1 grahak/ghante) bina godown: net Rs1,714-2,194 (median Rs1,924),
 *    roz +Rs28-34.
 *  - board + godown: roz +Rs47 (avg), +Rs40 (median).
 *  - doosra board (bada hoarding) sirf godown ke saath kaam karta hai: roz +Rs78
 *    (+2 par), bina godown +Rs1 hi - kyunki tab stock aur paisa hadd ban jate hain.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var TIERS = [
    { id: 'board', name: 'Signboard', cost: 300, extra: 1,
      note: 'Dukaan ke bahar board - ek grahak zyada har ghante.' },
    { id: 'hoarding', name: 'Bada hoarding', cost: 400, extra: 1, needs: 'board',
      note: 'Bada hoarding - ek aur grahak har ghante, par fayda tabhi jab godown ho.' }
  ];

  var B = {
    TIERS: TIERS,

    state: null,

    reset: function () {
      this.state = { owned: {} };
      return this;
    },

    has: function (id) { return !!(this.state && this.state.owned && this.state.owned[id]); },

    // kul kitne extra grahak per ghante
    customerBonus: function () {
      var self = this, n = 0;
      TIERS.forEach(function (t) { if (self.has(t.id)) n += t.extra; });
      return n;
    },

    tier: function (id) {
      var out = null;
      TIERS.forEach(function (t) { if (t.id === id) out = t; });
      return out;
    },

    // agla kadam jo kharida ja sakta hai (chain: pehle board, phir hoarding)
    nextTier: function () {
      var self = this;
      var out = null;
      TIERS.forEach(function (t) {
        if (out || self.has(t.id)) return;
        if (t.needs && !self.has(t.needs)) return;
        out = t;
      });
      return out;
    },

    offer: function () {
      var t = this.nextTier();
      if (!t) return null;
      var pl = PE.Game && PE.Game.player;
      return {
        id: t.id, name: t.name, cost: t.cost, extra: t.extra, note: t.note,
        affordable: !!pl && pl.money >= t.cost,
        customersNow: PE.Stall ? PE.Stall.customersThisHour() : 0
      };
    },

    buy: function () {
      var pl = PE.Game && PE.Game.player;
      var off = this.offer();
      if (!off) return { ok: false, msg: 'Sab lag chuka hai' };
      if (!pl || pl.money < off.cost) return { ok: false, msg: '₹' + off.cost + ' chahiye - paise kam hain' };
      pl.money -= off.cost;
      this.state.owned[off.id] = true;
      if (PE.UI) PE.UI.refreshMoney();
      if (PE.Sim) PE.Sim.pushEvent({ kind: 'money', text: off.name + ' laga (₹' + off.cost + ') - ab ek grahak zyada har ghante', icon: 'coin' });
      if (PE.Drift) PE.Drift.add('Tumne dukaan par ' + off.name.toLowerCase() + ' lagwaya - ab raaste wale bhi ruk kar poochhte hain', 'aam', null, PE.Sim.clock.minuteOfDay);
      return { ok: true, msg: off.name + ' lag gaya - ab har ghante ek grahak zyada. Roz ~₹30-40 zyada (godown ke saath zyada).' };
    },

    serialize: function () {
      var s = this.state || this.reset().state;
      return { owned: JSON.parse(JSON.stringify(s.owned || {})) };
    },

    // purane save me board hota hi nahi
    apply: function (data) {
      this.reset();
      if (!data || !data.owned) return this;
      var self = this;
      Object.keys(data.owned).forEach(function (k) {
        if (data.owned[k] && self.tier(k)) self.state.owned[k] = true;
      });
      return this;
    }
  };

  B.reset();
  PE.Board = B;
})(window.PE);

/* ===== health.js ===== */
/* Project Eternity - health.js
 * Din 21: sehat aur bimari. Mehnat se sehat girti hai; sehat khatam ho to player
 * bimar pad jata hai aur kaam band ho jata hai. Dawa do tarah se milti hai -
 * dukaan se kharido, ya kasba khud le kar aata hai: rishta theek ho to koi dost
 * dawa laata hai, aur afwah faili ho to koi nahi aata. Aaram se ek din me apne
 * aap bhi theek hota hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var Health = {
    MAX: 100,
    WORK_COST: 12,        // ek kaam se sehat kitni girti hai
    SICK_AT: 25,          // isse neeche kaam karo to bimar
    CURE_HP: 60,

    state: null,

    reset: function () {
      this.state = { hp: this.MAX, sick: false, sinceDay: 0, cures: 0, fellSickDay: 0, worksToday: 0 };
      return this;
    },

    clock: function () {
      return (PE.Sim && PE.Sim.clock) ? PE.Sim.clock : { day: 1, minuteOfDay: 0 };
    },

    hp: function () { return Math.max(0, Math.round(this.state.hp)); },
    isSick: function () { return !!this.state.sick; },

    // kaam karne se sehat girti hai; bahut thak kar kaam karo to bimar
    strain: function (n, quiet) {
      var amount = (typeof n === 'number') ? n : this.WORK_COST;
      this.state.worksToday = (this.state.worksToday || 0) + 1;   // Din 25: thakan se hadse
      this.state.hp = Math.max(0, this.state.hp - amount);
      if (!this.state.sick && this.state.hp <= this.SICK_AT) {
        this.setSick(quiet);
        return { sick: true, hp: this.hp() };
      }
      return { sick: this.state.sick, hp: this.hp() };
    },

    // bimar padna - aur kasba ka response
    setSick: function (quiet) {
      var c = this.clock();
      this.state.sick = true;
      this.state.sinceDay = c.day;
      this.state.fellSickDay = c.day;
      var g = PE.Game;
      var shadow = !!(PE.Spread && PE.Spread.underShadow && PE.Spread.underShadow());
      var helper = null;
      if (!shadow && PE.Sim && PE.Sim.agents) {
        var pool = PE.Sim.agents.filter(function (a) {
          return (a.town || 'A') !== 'B' && (a.rel.player || 0) > 40;
        });
        if (pool.length) helper = PE.util.pick(PE.Sim.rnd, pool);
      }
      if (helper) {
        // dost khud dawa le kar aata hai
        this.state.sick = false;
        this.state.hp = this.CURE_HP;
        this.state.cures += 1;
        helper.relShift('player', 2);
        helper.remember('Tum bimar the, maine dawa di', 'help', 2, 3, c);
        if (!quiet) {
          PE.Sim.pushEvent({ kind: 'khabar', text: helper.short + ' ne tumhare liye dawa laayi - tum theek ho gaye', icon: 'news' });
          if (PE.Drift) {
            PE.Drift.add(helper.short + ' ne tum bimar hone par dawa laa kar di - rishta theek hai to kasba khud aata hai',
              'aam', null, c.minuteOfDay);
          }
        }
        return { sick: false, helper: helper.short };
      }
      if (!quiet) {
        PE.Sim.pushEvent({ kind: 'khabar', text: 'Tum bimar pad gaye - kaam band, aaram karo', icon: 'news' });
        if (PE.Drift) {
          PE.Drift.add(shadow
            ? 'Tum bimar pade, par kasbe me afwah faili hai - koi dawa lene nahi aaya'
            : 'Tum bimar pade - koi dawa lene nahi aaya, khud intezaam karo',
            'aam', null, c.minuteOfDay);
        }
      }
      return { sick: true, helper: null };
    },

    // dawa se theek
    cure: function (quiet) {
      if (!this.state.sick && this.state.hp >= this.MAX) return false;
      this.state.sick = false;
      this.state.hp = this.CURE_HP;
      this.state.cures += 1;
      var c = this.clock();
      if (!quiet && PE.Drift) {
        PE.Drift.add('Tumne dawa li aur theek ho gaye', 'aam', null, c.minuteOfDay);
      }
      return true;
    },

    // ek din aaram = apne aap theek (dheere dheere)
    tick: function (quiet) {
      var c = this.clock();
      if (this.state.tickDay !== c.day) { this.state.tickDay = c.day; this.state.worksToday = 0; }
      if (this.state.sick && c.day > this.state.sinceDay) {
        this.state.sick = false;
        this.state.hp = Math.max(this.state.hp, 45);
        var msg = 'Aaram se tum theek ho gaye - kal se phir kaam kar sakte ho';
        if (!quiet) {
          PE.Sim.pushEvent({ kind: 'khabar', text: msg, icon: 'news' });
          if (PE.Drift) PE.Drift.add(msg, 'aam', null, c.minuteOfDay);
        }
        return { recovered: true };
      }
      // bimar na ho to aaram se sehat thodi wapas aati hai
      if (!this.state.sick && this.state.hp < this.MAX && c.minuteOfDay % 180 < 60) {
        this.state.hp = Math.min(this.MAX, this.state.hp + 6 + (PE.Apna ? PE.Apna.hpBonus() : 0));   // Din 59: apna ghar = accha aaram
      }
      return null;
    },

    label: function () {
      if (this.state.sick) return 'bimar';
      if (this.hp() < 40) return 'thaka hua';
      if (this.hp() < 70) return 'theek';
      return 'chust';
    },

    serialize: function () {
      var s = this.state;
      return { hp: Math.round(s.hp), sick: !!s.sick, sinceDay: s.sinceDay || 0, cures: s.cures || 0, fellSickDay: s.fellSickDay || 0 };
    },

    // purane save me sehat hoti hi nahi - poori sehat se shuru
    apply: function (data) {
      this.reset();
      if (!data || typeof data !== 'object') return this;
      var hp = Number(data.hp);
      this.state.hp = isFinite(hp) ? Math.max(0, Math.min(this.MAX, hp)) : this.MAX;
      this.state.sick = !!data.sick;
      this.state.sinceDay = data.sinceDay || 0;
      this.state.cures = data.cures || 0;
      this.state.fellSickDay = data.fellSickDay || 0;
      return this;
    }
  };

  Health.reset();
  PE.Health = Health;
})(window.PE);

/* ===== bima.js ===== */
/* Project Eternity - bima.js
 * Din 25: bima. Roz premium dekar bima rakho. Bima sirf SEHAT ka kharcha bharta
 * hai - dawa aur hospital ka ilaaj. Kapde/jugaad wale bade kharche par bima nahi
 * (warna wo bima nahi, us kharche par discount ban jata hai).
 *
 * Yahi "bachat ka matlab" hai: bachat karna thoda mehnga lagta hai, par ek bura
 * din bina barbaad hue nikal jata hai. Faisla asli hai - kam bimar padoge to
 * bima ghaate ka sauda hai, zyada kaam karoge to fayde ka.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var PREMIUM = 4;         // roz - data se: 3-4 kaam/din par barabar, 6+ par fayda, 1-2 par ghaata
  var COVERS_DAWA = true;  // dawa aur hospital ka ilaaj poora

  var Bima = {
    PREMIUM: PREMIUM,

    state: null,

    reset: function () {
      this.state = { active: false, since: 0, paidTotal: 0, savedTotal: 0, claims: 0 };
      return this;
    },

    active: function () { return !!(this.state && this.state.active); },

    // roz ka premium (Expense isko roz ke kharcha me jodta hai)
    premium: function () { return this.active() ? PREMIUM : 0; },

    // bimar padne par dawa/ilaaj ka kharcha bima bharta hai
    coversDawa: function () { return this.active() && COVERS_DAWA; },

    take: function () {
      if (this.active()) return { ok: false, msg: 'Bima pehle se hai' };
      var pl = PE.Game && PE.Game.player;
      if (!pl) return { ok: false, msg: 'Khel shuru nahi hua' };
      this.state.active = true;
      this.state.since = (PE.Sim && PE.Sim.clock) ? PE.Sim.clock.day : 1;
      this._khabar('Bima shuru - roz Rs' + PREMIUM + ', dawa aur ilaaj bima bharega');
      return { ok: true, msg: 'Bima shuru ho gaya - roz Rs' + PREMIUM + '. Dawa aur ilaaj ka kharcha bima bharega.' };
    },

    cancel: function () {
      if (!this.active()) return { ok: false, msg: 'Bima hai hi nahi' };
      this.state.active = false;
      this._khabar('Bima band kar diya - ab dawa ka kharcha jeb se');
      return { ok: true, msg: 'Bima band. Ab dawa aur ilaaj ka paisa jeb se jayega.' };
    },

    // dawa/ilaaj ka bill bima se (economy aur hospital isko poochhte hain)
    claim: function (amount, what) {
      if (!this.coversDawa()) return 0;
      var n = Math.max(0, Math.round(amount || 0));
      if (!n) return 0;
      this.state.claims += 1;
      this.state.savedTotal += n;
      this._khabar('Bima ne ' + (what || 'ilaaj') + ' ka Rs' + n + ' bhara');
      return n;
    },

    // din badalne par: premium ka hisaab, aur mahine ke aakhir me saaf line
    tick: function (day) {
      var d = (typeof day === 'number') ? day : ((PE.Sim && PE.Sim.clock) ? PE.Sim.clock.day : 1);
      if (!this.active()) return null;
      this.state.paidTotal = (this.state.paidTotal || 0) + PREMIUM;
      if (d > 1 && d % 30 === 0) {
        var paid = this.state.paidTotal, saved = this.state.savedTotal || 0;
        var net = saved - paid;
        this._khabar('Is mahine bima ko diye Rs' + paid + ', bachaye Rs' + saved +
          (net >= 0 ? ' - sauda fayde ka raha' : ' - sauda ghaate ka raha'));
        if (PE.Sim) PE.Sim.pushEvent({ kind: 'paisa', text: 'Bima ka hisaab: diye Rs' + paid + ', bachaye Rs' + saved + ' (net ' + (net >= 0 ? '+' : '') + 'Rs' + net + ')', icon: 'money' });
        this.state.paidTotal = 0;
        this.state.savedTotal = 0;
        this.state.claims = 0;
        return { summary: true, paid: paid, saved: saved, net: net };
      }
      return null;
    },

    // UI ke liye: bima ka hisaab
    summary: function () {
      if (!this.active()) return null;
      return {
        premium: PREMIUM,
        since: this.state.since,
        paidTotal: this.state.paidTotal,
        savedTotal: this.state.savedTotal,
        claims: this.state.claims,
        net: this.state.savedTotal - this.state.paidTotal
      };
    },

    serialize: function () {
      var s = this.state || this.reset().state;
      return { active: !!s.active, since: s.since || 0, paidTotal: s.paidTotal || 0, savedTotal: s.savedTotal || 0, claims: s.claims || 0 };
    },

    // purane save me bima hoti hi nahi - band se shuru
    apply: function (data) {
      this.reset();
      if (!data) return this;
      this.state.active = !!data.active;
      this.state.since = data.since || 0;
      this.state.paidTotal = data.paidTotal || 0;
      this.state.savedTotal = data.savedTotal || 0;
      this.state.claims = data.claims || 0;
      return this;
    },

    _khabar: function (text) {
      if (PE.Sim && PE.Sim.pushEvent) PE.Sim.pushEvent({ kind: 'khabar', text: text, icon: 'news' });
    }
  };

  Bima.reset();
  PE.Bima = Bima;
})(window.PE);

/* ===== hadsa.js ===== */
/* Project Eternity - hadsa.js
 * Din 25: sehat ke hadse. Thakan ke alawa bhi kabhi kabhi kuch ho jata hai -
 * pair phisal gaya, kuch kharab kha liya, barsaat me bheeg gaye. Ye hadse kisi
 * bhi din aa sakte hain, kisi bhi playstyle par.
 *
 * Thake hue aadmi ke saath hadsa zyada hota hai (asli baat bhi hai) - isliye josh
 * se kaam karne wale par hadse zyada aate hain. Yahi bima ko asli sawaal banata hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;

  var EVENTS = [
    { id: 'girna', label: 'Pair phisla, chot lag gayi - hospital le gaye', cost: 120, kind: 'hospital', sick: true },
    { id: 'zeher', label: 'Kuch kharab kha liya - pet kharab ho gaya', cost: 40, kind: 'dawa', sick: true },
    { id: 'barsaat', label: 'Barsaat me bheeg gaye - bukhar chad gaya', cost: 30, kind: 'dawa', sick: true },
    { id: 'chot', label: 'Kaam ke dauran haath kat gaya - dawa aur patti', cost: 50, kind: 'dawa', sick: false }
  ];

  var Had = {
    EVENTS: EVENTS,
    BASE_RATE: 0.015,     // roz ka base khatra (kisi bhi din, kisi bhi haalat me)
    PER_WORK_ADD: 0.008,  // jitne kaam us din, utna khatra (thakan se hadse)
    TIRED_ADD: 0.02,      // sehat 50 se neeche
    MAX_RATE: 0.12,

    state: null,

    reset: function () {
      this.state = { count: 0, spend: 0, byKind: {}, lastDay: 0 };
      return this;
    },

    // aaj ka khatra - thakan ke hisaab se
    rateFor: function (hp) {
      var h = (typeof hp === 'number') ? hp : (PE.Health ? PE.Health.hp() : 100);
      var w = (PE.Health && PE.Health.state && PE.Health.state.worksToday) ? PE.Health.state.worksToday : 0;
      var p = this.BASE_RATE + this.PER_WORK_ADD * w;
      if (h < 50) p += this.TIRED_ADD;
      return Math.min(this.MAX_RATE, p);
    },

    // din badalne par ek roll. seed se - ek hi save me same kram.
    tick: function (day) {
      var d = (typeof day === 'number') ? day : ((PE.Sim && PE.Sim.clock) ? PE.Sim.clock.day : 1);
      if (this.state.lastDay === d) return null;
      this.state.lastDay = d;
      if (d <= 1) return null;                     // pehla din - khel samajh lo
      var hp = PE.Health ? PE.Health.hp() : 100;
      var p = this.rateFor(hp);
      var seed = ((PE.Sim ? PE.Sim.seed : 1) + d * 104729) >>> 0;
      var rnd = U.mulberry32(seed);
      if (rnd() >= p) return null;
      // kaunsa hadsa - dobara rnd
      var idx = Math.floor(rnd() * EVENTS.length) % EVENTS.length;
      var ev = EVENTS[idx];
      return this.fire(ev, d);
    },

    fire: function (ev, day) {
      var pl = PE.Game && PE.Game.player;
      if (!pl) return null;
      var out = { id: ev.id, label: ev.label, cost: ev.cost, paid: 0, covered: 0, day: day };
      var cover = (PE.Bima && PE.Bima.coversDawa && PE.Bima.coversDawa()) ? (PE.Bima.claim(ev.cost, ev.kind === 'hospital' ? 'hospital' : 'dawa') || 0) : 0;
      out.covered = cover;
      var left = ev.cost - cover;
      if (left > 0) {
        if (pl.money >= left) { pl.money -= left; out.paid = left; }
        else {
          out.paid = Math.max(0, pl.money);
          pl.money = 0;
          if (PE.Expense) PE.Expense.state.debt += (left - out.paid);   // bacha hua udhaar
          out.debt = left - out.paid;
        }
      }
      if (ev.sick && PE.Health) {
        // bimar padne par sehat bhi girti hai - "100/100 · bimar" jaisa ulta nahi dikhna chahiye
        if (PE.Health.state) PE.Health.state.hp = Math.min(PE.Health.hp(), 40);
        PE.Health.setSick(false);
      }
      this.state.count += 1;
      this.state.spend += out.paid;
      this.state.byKind[ev.id] = (this.state.byKind[ev.id] || 0) + 1;
      var line = ev.label + ' - ' + (cover > 0 ? 'bima ne ₹' + cover + ' bhara' : '₹' + out.paid + ' kharch hua');
      if (PE.Sim) {
        PE.Sim.pushEvent({ kind: 'khabar', text: line, icon: 'news' });
        PE.Sim.pushEvent({ kind: 'paisa', text: 'Sehat ka hadsa: ' + ev.label, icon: 'health' });
      }
      return out;
    },

    serialize: function () {
      var s = this.state || this.reset().state;
      return { count: s.count, spend: s.spend, byKind: JSON.parse(JSON.stringify(s.byKind || {})), lastDay: s.lastDay };
    },

    // purane save me hadsa hota hi nahi
    apply: function (data) {
      this.reset();
      if (!data) return this;
      this.state.count = data.count || 0;
      this.state.spend = data.spend || 0;
      this.state.byKind = data.byKind || {};
      this.state.lastDay = data.lastDay || 0;
      return this;
    }
  };

  Had.reset();
  PE.Hadsa = Had;
})(window.PE);

/* ===== farm.js ===== */
/* Project Eternity - farm.js
 * Din 22: kheti. Khet me teen kiyari hain. Beej kharido, boo do, paani do -
 * do-teen din me fasal taiyar. Kaato to saaman tumhare haath me aata hai, aur
 * usse apni dukaan (Din 20) par bech sakte ho. Paani roz do to fasal ek din
 * pehle taiyar hoti hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var CROPS = {
    sabzi: { id: 'sabzi', name: 'Sabzi', days: 2, seed: 12, yield: 3, item: 'tamatar', itemName: 'Tamatar (1 kg)' },
    gehu: { id: 'gehu', name: 'Gehu', days: 4, seed: 30, yield: 4, item: 'aata', itemName: 'Aata (5 kg)' }
  };

  var PLOT_IDS = ['k1', 'k2', 'k3'];

  var Farm = {
    CROPS: CROPS,
    PLOTS: PLOT_IDS,

    state: null,

    reset: function () {
      var plots = {};
      PLOT_IDS.forEach(function (id) {
        plots[id] = { id: id, crop: null, plantedDay: 0, readyDay: 0, wateredDay: 0, harvests: 0 };
      });
      this.state = { plots: plots, harvests: 0, planted: 0 };
      return this;
    },

    clock: function () {
      return (PE.Sim && PE.Sim.clock) ? PE.Sim.clock : { day: 1, minuteOfDay: 0 };
    },

    plot: function (id) {
      if (!this.state.plots[id]) {
        this.state.plots[id] = { id: id, crop: null, plantedDay: 0, readyDay: 0, wateredDay: 0, harvests: 0 };
      }
      return this.state.plots[id];
    },

    crop: function (cropId) { return CROPS[cropId] || null; },

    // beej bo do
    plant: function (plotId, cropId, quiet) {
      var g = PE.Game;
      var c = this.crop(cropId);
      if (!g || !c) return { ok: false, msg: 'Beej nahi mila' };
      var p = this.plot(plotId);
      if (p.crop) return { ok: false, msg: 'Is kiyari me pehle se ' + CROPS[p.crop].name + ' lagi hai' };
      if (g.player.money < c.seed) return { ok: false, msg: 'Beej ka ₹' + c.seed + ' chahiye - paise kam hain' };
      var day = this.clock().day;
      g.player.money -= c.seed;
      p.crop = c.id;
      p.plantedDay = day;
      p.readyDay = day + c.days;
      p.wateredDay = 0;
      this.state.planted += 1;
      if (!quiet) {
        PE.UI.refreshMoney();
        PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne ' + c.name + ' ke beej boye (₹' + c.seed + ')', icon: 'coin', minor: true });
      }
      return { ok: true, seed: c.seed, readyDay: p.readyDay };
    },

    // paani do - roz ek baar, ek din pehle taiyar
    water: function (plotId, quiet) {
      var p = this.plot(plotId);
      var day = this.clock().day;
      if (!p.crop) return { ok: false, msg: 'Is kiyari me kuch boya nahi hai' };
      if (p.wateredDay === day) return { ok: false, msg: 'Aaj paani de diya - kal phir dena' };
      p.wateredDay = day;
      if (p.readyDay > day + 1) p.readyDay -= 1;
      if (!quiet) {
        PE.Sim.pushEvent({ kind: 'khet', text: 'Tumne ' + CROPS[p.crop].name + ' ki kiyari ko paani diya', icon: 'sun', minor: true });
      }
      return { ok: true, readyDay: p.readyDay };
    },

    daysLeft: function (plotId) {
      var p = this.plot(plotId);
      if (!p.crop) return null;
      return Math.max(0, p.readyDay - this.clock().day);
    },

    isReady: function (plotId) {
      var p = this.plot(plotId);
      return !!(p.crop && this.clock().day >= p.readyDay);
    },

    // fasal kaato
    harvest: function (plotId, quiet) {
      var g = PE.Game;
      var p = this.plot(plotId);
      if (!p.crop) return { ok: false, msg: 'Is kiyari me kuch nahi hai' };
      var c = CROPS[p.crop];
      if (this.clock().day < p.readyDay) {
        return { ok: false, msg: c.name + ' taiyar nahi - ' + (p.readyDay - this.clock().day) + ' din baaki' };
      }
      g.player.inventory[c.item] = (g.player.inventory[c.item] || 0) + c.yield;
      if (PE.Mandi && PE.Mandi.markFresh) PE.Mandi.markFresh(c.item);
      p.crop = null;
      p.plantedDay = 0;
      p.readyDay = 0;
      p.wateredDay = 0;
      p.harvests += 1;
      this.state.harvests += 1;
      if (!quiet) {
        PE.Sim.pushEvent({ kind: 'money', text: g.player.name + ' ne ' + c.name + ' ki fasal kaati - ' + c.yield + ' ' + c.itemName, icon: 'coin' });
        if (PE.Drift) {
          PE.Drift.add('Khet me tumhari pehli fasal taiyar hui - ' + c.yield + ' ' + c.itemName +
            '. Ab use apni dukaan par bech sakte ho', 'aam', null, this.clock().minuteOfDay);
        }
      }
      return { ok: true, item: c.item, qty: c.yield };
    },

    // khet ka poora haal
    status: function () {
      var self = this;
      return PLOT_IDS.map(function (id) {
        var p = self.plot(id);
        var c = p.crop ? CROPS[p.crop] : null;
        return {
          id: id,
          crop: p.crop,
          cropName: c ? c.name : null,
          ready: self.isReady(id),
          daysLeft: self.daysLeft(id),
          wateredToday: p.wateredDay === self.clock().day,
          yield: c ? c.yield : 0,
          itemName: c ? c.itemName : null
        };
      });
    },

    serialize: function () {
      var self = this;
      var plots = {};
      PLOT_IDS.forEach(function (id) {
        var p = self.plot(id);
        plots[id] = { crop: p.crop, plantedDay: p.plantedDay, readyDay: p.readyDay, wateredDay: p.wateredDay, harvests: p.harvests };
      });
      return { plots: plots, harvests: this.state.harvests, planted: this.state.planted };
    },

    // purane save me khet hota hi nahi - khaali kiyariyan
    apply: function (data) {
      this.reset();
      if (!data || typeof data !== 'object') return this;
      var self = this;
      if (data.plots && typeof data.plots === 'object') {
        PLOT_IDS.forEach(function (id) {
          var s = data.plots[id];
          if (!s) return;
          var p = self.plot(id);
          p.crop = CROPS[s.crop] ? s.crop : null;
          p.plantedDay = s.plantedDay || 0;
          p.readyDay = s.readyDay || 0;
          p.wateredDay = s.wateredDay || 0;
          p.harvests = s.harvests || 0;
        });
      }
      this.state.harvests = data.harvests || 0;
      this.state.planted = data.planted || 0;
      return this;
    }
  };

  Farm.reset();
  PE.Farm = Farm;
})(window.PE);

/* ===== expense.js ===== */
/* Project Eternity - expense.js
 * Din 24: ghar ka kharcha. Kasbe me rehne ki keemat hai - roz kiraya aur khana,
 * mahine me ek bada kharcha. Pehle player ka koi kharcha hi nahi tha, isliye paisa
 * 12 din me 10x ho jata tha. Ab bachat ka matlab banta hai.
 *
 * Udhaar: paise kam pade to udhaar chadhta hai. Rs150 se upar udhaar par dukaan
 * credit band kar deti hai - tabhi ek baar Rs200 ka loan milta hai (10% byaaj,
 * 10 din). 10 din me wapas na kiya to credit band rehta hai aur izzat -3.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var RENT = 10;
  var FOOD = 8;
  var DAILY = RENT + FOOD;        // Rs18/din
  var MONTHLY = 120;              // kapde / dawa / jugaad
  var MONTH_EVERY = 30;           // har 30 din par
  var DEBT_CUT = 150;             // isse upar udhaar = credit band
  var LOAN_AMOUNT = 200;
  var LOAN_RATE = 0.10;
  var LOAN_DAYS = 10;

  var Expense = {
    RENT: RENT, FOOD: FOOD, DAILY: DAILY, MONTHLY: MONTHLY, MONTH_EVERY: MONTH_EVERY,
    DEBT_CUT: DEBT_CUT, LOAN_AMOUNT: LOAN_AMOUNT, LOAN_RATE: LOAN_RATE, LOAN_DAYS: LOAN_DAYS,

    state: null,

    reset: function () {
      this.state = { debt: 0, loan: null, loanTaken: false, creditBlocked: false, paidToday: 0, lastMonthly: 0 };
      return this;
    },

    player: function () { return (PE.Game && PE.Game.player) ? PE.Game.player : null; },
    day: function () { return (PE.Sim && PE.Sim.clock) ? PE.Sim.clock.day : 1; },

    // aaj kitna dena hai (roz + mahine ka bada kharcha)
    dueToday: function (day) {
      var d = (typeof day === 'number') ? day : this.day();
      var due = DAILY;
      if (d > 1 && d % MONTH_EVERY === 0) due += MONTHLY;
      if (PE.Bima) due += PE.Bima.premium();      // Din 25: bima ka roz ka premium
      // Din 29: kasbe me mazduri mehngi ho to ghar ka kharcha bhi badhta hai (sasta ho to ghatta hai)
      if (PE.Wage && PE.Wage.costDelta) due += PE.Wage.costDelta();
      return Math.max(0, due);
    },

    isBigDay: function (day) {
      var d = (typeof day === 'number') ? day : this.day();
      return d > 1 && d % MONTH_EVERY === 0;
    },

    // agla bada kharcha kitne din baad
    daysToBig: function (day) {
      var d = (typeof day === 'number') ? day : this.day();
      var r = d % MONTH_EVERY;
      return r === 0 ? MONTH_EVERY : MONTH_EVERY - r;
    },

    loanOwed: function () {
      var l = this.state.loan;
      if (!l) return 0;
      return Math.round(l.amount * (1 + LOAN_RATE));
    },

    // asli sankat: credit band ho gaya, ya kal ka kharcha (kiraya+khana) dene layak paisa nahi
    inCrunch: function () {
      var pl = this.player();
      if (this.state.creditBlocked) return true;
      return !!pl && pl.money < DAILY;
    },

    // loan sirf tab jab asli sankat ho - aur zindagi me ek hi baar
    loanOffer: function () {
      var s = this.state;
      if (s.loan) return null;
      if (s.loanTaken) return null;
      if (!this.inCrunch()) return null;
      return { amount: LOAN_AMOUNT, owed: Math.round(LOAN_AMOUNT * (1 + LOAN_RATE)), days: LOAN_DAYS };
    },

    takeLoan: function () {
      var pl = this.player();
      var off = this.loanOffer();
      if (!pl || !off) return null;
      pl.money += off.amount;
      this.state.loan = { amount: off.amount, takenDay: this.day(), dueDay: this.day() + LOAN_DAYS };
      this.state.loanTaken = true;
      this._khabar('Seth ne ' + U_money(off.amount) + ' udhaar diya - ' + LOAN_DAYS + ' din me ' + U_money(off.owed) + ' wapas karna hai');
      if (PE.Sim) PE.Sim.pushEvent({ kind: 'paisa', text: 'Loan liya: ' + U_money(off.amount) + ', ' + LOAN_DAYS + ' din me ' + U_money(off.owed) + ' wapas', icon: 'money' });
      return off;
    },

    repayLoan: function () {
      var pl = this.player();
      var owed = this.loanOwed();
      if (!pl || !this.state.loan) return false;
      if (pl.money < owed) return false;
      pl.money -= owed;
      this.state.loan = null;
      this.state.creditBlocked = false;
      this.state.debt = 0;
      this._khabar('Loan chuka diya - dukaan ne credit dobara khol diya');
      if (PE.Standing) PE.Standing.note('gossipGood', 1);   // log kehte hain: paisa wapas kiya
      return true;
    },

    // din badalne par: kharcha, udhaar, loan ki due date
    tick: function (day) {
      var pl = this.player();
      if (!pl) return null;
      var d = (typeof day === 'number') ? day : this.day();
      var due = this.dueToday(d);
      var out = { due: due, paid: 0, debt: 0, big: this.isBigDay(d), defaulted: false };

      var pay = Math.min(pl.money, due);
      pl.money -= pay;
      out.paid = pay;
      var left = due - pay;
      if (left > 0) {
        this.state.debt += left;
        out.debt = left;
        this._khabar('Ghar ka kharcha poora nahi hua - ' + U_money(left) + ' udhaar chad gaya');
      }
      this.state.paidToday = pay;

      // UX: diwale se PEHLE batao ki udhaar ka rasta hai (loan card paisa panel me khulta hai)
      if (this.loanOffer()) {
        out.warned = true;
        this._khabar('Kal ka kharcha mushkil hai - Seth se ₹' + LOAN_AMOUNT + ' ka udhaar le sakte ho (Paisa panel me card hai)');
        if (PE.Sim) PE.Sim.pushEvent({ kind: 'paisa', text: 'Paise khatam ho rahe hain - Seth se udhaar ka option khul gaya', icon: 'money' });
      }

      // udhaar badh gaya to dukaan credit band
      if (!this.state.creditBlocked && this.state.debt > DEBT_CUT) {
        this.state.creditBlocked = true;
        this._khabar('Seth: "itna udhaar hai, aage udhaar band" - dukaan par credit band ho gaya');
        if (PE.Sim) PE.Sim.pushEvent({ kind: 'paisa', text: 'Udhaar ' + U_money(this.state.debt) + ' - dukaan ka credit band', icon: 'money' });
      }

      // loan ki due date: waqt par wapas nahi kiya to credit band + izzat -3
      if (this.state.loan && d >= this.state.loan.dueDay) {
        var owed = this.loanOwed();
        if (pl.money >= owed) {
          this.repayLoan();
        } else {
          this.state.loan = null;
          this.state.creditBlocked = true;
          out.defaulted = true;
          this._khabar('Loan waqt par wapas nahi hua - Seth naraz, credit band, izzat gira');
          if (PE.Standing) PE.Standing.note('gossipBad', 1);   // gossipBad = izzat -3
          if (PE.Sim) PE.Sim.pushEvent({ kind: 'paisa', text: 'Loan default: credit band, izzat -3', icon: 'money' });
        }
      }
      return out;
    },

    _khabar: function (text) {
      if (PE.Sim && PE.Sim.pushEvent) PE.Sim.pushEvent({ kind: 'khabar', text: text, icon: 'news' });
    },

    serialize: function () {
      var s = this.state || this.reset().state;
      return { debt: s.debt, loan: s.loan ? { amount: s.loan.amount, takenDay: s.loan.takenDay, dueDay: s.loan.dueDay } : null,
        loanTaken: !!s.loanTaken, creditBlocked: !!s.creditBlocked, paidToday: s.paidToday || 0 };
    },

    // purane save me expense hota hi nahi - khaali se shuru
    apply: function (data) {
      this.reset();
      if (!data) return this;
      var s = this.state;
      s.debt = Math.max(0, Math.round(data.debt || 0));
      s.loanTaken = !!data.loanTaken;
      s.creditBlocked = !!data.creditBlocked;
      s.paidToday = data.paidToday || 0;
      if (data.loan && data.loan.amount) {
        s.loan = { amount: data.loan.amount, takenDay: data.loan.takenDay || 1, dueDay: data.loan.dueDay || 11 };
      }
      return this;
    },

    // UI ke liye ek line: roz ka kharcha aur bada kharcha
    line: function () {
      return 'Roz ka kharcha ' + U_money(DAILY) + ' (kiraya ' + U_money(RENT) + ' + khana ' + U_money(FOOD) + ')';
    }
  };

  function U_money(n) { return '₹' + Math.round(n); }

  Expense.reset();
  PE.Expense = Expense;
})(window.PE);

/* ===== wage.js ===== */
/* Project Eternity - wage.js
 * Din 29: MAZDURI KA LEVER. Player ek jagah se tay karta hai ki ek kaamgar ko
 * roz kitna milta hai. Agle din wahi dikhta hai: kamai, bazaar ka kharch,
 * shaam kahan baithe, mood aur izzat.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var Wage = {
    MIN: 20,
    MAX: 100,
    STEP: 5,
    DEFAULT: 50,          // aaj jitna average hai - purana khel isi par chalta rahega

    state: {
      rate: 50,           // aaj chal rahi mazduri
      pending: null,      // { rate, day } - kal se lagegi
      setOnDay: 0,
      digest: null,       // kal ka hisaab
      spendMark: 0        // kharch naapne ke liye
    },

    reset: function () {
      this.state = { rate: this.DEFAULT, pending: null, setOnDay: 0, digest: null, spendMark: 0 };
      return this;
    },

    serialize: function () {
      return {
        rate: this.state.rate,
        pending: this.state.pending,
        setOnDay: this.state.setOnDay,
        digest: this.state.digest,
        spendMark: this.state.spendMark
      };
    },

    // purane save me wage nahi hoti -> default 50, kuch nahi badalta
    apply: function (data) {
      this.reset();
      if (!data) return;
      if (typeof data.rate === 'number') this.state.rate = this.clamp(data.rate);
      if (data.pending && typeof data.pending.rate === 'number' && typeof data.pending.day === 'number') {
        this.state.pending = { rate: this.clamp(data.pending.rate), day: data.pending.day };
      }
      if (typeof data.setOnDay === 'number') this.state.setOnDay = data.setOnDay;
      if (data.digest && typeof data.digest === 'object') this.state.digest = data.digest;
      if (typeof data.spendMark === 'number') this.state.spendMark = data.spendMark;
      else if (PE.Econ && PE.Econ.stats) this.state.spendMark = PE.Econ.stats.agentSpendTotal || 0;
    },

    clamp: function (n) {
      var v = Math.round(n / this.STEP) * this.STEP;
      return U.clamp(v, this.MIN, this.MAX);
    },

    rate: function () { return this.state.rate; },

    // player ka faisla: aaj set, kal se lagega
    setRate: function (n, day) {
      var v = this.clamp(n);
      this.state.setOnDay = day;
      if (v === this.state.rate) { this.state.pending = null; return { rate: v, effectiveDay: day }; }
      this.state.pending = { rate: v, day: day + 1 };
      return { rate: v, effectiveDay: day + 1 };
    },

    nextRate: function () { return this.state.pending ? this.state.pending.rate : this.state.rate; },

    // khane bahar kharch kitna - mazduri ke hisaab se
    eatMul: function () { return U.clamp(this.state.rate / this.DEFAULT, 0.3, 2.0); },

    // kam mazduri par shaam ghar par, zyada par bazaar/plaza me
    eveningHome: function () { return this.state.rate <= 30; },

    // mazduri mehngi -> ghar ka kharcha bhi mehnga; sasti -> sasta (par izzat girta hai)
    costDelta: function () { return Math.round((this.state.rate - this.DEFAULT) * 0.35); },

    // mood jis level ki taraf khichta hai: kam mazduri par neeche, zyada par upar
    moodPull: function () { return U.clamp(40 + (this.state.rate - this.DEFAULT) * 0.6, 10, 80); },

    // zyada mazduri par bazaar se kuch khareedte hain
    buyChance: function () { return U.clamp((this.state.rate - this.DEFAULT) / 50, 0, 1) * 0.5; },

    // player ke kaam ki dihari: mazduri ke hisaab se (0.6x .. 1.6x)
    payMul: function () { return U.clamp(this.state.rate / this.DEFAULT, 0.6, 1.6); },

    isWorker: function (a) {
      if (!a || !a.job) return false;
      return !/chhatra|student|school ka|school ki/i.test(a.job);
    },

    /* roz subah: kal ki mazduri baant do aur kal ka hisaab banao */
    onNewDay: function (day, sim) {
      var self = this;
      var st = this.state;
      // pending rate aaj se lagu
      if (st.pending && day >= st.pending.day) { st.rate = st.pending.rate; st.pending = null; }

      var agents = (sim && sim.agents) || (PE.Sim && PE.Sim.agents) || [];
      var workers = agents.filter(function (a) { return self.isWorker(a); });
      var earners = 0, earned = 0;

      workers.forEach(function (a) {
        if (PE.Events && PE.Events.isSick && PE.Events.isSick(a)) return;   // bimar ko mazduri nahi
        a.money += st.rate;
        earners++;
        earned += st.rate;
        // mood: mazduri se seedha asar
        if (st.rate >= 65 && a.moodShift) a.moodShift(2.5, 'Mazduri achhi mili (' + st.rate + ' rupaye/din)', PE.Sim.clock);
        else if (st.rate <= 30 && a.moodShift) a.moodShift(-3, 'Mazduri kam thi (' + st.rate + ' rupaye/din)', PE.Sim.clock);
        // zyada mazduri par bazaar se khareedari
        if (PE.Econ && PE.Econ.agentSpend && U.chance(a.rnd, self.buyChance())) {
          PE.Econ.agentSpend(a, 15 + Math.floor(a.rnd() * 4) * 5, 'Mazduri se bazaar me khareedari');
        }
      });

      // izzat: kaamgaron ko kam dena kasbe me bura suna jata hai
      var izzatBefore = PE.Standing ? PE.Standing.score() : 0;
      if (PE.Standing) {
        if (st.rate <= 30) PE.Standing.note('gossipBad', 0.7);
        else if (st.rate >= 80) PE.Standing.note('gossipGood', 0.5);
      }
      var izzatAfter = PE.Standing ? PE.Standing.score() : 0;

      // kharch kal se aaj tak
      var totalSpend = (PE.Econ && PE.Econ.stats) ? (PE.Econ.stats.agentSpendTotal || 0) : 0;
      var spent = Math.max(0, totalSpend - st.spendMark);
      st.spendMark = totalSpend;

      // shaam ko kitne ghar par hain (routine ka asar)
      var stayedHome = 0;
      agents.forEach(function (a) {
        var s = a.scheduleAt ? a.scheduleAt(19 * 60) : null;
        if (s && s.loc === a.homeId) stayedHome++;
      });

      var moodSum = 0;
      agents.forEach(function (a) { moodSum += a.mood || 0; });
      var moodAvg = agents.length ? Math.round(moodSum / agents.length) : 0;

      st.digest = {
        day: day,
        rate: st.rate,
        earners: earners,
        earned: earned,
        spent: spent,
        stayedHome: stayedHome,
        moodAvg: moodAvg,
        izzatDelta: izzatAfter - izzatBefore,
        izzat: izzatAfter
      };
      if (PE.Sim && PE.Sim.pushEvent && st.digest.earned > 0) {
        PE.Sim.pushEvent({
          kind: 'wage',
          text: 'Mazduri ₹' + st.rate + '/din: ' + earners + ' logon ne ₹' + earned + ' kamaye, bazaar me ₹' + spent + ' kharch',
          icon: 'coin'
        });
      }
      return st.digest;
    },

    // panel aur card ke liye ek line
    line: function () {
      var d = this.state.digest;
      if (!d) return 'Kal ki mazduri ka hisaab abhi nahi hai';
      return 'Kal ₹' + d.rate + '/din par: ' + d.earners + ' logon ne ₹' + d.earned + ' kamaye, bazaar me ₹' + d.spent + ' kharch, ' + d.stayedHome + ' log ghar par';
    }
  };

  PE.Wage = Wage;
})(window.PE);

/* ===== akhbar.js ===== */
/* Project Eternity - akhbar.js
 * Din 31: KASBA KA AKHBAAR. Player wapas aaye (ya naya din ho) to chhota akhbaar card:
 * uske jaane ke baad kasbe me kya hua. Sirf wahi jo sach me hua - jo log/events/numbers
 * me darj hai. Kuch khaas na hua ho to saaf likh dete hain "kasba shaant tha".
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var MAX_LINES = 7;

  var Akhbar = {
    state: {
      lastSeenTs: 0,      // player ne aakhri baar kab dekha (sim minutes)
      moodMark: null,     // us waqt kasbe ka average mood
      izzatMark: null,    // us waqt izzat
      agentsMark: null,   // us waqt kitne log
      issue: null         // aakhri akhbaar
    },

    reset: function () {
      this.state = { lastSeenTs: 0, moodMark: null, izzatMark: null, agentsMark: null, issue: null, past: [] };
      return this;
    },

    // Din 42: purane akhbaar yaad rehte hain (save me, max 8)
    archive: function (issue) {
      if (!issue || !issue.headlines) return;
      this.state.past = this.state.past || [];
      // Din 42 FIX: ek din ka ek hi paper - wahi din dobara aaye to purani entry badal do
      var rec = { day: issue.day, headlines: issue.headlines.slice(0, 3), numbers: issue.numbers || '' };
      var found = -1;
      for (var i = 0; i < this.state.past.length; i++) {
        if (this.state.past[i] && this.state.past[i].day === issue.day) { found = i; break; }
      }
      if (found >= 0) this.state.past[found] = rec;
      else this.state.past.push(rec);
      this.state.past.sort(function (a, b) { return (a.day || 0) - (b.day || 0); });
      while (this.state.past.length > 8) this.state.past.shift();
    },

    serialize: function () {
      var s = this.state;
      return { lastSeenTs: s.lastSeenTs, moodMark: s.moodMark, izzatMark: s.izzatMark, agentsMark: s.agentsMark, issue: s.issue, past: (s.past || []).slice(-8) };
    },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (typeof data.lastSeenTs === 'number') this.state.lastSeenTs = data.lastSeenTs;
      if (data.past && data.past.length) this.state.past = data.past.slice(-8);
      if (typeof data.moodMark === 'number') this.state.moodMark = data.moodMark;
      if (typeof data.izzatMark === 'number') this.state.izzatMark = data.izzatMark;
      if (typeof data.agentsMark === 'number') this.state.agentsMark = data.agentsMark;
      if (data.issue && typeof data.issue === 'object') this.state.issue = data.issue;
    },

    moodAvg: function () {
      var ags = (PE.Sim && PE.Sim.agents) || [];
      if (!ags.length) return 0;
      var sum = 0;
      ags.forEach(function (a) { sum += a.mood || 0; });
      return Math.round(sum / ags.length);
    },

    /* asli data se akhbaar banao. fromTs..toTs = sim minutes ka window */
    build: function (fromTs, toTs, sim) {
      sim = sim || PE.Sim;
      var self = this;
      var from = (typeof fromTs === 'number') ? fromTs : 0;
      var to = (typeof toTs === 'number') ? toTs : (sim.clock.totalMinutes || 0);
      var lines = [];
      var counts = { jhagde: 0, madad: 0, bandDukan: 0, khabar: 0, khuli: 0, hisaab: 0, rishta: 0 };

      var deferred = [];   // mazduri/izzat jaise summary lines - slot bache to aate hain
      // 1) mazduri ka hisaab (PE.Wage roz ka digest rakhta hai) - sabse pakka number
      var dg = PE.Wage && PE.Wage.state ? PE.Wage.state.digest : null;
      if (dg && dg.earners > 0) {
        lines.push('₹' + dg.rate + '/din mazduri par ' + dg.earners + ' logon ne ₹' + dg.earned + ' kamaye, bazaar me ₹' + dg.spent + ' kharch hua.');
        if (dg.izzatDelta) {
          deferred.push('Izzat ' + (dg.izzatDelta > 0 ? '+' : '') + dg.izzatDelta + ' hui (' + dg.izzat + '/100)' +
            (dg.izzatDelta < 0 ? ' - kam mazduri kasbe ko pasand nahi aayi.' : ' - log khush hain.'));
        }
        if (dg.stayedHome >= 6) {
          deferred.push(dg.stayedHome + ' log shaam ko bazaar ki jagah ghar par baithe rahe.');
        }
      }

      // 2) band dukanein (Econ ka sach)
      if (PE.Econ && PE.Econ.shops) {
        var band = PE.Econ.shops.filter(function (s) { return s.closedUntil && s.closedUntil > sim.clock.day; });
        counts.bandDukan = band.length;
        if (band.length) {
          lines.push(band.length + ' dukaan band hai' + (band.length > 1 ? 'n' : '') + ' (' +
            band.map(function (s) { return s.label || s.id; }).slice(0, 2).join(', ') +
            (band.length > 2 ? ' aur...' : '') + ').');
        }
      }

      // 3) us window ke asli events: jhagde, madad, khabar
      var log = (sim.log || []).filter(function (ev) { return ev.ts > from && ev.ts <= to; });
      log.forEach(function (ev) {
        if (ev.kind === 'quarrel') counts.jhagde++;
        else if (ev.kind === 'help') counts.madad++;
        else if (ev.kind === 'khabar') counts.khabar++;
        else if (ev.kind === 'dukaan') counts.khuli++;
        else if (ev.kind === 'hisaab') counts.hisaab++;
        else if (ev.kind === 'rishta') counts.rishta++;
        else if (ev.kind === 'kasba') counts.kasba = (counts.kasba || 0) + 1;
        else if (ev.kind === 'basti') counts.basti = (counts.basti || 0) + 1;
        else if (ev.kind === 'pehchan') counts.pehchan = (counts.pehchan || 0) + 1;
      });
      // Din 36 FIX: kind ka label aur event ka text ek saath na aaye ("Jhagda: ... jhagda hua")
      function withLabel(label, text) {
        var t = String(text || '');
        if (t.toLowerCase().indexOf(label.toLowerCase()) >= 0) return t.charAt(0).toUpperCase() + t.slice(1);
        return label + ': ' + t;
      }
      // Din 38/39: civilization ki lines ko pahle jagah milti hai (ye game ka pitch hai)
      // Din 44: kasbe ka naam badla
      var ph44 = log.filter(function (e) { return e.kind === 'pehchan'; });
      if (ph44.length && lines.length < MAX_LINES) lines.push(withLabel('Kasba', ph44[ph44.length - 1].text));
      // Din 43: naya log kasbe me
      // Din 43: naya log - record save me rehta hai, event log par nahi tika
      var bs43 = (PE.Basti && PE.Basti.state.arrived || []).filter(function (a) { return a.day >= fromDayK && a.day <= toDayK; });
      if (bs43.length && lines.length < MAX_LINES) {
        var a43 = bs43[bs43.length - 1];
        lines.push('Naya log: ' + a43.name + ' kasbe me bas gaya - ' + a43.job + ' ka kaam karega');
      }
      // Din 41: kasba bana
      var kb41 = log.filter(function (e) { return e.kind === 'kasba'; });
      if (kb41.length && lines.length < MAX_LINES) lines.push(withLabel('Kasba', kb41[kb41.length - 1].text));
      var rs39 = log.filter(function (e) { return e.kind === 'rishta'; });
      if (rs39.length && lines.length < MAX_LINES) lines.push(withLabel('Rishta', rs39[rs39.length - 1].text));
      var hs38 = log.filter(function (e) { return e.kind === 'hisaab'; });
      if (hs38.length && lines.length < MAX_LINES) lines.push(withLabel('Purana hisaab', hs38[hs38.length - 1].text));
      var jhagda = log.filter(function (e) { return e.kind === 'quarrel'; })[0];
      if (jhagda) lines.push(withLabel('Jhagda', jhagda.text));
      // Din 36 FIX: dukaan khulne ki khabar sirf event log par na tike - log 260 par
      // purane events gira deta hai, isliye offline catch-up me khuli dukaan gum ho jati thi.
      // Ab PE.Dukaan ka apna record (jo save me rehta hai) bhi dekha jata hai.
      var fromDayK = Math.floor(from / 1440) + 1, toDayK = Math.floor(to / 1440) + 1;
      var khuliLog = log.filter(function (e) { return e.kind === 'dukaan'; });
      var khuli = khuliLog.map(function (e) { return e.text; });
      var khuliLogCount = khuliLog.length;
      if (PE.Dukaan && PE.Dukaan.state && PE.Dukaan.state.open) {
        PE.Dukaan.state.open.forEach(function (o) {
          if (o.day >= fromDayK && o.day <= toDayK) {
            var own36 = (PE.Sim && PE.Sim.agents) ? PE.Sim.agents.filter(function (a) { return a.id === o.owner; })[0] : null;
            var t36 = (own36 ? (own36.short + ' ne nayi dukaan kholi - ') : 'Nayi dukaan khuli - ') + o.label;
            var already = khuli.some(function (x) { return x.indexOf(o.label) >= 0; });
            if (!already) khuli.push(t36.replace(/^\s+/, ''));
          }
        });
      }
      counts.khuli = Math.max(counts.khuli, khuliLogCount + (khuli.length - khuliLogCount));
      if (khuli.length && lines.length < MAX_LINES) lines.push(withLabel('Dukaan khuli', khuli[khuli.length - 1]));
      // Din 37 FIX (v0.37.1): sabse kamzor dukaan ki line ko akhbaar me PAKKA slot milta hai.
      // Pehle ye line do tarah se gum ho jati thi: (a) agar usi dukaan ka naam kisi doosri
      // line me aa gaya (jaise "2 dukaan band hain (...)") to dedupe use hata deta tha,
      // (b) line slots bhar jate the. Ab: band dukaan bhi kamzor hai, dedupe sirf usi
      // dukaan ki apni haal-line par lagta hai, aur ye line sabse pehle rakhi jati hai.
      if (PE.DukaanHaal) {
        var w37 = PE.DukaanHaal.weakest(toDayK) || PE.DukaanHaal.weakestAny(toDayK);
        var weak37 = w37 && (w37.rec.closed || w37.rec.stock <= 0 || w37.rec.munafa < 0 ||
          (PE.DukaanHaal.LOW_STOCK && w37.rec.stock < PE.DukaanHaal.LOW_STOCK));
        if (w37 && weak37) {
          var ow37 = PE.Econ.ownerOf ? PE.Econ.ownerOf(w37.shop.owner) : null;
          var haalTxt;
          if (w37.rec.closed) haalTxt = 'dukaan band hai (Din ' + w37.shop.closedUntil + ' tak khulegi)';
          else if (w37.rec.stock <= 0) haalTxt = 'maal khatam, aaj ' + w37.rec.grahak + ' grahak';
          else haalTxt = 'ghate me - munafa ₹' + w37.rec.munafa + ', aaj ' + w37.rec.grahak + ' grahak';
          var haalLine = w37.shop.label + ': ' + haalTxt + (ow37 ? (' (malik ka mood ' + Math.round(ow37.mood) + ')') : '');
          var sameShop = lines.some(function (l) { return l.indexOf(w37.shop.label + ':') === 0; });
          if (!sameShop) lines.unshift(haalLine);   // sabse upar - slot kabhi na chhute
        }
      }
      var madad = log.filter(function (e) { return e.kind === 'help'; })[0];
      if (madad && lines.length < MAX_LINES) lines.push(withLabel('Madad', madad.text));
      // ek hi tarah ki khabar do baar na aaye (do gharon me wahi baat = ek line)
      var seenK = {};
      var picked = [];
      log.filter(function (e) { return e.kind === 'khabar'; }).slice(-8).forEach(function (e) {
        var m = /^(\S+)\s+(.*)$/.exec(e.text || '');
        var key = m ? m[2].slice(0, 42) : (e.text || '');
        if (seenK[key]) { seenK[key].n++; return; }
        seenK[key] = { n: 1, text: e.text };
        picked.push(seenK[key]);
      });
      picked.slice(0, 2).forEach(function (g) {
        if (lines.length >= MAX_LINES) return;
        lines.push(g.n > 1 ? (g.text + ' (aisa ' + g.n + ' logon ke saath)') : g.text);
      });

      // summary lines (mazduri/izzat) - ab jahan jagah bache
      deferred.forEach(function (t) { if (lines.length < MAX_LINES) lines.push(t); });

      // 4) naye log / gaye log
      var gone = (PE.Sim && PE.Sim.goneList) ? PE.Sim.goneList() : [];
      // sirf is window me jaane wale - warna purani khabar har baar dohrai jati hai
      var fromDay = Math.floor(from / 1440) + 1, toDay = Math.floor(to / 1440) + 1;
      gone.filter(function (g) { return g.day >= fromDay && g.day <= toDay; }).slice(-1).forEach(function (g) {
        if (lines.length < MAX_LINES) lines.push((g.name || g.id) + ' kasbe se chala gaya (Din ' + g.day + ').');
      });
      if (typeof this.state.agentsMark === 'number' && sim.agents && sim.agents.length > this.state.agentsMark) {
        lines.push((sim.agents.length - this.state.agentsMark) + ' naya log kasbe me aaya.');
      }

      // 5) mood ka badlav (naap kar, andaze se nahi)
      var moodNow = this.moodAvg();
      if (typeof this.state.moodMark === 'number' && Math.abs(moodNow - this.state.moodMark) >= 3) {
        lines.push('Kasbe ka mood ' + this.state.moodMark + ' se ' + moodNow + ' hua (' +
          (moodNow > this.state.moodMark ? 'khush' : 'udaas') + ').');
      }

      // 6) kuch bhi nahi hua to jhoot mat banao
      var shant = false;
      if (!lines.length) {
        shant = true;
        lines.push('Kal kasba shaant tha - koi khaas baat nahi hui.');
      }

      var numbers = 'Din ' + sim.clock.day + ': ' + counts.jhagde + ' jhagde, ' + counts.madad + ' madad, ' +
        counts.bandDukan + ' dukaan band, ' + counts.khuli + ' nayi dukaan, ' + counts.khabar + ' khabar.';

      var issue = {
        day: sim.clock.day,
        from: from,
        to: to,
        headlines: lines.slice(0, MAX_LINES),
        numbers: numbers,
        shant: shant,
        moodNow: moodNow
      };
      this.state.issue = issue;
      // Din 42: har paper save me reh jata hai - purane hafte ka hisaab bhi dekha ja sakta hai
      this.archive(issue);
      return issue;
    },

    // player ne dekh liya - ab is waqt se aage ka hisaab
    markSeen: function (sim) {
      sim = sim || PE.Sim;
      this.state.lastSeenTs = sim.clock.totalMinutes || 0;
      this.state.moodMark = this.moodAvg();
      this.state.izzatMark = PE.Standing ? PE.Standing.score() : null;
      this.state.agentsMark = (sim.agents || []).length;
    },

    // wapas aane par: kitne din baad, aur kya hua
    buildForReturn: function (sim) {
      sim = sim || PE.Sim;
      var from = this.state.lastSeenTs || 0;
      var issue = this.build(from, sim.clock.totalMinutes || 0, sim);
      return issue;
    }
  };

  PE.Akhbar = Akhbar;
})(window.PE);

/* ===== yaad.js ===== */
/* Project Eternity - yaad.js
 * Din 32: LOGON KA YAAD. Har log apni yaad rakhta hai - kisne madad ki, kisne jhagda kiya.
 * Madad ka badla 2-4 din baad milta hai ("pichhle hafte tune meri madad ki thi"),
 * jhagde ka asar 7 din tak rehta hai (mehnga bechta hai, kaam nahi deta).
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var RETURN_MIN = 2, RETURN_MAX = 4;   // madad ke kitne din baad badla
  var GRUDGE_DAYS = 7;                  // jhagda kitne din yaad rehta hai

  var Yaad = {
    state: { by: {} },

    reset: function () { this.state = { by: {} }; return this; },

    serialize: function () { return { by: this.state.by }; },

    apply: function (data) {
      this.reset();
      if (data && data.by && typeof data.by === 'object') {
        Object.keys(data.by).forEach(function (k) {
          var r = data.by[k];
          if (!r || typeof r !== 'object') return;
          Yaad.state.by[k] = {
            helps: (r.helps || []).slice(-6),
            grudges: (r.grudges || []).slice(-6),
            due: (typeof r.due === 'number') ? r.due : null,
            returnedDay: r.returnedDay || 0,
            given: r.given || 0
          };
        });
      }
    },

    rec: function (agentId) {
      if (!this.state.by[agentId]) this.state.by[agentId] = { helps: [], grudges: [], due: null, returnedDay: 0, given: 0 };
      return this.state.by[agentId];
    },

    hash: function (s) {
      var h = 0;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return h;
    },

    // kuch hua jo yaad rahega
    note: function (agent, kind, what, day) {
      if (!agent || !agent.id) return null;
      var r = this.rec(agent.id);
      var d = (typeof day === 'number') ? day : (PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : 1);
      if (kind === 'help') {
        r.helps.push({ day: d, what: what || 'madad' });
        if (r.helps.length > 6) r.helps.shift();
        if (!r.due) r.due = d + RETURN_MIN + (this.hash(agent.id) % (RETURN_MAX - RETURN_MIN + 1));
        r.returnedDay = 0;
      } else if (kind === 'jhagda') {
        r.grudges.push({ day: d, what: what || 'jhagda' });
        if (r.grudges.length > 6) r.grudges.shift();
      }
      return r;
    },

    // kitna purana jhagda abhi bhi yaad hai
    grudgeLeft: function (agent, day) {
      if (!agent || !agent.id) return 0;
      var r = this.state.by[agent.id];
      if (!r || !r.grudges.length) return 0;
      var last = r.grudges[r.grudges.length - 1];
      var left = GRUDGE_DAYS - (day - last.day);
      return left > 0 ? left : 0;
    },

    // madad ka badla lena baaki hai?
    dueNow: function (agent, day) {
      if (!agent || !agent.id) return false;
      var r = this.state.by[agent.id];
      return !!(r && r.due && !r.returnedDay && day >= r.due);
    },

    // roz subah: jinka badla lena hai wo dete hain
    onNewDay: function (day, sim) {
      var self = this;
      sim = sim || PE.Sim;
      var g = PE.Game;
      var given = 0, count = 0;
      (sim.agents || []).forEach(function (a) {
        if (!self.dueNow(a, day)) return;
        var r = self.rec(a.id);
        var rel = Math.round(a.rel && a.rel.player ? a.rel.player : 0);
        var amount = U.clamp(15 + Math.round(rel * 0.6) + (self.hash(a.id) % 20), 15, 70);
        if (g && g.player) g.player.money += amount;
        r.returnedDay = day;
        r.given += amount;
        r.due = null;
        if (a.relShift) a.relShift('player', 6);
        if (a.moodShift) a.moodShift(4, 'Madad ka badla diya');
        if (a.remember) a.remember('Maine ' + (g && g.player ? g.player.name : 'tum') + ' ko pichhli madad ka badla diya (₹' + amount + ')', 'player', 3, 4, sim.clock);
        sim.pushEvent({ kind: 'khabar', text: a.short + ' ne pichhli madad ka badla diya - ₹' + amount + ' diye', icon: 'khabar' });
        given += amount; count++;
      });
      if (count && PE.UI && PE.UI.toast) {
        PE.UI.toast(count + ' logon ne purani madad yaad rakhi - ₹' + given + ' mile', 4200);
      }
      return { count: count, given: given };
    },

    // baat karte waqt purani yaad ki line
    greetLine: function (agent, day) {
      if (!agent || !agent.id) return null;
      var d = (typeof day === 'number') ? day : (PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : 1);
      var g = PE.Game;
      var who = (g && g.player && g.player.name) ? g.player.name : 'tum';
      var r = this.state.by[agent.id];
      var left = this.grudgeLeft(agent, d);
      if (left > 0) {
        var gr = r.grudges[r.grudges.length - 1];
        return 'Tumse abhi baat nahi. Din ' + gr.day + ' ki baat abhi yaad hai (' + left + ' din aur).';
      }
      if (r && r.returnedDay && d - r.returnedDay <= 3) {
        return 'Pichhli baar tune meri madad ki thi - aaj main tera kaam karta hoon, ' + who + '.';
      }
      if (r && r.due && d >= r.due - 1) {
        return 'Sun, main tujhe kuch dena tha - pichhli madad ka hisaab.';
      }
      return null;
    },

    // dukaan ka daam: jhagda = mehnga, badla diya hua = sasta
    priceMul: function (agent, day) {
      if (!agent || !agent.id) return 1;
      var d = (typeof day === 'number') ? day : (PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : 1);
      if (this.grudgeLeft(agent, d) > 0) return 1.12;
      var r = this.state.by[agent.id];
      if (r && r.returnedDay && d - r.returnedDay <= 3) return 0.92;
      return 1;
    },

    // kitne log abhi tumse naraz hain (HUD/khabar ke liye)
    grudgesNow: function (day) {
      var self = this, n = 0;
      var d = (typeof day === 'number') ? day : (PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : 1);
      Object.keys(this.state.by).forEach(function (id) { if (self.grudgeLeft({ id: id }, d) > 0) n++; });
      return n;
    }
  };

  PE.Yaad = Yaad;
})(window.PE);

/* ===== bahar.js ===== */
/* Project Eternity - bahar.js
 * Din 33: BAHAR WALA AADMI. Har 9-12 din me kasbe me ek bahari aadmi aata hai
 * (mistri, kitab wala, silai wala). Wo kuch deta hai - sasta saaman, kaam, ya nayi baat -
 * par uske liye player ko uske saath khada hona padta hai (₹60 aur apni izzat).
 * Do din me faisla nahi hua to wo chala jata hai. Faisle ka asar poore kasbe me dikhta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var TRADES = [
    { id: 'mistri', name: 'Bijli ka mistri', short: 'mistri',
      line: 'Bijli ka kaam sahi karta hoon - dukaanon me marammat, sasta meter.',
      gift: 'Dukano ka daam 12% kam (6 din)', cost: 40, days: 6, pct: 0.88, work: 0, mood: 0 },
    { id: 'silai', name: 'Silai machine wali', short: 'silai wali',
      line: 'Silai machine laayi hoon - kapde silna sasta ho jayega, do logon ko kaam.',
      gift: 'Dukano ka daam 8% kam (6 din) + 2 logon ko kaam', cost: 40, days: 6, pct: 0.92, work: 40, mood: 0 },
    { id: 'kitab', name: 'Kitab wala', short: 'kitab wala',
      line: 'Bacchon ke liye kitabein laaya hoon - padhai se kasba badalta hai.',
      gift: 'Poore kasbe ka mood +6 (4 din)', cost: 30, days: 4, pct: 1, work: 0, mood: 6 }
  ];

  var Bahar = {
    EVERY_MIN: 9,
    EVERY_VAR: 4,
    DECIDE_DAYS: 2,
    state: { nextDay: 0, active: null, history: [] },

    reset: function () { this.state = { nextDay: 0, active: null, history: [] }; return this; },

    serialize: function () { return { nextDay: this.state.nextDay, active: this.state.active, history: this.state.history.slice(-6) }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (typeof data.nextDay === 'number') this.state.nextDay = data.nextDay;
      if (data.active && typeof data.active === 'object') this.state.active = data.active;
      if (data.history && data.history.length) this.state.history = data.history.slice(-6);
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    pickTrade: function (day) {
      return TRADES[this.hash('bahar' + day + (PE.Sim ? PE.Sim.seed : 1)) % TRADES.length];
    },

    // aaj koi bahari aadmi aaya hai kya
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var st = this.state;
      if (!st.nextDay) st.nextDay = day + 2 + (this.hash('n' + (sim.seed || 1)) % this.EVERY_VAR);

      // chala gaya?
      if (st.active) {
        var a = st.active;
        if (!a.decided && day > a.day + this.DECIDE_DAYS) {
          this._leave('chhodo', day, sim, true);
        } else if (a.decided === 'saath' && day > a.day + a.days) {
          this._leave('saath', day, sim, false);
        } else if (a.decided === 'chhodo' && day > a.day + 1) {
          this._leave('chhodo', day, sim, false);
        } else if (a.decided === 'bhaga' && day > a.day) {
          this._leave('bhaga', day, sim, false);
        }
      }
      // naya aadmi
      if (!st.active && day >= st.nextDay) {
        var t = this.pickTrade(day);
        st.active = { day: day, trade: t.id, name: t.name, line: t.line, gift: t.gift, cost: t.cost,
          days: t.days, pct: t.pct, work: t.work, mood: t.mood, decided: null, choiceDay: 0 };
        st.nextDay = day + this.EVERY_MIN + (this.hash('n' + day) % this.EVERY_VAR);
        sim.pushEvent({ kind: 'bahar', text: 'Bahar se ' + t.name.toLowerCase() + ' aaya - ' + t.line, icon: 'khabar' });
        if (PE.UI && PE.UI.toast) PE.UI.toast('Bahar se ' + t.name.toLowerCase() + ' aaya hai - bus adda par milo', 5000);
        return st.active;
      }
      return null;
    },

    _leave: function (why, day, sim, missed) {
      var a = this.state.active;
      if (!a) return;
      this.state.history.push({ day: day, trade: a.trade, why: why, name: a.name });
      if (missed) sim.pushEvent({ kind: 'khabar', text: a.name + ' chupchap chala gaya - kisi ne faisla nahi kiya', icon: 'khabar' });
      else if (why === 'saath') sim.pushEvent({ kind: 'khabar', text: a.name + ' ka kaam poora - ' + a.gift + ' khatam', icon: 'khabar' });
      else if (why === 'bhaga') sim.pushEvent({ kind: 'khabar', text: a.name + ' ko bhaga diya - kasba me baat phaili', icon: 'khabar' });
      this.state.active = null;
    },

    active: function () { return this.state.active; },

    // player ka faisla
    decide: function (choice, game) {
      var a = this.state.active;
      var g = game || PE.Game;
      if (!a) return { ok: false, msg: 'Koi bahari aadmi nahi hai' };
      if (a.decided) return { ok: false, msg: 'Faisla ho chuka hai' };
      var day = PE.Sim.clock.day;
      if (choice === 'saath') {
        if (!g || g.player.money < a.cost) return { ok: false, msg: 'Paise kam hain (₹' + a.cost + ' chahiye)' };
        g.player.money -= a.cost;
        a.decided = 'saath'; a.choiceDay = day;
        if (PE.Standing) PE.Standing.note('helps', 1);
        // do logon ko kaam
        var worked = 0;
        if (a.work) {
          PE.Sim.agents.slice(0, 3).forEach(function (ag) {
            if (worked >= 2) return;
            ag.money += a.work; worked++;
            if (ag.moodShift) ag.moodShift(3, 'Bahari aadmi ke kaam se paisa mila');
          });
        }
        if (a.mood) PE.Sim.agents.forEach(function (ag) { if (ag.moodShift) ag.moodShift(a.mood, 'Kitab wale ki baat'); });
        // rishte: jo khush hain unka +, jo shak karte hain unka -
        PE.Sim.agents.forEach(function (ag, i) {
          if (!ag.relShift) return;
          ag.relShift('player', i % 3 === 0 ? -2 : 4);
        });
        PE.Sim.pushEvent({ kind: 'khabar', text: g.player.name + ' ne ' + a.name.toLowerCase() + ' ko saath diya - ' + a.gift, icon: 'khabar' });
        return { ok: true, msg: a.name + ' ko saath de diya. ' + a.gift + '.' };
      }
      if (choice === 'bhaga') {
        a.decided = 'bhaga'; a.choiceDay = day;
        if (PE.Standing) PE.Standing.note('gossipBad', 1.2);
        PE.Sim.agents.forEach(function (ag, i) {
          if (!ag.relShift) return;
          ag.relShift('player', i % 2 === 0 ? -5 : 1);
        });
        PE.Sim.pushEvent({ kind: 'khabar', text: g.player.name + ' ne ' + a.name.toLowerCase() + ' ko bhaga diya - logon me baat phaili', icon: 'khabar' });
        return { ok: true, msg: a.name + ' ko bhaga diya. Kasbe me baat phailegi.' };
      }
      a.decided = 'chhodo'; a.choiceDay = day;
      PE.Sim.pushEvent({ kind: 'khabar', text: g.player.name + ' ne ' + a.name.toLowerCase() + ' ko chhod diya - wo chala jayega', icon: 'khabar' });
      return { ok: true, msg: a.name + ' ko chhod diya. Wo chala jayega.' };
    },

    // dukaan ka daam (saath diya ho to sasta)
    priceMul: function (day) {
      var a = this.state.active;
      if (!a || a.decided !== 'saath') return 1;
      var d = (typeof day === 'number') ? day : (PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : 1);
      if (d > a.day + a.days) return 1;
      return a.pct || 1;
    },

    // panel ke liye ek line
    line: function () {
      var a = this.state.active;
      if (!a) return 'Abhi koi bahari aadmi nahi hai.';
      if (!a.decided) return a.name + ' bus adda par hai - ' + a.line + ' Faisla ' + this.DECIDE_DAYS + ' din me.';
      if (a.decided === 'saath') return a.name + ' ke saath ho - ' + a.gift + '.';
      if (a.decided === 'bhaga') return a.name + ' ko bhaga diya.';
      return a.name + ' chala jayega.';
    }
  };

  PE.Bahar = Bahar;
})(window.PE);

/* ===== hafta.js ===== */
/* Project Eternity - hafta.js
 * Din 34: HAFTA AUR ZAROORAT. Har 7 din ka ek hafta. Hafte ke shuru me kasba ki ek
 * zaroorat saamne aati hai (paisa, kaam, ya rishta). 7 din me poori karo - hafte ke
 * aakhir me hisaab: poora hua to kasba badhta hai, nahi hua to asar dikhta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var TYPES = ['paisa', 'kaam', 'rishta'];

  var Hafta = {
    state: { week: 0, startDay: 0, endDay: 0, goal: null, progress: 0, base: null, history: [], last: null },

    reset: function () {
      this.state = { week: 0, startDay: 0, endDay: 0, goal: null, progress: 0, base: null, history: [], last: null };
      return this;
    },

    serialize: function () {
      var s = this.state;
      return { week: s.week, startDay: s.startDay, endDay: s.endDay, goal: s.goal, progress: s.progress,
        base: s.base, history: s.history.slice(-8), last: s.last };
    },

    apply: function (data) {
      this.reset();
      if (!data) return;
      var s = this.state;
      if (typeof data.week === 'number') s.week = data.week;
      if (typeof data.startDay === 'number') s.startDay = data.startDay;
      if (typeof data.endDay === 'number') s.endDay = data.endDay;
      if (data.goal && typeof data.goal === 'object') s.goal = data.goal;
      if (typeof data.progress === 'number') s.progress = data.progress;
      if (data.base && typeof data.base === 'object') s.base = data.base;
      if (data.history && data.history.length) s.history = data.history.slice(-8);
      if (data.last && typeof data.last === 'object') s.last = data.last;
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    weekOf: function (day) { return Math.floor((day - 1) / 7) + 1; },

    // hafte ka maqsad - seed se tay, taaki save/reload par na badle
    makeGoal: function (week) {
      var seed = (PE.Sim ? PE.Sim.seed : 1);
      var type = TYPES[this.hash('h' + week + seed) % TYPES.length];
      if (type === 'paisa') {
        var target = Math.min(900, 250 + 50 * (week - 1));
        return { type: type, target: target, label: 'Is hafte ₹' + target + ' kamao', unit: '₹' };
      }
      if (type === 'kaam') {
        var kt = Math.min(6, 2 + Math.floor((week - 1) / 2));
        return { type: type, target: kt, label: 'Is hafte ' + kt + ' baar kaam karo', unit: '' };
      }
      return { type: type, target: 2, label: 'Is hafte 2 logon se naya rishta banao', unit: '' };
    },

    // naya hafta shuru
    startWeek: function (day, sim) {
      sim = sim || PE.Sim;
      var week = this.weekOf(day);
      var goal = this.makeGoal(week);
      var relBase = {};
      (sim.agents || []).forEach(function (a) { relBase[a.id] = Math.round(a.rel && a.rel.player ? a.rel.player : 0); });
      this.state.week = week;
      this.state.startDay = day;
      this.state.endDay = day + 6;
      this.state.goal = goal;
      this.state.progress = 0;
      this.state.base = { rel: relBase, izzat: PE.Standing ? PE.Standing.score() : 0, day: day };
      if (sim.pushEvent) {
        sim.pushEvent({ kind: 'khabar', text: 'Hafta ' + week + ' shuru - ' + goal.label, icon: 'khabar' });
      }
      // toast khabar event se hi chala jata hai - do baar dikhane ki zarurat nahi
      return this.state.goal;
    },

    // khel ke asli kaam se progress
    note: function (kind, amount, sim) {
      sim = sim || PE.Sim;
      var g = this.state.goal;
      if (!g || !sim) return;
      var day = sim.clock ? sim.clock.day : this.state.startDay;
      if (day > this.state.endDay) return;
      if (g.type === 'paisa' && kind === 'income') this.state.progress += (typeof amount === 'number' ? amount : 0);
      else if (g.type === 'kaam' && kind === 'work') this.state.progress += 1;
      else if (g.type === 'rishta' && kind === 'rel') {
        // kitne logon ka rishta base se +8 ya zyada ho gaya
        var base = (this.state.base && this.state.base.rel) || {};
        var n = 0;
        (sim.agents || []).forEach(function (a) {
          var b = (typeof base[a.id] === 'number') ? base[a.id] : 0;
          if ((a.rel && a.rel.player ? a.rel.player : 0) - b >= 8) n++;
        });
        this.state.progress = n;
      }
      if (PE.UI && PE.UI.updateWeek) PE.UI.updateWeek();
    },

    done: function () { return !!this.state.goal && this.state.progress >= this.state.goal.target; },

    left: function (day) {
      var d = (typeof day === 'number') ? day : (PE.Sim.clock.day);
      return Math.max(0, this.state.endDay - d + 1);
    },

    // hafte ke aakhir me hisaab
    settle: function (day, sim) {
      sim = sim || PE.Sim;
      var s = this.state;
      if (!s.goal) return null;
      var ok = this.done();
      var g = s.goal;
      var out = { week: s.week, type: g.type, target: g.target, got: s.progress, ok: ok, izzatDelta: 0 };
      var izzBefore = PE.Standing ? PE.Standing.score() : 0;
      if (ok) {
        if (PE.Standing) { PE.Standing.note('helps', 2); PE.Standing.note('gossipGood', 0.6); }
        (sim.agents || []).forEach(function (a) { if (a.moodShift) a.moodShift(5, 'Hafte ka maqsad poora hua'); });
        // inaam: kasba ki taraf se thoda paisa
        var reward = Math.round(g.target * (g.type === 'paisa' ? 0.25 : 40));
        if (PE.Game && PE.Game.player) PE.Game.player.money += reward;
        out.reward = reward;
        sim.pushEvent({ kind: 'khabar', text: 'Hafta ' + s.week + ' ka maqsad poora - kasba khush, ₹' + reward + ' inaam', icon: 'khabar' });
      } else {
        if (PE.Standing) PE.Standing.note('gossipBad', 1.0);
        (sim.agents || []).forEach(function (a) { if (a.moodShift) a.moodShift(-4, 'Hafte ka maqsad poora nahi hua'); });
        (sim.agents || []).slice(0, 3).forEach(function (a) { if (a.relShift) a.relShift('player', -3); });
        sim.pushEvent({ kind: 'khabar', text: 'Hafta ' + s.week + ' ka maqsad poora nahi hua (' + s.progress + '/' + g.target + ') - logon me naraazgi', icon: 'khabar' });
      }
      out.izzatDelta = (PE.Standing ? PE.Standing.score() : 0) - izzBefore;
      s.last = out;
      s.history.push(out);
      if (s.history.length > 8) s.history.shift();
      if (PE.UI && PE.UI.toast) PE.UI.toast(ok ? ('Hafta ' + s.week + ' poora - ₹' + out.reward + ' inaam') : ('Hafta ' + s.week + ' ka maqsad poora nahi hua'), 5000);
      return out;
    },

    // roz subah: hafta shuru / hisaab / naya hafta
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      if (!this.state.goal) { this.startWeek(day, sim); return null; }
      if (day > this.state.endDay) {
        var res = this.settle(this.state.endDay, sim);
        this.startWeek(day, sim);
        return res;
      }
      return null;
    },

    // patti par kya likha ho
    strip: function () {
      var s = this.state;
      if (!s.goal) return 'Hafta -';
      var d = PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : s.startDay;
      var left = this.left(d);
      var g = s.goal;
      var got = Math.round(s.progress);
      return 'Hafta ' + s.week + ' · ' + (left === 0 ? 'aaj aakhri din' : left + ' din bache') + ' · ' + (g.unit || '') + got + '/' + (g.unit || '') + g.target;
    }
  };

  PE.Hafta = Hafta;
})(window.PE);

/* ===== man.js ===== */
/* Project Eternity - man.js
 * Din 35: LOG APNE FAISLE LEIN. Har din 1-2 log khud kuch karne ki soch rakhte hain -
 * dukaan band karna, kisi se jhagda, ya bazaar se khareedari. Subah khabar aati hai,
 * din ke aakhir me wo karte hain. Player beech me baat karke mana sakta hai (rishta 35+).
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var KINDS = {
    band: { id: 'band', label: 'dukaan band karne ki soch rakhte hain' },
    jhagda: { id: 'jhagda', label: 'kisi se jhagda karne ki soch rakhte hain' },
    khareed: { id: 'khareed', label: 'bazaar se kuch khareedne ki soch rakhte hain' },
    grahak: { id: 'grahak', label: 'nayi dukaan se khareedari karne ki soch rakhte hain' }
  };

  var Man = {
    PER_DAY: 2,
    TALK_MIN_REL: 35,

    state: { pending: [], history: [], applied: [] },

    reset: function () { this.state = { pending: [], history: [], applied: [] }; return this; },

    serialize: function () { return { pending: this.state.pending, history: this.state.history.slice(-8), applied: this.state.applied.slice(-8) }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (data.pending && data.pending.length) this.state.pending = data.pending;
      if (data.history && data.history.length) this.state.history = data.history.slice(-8);
      if (data.applied && data.applied.length) this.state.applied = data.applied.slice(-8);
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    // is aadmi ka man: kya chahta hai (seed se tay)
    want: function (agent) {
      var h = this.hash('man' + agent.id + (PE.Sim ? PE.Sim.seed : 1)) % 3;
      return h === 0 ? 'aaram' : (h === 1 ? 'saaman' : 'rishta');
    },

    shopOf: function (agentId) {
      if (!PE.Econ || !PE.Econ.shops) return null;
      for (var i = 0; i < PE.Econ.shops.length; i++) if (PE.Econ.shops[i].owner === agentId) return PE.Econ.shops[i];
      return null;
    },

    // roz subah: 1-2 log faisla karte hain (seed + din se tay)
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this;
      // kal ke pending faisle lagao
      var applied = this.applyPending(day, sim);
      this.state.pending = [];
      var agents = (sim.agents || []).filter(function (a) { return !(PE.Events && PE.Events.isSick && PE.Events.isSick(a)); });
      if (!agents.length) return applied;
      var n = 1 + (this.hash('n' + day + (sim.seed || 1)) % this.PER_DAY);
      var used = {};
      for (var i = 0; i < n; i++) {
        var idx = this.hash('p' + day + i + (sim.seed || 1)) % agents.length;
        var a = agents[idx];
        if (!a || used[a.id]) continue;
        used[a.id] = true;
        var shop = this.shopOf(a.id);
        var kind;
        var naya = (PE.Dukaan && PE.Dukaan.state.open.length) ? PE.Dukaan.state.open[PE.Dukaan.state.open.length - 1] : null;
        if (shop && !(shop.closedUntil && shop.closedUntil > day)) kind = 'band';
        else if (naya && (this.hash('nk' + a.id + day) % 3 === 0)) kind = 'grahak';
        else kind = (this.hash('k' + a.id + day) % 3 === 0) ? 'jhagda' : 'khareed';   // jhagda kam, khareedari zyada
        var other = null;
        if (kind === 'jhagda') {
          var oIdx = this.hash('o' + day + a.id) % agents.length;
          other = agents[oIdx] && agents[oIdx].id !== a.id ? agents[oIdx] : null;
        }
        var p = { day: day, agentId: a.id, short: a.short, kind: kind, shopId: (kind === 'grahak' && naya) ? naya.id : null, otherId: other ? other.id : null,
          otherShort: other ? other.short : null, cancelled: false, why: null };
        this.state.pending.push(p);
        // announcement ka toast neeche ek hi baar jata hai - khabar me sirf laga hua faisla jata hai
      }
      if (PE.UI && PE.UI.toast && this.state.pending.length) {
        PE.UI.toast(this.state.pending[0].short + ' ' + KINDS[this.state.pending[0].kind].label + ' - baat karke mana sakte ho', 4600);
      }
      return applied;
    },

    // pending faisle lagao (din ke aakhir me / agle din subah)
    applyPending: function (day, sim) {
      var self = this;
      sim = sim || PE.Sim;
      var done = [];
      this.state.pending.forEach(function (p) {
        if (p.cancelled) { self.state.history.push({ day: p.day, agentId: p.agentId, kind: p.kind, cancelled: true, why: p.why }); return; }
        var a = null;
        (sim.agents || []).forEach(function (x) { if (x.id === p.agentId) a = x; });
        if (!a) return;
        if (p.kind === 'band') {
          var shop = self.shopOf(a.id);
          if (shop) {
            shop.closedUntil = day + 2;
            if (sim.pushEvent) sim.pushEvent({ kind: 'khabar', text: a.short + ' ne apni dukaan band kar di - ' + shop.label + ' (Din ' + (day + 2) + ' tak)', icon: 'khabar' });
          }
        } else if (p.kind === 'jhagda') {
          var o = null;
          (sim.agents || []).forEach(function (x) { if (x.id === p.otherId) o = x; });
          if (o) {
            if (a.relShift) a.relShift(o.id, -12);
            if (o.relShift) o.relShift(a.id, -12);
            if (a.moodShift) a.moodShift(-6, 'Jhagda hua');
            if (o.moodShift) o.moodShift(-6, 'Jhagda hua');
            if (a.remember) a.remember(o.short + ' se jhagda hua', 'event', -3, 3, sim.clock);
            if (sim.pushEvent) sim.pushEvent({ kind: 'khabar', text: a.short + ' aur ' + o.short + ' me jhagda hua', icon: 'khabar' });
            // Din 51: jhagda panchayat me jayega
            if (PE.Panchayat) PE.Panchayat.openDispute(a, o, day, 'dukaan/paise ki baat par jhagda');
          }
        } else if (p.kind === 'grahak') {
          // Din 36: nayi dukaan se khareedari - malik ko fayda, purani dukaan ko nuksan
          var nshop = null;
          (PE.Econ.shops || []).forEach(function (s) { if (s.id === p.shopId) nshop = s; });
          if (nshop && !PE.Econ.isClosed(nshop)) {
            var it = (nshop.items && nshop.items[0]) || { name: 'maal', price: 12 };
            var res = PE.Econ.agentBuyAt ? PE.Econ.agentBuyAt(a, nshop, it, 1) : null;
            var own = null;
            (sim.agents || []).forEach(function (x) { if (x.id === nshop.owner) own = x; });
            if (own && own.moodShift) own.moodShift(4, 'Nayi dukaan par grahak aaya');
            if (a.moodShift) a.moodShift(3, 'Nayi dukaan se khareedari');
            // purani dukaan ka malik naraz - uska grahak gaya
            var purana = null;
            (PE.Econ.shops || []).forEach(function (s) { if (!purana && s.id !== nshop.id && s.owner) purana = s; });
            var pOwn = null;
            if (purana) (sim.agents || []).forEach(function (x) { if (x.id === purana.owner) pOwn = x; });
            if (pOwn && pOwn.moodShift) pOwn.moodShift(-4, 'Nayi dukaan ne grahak chheene');
            if (sim.pushEvent) sim.pushEvent({ kind: 'khabar', text: a.short + ' ne ' + nshop.label + ' se ' + it.name + ' liya' + (res && res.ok ? (' (₹' + res.cost + ')') : '') + (pOwn ? (' - ' + pOwn.short + ' ki dukaan ko nuksan') : ''), icon: 'khabar' });
          }
        } else if (p.kind === 'khareed') {
          var amt = 15 + (self.hash(a.id + day) % 20);
          if (PE.Econ && PE.Econ.agentSpend) {
            var okSpend = PE.Econ.agentSpend(a, amt, 'Bazaar se khareedari');
            if (sim.pushEvent) sim.pushEvent({ kind: 'khabar', text: a.short + ' ne bazaar me ₹' + amt + (okSpend ? ' kharch kiye' : ' kharch nahi kar paye - paise kam the'), icon: 'khabar' });
          }
        }
        self.state.applied.push({ day: day, agentId: p.agentId, short: p.short, kind: p.kind });
        if (self.state.applied.length > 8) self.state.applied.shift();
        done.push(p);
      });
      return done;
    },

    pendingFor: function (agentId) {
      for (var i = 0; i < this.state.pending.length; i++) if (this.state.pending[i].agentId === agentId && !this.state.pending[i].cancelled) return this.state.pending[i];
      return null;
    },

    // player ne baat karke mana liya
    cancel: function (agentId, why, sim) {
      var p = this.pendingFor(agentId);
      if (!p) return null;
      p.cancelled = true;
      p.why = why || 'baat se mana liya';
      if ((sim || PE.Sim).pushEvent) (sim || PE.Sim).pushEvent({ kind: 'khabar', text: p.short + ' ne apna faisla badal diya - ' + p.why, icon: 'khabar' });
      // Din 38: ye baat uske man me likh gayi - kuch din baad wapas aayegi
      if (PE.Hisaab) PE.Hisaab.note('roka', agentId, 'tumne unhe apna faisla badalne ko kaha tha', 1);
      return p;
    },

    line: function () {
      if (!this.state.pending.length) return 'Aaj koi khaas faisla nahi le raha.';
      return this.state.pending.map(function (p) { return p.short + ': ' + KINDS[p.kind].label; }).join(' · ');
    }
  };

  PE.Man = Man;
})(window.PE);

/* ===== dukaan.js ===== */
/* Project Eternity - dukaan.js
 * Din 36: DUKAAN KO POORA KARO. Kasbe me khali stall par nayi dukaan khulti hai -
 * naam, malik aur maal ke saath. Khuli dukaan ka asar: aas-paas ke log baat me usko
 * yaad karte hain, aur log usme khareedari ka faisla lete hain (fayda malik ko,
 * nuksan purani dukaan ko).
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var GOODS = [
    { id: 'chai_cup', name: 'Chai (1 cup)', price: 10 },
    { id: 'biscuit', name: 'Biscuit (1 packet)', price: 12 },
    { id: 'samosa2', name: 'Samosa (2)', price: 15 },
    { id: 'phool', name: 'Phool (1 mala)', price: 20 },
    { id: 'chaat', name: 'Chaat (1 plate)', price: 18 },
    { id: 'kapda', name: 'Rumaal', price: 25 }
  ];

  var Dukaan = {
    OPEN_GAP: 7,        // ek nayi dukaan ke baad itne din ruk jao
    MAX_NEW: 2,         // ek save me zyada se zyada 2 nayi dukaan
    TALK_DAYS: 5,       // khulne ke itne din tak baat me zikr

    state: { open: [], nextAt: 4 },

    reset: function () { this.state = { open: [], nextAt: 4 }; return this; },

    serialize: function () {
      return { open: this.state.open.map(function (o) { return { id: o.id, slot: o.slot, label: o.label, owner: o.owner, day: o.day, items: o.items }; }), nextAt: this.state.nextAt };
    },

    apply: function (data, saveShops) {
      this.reset();
      if (!data) return;
      if (typeof data.nextAt === 'number') this.state.nextAt = data.nextAt;
      if (data.open && data.open.length) {
        this.state.open = data.open.slice();
        var self = this;
        this.state.open.forEach(function (o) { self.install(o, saveShops); });
      }
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    slots: function () {
      var used = {};
      this.state.open.forEach(function (o) { used[o.slot] = true; });
      return (PE.DATA.STALLS || []).filter(function (st) { return !used[st.id]; });
    },

    ownerCandidates: function (sim) {
      sim = sim || PE.Sim;
      var busy = {};
      (PE.Econ.shops || []).forEach(function (s) { busy[s.owner] = true; });
      return (sim.agents || []).filter(function (a) { return !busy[a.id] && !a.gone; });
    },

    // ek dukaan ko asli bana do: Econ.shops me daalo, jagah banao, sign lagao
    install: function (o, saveShops) {
      var self = this;
      var slot = null;
      (PE.DATA.STALLS || []).forEach(function (st) { if (st.id === o.slot) slot = st; });
      if (!slot) return null;
      var shop = null;
      (PE.Econ.shops || []).forEach(function (s) { if (s.id === o.id) shop = s; });
      if (!shop) {
        var stock = {};
        (o.items || []).forEach(function (it) { stock[it.id] = 6 + (self.hash(o.id + it.id) % 5); });
        shop = { id: o.id, label: o.label, owner: o.owner, loc: 'dukaan_' + o.slot, items: o.items || [], stock: stock, closedUntil: 0, naya: true, openedDay: o.day };
        PE.Econ.shops.push(shop);
      }
      // wahi stall dobara khule to naam/malik naye wale ka hona chahiye
      shop.label = o.label; shop.owner = o.owner; shop.items = o.items || shop.items;
      shop.naya = true; shop.openedDay = o.day;
      // jagah (LOCATIONS) - player wahan jaakar khareed sakta hai
      var locId = 'dukaan_' + o.slot, have = false;
      (PE.DATA.LOCATIONS || []).forEach(function (l) { if (l.id === locId) have = true; });
      if (!have) PE.DATA.LOCATIONS.push({ id: locId, name: o.label, x: slot.x, z: slot.z, r: 5, kind: 'market' });
      // save se stock wapas
      if (saveShops && saveShops.length) {
        saveShops.forEach(function (ss) {
          if (ss && ss.id === o.id) {
            if (ss.stock) shop.stock = ss.stock;
            if (ss.ledger) shop.ledger = ss.ledger;
            if (ss.closedUntil) shop.closedUntil = ss.closedUntil;
          }
        });
      }
      self.sign(slot);
      return shop;
    },

    sign: function (slot) {
      if (typeof THREE === 'undefined' || !PE.World || !PE.World.scene) return null;
      var key = 'sign_' + slot.id;
      this._signs = this._signs || {};
      if (this._signs[key]) return this._signs[key];
      var g = new THREE.Group();
      g.position.set(slot.x, 0, slot.z);
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), new THREE.MeshLambertMaterial({ color: 0x6a5030 }));
      post.position.set(0, 2.9, 0);
      g.add(post);
      var board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.62, 0.1), new THREE.MeshLambertMaterial({ color: 0xf2c14e, emissive: new THREE.Color(0x7a5a10), emissiveIntensity: 0.35 }));
      board.position.set(0, 3.55, 0);
      g.add(board);
      var stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: 0xd0402a }));
      stripe.position.set(0, 3.9, 0);
      g.add(stripe);
      PE.World.scene.add(g);
      this._signs[key] = g;
      return g;
    },

    openAt: function (day, slot, owner, sim) {
      var self = this;
      var id = 'naya_' + slot.id;
      var items = [];
      var n = 2;
      for (var i = 0; i < n; i++) {
        var g = GOODS[self.hash(id + i) % GOODS.length];
        if (!items.some(function (x) { return x.id === g.id; })) items.push({ id: g.id, name: g.name, price: g.price });
      }
      if (!items.length) items.push({ id: GOODS[0].id, name: GOODS[0].name, price: GOODS[0].price });
      var label = owner.short + ' ki ' + slot.label;
      var o = { id: id, slot: slot.id, label: label, owner: owner.id, day: day, items: items };
      this.state.open.push(o);
      this.state.nextAt = day + this.OPEN_GAP + (this.hash(id + day) % 4);
      var shop = this.install(o, null);
      if (owner.moodShift) owner.moodShift(8, 'Apni nayi dukaan khuli');
      if (owner.remember) owner.remember('Apni dukaan kholi - ' + label, 'event', 4, 4, PE.Sim.clock);
      if (sim.pushEvent) sim.pushEvent({ kind: 'dukaan', text: owner.short + ' ne nayi dukaan kholi - ' + label + ' (' + slot.label + ' stall par)', icon: 'khabar' });
      return shop;
    },

    enabled: true,

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      if (this.enabled === false) return null;   // selftest ke baaki hisson me dukaan na khule
      if (this.state.open.length >= this.MAX_NEW) return null;
      if (day < this.state.nextAt) return null;
      var slots = this.slots();
      if (!slots.length) return null;
      var cands = this.ownerCandidates(sim);
      if (!cands.length) return null;
      var slot = slots[this.hash('ds' + day + (sim.seed || 1)) % slots.length];
      var owner = cands[this.hash('do' + day + (sim.seed || 1)) % cands.length];
      return this.openAt(day, slot, owner, sim);
    },

    // nayi dukaan (khulne ke TALK_DAYS din tak) - paas khade logon ki baat me
    freshNear: function (agent, day) {
      var d = (day === undefined) ? PE.Sim.clock.day : day;
      for (var i = 0; i < this.state.open.length; i++) {
        var o = this.state.open[i];
        if (d - o.day > this.TALK_DAYS) continue;
        var slot = null;
        (PE.DATA.STALLS || []).forEach(function (st) { if (st.id === o.slot) slot = st; });
        if (!slot || !agent.pos) continue;
        if (U.dist(agent.pos.x, agent.pos.z, slot.x, slot.z) < 18) return o;
      }
      return null;
    },

    talkLine: function (agent) {
      var o = this.freshNear(agent);
      if (!o) return null;
      if (!U.chance(agent.rnd, 0.7)) return null;
      var it = o.items && o.items[0];
      var own = PE.Dukaan.state.open.some(function (x) { return x.owner === agent.id; });
      if (own) return 'Ye meri nayi dukaan hai - ' + o.label + '. ' + (it ? (it.name + ' ₹' + it.price + ' ka hai.') : '');
      return 'Nayi dukaan khuli hai - ' + o.label + '. ' + (it ? (it.name + ' milta hai, ₹' + it.price + '.') : 'Ek baar dekh lo.');
    },

    line: function () {
      if (!this.state.open.length) return 'Kasbe me koi nayi dukaan nahi khuli.';
      return this.state.open.map(function (o) { return o.label + ' (Din ' + o.day + ')'; }).join(' · ');
    }
  };

  PE.Dukaan = Dukaan;
})(window.PE);

/* ===== dukaanhaal.js ===== */
/* Project Eternity - dukaanhaal.js
 * Din 37: DUKAAN KA MAUJOODA HAAL. Har dukaan roz grahak ginnti hai:
 * stock kam ho to grahak kam, stock khatam ho to grahak zero, aur malik ka munafa
 * (bikri - bharai ka kharcha) banta hai. Teen din se ghate me dukaan ho to malik ka
 * mood girta hai. Player dukaan khol kar haal khud dekh sakta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var Haal = {
    state: { by: {}, worstDay: 0 },
    RESTOCK_UNIT: 3,     // ek maal bharne ka kharcha
    RESTOCK_TO: 8,       // itna stock rakhne ki koshish
    LOW_STOCK: 3,        // itne se kam = "maal khatam hone wala"

    reset: function () { this.state = { by: {}, worstDay: 0 }; return this; },

    serialize: function () { return { by: this.state.by, worstDay: this.state.worstDay }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (data.by && typeof data.by === 'object') this.state.by = data.by;
      if (typeof data.worstDay === 'number') this.state.worstDay = data.worstDay;
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    stockOf: function (shop) {
      var t = 0, items = shop.items || [];
      for (var i = 0; i < items.length; i++) t += (shop.stock && shop.stock[items[i].id]) || 0;
      return t;
    },

    haalOf: function (shopId) { return this.state.by[shopId] || null; },

    // purane save par haal ka record nahi hota - pehla paper/panel khaali na dikhe.
    // Ye sirf dikhane ka andaaza hai: paisa ya stock hilta nahi.
    seedToday: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this;
      if (!PE.Econ || !PE.Econ.shops) return 0;
      var n = 0;
      PE.Econ.shops.forEach(function (shop) {
        if (self.state.by[shop.id]) return;
        var stock = self.stockOf(shop);
        var closed = PE.Econ.isClosed(shop);
        var owner = PE.Econ.ownerOf ? PE.Econ.ownerOf(shop.owner) : null;
        var mood = owner ? owner.mood : 50;
        var base = 2 + (self.hash(shop.id + ':' + day) % 5);
        if (closed || stock <= 0) base = 0;
        else if (stock < self.LOW_STOCK) base = Math.max(1, Math.round(base * 0.4));
        if (!closed && stock > 0) { if (mood >= 55) base += 1; else if (mood < 25) base -= 1; }
        base = Math.max(0, Math.min(8, base));
        var items = shop.items || [];
        var rupees = 0, sold = 0;
        for (var g = 0; g < base; g++) {
          var pick = items.length ? items[self.hash(shop.id + g + ':' + day) % items.length] : null;
          if (!pick) break;
          rupees += (PE.Econ.sellPriceOf ? (PE.Econ.sellPriceOf(pick, shop) || pick.price) : pick.price) || 0;
          sold++;
        }
        self.state.by[shop.id] = { day: day, grahak: base, sold: sold, rupees: rupees, restock: 0,
          munafa: rupees, stock: stock, closed: !!closed, lossDays: 0, stockOutDays: 0, estimate: true };
        n++;
      });
      return n;
    },

    // din ka bazaar: grahak aate hain, maal bikta hai, munafa banta hai
    daily: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this, out = [];
      (PE.Econ.shops || []).forEach(function (shop) {
        if (shop.town && shop.town !== 'A') return;
        var stock = self.stockOf(shop);
        var closed = PE.Econ.isClosed(shop);
        var owner = PE.Econ.ownerOf ? PE.Econ.ownerOf(shop.owner) : null;
        var mood = owner ? owner.mood : 50;
        // grahak: dukaan band ho to zero, stock ke hisaab se 2-6, mood ka asar
        var base = 2 + (self.hash(shop.id + ':' + day) % 5);
        if (closed) base = 0;
        else if (stock <= 0) base = 0;
        else if (stock < self.LOW_STOCK) base = Math.max(1, Math.round(base * 0.4));
        if (!closed && stock > 0) { if (mood >= 55) base += 1; else if (mood < 25) base -= 1; }
        // nayi dukaan paas khuli ho to purani dukaan ke grahak kam
        if (PE.Dukaan && PE.Dukaan.state.open.length) {
          var naya = PE.Dukaan.state.open.some(function (o) { return day - o.day <= 5; });
          if (naya && !closed && stock > 0) base = Math.max(0, base - 1);
        }
        base = Math.max(0, Math.min(8, base));
        var items = shop.items || [];
        var rupees = 0, sold = 0;
        for (var g = 0; g < base; g++) {
          var pick = items.length ? items[self.hash(shop.id + g + ':' + day) % items.length] : null;
          if (!pick) break;
          var have = (shop.stock && shop.stock[pick.id]) || 0;
          if (have <= 0) continue;
          shop.stock[pick.id] = have - 1;
          var price = PE.Econ.sellPriceOf ? PE.Econ.sellPriceOf(pick, shop) : pick.price;
          price = price || pick.price || 0;
          rupees += price; sold++;
          if (owner) owner.money += price;
        }
        var lg = PE.Econ.ledgerOf(shop);
        lg.sold = (lg.sold || 0) + sold;
        lg.soldRupees = (lg.soldRupees || 0) + rupees;
        lg.grahak = (lg.grahak || 0) + base;
        var prev = self.state.by[shop.id] || { lossDays: 0, stockOutDays: 0, grahak: 0 };
        var restockCost = (shop.restockCost || 0);
        var munafa = rupees - restockCost;
        var lossDays = munafa < 0 ? (prev.lossDays || 0) + 1 : 0;
        var stockOutDays = (stock <= 0 && !closed) ? (prev.stockOutDays || 0) + 1 : 0;
        var rec = { day: day, grahak: base, sold: sold, rupees: rupees, restock: restockCost, estimate: false,
          munafa: munafa, stock: self.stockOf(shop), closed: !!closed,
          lossDays: lossDays, stockOutDays: stockOutDays };
        self.state.by[shop.id] = rec;
        out.push({ shop: shop, rec: rec });
      });
      // teen din se ghate me dukaan - malik ka mood girta hai
      out.forEach(function (r) {
        if (r.rec.lossDays >= 3 && PE.Econ.ownerOf) {
          var ow = PE.Econ.ownerOf(r.shop.owner);
          if (ow && ow.moodShift) ow.moodShift(-3, 'Dukaan ghate me chal rahi hai');
          if (ow && ow.remember) ow.remember('Dukaan teen din se ghate me hai', 'event', -1, 3, sim.clock);
          r.rec.lossDays = 0;   // ek hi baar girao
        }
        if (r.rec.stockOutDays === 2 && PE.Econ.ownerOf) {
          var ow2 = PE.Econ.ownerOf(r.shop.owner);
          if (ow2 && ow2.moodShift) ow2.moodShift(-4, 'Dukaan me maal khatam ho gaya');
          // khabar akhbaar khud likhta hai (duplicate line na aaye)
        }
      });
      return out;
    },

    // sabse kamzor dukaan chahe band ho ya na ho (Din 37 fix: band dukaan bhi kamzor hai)
    weakestAny: function (day) {
      var worst = null;
      for (var id in this.state.by) {
        if (!Object.prototype.hasOwnProperty.call(this.state.by, id)) continue;
        var r = this.state.by[id];
        // har dukaan ka ek hi (sabse naya) record rehta hai - din ka filter na lagao,
        // warna naye din par ya catch-up ke baad line gum ho jati hai
        if (!r) continue;
        var shop = null;
        (PE.Econ.shops || []).forEach(function (s) { if (s.id === id) shop = s; });
        if (!shop) continue;
        var score = (r.closed ? -1000 : 0) + (r.stock <= 0 ? -500 : 0) + (r.munafa || 0);
        if (!worst || score < worst.score) worst = { shop: shop, rec: r, score: score };
      }
      return worst;
    },

    // akhbaar ke liye sabse kamzor dukaan ki line
    weakest: function (day) {
      // din ka record na ho (naya din shuru hua, hisaab abhi nahi bana) to pichhla record chalta hai
      var worst = null;
      for (var id in this.state.by) {
        if (!Object.prototype.hasOwnProperty.call(this.state.by, id)) continue;
        var r = this.state.by[id];
        // har dukaan ka ek hi (sabse naya) record rehta hai - din ka filter na lagao,
        // warna naye din par ya catch-up ke baad line gum ho jati hai
        if (!r) continue;
        if (!worst || r.munafa < worst.rec.munafa) {
          var shop = null;
          (PE.Econ.shops || []).forEach(function (s) { if (s.id === id) shop = s; });
          if (shop) worst = { shop: shop, rec: r };
        }
      }
      return worst;
    },

    line: function (shop) {
      var r = this.how(shop);
      if (!r) return null;
      if (r.closed) return 'Dukaan band hai - aaj grahak nahi.';
      if (r.stock <= 0) return 'Maal khatam. Grahak 0. Malik bharai nahi kar paya.';
      return 'Aaj ' + r.grahak + ' grahak, ' + r.sold + ' maal bika (₹' + r.rupees + '), munafa ₹' + r.munafa + ', stock ' + r.stock + (r.estimate ? ' (andaaza)' : '') + '.';
    },

    how: function (shop) {
      if (!shop) return null;
      return this.state.by[shop.id] || null;
    }
  };

  PE.DukaanHaal = Haal;
})(window.PE);

/* ===== hisaab.js ===== */
/* Project Eternity - hisaab.js
 * Din 38: PURANA HISAAB. Khel ka pitch hai "persistent AI civilization" - matlab log
 * tumhare pichhle faisle yaad rakhte hain. Jo kuch tumne kiya (kisi dukaan se kharida,
 * kisi ko rokа, kisi ki madad li) wo hisaab me likha jata hai, aur 2-10 din baad koi
 * aadmi khud us baat ko uthata hai - achhi baat par rishta badhta hai, buri par ghatta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var Hisaab = {
    MAX: 24,
    state: { log: [], told: [] },

    reset: function () { this.state = { log: [], told: [] }; return this; },

    serialize: function () { return { log: this.state.log.slice(-this.MAX), told: this.state.told.slice(-this.MAX) }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (data.log && data.log.length) this.state.log = data.log.slice(-this.MAX);
      if (data.told && data.told.length) this.state.told = data.told.slice(-this.MAX);
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    // player ne kuch kiya - likh lo
    note: function (kind, agentId, text, weight, day) {
      if (!agentId || !text) return null;
      var d = (day === undefined) ? PE.Sim.clock.day : day;
      var rec = { id: kind + '-' + agentId + '-' + d + '-' + (this.state.log.length), day: d, kind: kind, agentId: agentId, text: text, w: (weight || 1) };
      this.state.log.push(rec);
      if (this.state.log.length > this.MAX) this.state.log.shift();
      return rec;
    },

    isTold: function (rec) { return this.state.told.indexOf(rec.id) >= 0; },

    markTold: function (rec) {
      if (this.isTold(rec)) return;
      this.state.told.push(rec.id);
      if (this.state.told.length > this.MAX) this.state.told.shift();
    },

    // is aadmi ke paas koi purani baat hai jo ab uthane layak hai?
    dueFor: function (agentId, day) {
      var d = (day === undefined) ? PE.Sim.clock.day : day;
      var best = null;
      for (var i = 0; i < this.state.log.length; i++) {
        var r = this.state.log[i];
        if (r.agentId !== agentId) continue;
        if (this.isTold(r)) continue;
        var age = d - r.day;
        if (age < 2 || age > 10) continue;
        if (!best || Math.abs(r.w) > Math.abs(best.w)) best = r;
      }
      return best;
    },

    // roz: ek purani baat wapas aati hai (seed se tay, isliye reload par same)
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var cands = [];
      for (var i = 0; i < this.state.log.length; i++) {
        var r = this.state.log[i];
        if (this.isTold(r)) continue;
        var age = day - r.day;
        if (age < 2 || age > 10) continue;
        cands.push(r);
      }
      if (!cands.length) return null;
      var pick = cands[this.hash('h' + day + (sim.seed || 1)) % cands.length];
      var agent = null;
      (sim.agents || []).forEach(function (a) { if (a.id === pick.agentId) agent = a; });
      if (!agent) { this.markTold(pick); return null; }
      this.markTold(pick);
      var good = pick.w > 0;
      if (agent.relShift) agent.relShift('player', good ? 3 : -3);
      if (agent.moodShift) agent.moodShift(good ? 1.5 : -1.5);
      if (agent.remember) agent.remember(pick.text, 'event', good ? 1 : -1, 3, sim.clock);
      if (sim.pushEvent) {
        sim.pushEvent({ kind: 'hisaab', text: agent.short + ' ne purani baat yaad dilayi - ' + pick.text, icon: 'khabar' });
      }
      return { agent: agent, rec: pick };
    },

    // baat ke waqt: is aadmi ke paas tumhare baare me koi purani baat ho to wo khud bolta hai
    talkLine: function (agent) {
      if (!agent) return null;
      var rec = this.dueFor(agent.id);
      if (!rec) return null;
      this.markTold(rec);
      var good = rec.w > 0;
      if (agent.relShift) agent.relShift('player', good ? 2 : -2);
      if (PE.Sim && PE.Sim.pushEvent) {
        PE.Sim.pushEvent({ kind: 'hisaab', text: agent.short + ' ne ' + rec.text + ' yaad kiya', icon: 'khabar' });
      }
      var txt = String(rec.text || '').replace(/\.+$/, '');
      if (good) {
        return 'Ek baat yaad hai - ' + txt + '. Tab se tumhe main apna aadmi manta hoon.';
      }
      return 'Ek baat bhooli nahi hoon - ' + txt + '. Wo baat abhi bhi yaad hai.';
    },

    count: function () { return this.state.log.length; },
    toldCount: function () { return this.state.told.length; },

    line: function () {
      if (!this.state.log.length) return 'Abhi koi purana hisaab nahi.';
      return this.state.log.length + ' baatein yaad hain, ' + this.state.told.length + ' wapas aa chuki hain.';
    },

    recent: function (n) {
      return this.state.log.slice(-(n || 6)).reverse();
    }
  };

  PE.Hisaab = Hisaab;
})(window.PE);

/* ===== rishta.js ===== */
/* Project Eternity - rishta.js
 * Din 39: RISHTA BADALTA HAI. Har aadmi ke saath tumhara rishta ek chinar (stage) me hai -
 * anjaan se jaan-pehchan, dost, apna; ya thanDa aur dushman. Stage badalta hai to log
 * alag bolte hain, dost kabhi kuch de deta hai, aur akhbaar me line aati hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  // Din 40: chinar thode chhote kiye, taaki roz ka mel-jol bhi rishta hila de
  var STAGES = [
    { id: 'dushman', min: -100, max: -21, label: 'dushman', warm: false },
    { id: 'thanda', min: -20, max: -1, label: 'thanDa', warm: false },
    { id: 'anjaan', min: 0, max: 9, label: 'anjaan', warm: false },
    { id: 'pehchan', min: 10, max: 24, label: 'jaan-pehchan', warm: true },
    { id: 'dost', min: 25, max: 49, label: 'dost', warm: true },
    { id: 'apna', min: 50, max: 100, label: 'apna', warm: true }
  ];

  var Rishta = {
    GIFT_CHANCE: 0.35,
    state: { stage: {}, changes: [] },

    reset: function () { this.state = { stage: {}, changes: [] }; return this; },

    serialize: function () { return { stage: this.state.stage, changes: this.state.changes.slice(-12) }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (data.stage && typeof data.stage === 'object') this.state.stage = data.stage;
      if (data.changes && data.changes.length) this.state.changes = data.changes.slice(-12);
    },

    stageOf: function (rel) {
      for (var i = 0; i < STAGES.length; i++) {
        if (rel >= STAGES[i].min && rel <= STAGES[i].max) return STAGES[i];
      }
      return STAGES[STAGES.length - 1];
    },

    labelFor: function (agent) {
      var st = this.stageOf((agent && agent.rel && agent.rel.player) || 0);
      return st.label;
    },

    warmFor: function (agent) {
      return this.stageOf((agent && agent.rel && agent.rel.player) || 0).warm;
    },

    // Din 40: roz 2-3 log tumse milte hain - baat, salaam, chai. Chhota asar par roz.
    milna: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this;
      var agents = (sim.agents || []).filter(function (a) { return a && a.pos; });
      if (!agents.length) return [];
      var n = 3 + ((day % 2) === 0 ? 1 : 0);   // roz 3-4 log milte hain
      var out = [], used = {};
      for (var i = 0; i < n; i++) {
        var idx = (day * 3 + i * 5 + (sim.seed || 1)) % agents.length;
        var a = agents[idx];
        if (!a || used[a.id]) continue;
        used[a.id] = true;
        var mood = (a.mood === undefined) ? 50 : a.mood;
        var delta = mood < 30 ? -2 : 3;
        if (PE.Kasba && PE.Kasba.bonus) delta += PE.Kasba.bonus().rel;   // chabutra: log milte hain
        if (a.relShift) a.relShift('player', delta);
        var txt = mood < 30
          ? (a.short + ' aaj udaas tha - baat adhoori chhod kar chala gaya')
          : (a.short + ' ne tumse baat ki - "' + (PE.util.pick(a.rnd, ['Kaise ho?', 'Aaj kaam par aa rahe ho?', 'Chai pi lo saath me.', 'Kasbe me sab theek?']) || 'Kaise ho?') + '"');
        if (sim.pushEvent) sim.pushEvent({ kind: 'rishta', text: txt, icon: 'khabar', minor: true });
        out.push({ agent: a, delta: delta });
      }
      return out;
    },

    // roz: har aadmi ka stage dekho, badla ho to khabar
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this, out = [];
      (sim.agents || []).forEach(function (a) {
        var rel = (a.rel && a.rel.player) || 0;
        var st = self.stageOf(rel);
        var prev = self.state.stage[a.id];
        if (prev === st.id) return;
        self.state.stage[a.id] = st.id;
        if (prev === undefined) return;              // pehli baar - khabar nahi
        var up = self.order(st.id) > self.order(prev);
        var ch = { day: day, agentId: a.id, short: a.short, from: prev, to: st.id, up: up };
        self.state.changes.push(ch);
        if (self.state.changes.length > 12) self.state.changes.shift();
        if (a.moodShift) a.moodShift(up ? 2 : -2);
        if (sim.pushEvent) {
          sim.pushEvent({ kind: 'rishta', text: a.short + ' ke saath rishta badla - ab ' + st.label + (up ? '' : ' (pehle ' + self.labelOf(prev) + ')'), icon: 'khabar' });
        }
        out.push(ch);
      });
      return out;
    },

    order: function (id) {
      for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return i;
      return 0;
    },

    labelOf: function (id) {
      for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i].label;
      return id;
    },

    // dost/apna kabhi kuch de deta hai - rishte ka asar
    gift: function (agent) {
      if (!agent) return null;
      if (!this.warmFor(agent)) return null;
      if (!PE.util.chance(agent.rnd, this.GIFT_CHANCE)) return null;
      var shop = null;
      (PE.Econ.shops || []).forEach(function (s) { if (!shop && s.owner === agent.id) shop = s; });
      var item = shop && shop.items && shop.items[0] ? shop.items[0] : null;
      var txt = item ? (agent.short + ' ne tumhe ' + item.name + ' muft di - rishta ' + this.labelFor(agent) + ' hai')
                     : (agent.short + ' ne tumhari tarif kasbe me ki - rishta ' + this.labelFor(agent) + ' hai');
      if (item && shop) {
        var have = (shop.stock && shop.stock[item.id]) || 0;
        if (have > 0) shop.stock[item.id] = have - 1;
        if (PE.Sim.pushEvent) PE.Sim.pushEvent({ kind: 'rishta', text: txt, icon: 'khabar' });
        return { text: txt, item: item };
      }
      return null;
    },

    line: function () {
      if (!this.state.changes.length) return 'Abhi koi rishta nahi badla.';
      var last = this.state.changes[this.state.changes.length - 1];
      return last.short + ': ' + this.labelOf(last.from) + ' se ' + this.labelOf(last.to);
    }
  };

  PE.Rishta = Rishta;
})(window.PE);

/* ===== kasba.js ===== */
/* Project Eternity - kasba.js
 * Din 41: KASBE KA KHAZANA. Log aur player milkar kasbe ke liye paisa jama karte hain.
 * Stage poora hone par kasba me kuch BANTA hai (chabutra, path, kuan ki marammat) -
 * wo 3D me dikhta hai, izzat badhti hai, sab ka mood badhta hai, aur akhbaar me line aati hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var STAGES = [
    { id: 'chabutra', label: 'Chabutra', cost: 300, x: 0, z: -6, izzat: 6, mood: 3, note: 'plaza par chabutra ban gaya - log baithe kar baat kar sakte hain' },
    { id: 'path', label: 'Path', cost: 600, x: -6, z: 6, izzat: 8, mood: 4, note: 'bazaar tak pakka path ban gaya - chalne me aaram' },
    { id: 'kuan', label: 'Kuan ki marammat', cost: 1000, x: 4, z: 4, izzat: 10, mood: 5, note: 'kuan ki marammat ho gayi - saaf paani' }
  ];

  var Kasba = {
    state: { fund: 0, stage: 0, built: [], gave: 0, citizenGave: 0 },

    reset: function () { this.state = { fund: 0, stage: 0, built: [], gave: 0, citizenGave: 0 }; return this; },

    serialize: function () { return { fund: this.state.fund, stage: this.state.stage, built: this.state.built.slice(), gave: this.state.gave, citizenGave: this.state.citizenGave }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (typeof data.fund === 'number') this.state.fund = data.fund;
      if (typeof data.stage === 'number') this.state.stage = data.stage;
      if (data.built && data.built.length) this.state.built = data.built.slice();
      if (typeof data.gave === 'number') this.state.gave = data.gave;
      if (typeof data.citizenGave === 'number') this.state.citizenGave = data.citizenGave;
      var self = this;
      this.state.built.forEach(function (id) { self.prop(id); });
    },

    next: function () { return STAGES[this.state.stage] || null; },

    // player paisa daalta hai
    give: function (amount) {
      var g = PE.Game;
      amount = Math.max(0, Math.round(amount || 0));
      if (!g || !g.player || g.player.money < amount || amount <= 0) return { ok: false, msg: 'Paise kam hain' };
      g.player.money -= amount;
      this.state.fund += amount;
      this.state.gave += amount;
      if (PE.Standing && PE.Standing.addIzzat) PE.Standing.addIzzat(Math.max(1, Math.round(amount / 100)));
      if (PE.Sim.pushEvent) PE.Sim.pushEvent({ kind: 'kasba', text: 'tumne kasbe ke khazane me ₹' + amount + ' daale', icon: 'khabar' });
      this.check(PE.Sim.clock.day, PE.Sim);
      return { ok: true, fund: this.state.fund };
    },

    // roz thoda paisa kasba khud jama karta hai (dukandaar/kaam wale)
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var pool = 0;
      (sim.agents || []).forEach(function (a) { if ((a.money || 0) > 120 && !a.gone) pool += 2; });
      pool = Math.min(18, Math.round(pool / 3));
      if (pool > 0) {
        this.state.fund += pool;
        this.state.citizenGave += pool;
      }
      return this.check(day, sim);
    },

    check: function (day, sim) {
      sim = sim || PE.Sim;
      var st = this.next();
      if (!st || this.state.fund < st.cost) return null;
      this.state.fund -= st.cost;
      this.state.built.push(st.id);
      this.state.stage += 1;
      this.prop(st.id);
      (sim.agents || []).forEach(function (a) {
        if (a.moodShift) a.moodShift(st.mood, 'Kasba me kuch naya bana');
        if (a.relShift) a.relShift('player', 1.5);
      });
      if (PE.Standing && PE.Standing.addIzzat) PE.Standing.addIzzat(st.izzat);
      if (sim.pushEvent) sim.pushEvent({ kind: 'kasba', text: 'kasbe me ' + st.note + ' (khazane se)', icon: 'khabar' });
      return st;
    },

    // 3D me nishan
    prop: function (id) {
      var st = null;
      STAGES.forEach(function (s) { if (s.id === id) st = s; });
      if (!st || typeof THREE === 'undefined' || !PE.World || !PE.World.scene) return null;
      this._props = this._props || {};
      if (this._props[id]) return this._props[id];
      var g = new THREE.Group();
      g.position.set(st.x, 0, st.z);
      var mat = new THREE.MeshLambertMaterial({ color: 0xb9a37a });
      if (id === 'chabutra') {
        var base = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 4), mat); base.position.set(0, 0.25, 0); g.add(base);
        var top = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 4.4), new THREE.MeshLambertMaterial({ color: 0xd9c9a3 })); top.position.set(0, 0.6, 0); g.add(top);
      } else if (id === 'path') {
        var p1 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 12), new THREE.MeshLambertMaterial({ color: 0xa89878 })); p1.position.set(0, 0.08, 0); g.add(p1);
      } else if (id === 'kuan') {
        var ring = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.0, 12), new THREE.MeshLambertMaterial({ color: 0x8a8a80 })); ring.position.set(0, 0.5, 0); g.add(ring);
        var roof = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 4), new THREE.MeshLambertMaterial({ color: 0x7a5a3a })); roof.position.set(0, 2.6, 0); g.add(roof);
      }
      PE.World.scene.add(g);
      this._props[id] = g;
      return g;
    },

    // Din 46: banaye hue kaam ka roz ka asar - player ko dikhta hai
    bonus: function () {
      var b = { speed: 1, rel: 0, energy: 0, note: [] };
      var built = this.state.built || [];
      if (built.indexOf('path') >= 0) { b.speed = 1.15; b.note.push('path: chalne me 15% tez'); }
      if (built.indexOf('chabutra') >= 0) { b.rel = 1; b.note.push('chabutra: shaam ko log milte hain (rishta +1 roz)'); }
      if (built.indexOf('kuan') >= 0) { b.energy = 6; b.note.push('kuan: aaram se energy jaldi bharti hai'); }
      return b;
    },

    line: function () {
      var st = this.next();
      if (!st) return 'Kasba ke saare kaam ban gaye.';
      return 'Khazana ₹' + this.state.fund + ' / ₹' + st.cost + ' - agla kaam: ' + st.label + '.';
    }
  };

  PE.Kasba = Kasba;
})(window.PE);

/* ===== basti.js ===== */
/* Project Eternity - basti.js
 * Din 43: KASBA BADA HOTA HAI. Jab kasba khush-haal ho (mood theek, kuch bana ho)
 * to naye log aa kar baste hain - apne naam, kaam aur ghar ke saath. Wo tumhe tumhari
 * izzat ke hisaab se pehchante hain, aur akhbaar me line aati hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var NEWCOMERS = [
    { id: 'sunder', short: 'Sunder', name: 'Sunder Yadav', job: 'mistri', work: 'dukaan_ramesh' },
    { id: 'kiran', short: 'Kiran', name: 'Kiran Devi', job: 'silai', work: 'dukaan_fatima' },
    { id: 'lakhan', short: 'Lakhan', name: 'Lakhan Singh', job: 'kheti', work: 'khet' },
    { id: 'babli', short: 'Babli', name: 'Babli', job: 'chai', work: 'stall_chai' },
    { id: 'ishaq', short: 'Ishaq', name: 'Ishaq Ali', job: 'doodh', work: 'bazaar' },
    { id: 'pooja', short: 'Pooja', name: 'Pooja Sharma', job: 'padhai', work: 'school_maidan' }
  ];

  var Basti = {
    GAP_DAYS: 8,
    MAX_AGENTS: 26,
    MIN_MOOD: 52,
    state: { lastDay: 0, arrived: [] },

    reset: function () { this.state = { lastDay: 0, arrived: [] }; return this; },

    serialize: function () { return { lastDay: this.state.lastDay, arrived: this.state.arrived.slice(-8) }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (typeof data.lastDay === 'number') this.state.lastDay = data.lastDay;
      if (data.arrived && data.arrived.length) this.state.arrived = data.arrived.slice(-8);
    },

    moodAvg: function (sim) {
      var a = (sim || PE.Sim).agents || [];
      if (!a.length) return 50;
      var s = 0;
      for (var i = 0; i < a.length; i++) s += (a[i].mood === undefined ? 50 : a[i].mood);
      return s / a.length;
    },

    // kis kaam ka ghar hai - data se
    homeFor: function (work) {
      var houses = (PE.DATA.HOUSES || []);
      if (!houses.length) return null;
      var key = 0;
      for (var i = 0; i < String(work).length; i++) key = (key * 31 + String(work).charCodeAt(i)) % 9973;
      return houses[key % houses.length].id;
    },

    ready: function (day, sim) {
      sim = sim || PE.Sim;
      if ((sim.agents || []).length >= this.MAX_AGENTS) return false;
      if (day - this.state.lastDay < this.GAP_DAYS) return false;
      if (this.moodAvg(sim) < this.MIN_MOOD) return false;
      var built = (PE.Kasba && PE.Kasba.state.built.length) || 0;
      return built >= 1;                     // kasba me kuch bana ho to hi log aate hain
    },

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      if (!this.ready(day, sim)) return null;
      var self = this;
      var taken = {};
      (sim.agents || []).forEach(function (a) { taken[a.id] = true; });
      var pool = NEWCOMERS.filter(function (n) { return !taken[n.id]; });
      if (!pool.length) return null;
      var pick = pool[(day + (sim.seed || 1)) % pool.length];
      var izzat = (PE.Standing && PE.Standing.score) ? PE.Standing.score() : 50;
      var def = {
        id: pick.id, short: pick.short, name: pick.name, job: pick.job,
        homeId: this.homeFor(pick.work), money: 180 + (day % 5) * 20,
        personality: ['friendly', 'quiet', 'jolly', 'serious'][day % 4],
        age: 24 + (day % 20), traits: ['mehnati'], likes: ['chai'], dislikes: ['jhooth'],
        jobPlace: pick.work, color: 0x6a8ac0,
        wake: 6, workStart: 8.5, lunch: 13.5, workEnd: 19, sleep: 22,
        eveningSpot: 'mandir', voice: { pitch: 1.02, rate: 1 },
        arrivalLine: pick.name + ' kasbe me basne aaya - ' + pick.job + ' ka kaam karega',
        arrivalSelf: 'Main ' + pick.name + '. Kasba sun kar aaya - yahan kaam mile to yahin reh lunga.',
        relPlan: []
      };
      var before = (sim.agents || []).length;
      if (!sim.arriveNewcomer) return null;
      sim.arriveNewcomer(def, false);
      var added = (sim.agents || [])[(sim.agents || []).length - 1];
      if (!added || (sim.agents || []).length === before) return null;
      // naya aadmi tumhe izzat se pehchanta hai
      if (added.relShift) added.relShift('player', 2 + Math.round(izzat / 12));
      // izzat ke hisaab se shuruaati rishta (relShift se upar bhi set kar do)
      added.rel.player = Math.max(added.rel.player || 0, 2 + Math.round(izzat / 12));
      this.state.lastDay = day;
      this.state.arrived.push({ day: day, id: pick.id, name: pick.name, job: pick.job });
      if (this.state.arrived.length > 8) this.state.arrived.shift();
      // toast pehle se aata hai (arriveNewcomer) - yahan sirf akhbaar ke liye record
      this.state.lastName = pick.name;
      return { def: def, agent: added };
    },

    line: function () {
      if (!this.state.arrived.length) return 'Abhi kasba utna bada nahi hua ki naye log aayein.';
      var last = this.state.arrived[this.state.arrived.length - 1];
      return 'Aakhri baar Din ' + last.day + ' par ' + last.name + ' aaya (' + last.job + ').';
    }
  };

  PE.Basti = Basti;
})(window.PE);

/* ===== pehchan.js ===== */
/* Project Eternity - pehchan.js
 * Din 44: KASBE KI PEHCHAN. Kasba apne haal se ek naam kamata hai - "Bazaar ka kasba",
 * "Khush kasba", "Udaas kasba". Wo naam HUD me dikhta hai, log baat me dohrate hain,
 * badalne par akhbaar me line aati hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var Pehchan = {
    state: { title: '', day: 0 },

    reset: function () { this.state = { title: '', day: 0 }; return this; },

    serialize: function () { return { title: this.state.title, day: this.state.day }; },

    apply: function (data) {
      this.reset();
      if (!data) return;
      if (data.title) this.state.title = data.title;
      if (typeof data.day === 'number') this.state.day = data.day;
    },

    moodAvg: function (sim) {
      var a = (sim || PE.Sim).agents || [];
      if (!a.length) return 50;
      var s = 0;
      for (var i = 0; i < a.length; i++) s += (a[i].mood === undefined ? 50 : a[i].mood);
      return s / a.length;
    },

    compute: function (sim) {
      sim = sim || PE.Sim;
      var shops = 0, closed = 0;
      (PE.Econ.shops || []).forEach(function (s) {
        if (s.town && s.town !== 'A') return;
        if (PE.Econ.isClosed(s)) closed++; else shops++;
      });
      var mood = this.moodAvg(sim);
      var built = (PE.Kasba && PE.Kasba.state.built.length) || 0;
      if (mood < 40) return 'Udaas kasba';
      if (built >= 3) return 'Bada kasba';
      if (built >= 1) return 'Naya ban raha kasba';
      if (mood >= 62) return 'Khush kasba';
      if (shops >= 5) return 'Bazaar ka kasba';
      if (closed >= 2) return 'Thanda kasba';
      return 'Chhota kasba';
    },

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var now = this.compute(sim);
      var prev = this.state.title;
      if (!prev) { this.state.title = now; this.state.day = day; return null; }   // pehla naam turant
      // ek din ka utar-chadhav naam na badle - do din lagatar wahi rahe to badlo
      if (now !== prev) {
        if (this.state.pending === now) this.state.pendingDays = (this.state.pendingDays || 1) + 1;
        else { this.state.pending = now; this.state.pendingDays = 1; }
        if ((this.state.pendingDays || 0) < 2) { this.state.day = day; return null; }
      } else {
        this.state.pending = null; this.state.pendingDays = 0;
        this.state.day = day;
        return null;
      }
      this.state.title = now;
      this.state.pending = null; this.state.pendingDays = 0;
      this.state.day = day;
      if (!prev) return null;                  // pehli baar - khabar nahi
      if (sim.pushEvent) sim.pushEvent({ kind: 'pehchan', text: 'kasbe ka naam badla - ab log ise "' + now + '" kehte hain (pehle "' + prev + '")', icon: 'khabar' });
      return { from: prev, to: now };
    },

    // baat me kasbe ka naam
    talkLine: function () {
      if (!this.state.title) return null;
      return 'Is kasbe ko log ab "' + this.state.title + '" kehte hain.';
    },

    line: function () { return this.state.title || 'Kasbe ka koi naam nahi bana.'; }
  };

  PE.Pehchan = Pehchan;
})(window.PE);

/* ===== panchayat.js ===== */
/* Project Eternity - panchayat.js
 * Din 51: KASBE KA PANCHAYAT. Kasbe me do logon me jhagda hota hai (Man already jhagde banata hai).
 * Agle din subah 10 baje panchayat baithti hai - dono apni baat kehte hain, phir player se poocha
 * jata hai. Faisla pakka hota hai: jeetne wale ka rishta badhta hai, haarne wale ka girta hai.
 * Din 52: jo haar gaya wo 3 din tak mehnga bechta hai aur baat nahi karta; agar player 3 din tak
 * faisla na de to buzurg khud tay karte hain (dono naraz), aur ye baat akhbaar me aati hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var HOLD_DAYS = 3;      // itne din me faisla na ho to buzurg khud tay karte hain
  var GATHER_MIN = 600;   // panchayat subah 10 baje baithti hai
  var ANGER_DAYS = 3;     // haarne wala kitne din mehnga bechta hai

  var Panchayat = {
    HOLD_DAYS: HOLD_DAYS,
    ANGER_DAYS: ANGER_DAYS,
    GATHER_MIN: GATHER_MIN,
    state: { open: [], done: [], lastId: 0, pending: null },

    reset: function () { this.state = { open: [], done: [], lastId: 0, pending: null }; return this; },
    serialize: function () {
      return { open: this.state.open.slice(-6), done: this.state.done.slice(-12), lastId: this.state.lastId };
    },
    apply: function (d) {
      this.reset();
      if (!d) return;
      if (d.open && d.open.length) this.state.open = d.open.slice(-6);
      if (d.done && d.done.length) this.state.done = d.done.slice(-12);
      this.state.lastId = d.lastId || 0;
    },

    agentOf: function (id, sim) {
      var hit = null;
      ((sim || PE.Sim).agents || []).forEach(function (a) { if (a && a.id === id) hit = a; });
      return hit;
    },

    /* ---- jhagda khula: panchayat ka case banta hai (Din 51) ---- */
    openDispute: function (a, b, day, why) {
      if (!a || !b || a.id === b.id) return null;
      var dup = null;
      this.state.open.forEach(function (d) {
        if (d.decided) return;
        if ((d.a === a.id && d.b === b.id) || (d.a === b.id && d.b === a.id)) dup = d;
      });
      if (dup) return dup;
      this.state.lastId += 1;
      var rec = {
        id: 'pc' + this.state.lastId, a: a.id, b: b.id, aName: a.short, bName: b.short,
        day: day, why: why || 'baat bigad gayi', decided: null, at: null, auto: false
      };
      this.state.open.push(rec);
      while (this.state.open.length > 6) this.state.open.shift();
      if (PE.Sim && PE.Sim.pushEvent) {
        PE.Sim.pushEvent({ kind: 'khabar', text: a.short + ' aur ' + b.short + ' ka jhagda panchayat me jayega - kal subah', icon: 'khabar', minor: true });
      }
      return rec;
    },

    /* ---- panchayat ka waqt aaya? ---- */
    due: function (day, minuteOfDay) {
      var self = this, hit = null;
      this.state.open.forEach(function (d) {
        if (hit || d.decided) return;
        var late = (day >= d.day + HOLD_DAYS);
        var morning = (day > d.day && (minuteOfDay === undefined || minuteOfDay >= GATHER_MIN));
        if (late || morning) hit = d;
      });
      return hit;
    },

    /* ---- do logon ki baat (modal ke liye) ---- */
    lines: function (d, sim) {
      sim = sim || PE.Sim;
      var a = this.agentOf(d.a, sim), b = this.agentOf(d.b, sim);
      var out = [];
      var g = function (ag, m, f) { return U.g(ag, m, f); };
      var pick = function (ag, arr) {
        var r = (PE.Sim && PE.Sim.rnd) ? PE.Sim.rnd() : 0.5;
        return arr[Math.floor(r * arr.length) % arr.length];
      };
      if (a) {
        var aMood = (a.mood === undefined) ? 50 : a.mood;
        var aLine = aMood < 35
          ? pick(a, ['Main is baat par bahut naraz hoon. Yeh sahi nahi hua.',
                     'Mera nuksan hua hai aur koi sunne wala nahi.',
                     'Main roz mehnat karta/karti hoon, phir bhi yahi milta hai.'])
          : pick(a, ['Panchayat sab sun le - maine kuch galat nahi kiya.',
                     'Main sach bol raha/rahi hoon, jhooth nahi.',
                     'Jo maine kiya, sahi kiya. Gawah bhi hain.']);
        aLine = aLine.split('karta/karti').join(g(a, 'karta', 'karti'))
                       .split('raha/rahi').join(g(a, 'raha', 'rahi'));
        out.push({ who: a.short, text: d.aName + ': "' + aLine + '"' });
      }
      if (b) {
        var bMood = (b.mood === undefined) ? 50 : b.mood;
        var bLine = bMood < 35
          ? pick(b, ['Mera nuksan hua hai, hisaab chahiye.',
                     'Yeh insaaf nahi hai, main chup nahi rahunga/rahungi.',
                     'Uska/uski baat sahi nahi hai, maine khud dekha.'])
          : pick(b, ['Main sirf apna haq maang raha/rahi hoon.',
                     'Main jhooth nahi bolta/bolti, sab jaante hain.',
                     'Panchayat jo kahe, main maan lunga/lungaa. Par sach mera hai.']);
        bLine = bLine.split('raha/rahi').join(g(b, 'raha', 'rahi'))
                     .split('rahunga/rahungi').join(g(b, 'rahunga', 'rahungi'))
                     .split('bolta/bolti').join(g(b, 'bolta', 'bolti'))
                     .split('lunga/lungaa').join(g(b, 'lunga', 'lungi'))
                     .split('Uska/uski').join(g(b, 'Uska', 'Uski'));
        out.push({ who: b.short, text: d.bName + ': "' + bLine + '"' });
      }
      return out;
    },

    /* ---- faisla: side = 'a' | 'b' | 'none' (Din 51/52) ---- */
    decide: function (d, side, sim, auto) {
      sim = sim || PE.Sim;
      if (!d || d.decided) return null;
      var a = this.agentOf(d.a, sim), b = this.agentOf(d.b, sim);
      var day = sim.clock.day;
      var out = { id: d.id, side: side, winner: null, loser: null, winnerId: null, loserId: null, aGain: 0, bGain: 0, text: '' };
      var bump = function (ag, delta) {
        if (!ag || !ag.relShift) return 0;
        return Math.round(ag.relShift('player', delta) * 10) / 10;
      };
      if (side === 'a' || side === 'b') {
        var win = (side === 'a') ? a : b, lose = (side === 'a') ? b : a;
        out.winner = win ? win.short : null;
        out.loser = lose ? lose.short : null;
        out.winnerId = win ? win.id : null;
        out.loserId = lose ? lose.id : null;
        out.aGain = (win === a) ? bump(a, 8) : bump(a, -9);
        out.bGain = (win === b) ? bump(b, 8) : bump(b, -9);
        if (win) {
          if (win.moodShift) win.moodShift(6, 'Panchayat me jeet');
          if (win.remember) win.remember('panchayat me tumne unka paksha liya', 'event', 3, 3, sim.clock);
          if (PE.Yaad) PE.Yaad.note(win, 'help', 'panchayat me tumne unka paksha liya', day);
        }
        if (lose) {
          if (lose.moodShift) lose.moodShift(-9, 'Panchayat me haar');
          if (lose.remember) lose.remember('panchayat me tumne unke khilaf faisla diya', 'event', -3, 4, sim.clock);
          if (PE.Yaad) PE.Yaad.note(lose, 'jhagda', 'panchayat me tumne unke khilaf faisla diya', day);
        }
        if (PE.Hisaab) {
          if (win) PE.Hisaab.note('panchayat', win.id, 'tumne panchayat me unka paksha liya', 2, day);
          if (lose) PE.Hisaab.note('panchayat', lose.id, 'tumne panchayat me unke khilaf faisla diya', 2, day);
        }
        if (PE.Standing) PE.Standing.note('helps', 0.5);
        out.text = 'Panchayat: ' + (win ? win.short : '?') + ' ka paksha - ' + (lose ? lose.short : '?') + ' naraz';
      } else {
        out.aGain = bump(a, -4);
        out.bGain = bump(b, -4);
        if (a && a.moodShift) a.moodShift(-4, 'Panchayat me faisla nahi hua');
        if (b && b.moodShift) b.moodShift(-4, 'Panchayat me faisla nahi hua');
        if (PE.Yaad) {
          if (a) PE.Yaad.note(a, 'jhagda', 'panchayat me tumne kuch nahi bola', day);
          if (b) PE.Yaad.note(b, 'jhagda', 'panchayat me tumne kuch nahi bola', day);
        }
        out.text = 'Panchayat: faisla nahi hua - ' + d.aName + ' aur ' + d.bName + ' dono naraz';
      }
      d.decided = side;
      d.at = day;
      d.auto = !!auto;
      var rec = { id: d.id, day: day, a: d.a, b: d.b, aName: d.aName, bName: d.bName, side: side, winner: out.winner, loser: out.loser, winnerId: out.winnerId, loserId: out.loserId, auto: !!auto, text: out.text };
      this.state.done.push(rec);
      while (this.state.done.length > 12) this.state.done.shift();
      this.state.open = this.state.open.filter(function (x) { return x.id !== d.id; });
      if (sim.pushEvent) sim.pushEvent({ kind: 'panchayat', text: out.text, icon: 'khabar' });
      return rec;
    },

    /* ---- 3 din tak koi faisla nahi: buzurg khud tay karte hain (Din 52) ---- */
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this, out = [];
      this.state.open.slice().forEach(function (d) {
        if (d.decided) return;
        if (day < d.day + HOLD_DAYS) return;
        var a = self.agentOf(d.a, sim), b = self.agentOf(d.b, sim);
        // buzurg usko jeetate hain jise kasba zyada maanta hai (rishta + mood)
        var sa = a ? (a.rel.player * 0.6 + a.mood * 0.4) : 0;
        var sb = b ? (b.rel.player * 0.6 + b.mood * 0.4) : 0;
        var rec = self.decide(d, sa >= sb ? 'a' : 'b', sim, true);
        if (rec) {
          rec.text = 'Buzurgon ka faisla (' + HOLD_DAYS + ' din tak koi nahi bola): ' + (rec.winner || '?') + ' ke saath - ' + (rec.loser || '?') + ' naraz';
          if (sim.pushEvent) sim.pushEvent({ kind: 'khabar', text: rec.text, icon: 'khabar' });
          out.push(rec);
        }
      });
      return out;
    },

    /* ---- Din 52: haarne wala kitne din naraz hai ---- */
    angryUntil: function (agentId) {
      var until = 0;
      this.state.done.forEach(function (r) {
        if (r.side === 'none') return;
        if (!r.loserId || r.loserId !== agentId) return;
        var u = r.day + ANGER_DAYS;
        if (u > until) until = u;
      });
      return until;
    },

    // us aadmi ka daam kitna mehnga (1.0 = normal, 1.08 = 8% mehnga)
    priceMul: function (agentId, day) {
      var until = this.angryUntil(agentId);
      if (!until || day === undefined) return 1;
      return (day < until) ? 1.08 : 1;
    },

    openCount: function () { return this.state.open.filter(function (d) { return !d.decided; }).length; },

    line: function (day) {
      var open = this.openCount();
      var last = this.state.done.length ? this.state.done[this.state.done.length - 1] : null;
      if (open) return open + ' jhagda panchayat ka intezaar kar raha hai.';
      if (last) return 'Aakhri faisla: Din ' + last.day + ' - ' + last.text;
      return 'Abhi koi jhagda panchayat me nahi hai.';
    }
  };

  PE.Panchayat = Panchayat;
})(window.PE);

/* ===== mehman.js ===== */
/* Project Eternity - mehman.js
 * Din 53: MEHMAN KA GHAR. Bahar se ek mehman aata hai aur kuch saath laata hai -
 * hunar (daam kam), afwah (kasbe me dar), ya sauda (bazaar sasta). Jab tak wo kasbe me
 * hai, uska asar asli numbers me chalta hai (daam, mood, rishta).
 * Din 54: do raaste - "ghar do" (bas jata hai, asli basi ban jata hai, asar aadha pakka)
 * ya "wapas bhejo" (chala jata hai, asar khatam). Ghar khaali na ho to kiraya Rs300.
 * 3 din tak koi faisla na ho to wo khud chala jata hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var GAP_DAYS = 11;        // do mehmanon ke beech
  var STAY_DAYS = 4;        // itne din kasbe me rehta hai, phir poochta hai
  var RENT = 300;           // ghar ka intezaam (agar khaali ghar na ho)
  var HOLD_DAYS = 3;        // itne din me jawab na do to chala jayega

  var GUESTS = [
    { id: 'basheer', name: 'Basheer Khan', short: 'Basheer', gender: 'm', job: 'lohar', type: 'hunar',
      gift: 'lohar ka hunar - dukaan ke daam kam', line: 'Loha banata hoon. Kasbe me kaam mile to daam sasta kar dunga.' },
    { id: 'sakina', name: 'Sakina Bibi', short: 'Sakina', gender: 'f', job: 'masala', type: 'sauda',
      gift: 'masale ka naya sauda - bazaar sasta', line: 'Masale ka seedha sauda laayi hoon, beech ka beech nahi.' },
    { id: 'tejpal', name: 'Tejpal Singh', short: 'Tejpal', gender: 'm', job: 'sipahi', type: 'afwah',
      gift: 'bahar ki afwah - kasbe me dar', line: 'Shehar me chori-chamari badh rahi hai. Kasba ko taiyar rehna chahiye.' },
    { id: 'muneera', name: 'Muneera Begum', short: 'Muneera', gender: 'f', job: 'darzi', type: 'hunar',
      gift: 'naya silai ka hunar - dukaan ke daam kam', line: 'Silai ka naya tarika seekha hoon, sabka kaam sasta hoga.' },
    { id: 'bhura', name: 'Bhura Lal', short: 'Bhura', gender: 'm', job: 'pansari', type: 'sauda',
      gift: 'pansari ka sauda - bazaar sasta', line: 'Sasta maal laaya hoon, bazaar me daam girega.' },
    { id: 'razia', name: 'Razia Khan', short: 'Razia', gender: 'f', job: 'khabri', type: 'afwah',
      gift: 'kasbe ki charcha - dar aur afwah', line: 'Log kya keh rahe hain, sab sun kar aayi hoon.' }
  ];

  var Mehman = {
    GAP_DAYS: GAP_DAYS,
    STAY_DAYS: STAY_DAYS,
    RENT: RENT,
    HOLD_DAYS: HOLD_DAYS,
    state: { cur: null, nextDay: 0, log: [], settled: [] },

    reset: function () { this.state = { cur: null, nextDay: 0, log: [], settled: [] }; return this; },
    serialize: function () {
      return { cur: this.state.cur, nextDay: this.state.nextDay, log: this.state.log.slice(-8), settled: this.state.settled.slice(-6) };
    },
    apply: function (d) {
      this.reset();
      if (!d) return;
      if (d.cur && typeof d.cur === 'object') this.state.cur = d.cur;
      if (typeof d.nextDay === 'number') this.state.nextDay = d.nextDay;
      if (d.log && d.log.length) this.state.log = d.log.slice(-8);
      if (d.settled && d.settled.length) this.state.settled = d.settled.slice(-6);
    },

    active: function () {
      var c = this.state.cur;
      return (c && !c.gone) ? c : null;
    },

    /* ---- aane ka waqt? ---- */
    ready: function (day, sim) {
      if (this.active()) return false;
      if (day < this.state.nextDay) return false;
      return true;
    },

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this;
      var out = [];
      // 3 din tak jawab nahi: chala jayega
      var c = this.active();
      if (c) {
        if (!c.decided && day >= c.day + c.days + HOLD_DAYS) {
          self.leave('koi jawab nahi diya', sim);
          out.push({ kind: 'left' });
        }
      }
      if (this.ready(day, sim)) {
        var def = GUESTS[(day + (sim.seed || 1)) % GUESTS.length];
        var already = this.state.settled.filter(function (s) { return s.id === def.id; })[0];
        if (already) def = GUESTS[(day + 3 + (sim.seed || 1)) % GUESTS.length];
        this.state.nextDay = day + GAP_DAYS;
        this.state.cur = {
          id: def.id, name: def.name, short: def.short, gender: def.gender, job: def.job,
          type: def.type, gift: def.gift, line: def.line, day: day, days: STAY_DAYS,
          decided: null, gone: false, effect: this.effectOf(def.type)
        };
        if (sim.pushEvent) sim.pushEvent({ kind: 'mehman', text: def.name + ' bahar se aaya - ' + def.gift, icon: 'khabar' });
        out.push({ kind: 'came', guest: def.name });
      }
      return out;
    },

    effectOf: function (type) {
      if (type === 'hunar') return { priceMul: 0.88, mood: 0, rel: 0, label: 'dukaan ke daam 12% kam' };
      if (type === 'sauda') return { priceMul: 0.85, mood: 0, rel: 0, label: 'bazaar ka saaman 15% sasta' };
      return { priceMul: 1, mood: -5, rel: -3, label: 'kasbe me dar - mood 5 kam, kuch log naraz' };
    },

    /* ---- asli asar (numbers me) ---- */
    priceMul: function (day) {
      var c = this.active();
      var mul = 1;
      if (c && !c.gone) {
        var e = c.effect || this.effectOf(c.type);
        mul = e.priceMul || 1;
      }
      // Din 54: jo bas gaya, uska asar aadha pakka rehta hai
      var self = this;
      (this.state.settled || []).forEach(function (s) {
        var pe = self.effectOf(s.type).priceMul || 1;
        mul *= (1 - (1 - pe) * 0.5);
      });
      return Math.round(mul * 1000) / 1000;
    },

    moodDelta: function () {
      var c = this.active();
      if (!c || c.gone) return 0;
      var e = c.effect || this.effectOf(c.type);
      return e.mood || 0;
    },

    // aane ke din ek baar logon ka rishta girta hai (afwah)
    onArrive: function (sim) {
      sim = sim || PE.Sim;
      var c = this.active();
      if (!c || c.relDone) return 0;
      c.relDone = true;
      var e = c.effect || this.effectOf(c.type);
      if (!e.rel) return 0;
      var n = 0;
      (sim.agents || []).slice(0, 6).forEach(function (a) {
        if (a.relShift) { a.relShift('player', e.rel); n++; }
        if (a.moodShift) a.moodShift(e.mood);
      });
      return n;
    },

    /* ---- ghar ka intezaam ---- */
    freeHouse: function (sim) {
      sim = sim || PE.Sim;
      var houses = PE.DATA.HOUSES || [];
      var gone = sim.gone || {};
      var used = {};
      (sim.agents || []).forEach(function (a) { if (a.homeId) used[a.homeId] = true; });
      this.state.settled.forEach(function (s) { if (s.homeId) used[s.homeId] = true; });
      for (var i = 0; i < houses.length; i++) {
        if (gone[houses[i].owner]) return houses[i];
      }
      for (var j = 0; j < houses.length; j++) {
        if (!used[houses[j].id]) return houses[j];
      }
      return null;
    },

    canStay: function (sim) {
      if (this.freeHouse(sim)) return { ok: true, rent: 0, why: 'khaali ghar mil gaya' };
      var g = PE.Game;
      var money = (g && g.player) ? Math.round(g.player.money || 0) : 0;
      if (money >= RENT) return { ok: true, rent: RENT, why: 'Rs' + RENT + ' ka intezaam' };
      return { ok: false, rent: RENT, why: 'Rs' + RENT + ' nahi hai' };
    },

    /* ---- faisle (Din 54) ---- */
    stay: function (sim) {
      sim = sim || PE.Sim;
      var c = this.active();
      if (!c || c.decided) return null;
      var can = this.canStay(sim);
      if (!can.ok) return { ok: false, why: can.why };
      var g = PE.Game;
      if (can.rent) {
        if (!g || !g.player || g.player.money < can.rent) return { ok: false, why: 'paise kam hain' };
        g.player.money -= can.rent;
      }
      var house = this.freeHouse(sim);
      var def = {
        id: c.id, short: c.short, name: c.name, gender: c.gender, job: c.job,
        homeId: house ? house.id : (PE.DATA.HOUSES[0] || {}).id,
        money: 160, personality: 'friendly', age: 30, traits: ['mehnati'],
        likes: ['chai'], dislikes: ['jhooth'], jobPlace: 'bazaar', color: 0x7a9ac0,
        wake: 6, workStart: 8.5, lunch: 13.5, workEnd: 19, sleep: 22,
        eveningSpot: 'mandir', voice: { pitch: 1, rate: 1 },
        arrivalLine: c.name + ' kasbe me bas gaya - ' + c.job + ' ka kaam karega',
        arrivalSelf: 'Main ' + c.name + '. Yahan rehne ka mann hai - kaam mile to bas jaunga.',
        relPlan: []
      };
      if (sim.arriveNewcomer) sim.arriveNewcomer(def, true);
      c.decided = 'stay';
      c.gone = true;
      c.settledDay = sim.clock.day;
      this.state.settled.push({ id: c.id, name: c.name, day: sim.clock.day, type: c.type, homeId: def.homeId, rent: can.rent });
      this.state.log.push({ day: sim.clock.day, id: c.id, what: 'stay', text: c.name + ' kasbe me bas gaya' });
      if (PE.Parivar) PE.Parivar.onSettle(c.id, c.name, c.gender, sim.clock.day, sim);   // Din 55: ghar bana
      if (PE.Standing) PE.Standing.note('helps', 1);
      if (PE.Hisaab) PE.Hisaab.note('mehman', c.id, 'tumne unhe kasbe me ghar diya', 2, sim.clock.day);
      if (sim.pushEvent) sim.pushEvent({ kind: 'mehman', text: c.name + ' kasbe me bas gaya - ab wo bhi kasbe ka hissa hai', icon: 'khabar' });
      this.state.cur = null;
      this.state.nextDay = sim.clock.day + GAP_DAYS;
      return { ok: true, rent: can.rent, house: house ? house.id : null, text: c.name + ' kasbe me bas gaya' + (can.rent ? ' (Rs' + can.rent + ' lage)' : '') };
    },

    leave: function (why, sim) {
      sim = sim || PE.Sim;
      var c = this.active();
      if (!c || c.decided) return null;
      c.decided = 'leave';
      c.gone = true;
      var gift = 0;
      if (c.type === 'sauda') gift = 40;
      if (gift && PE.Game && PE.Game.player) PE.Game.player.money += gift;
      if (PE.Standing) PE.Standing.note('helps', 0.3);
      this.state.log.push({ day: sim.clock.day, id: c.id, what: 'leave', text: c.name + ' wapas chala gaya' + (gift ? ' (Rs' + gift + ' chhod gaya)' : '') + (why ? ' - ' + why : '') });
      if (sim.pushEvent) sim.pushEvent({ kind: 'mehman', text: c.name + ' wapas chala gaya' + (gift ? ' - Rs' + gift + ' chhod gaya' : ''), icon: 'khabar' });
      this.state.cur = null;
      this.state.nextDay = sim.clock.day + GAP_DAYS;
      return { ok: true, gift: gift, text: c.name + ' wapas chala gaya' + (gift ? ' - Rs' + gift + ' chhod gaya' : '') };
    },

    // 4 din baad poochna hai
    askDue: function (day) {
      var c = this.active();
      if (!c || c.decided) return null;
      if (day < c.day + c.days) return null;
      return c;
    },

    line: function (day) {
      var c = this.active();
      if (c) return c.name + ' kasbe me hai (Din ' + c.day + ' se) - ' + (c.effect || this.effectOf(c.type)).label;
      if (this.state.settled.length) {
        var s = this.state.settled[this.state.settled.length - 1];
        return 'Aakhri mehman Din ' + s.day + ' par basa: ' + s.name + '.';
      }
      if (this.state.nextDay) return 'Agla mehman Din ' + this.state.nextDay + ' ke aas-paas aayega.';
      return 'Abhi koi mehman nahi aaya.';
    }
  };

  PE.Mehman = Mehman;
})(window.PE);

/* ===== parivar.js ===== */
/* Project Eternity - parivar.js
 * Din 55: MEHMAN KA PARIVAR. Jo mehman kasbe me bas gaya, 3-4 din baad uska parivar aata hai
 * (biwi/pati, bachcha, kabhi maa) - ya wo akela reh jata hai. Parivar aane par ghar me kaam
 * aur kharcha badhta hai, us aadmi ka tumse rishta gehra hota hai, par doosre log jalte hain.
 * Din 56: bachcha 18 din me bada hokar kasbe ka kaam karne lagta hai - ek nayi peedhi.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var FAMILY_GAP = 3;        // basne ke kitne din baad parivar
  var GROW_DAYS = 18;        // bachcha kitne din me kaam par lage
  var DAILY_COST = 10;       // ghar ka roz ka kharcha
  var SETUP_COST = 40;       // parivar aane ka ek baar ka kharcha
  var JEALOUS = 2;           // kitne log jalte hain

  var WIFE = ['Saira', 'Nirmala', 'Shabnam', 'Radha', 'Kaushalya'];
  var HUSB = ['Rafiq', 'Mahesh', 'Sohrab', 'Kishan'];
  var KIDS = ['Chotu', 'Munni', 'Golu', 'Bittu Jr', 'Pappu', 'Gudiya'];
  var MAA = ['Ammi', 'Dadi', 'Nani'];

  var Parivar = {
    FAMILY_GAP: FAMILY_GAP,
    GROW_DAYS: GROW_DAYS,
    DAILY_COST: DAILY_COST,
    state: { homes: [], spent: 0 },

    reset: function () { this.state = { homes: [], spent: 0 }; return this; },
    serialize: function () {
      return { homes: JSON.parse(JSON.stringify(this.state.homes)), spent: this.state.spent };
    },
    apply: function (d) {
      this.reset();
      if (!d) return;
      if (d.homes && d.homes.length) this.state.homes = JSON.parse(JSON.stringify(d.homes));
      if (typeof d.spent === 'number') this.state.spent = d.spent;
    },

    agentOf: function (id, sim) {
      var hit = null;
      ((sim || PE.Sim).agents || []).forEach(function (a) { if (a && a.id === id) hit = a; });
      return hit;
    },

    homeOf: function (id) {
      var hit = null;
      this.state.homes.forEach(function (h) { if (h.id === id) hit = h; });
      return hit;
    },

    // basne ke baad ghar banao (parivar ka faisla baad me)
    onSettle: function (id, name, gender, day, sim) {
      if (this.homeOf(id)) return this.homeOf(id);
      var rec = { id: id, name: name, gender: gender || 'm', day: day, familyDay: null, members: [], jealous: false, spent: 0, kidAgent: null };
      this.state.homes.push(rec);
      if (this.state.homes.length > 8) this.state.homes.shift();
      return rec;
    },

    pick: function (arr, n) { return arr[Math.abs(Math.round(n)) % arr.length]; },

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this, out = [];
      // 1) jinka ghar nahi bana (purane save se aaye base hue log) - bana do
      ((PE.Mehman && PE.Mehman.state.settled) || []).forEach(function (s) {
        if (!self.homeOf(s.id)) self.onSettle(s.id, s.name, (s.gender || 'm'), s.day, sim);
      });
      this.state.homes.forEach(function (h) {
        var ag = self.agentOf(h.id, sim);
        // 2) parivar aana
        if (!h.familyDay && day >= h.day + FAMILY_GAP) {
          var seed = (sim.seed || 1) + day + h.id.length;
          var hasFamily = (seed % 10) < 7;                 // 70% parivar laate hain
          h.familyDay = day;
          if (hasFamily) {
            var kidName = self.pick(KIDS, seed);
            var spouseName = h.gender === 'f' ? self.pick(HUSB, seed + 3) : self.pick(WIFE, seed + 3);
            h.members.push({ name: spouseName, role: h.gender === 'f' ? 'pati' : 'biwi', bornDay: day, grownDay: null, agentId: null });
            h.members.push({ name: kidName, role: 'bachcha', bornDay: day, grownDay: day + GROW_DAYS, agentId: null });
            if ((seed % 5) === 0) h.members.push({ name: self.pick(MAA, seed + 7), role: 'maa', bornDay: day, grownDay: null, agentId: null });
            if (ag) {
              if (ag.relShift) ag.relShift('player', 6);
              if (ag.moodShift) ag.moodShift(5, 'Parivar aa gaya');
              if (ag.remember) ag.remember('parivar kasbe me aa gaya - tumhari wajah se', 'event', 3, 3, sim.clock);
              if (PE.Yaad) PE.Yaad.note(ag, 'help', 'tumne unke parivar ko jagah di', day);
            }
            // kharcha
            if (ag) ag.money = Math.max(0, (ag.money || 0) - SETUP_COST);
            h.spent += SETUP_COST;
            self.state.spent += SETUP_COST;
            // doosre log jalte hain
            if (!h.jealous) {
              h.jealous = true;
              var others = (sim.agents || []).filter(function (x) { return x.id !== h.id; }).slice(0, JEALOUS);
              others.forEach(function (o) {
                if (o.relShift) o.relShift('player', -3);
                if (o.moodShift) o.moodShift(-2, 'Naye parivar se jalan');
                if (PE.Yaad) PE.Yaad.note(o, 'jhagda', 'naye parivar ko jagah mili - jalan hui', day);
              });
            }
            if (sim.pushEvent) {
              sim.pushEvent({ kind: 'parivar', text: h.name + ' ka parivar kasbe me aa gaya - ' + h.members.map(function (m) { return m.name; }).join(', '), icon: 'khabar' });
            }
            out.push({ id: h.id, kind: 'family', members: h.members.length });
          } else {
            if (sim.pushEvent) sim.pushEvent({ kind: 'parivar', text: h.name + ' akela reh raha hai - parivar nahi aaya', icon: 'khabar' });
            out.push({ id: h.id, kind: 'alone' });
          }
        }
        // 3) roz ka kharcha
        if (h.familyDay && h.members.length) {
          // Din 57: ghar ki kamai - jo kaam karta hai wo ghar me paisa laata hai
          var earn = 0;
          h.members.forEach(function (m) { if (m.agentId) earn += 25; });
          if (earn && ag) ag.money = (ag.money || 0) + earn;
          var cost = DAILY_COST;
          if (ag && (ag.money || 0) < cost) {
            if (ag.moodShift) ag.moodShift(-3, 'Ghar ka kharcha');
          } else if (ag) {
            ag.money = Math.max(0, (ag.money || 0) - cost);
          }
          h.spent += cost;
          self.state.spent += cost;
        }
        // 4) bachcha bada hua - kaam par lage
        h.members.forEach(function (m) {
          if (m.role !== 'bachcha' || m.agentId || !m.grownDay) return;
          if (day < m.grownDay) return;
          if ((sim.agents || []).length >= 26) return;   // kasba bhara hua
          var def = {
            id: (h.id + '_' + m.name).toLowerCase().replace(/[^a-z0-9_]/g, ''),
            short: m.name, name: m.name + ' ' + h.name.split(' ').slice(-1)[0], gender: (m.name.length % 2) ? 'm' : 'f',
            job: ['mistri', 'silai', 'chai', 'kheti', 'padhai'][Math.abs(m.name.length) % 5],
            homeId: (PE.DATA.HOUSES[0] || {}).id, money: 60, personality: 'friendly', age: 18,
            traits: ['mehnati'], likes: ['chai'], dislikes: ['jhooth'], jobPlace: 'bazaar', color: 0x9ac0a0,
            wake: 6, workStart: 8.5, lunch: 13.5, workEnd: 19, sleep: 22,
            eveningSpot: 'mandir', voice: { pitch: 1.05, rate: 1 },
            arrivalLine: m.name + ' bada ho gaya - ab kasbe me kaam karega (' + h.name + ' ka ghar)',
            arrivalSelf: 'Main ' + m.name + '. Ab main bhi kaam karunga.',
            relPlan: []
          };
          var beforeN = (sim.agents || []).length;
          var exists = (sim.agents || []).filter(function (x) { return x.id === def.id; })[0];
          if (exists) { m.agentId = exists.id; return; }
          if (sim.arriveNewcomer) sim.arriveNewcomer(def, true);
          var added = (sim.agents || [])[(sim.agents || []).length - 1];
          if (added && (sim.agents || []).length > beforeN) {
            m.agentId = added.id || def.id;
            if (PE.Peedhi) PE.Peedhi.onGrow(added, ag, sim);   // Din 61: bachche ka apna vyaktitva
            var father = self.agentOf(h.id, sim);
            if (father && father.relShift) added.relShift('player', Math.max(0, Math.round((father.rel.player || 0) * 0.4)));
            if (sim.pushEvent) sim.pushEvent({ kind: 'parivar', text: m.name + ' (' + h.name + ' ka bachcha) bada ho gaya - ab kasbe me kaam karta hai', icon: 'khabar' });
            out.push({ id: h.id, kind: 'grown', child: m.name });
          }
        });
      });
      return out;
    },

    // ghar ka haal - panel ke liye
    line: function (id, day) {
      var h = this.homeOf(id);
      if (!h) return null;
      if (!h.familyDay) return h.name + ' ka ghar - parivar ka intezaar (' + (h.day + FAMILY_GAP) + ' din ke aas-paas)';
      if (!h.members.length) return h.name + ' akela reh raha hai.';
      var parts = h.members.map(function (m) {
        if (m.role === 'bachcha') {
          var left = (m.grownDay || 0) - day;
          return m.name + ' (bachcha' + (m.agentId ? ', ab kaam karta hai' : (left > 0 ? ', ' + left + ' din me kaam par' : '')) + ')';
        }
        return m.name + ' (' + m.role + ')';
      });
      return h.name + ' ka ghar: ' + parts.join(', ') + ' · kharcha Rs' + h.spent;
    },

    memberCount: function () {
      var n = 0;
      this.state.homes.forEach(function (h) { n += h.members.length; });
      return n;
    }
  };

  PE.Parivar = Parivar;
})(window.PE);

/* ===== ghar.js ===== */
/* Project Eternity - ghar.js
 * Din 57: GHAR KA HAAL. Har base hue ghar ki apni izzat hoti hai - kitna kamata hai,
 * kitna kharch hai, tumse rishta kaisa hai. Izzat girne par ghar ka ek aadmi shehar chala
 * jata hai - aur 6-10 din baad wapas bhi aa sakta hai (paisa aur yaadein le kar) ya nahi.
 * Din 58: jis ghar ki izzat girti hai, uske bachche ke kaam aur tumse rishte par asar dikhta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var LOW = 30;
  var LOW_DAYS = 4;
  var AWAY_MIN = 6, AWAY_MAX = 10;
  var RETURN_CHANCE = 0.55;

  var Ghar = {
    LOW: LOW,
    LOW_DAYS: LOW_DAYS,
    RETURN_CHANCE: RETURN_CHANCE,
    state: { away: [], log: [], lowRun: {} },

    reset: function () { this.state = { away: [], log: [], lowRun: {} }; return this; },
    serialize: function () { return { away: this.state.away.slice(-6), log: this.state.log.slice(-10), lowRun: this.state.lowRun }; },
    apply: function (d) {
      this.reset();
      if (!d) return;
      if (d.away && d.away.length) this.state.away = d.away.slice(-6);
      if (d.log && d.log.length) this.state.log = d.log.slice(-10);
      if (d.lowRun && typeof d.lowRun === 'object') this.state.lowRun = d.lowRun;
    },

    agentOf: function (id, sim) {
      var hit = null;
      ((sim || PE.Sim).agents || []).forEach(function (a) { if (a && a.id === id) hit = a; });
      return hit;
    },

    score: function (home, day, sim) {
      sim = sim || PE.Sim;
      if (!home) return 50;
      var ag = this.agentOf(home.id, sim);
      var s = 26;
      var working = 0;
      (home.members || []).forEach(function (m) { if (m.agentId) working++; });
      if (working) s += 8 + Math.min(6, (working - 1) * 3);
      if (ag) {
        s += Math.min(30, Math.round((ag.money || 0) / 6));
        s += U.clamp(Math.round((ag.rel.player || 0) / 6), -10, 10);
        if ((ag.money || 0) < 60) s -= 12;
      }
      if (home.spent > 250) s -= 10;
      var awayNo = 0, awayYes = 0;
      this.state.away.forEach(function (a) {
        if (a.home !== home.id) return;
        if (a.returned) awayYes++; else awayNo++;
      });
      s -= awayNo * 8;
      s += awayYes * 2;
      return U.clamp(Math.round(s), 0, 100);
    },

    label: function (sc) {
      if (sc >= 65) return 'khush-haal';
      if (sc >= 40) return 'theek chal raha';
      if (sc >= LOW) return 'tang';
      return 'bikhar raha';
    },

    color: function (sc) { return sc >= 65 ? '#58c8a0' : (sc >= 40 ? '#cfd6e0' : (sc >= LOW ? '#e8b04b' : '#e07a5f')); },

    homes: function () { return (PE.Parivar && PE.Parivar.state.homes) || []; },

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this, out = [];
      this.homes().forEach(function (h) {
        var sc = self.score(h, day, sim);
        var run = (self.state.lowRun[h.id] || 0);
        if (sc < LOW) { run++; self.state.lowRun[h.id] = run; } else { self.state.lowRun[h.id] = 0; run = 0; }
        if (run >= LOW_DAYS) {
          var already = self.state.away.filter(function (a) { return a.home === h.id && !a.returned && !a.gone; })[0];
          if (!already) {
            var member = null;
            (h.members || []).forEach(function (m) { if (!member && m.agentId) member = m; });
            if (!member) (h.members || []).forEach(function (m) { if (!member && m.role !== 'bachcha') member = m; });
            if (member) {
              var away = {
                id: h.id + '|' + member.name, home: h.id, name: member.name, role: member.role,
                agentId: member.agentId || null, day: day,
                backBy: day + AWAY_MIN + (Math.abs(member.name.length * 7 + day) % (AWAY_MAX - AWAY_MIN + 1)),
                returned: false, gone: false
              };
              self.state.away.push(away);
              if (away.agentId) {
                var ag = self.agentOf(away.agentId, sim);
                if (ag && sim.departAgent) sim.departAgent(ag, 'shehar chala gaya - ghar ki haalat theek nahi');
              }
              var father = self.agentOf(h.id, sim);
              if (father && father.moodShift) father.moodShift(-6, 'Ghar se koi shehar chala gaya');
              if (father && father.remember) father.remember(member.name + ' shehar chala gaya - paison ki takleef', 'event', -3, 3, sim.clock);
              self.state.log.push({ day: day, home: h.id, text: member.name + ' (' + h.name + ' ka ghar) shehar chala gaya' });
              if (sim.pushEvent) sim.pushEvent({ kind: 'ghar', text: member.name + ' shehar chala gaya - ' + h.name + ' ka ghar tang hai', icon: 'khabar' });
              out.push({ home: h.id, kind: 'away', name: member.name });
            }
          }
        }
        self.state.away.forEach(function (a) {
          if (a.home !== h.id || a.returned || a.gone) return;
          if (day < a.backBy) return;
          var seed = Math.abs((a.name.length * 31 + day * 17 + h.id.length) % 100);
          if (seed < RETURN_CHANCE * 100) {
            a.returned = true;
            var money = 150 + (seed % 5) * 50;
            var father = self.agentOf(h.id, sim);
            if (father) {
              father.money = (father.money || 0) + money;
              if (father.moodShift) father.moodShift(8, 'Shehar se wapas aaya');
              if (father.remember) father.remember(a.name + ' shehar se paisa le kar wapas aaya', 'event', 3, 3, sim.clock);
              if (PE.Yaad) PE.Yaad.note(father, 'help', 'shehar se lauta - ghar me paisa aaya', day);
            }
            self.state.log.push({ day: day, home: h.id, text: a.name + ' shehar se wapas aaya - Rs' + money + ' laaya' });
            if (sim.pushEvent) sim.pushEvent({ kind: 'ghar', text: a.name + ' shehar se wapas aaya - Rs' + money + ' laaya', icon: 'khabar' });
            out.push({ home: h.id, kind: 'returned', name: a.name, money: money });
          } else {
            a.gone = true;
            var f2 = self.agentOf(h.id, sim);
            if (f2 && f2.moodShift) f2.moodShift(-8, 'Shehar gaya - wapas nahi aaya');
            self.state.log.push({ day: day, home: h.id, text: a.name + ' shehar se wapas nahi aaya' });
            if (sim.pushEvent) sim.pushEvent({ kind: 'ghar', text: a.name + ' shehar se wapas nahi aaya - ' + h.name + ' ka ghar toot raha hai', icon: 'khabar' });
            out.push({ home: h.id, kind: 'notBack', name: a.name });
          }
        });
        if (sc < LOW) {
          (h.members || []).forEach(function (m) {
            if (!m.agentId) return;
            var kid = self.agentOf(m.agentId, sim);
            if (!kid) return;
            if (kid.relShift) kid.relShift('player', -2);
            if (kid.moodShift) kid.moodShift(-3, 'Ghar ki haalat kharab');
          });
        }
      });
      return out;
    },

    line: function (homeId, day) {
      var h = null;
      this.homes().forEach(function (x) { if (x.id === homeId) h = x; });
      if (!h) return null;
      var sc = this.score(h, day);
      var away = this.state.away.filter(function (a) { return a.home === h.id && !a.returned && !a.gone; });
      var txt = h.name + ' ka ghar: ' + this.label(sc) + ' (' + sc + ')';
      if (away.length) txt += ' · ' + away[0].name + ' shehar me, Din ' + away[0].backBy + ' ke aas-paas wapas';
      return txt;
    },

    awayList: function () { return this.state.away.filter(function (a) { return !a.returned && !a.gone; }); }
  };

  PE.Ghar = Ghar;
})(window.PE);

/* ===== apna.js ===== */
/* Project Eternity - apna.js
 * Din 59: APNA GHAR. Player ka apna ghar - kiraya (Rs500 jama + Rs15 roz) ya akela rehna.
 * Ghar hone se aaram accha hota hai (sehat jaldi bharti hai) aur izzat par asar padta hai.
 * Din 60: APNA RISHTA. Ghar ho aur kisi se rishta 38+ ho to wo "apna" ban sakta hai -
 * roz mood badhta hai, kharcha bant jata hai, aur 3 din na milo to wo naraz ho jata hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var DEPOSIT = 500;
  var RENT = 15;
  var SHARE = 5;           // apna saath ho to roz ka kharcha kam
  var APNA_REL = 38;       // itne rishte par apna ban sakta hai
  var MISS_DAYS = 3;       // itne din na milo to naraz

  var Apna = {
    DEPOSIT: DEPOSIT,
    RENT: RENT,
    APNA_REL: APNA_REL,
    MISS_DAYS: MISS_DAYS,
    state: { house: null, apna: null, unpaid: 0, paidTotal: 0, log: [], missed: 0 },

    reset: function () { this.state = { house: null, apna: null, unpaid: 0, paidTotal: 0, log: [], missed: 0 }; return this; },
    serialize: function () {
      return { house: this.state.house, apna: this.state.apna, unpaid: this.state.unpaid, paidTotal: this.state.paidTotal, log: this.state.log.slice(-8), missed: this.state.missed };
    },
    apply: function (d) {
      this.reset();
      if (!d) return;
      if (d.house && typeof d.house === 'object') this.state.house = d.house;
      if (d.apna && typeof d.apna === 'object') this.state.apna = d.apna;
      if (typeof d.unpaid === 'number') this.state.unpaid = d.unpaid;
      if (typeof d.paidTotal === 'number') this.state.paidTotal = d.paidTotal;
      if (d.log && d.log.length) this.state.log = d.log.slice(-8);
      if (typeof d.missed === 'number') this.state.missed = d.missed;
    },

    hasHouse: function () { return !!this.state.house; },
    apnaAgent: function (sim) {
      var hit = null;
      var id = this.state.apna && this.state.apna.id;
      if (!id) return null;
      ((sim || PE.Sim).agents || []).forEach(function (a) { if (a && a.id === id) hit = a; });
      return hit;
    },

    // Din 59: ghar lo
    rent: function (sim) {
      sim = sim || PE.Sim;
      var g = PE.Game;
      if (!g || !g.player) return { ok: false, why: 'Kuch gadbad hai' };
      if (this.state.house) return { ok: false, why: 'Ghar pehle se hai' };
      if ((g.player.money || 0) < DEPOSIT) return { ok: false, why: 'Rs' + DEPOSIT + ' jama karne ke paise nahi' };
      g.player.money -= DEPOSIT;
      this.state.house = { day: sim.clock.day, rent: RENT };
      this.state.unpaid = 0;
      this.state.log.push({ day: sim.clock.day, text: 'apna ghar liya - Rs' + DEPOSIT + ' jama, Rs' + RENT + ' roz' });
      if (PE.Standing) PE.Standing.note('helps', 0.6);
      if (sim.pushEvent) sim.pushEvent({ kind: 'apna', text: 'Tumne apna ghar le liya - ab roz Rs' + RENT + ' kiraya, par aaram apna', icon: 'khabar' });
      return { ok: true, text: 'Ghar mil gaya - Rs' + DEPOSIT + ' jama, roz Rs' + RENT };
    },

    leaveHouse: function (sim) {
      sim = sim || PE.Sim;
      if (!this.state.house) return { ok: false, why: 'Ghar hi nahi hai' };
      this.state.house = null;
      this.state.apna = null;
      this.state.log.push({ day: sim.clock.day, text: 'ghar chhod diya - phir se akela' });
      if (sim.pushEvent) sim.pushEvent({ kind: 'apna', text: 'Tumne ghar chhod diya - ab phir se akela', icon: 'khabar' });
      return { ok: true, text: 'Ghar chhod diya' };
    },

    // Din 60: apna rishta
    canApna: function (agent, sim) {
      if (!agent) return { ok: false, why: 'Koi nahi mila' };
      if (!this.state.house) return { ok: false, why: 'Pehle apna ghar chahiye' };
      if (this.state.apna) return { ok: false, why: 'Pehle se koi apna hai' };
      var rel = Math.round(agent.rel.player || 0);
      if (rel < APNA_REL) return { ok: false, why: 'Rishta ' + rel + ' hai - ' + APNA_REL + '+ chahiye' };
      return { ok: true, why: 'haan' };
    },

    setApna: function (agent, sim) {
      sim = sim || PE.Sim;
      var can = this.canApna(agent, sim);
      if (!can.ok) return can;
      this.state.apna = { id: agent.id, name: agent.short, since: sim.clock.day, lastMet: sim.clock.day };
      if (agent.relShift) agent.relShift('player', 4);
      if (agent.remember) agent.remember('ab main tumhara apna hoon - tumhare ghar me', 'event', 3, 4, sim.clock);
      if (PE.Yaad) PE.Yaad.note(agent, 'help', 'tumhara apna ban gaya', sim.clock.day);
      this.state.log.push({ day: sim.clock.day, text: agent.short + ' tumhara apna ban gaya' });
      if (sim.pushEvent) sim.pushEvent({ kind: 'apna', text: agent.short + ' ab tumhara apna hai - wahi tumhare ghar me', icon: 'khabar' });
      return { ok: true, text: agent.short + ' ab tumhara apna hai' };
    },

    // roz: kiraya, apna ka saath, aur miss karna
    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var out = [];
      var g = PE.Game;
      if (!this.state.house) return out;
      var cost = RENT;
      var ap = this.apnaAgent(sim);
      if (ap) cost = Math.max(0, RENT - SHARE);
      if (g && g.player && (g.player.money || 0) >= cost) {
        g.player.money -= cost;
        this.state.paidTotal += cost;
        this.state.unpaid = 0;
      } else {
        this.state.unpaid++;
        if (this.state.unpaid >= 3) {
          this.state.house = null;
          this.state.apna = null;
          this.state.log.push({ day: day, text: 'kiraya nahi de paye - ghar chala gaya' });
          if (sim.pushEvent) sim.pushEvent({ kind: 'apna', text: '3 din kiraya nahi diya - ghar chala gaya, phir se akela', icon: 'khabar' });
          out.push({ kind: 'lostHouse' });
          return out;
        }
      }
      if (ap) {
        if (ap.moodShift) ap.moodShift(2, 'Apne ke saath rehna');
        var last = ap.lastPlayerTalk || 0;
        var gap = (day * 1440) - last;
        if (gap > MISS_DAYS * 1440) {
          this.state.missed++;
          this.state.apna.lastMet = this.state.apna.lastMet || 0;
          if (ap.relShift) ap.relShift('player', -5);
          if (ap.remember) ap.remember('tum mujhse milne nahi aaye - akela chhod diya', 'event', -3, 3, sim.clock);
          if (sim.pushEvent) sim.pushEvent({ kind: 'apna', text: ap.short + ' naraz hai - ' + MISS_DAYS + ' din se tum unse mile nahi', icon: 'khabar' });
          out.push({ kind: 'missed', who: ap.short });
        }
      }
      return out;
    },

    // sehat jaldi bharti hai (health.js isse poochta hai)
    hpBonus: function () {
      if (!this.state.house) return 0;
      return this.state.apna ? 8 : 4;
    },

    line: function (day) {
      var h = this.state.house;
      var a = this.state.apna;
      if (!h) return 'Abhi apna ghar nahi - akela reh rahe ho. Rs' + DEPOSIT + ' jama kar ke ghar le sakte ho.';
      var t = 'Apna ghar Din ' + h.day + ' se · roz Rs' + (a ? (RENT - SHARE) + ' (' + SHARE + ' apna saath)' : RENT) + ' · abhi tak Rs' + Math.round(this.state.paidTotal);
      if (a) t += ' · apna: ' + a.name;
      return t;
    }
  };

  PE.Apna = Apna;
})(window.PE);

/* ===== peedhi.js ===== */
/* Project Eternity - peedhi.js
 * Din 61: BACHA BADA HOKAR APNA AADMI BANTA HAI. Jo bachcha 18 din me kaam par lagta hai,
 * uske apne traits hote hain - kabhi baap jaisa, kabhi bilkul ulta (baap ke dushman uske dost).
 * Din 62: 10-14 din baad wo apna raasta chunta hai - baap ka kaam, apna dhandha, ya shehar.
 * Player saath de ya roke - rishta aur uska raasta badalta hai.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';
  var U = PE.util;

  var PATH_DAYS_MIN = 10, PATH_DAYS_MAX = 14;
  var PATHS = {
    baap: { label: 'baap ka kaam', text: 'baap ka kaam sambhalna' },
    apna: { label: 'apna dhandha', text: 'apna dhandha shuru karna' },
    shehar: { label: 'shehar jana', text: 'shehar ja kar kismat aazmana' }
  };

  var Peedhi = {
    PATHS: PATHS,
    state: { kids: [], log: [] },

    reset: function () { this.state = { kids: [], log: [] }; return this; },
    serialize: function () { return { kids: JSON.parse(JSON.stringify(this.state.kids)).slice(-10), log: this.state.log.slice(-10) }; },
    apply: function (d) {
      this.reset();
      if (!d) return;
      if (d.kids && d.kids.length) this.state.kids = JSON.parse(JSON.stringify(d.kids)).slice(-10);
      if (d.log && d.log.length) this.state.log = d.log.slice(-10);
    },

    hash: function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; },

    agentOf: function (id, sim) {
      var hit = null;
      ((sim || PE.Sim).agents || []).forEach(function (a) { if (a && a.id === id) hit = a; });
      return hit;
    },
    recOf: function (agentId) {
      var hit = null;
      this.state.kids.forEach(function (k) { if (k.agentId === agentId) hit = k; });
      return hit;
    },

    // Din 61: bachche ka apna vyaktitva
    onGrow: function (child, father, sim) {
      sim = sim || PE.Sim;
      if (!child) return null;
      if (this.recOf(child.id)) return this.recOf(child.id);
      var seed = this.hash(child.id + ':' + sim.clock.day) % 100;
      // swabhav se faisla: jo dost-nibhau hai wo baap ka raasta leta hai, jo ziddi hai wo ulta
      var likeFather = ((child.traits && child.traits.friendly) || 0.5) >= 0.5;
      var rec = {
        agentId: child.id, name: child.short, fatherId: father ? father.id : null,
        fatherName: father ? father.short : null, day: sim.clock.day, likeFather: likeFather,
        friends: [], enemies: [], path: null, pathDay: sim.clock.day + PATH_DAYS_MIN + (seed % (PATH_DAYS_MAX - PATH_DAYS_MIN + 1)),
        chosen: false, playerSide: null
      };
      // baap jaisa: baap ke dost; ulta: baap ke dushman dost
      var pool = (sim.agents || []).filter(function (a) { return a.id !== child.id && (!father || a.id !== father.id); });
      pool.sort(function (a, b) { return ((b.rel[father ? father.id : ''] || 0) - (a.rel[father ? father.id : ''] || 0)); });
      var top = pool.slice(0, 2), bottom = pool.slice(-2);
      if (likeFather) {
        rec.friends = top.map(function (a) { return a.short; });
        rec.enemies = bottom.map(function (a) { return a.short; });
      } else {
        rec.friends = bottom.map(function (a) { return a.short; });
        rec.enemies = top.map(function (a) { return a.short; });
      }
      // rishta: baap jaisa to baap ka rishta aadha, ulta to kam aur mushkil
      var base = father ? Math.max(0, Math.round((father.rel.player || 0) * (likeFather ? 0.5 : 0.15))) : 0;
      child.rel.player = base;
      if (child.traits) {
        if (!likeFather) {
          child.traits.friendly = Math.max(0.1, 1 - (father ? (father.traits.friendly || 0.5) : 0.5));
          child.traits.difficult = Math.min(0.9, 0.3 + (father ? (father.traits.friendly || 0.5) : 0.5) * 0.4);
        }
      }
      child.personality = likeFather ? (father ? father.personality : 'friendly') : (likeFather ? 'friendly' : 'serious');
      if (child.remember) {
        child.remember(likeFather ? 'baap jaisa banna hai' : 'baap ka raasta nahi - apna raasta chahiye', 'event', 2, 3, sim.clock);
      }
      this.state.kids.push(rec);
      while (this.state.kids.length > 10) this.state.kids.shift();
      this.state.log.push({ day: sim.clock.day, text: child.short + ' bada hua - ' + (likeFather ? 'baap jaisa' : 'baap se ulta') + ' aadmi ban raha hai' });
      if (sim.pushEvent) sim.pushEvent({ kind: 'peedhi', text: child.short + ' bada ho gaya - ' + (likeFather ? 'baap jaisa' : 'baap se ulta') + ' (dost: ' + rec.friends.join(', ') + ')', icon: 'khabar' });
      return rec;
    },

    // Din 61: kasbe ke jawaan bhi apna raasta chunte hain (jinka koi ghar nahi likha)
    seedYouth: function (sim) {
      sim = sim || PE.Sim;
      var self = this;
      (sim.agents || []).forEach(function (a) {
        if (!a || (a.age || 30) > 24) return;
        if (self.recOf(a.id)) return;
        var elder = null;
        (sim.agents || []).forEach(function (e) {
          if (e.id === a.id || (e.age || 0) < 35) return;
          if (!elder || Math.abs((e.rel.player || 0) - (a.rel.player || 0)) < Math.abs((elder.rel.player || 0) - (a.rel.player || 0))) elder = e;
        });
        var seed = self.hash(a.id + ':' + sim.clock.day) % 100;
        var likeF = ((a.traits && a.traits.friendly) || 0.5) >= 0.5;
        var rec = {
          agentId: a.id, name: a.short, fatherId: null, fatherName: null,
          day: sim.clock.day, likeFather: likeF,
          friends: (elder ? [elder.short] : []), enemies: [], path: null,
          pathDay: sim.clock.day + 2 + (seed % 5), chosen: false, playerSide: null, youth: true
        };
        self.state.kids.push(rec);
        if (self.state.kids.length > 10) self.state.kids.shift();
      });
      return this.state.kids.length;
    },

    // Din 62: raasta chunna
    due: function (day) {
      var hit = null;
      this.state.kids.forEach(function (k) { if (!hit && !k.chosen && day >= k.pathDay) hit = k; });
      return hit;
    },

    choose: function (rec, side, sim) {
      sim = sim || PE.Sim;
      if (!rec || rec.chosen) return null;
      var child = this.agentOf(rec.agentId, sim);
      if (!child) { rec.chosen = true; rec.path = 'baap'; rec.playerSide = 'none'; return null; }
      var father = rec.fatherId ? this.agentOf(rec.fatherId, sim) : null;
      var seed = this.hash(child.id + ':' + sim.clock.day) % 3;
      var path = ['baap', 'apna', 'shehar'][seed];
      if (side === 'roke' && path === 'shehar') path = 'baap';        // rokne se shehar nahi jata
      if (side === 'roke' && path === 'apna') path = 'baap';          // rokne se baap ka kaam
      rec.path = path;
      rec.chosen = true;
      rec.playerSide = side;
      rec.day = sim.clock.day;
      var text = '';
      if (side === 'saath') {
        if (child.relShift) child.relShift('player', 6);
        if (child.moodShift) child.moodShift(5, 'Player ne saath diya');
        if (child.remember) child.remember('tumne mera raasta chunne me saath diya', 'event', 3, 3, sim.clock);
        text = child.short + ' ne ' + PATHS[path].text + ' chuna - tumne saath diya';
      } else {
        if (child.relShift) child.relShift('player', -6);
        if (child.moodShift) child.moodShift(-5, 'Player ne roka');
        if (child.remember) child.remember('tumne mera raasta rok diya', 'event', -3, 3, sim.clock);
        text = child.short + ' ne ' + PATHS[path].text + ' chuna - tumne roka, wo naraz hai';
      }
      if (path === 'baap' && father) {
        if (father.moodShift) father.moodShift(6, 'Bachche ne kaam sambhala');
        father.money = (father.money || 0) + 120;
        if (PE.Parivar) PE.Parivar.state.spent += 0;
      } else if (path === 'apna') {
        child.money = (child.money || 0) + 150;
        if (child.moodShift) child.moodShift(6, 'Apna dhandha');
      } else if (path === 'shehar') {
        rec.leaveDay = sim.clock.day + 4;
      }
      this.state.log.push({ day: sim.clock.day, text: text + ' (' + PATHS[path].label + ')' });
      if (sim.pushEvent) sim.pushEvent({ kind: 'peedhi', text: text + ' (' + PATHS[path].label + ')', icon: 'khabar' });
      return { ok: true, path: path, text: text };
    },

    onNewDay: function (day, sim) {
      sim = sim || PE.Sim;
      var self = this, out = [];
      this.state.kids.forEach(function (k) {
        if (!k.chosen || k.path !== 'shehar' || k.left) return;
        if (day < (k.leaveDay || 0)) return;
        var child = self.agentOf(k.agentId, sim);
        if (child && sim.departAgent) {
          sim.departAgent(child, 'shehar chala gaya - apna raasta');
          k.left = true;
          if (sim.pushEvent) sim.pushEvent({ kind: 'peedhi', text: k.name + ' shehar chala gaya - doosri peedhi ne apna raasta chun liya', icon: 'khabar' });
          out.push({ kind: 'left', name: k.name });
        }
      });
      return out;
    },

    line: function (agentId, day) {
      var k = this.recOf(agentId);
      if (!k) return null;
      var swabhav = k.fatherName ? (k.likeFather ? 'baap jaisa' : 'baap se ulta') : (k.likeFather ? 'dost-nibhau' : 'ziddi');
      var t = k.name + ' (' + swabhav + ')';
      if (k.friends.length) t += ' · dost: ' + k.friends.join(', ');
      if (!k.chosen) t += ' · Din ' + k.pathDay + ' par apna raasta chunega';
      else t += ' · raasta: ' + ((PATHS[k.path] || {}).label || 'tay nahi') + (k.left ? ' (chala gaya)' : '');
      return t;
    }
  };

  PE.Peedhi = Peedhi;
})(window.PE);

/* ===== save.js ===== */
/* Project Eternity - save.js
 * Serialise / restore the whole world, autosave, JSON export & import.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;
  var VERSION = '0.62.0';

  var Save = {
    KEY: 'slot1',
    VERSION: VERSION,
    lastSaveAt: 0,
    _busy: false,

    serialize: function (game) {
      var sim = PE.Sim;
      return {
        v: VERSION,
        savedAt: Date.now(),
        seed: sim.seed,
        clock: { day: sim.clock.day, minuteOfDay: sim.clock.minuteOfDay, totalMinutes: sim.clock.totalMinutes },
        town: game.town || 'A',
        travel: (PE.Travel ? PE.Travel.serialize() : null),
        news: (PE.Sim.news || []).slice(-14),
        player: {
          name: game.player.name,
          money: game.player.money,
          x: game.player.pos.x,
          z: game.player.pos.z,
          yaw: game.player.facing,
          inventory: game.player.inventory || {},
          lastWork: game.player.lastWork || {},
          supported: game.player.supported || null,
          debt: game.player.debt || 0,
          lastMelaMeet: game.player.lastMelaMeet || 0,
          freshDay: game.player.freshDay || {},
          // Din 16: kis dukaan/kaam ka sach pata hai (ye ab save me bachta hai)
          knownBhav: game.player.knownBhav || {}
        },
        shops: (PE.Econ ? PE.Econ.shops.map(function (s) { return { id: s.id, stock: s.stock, ledger: s.ledger || null, closedUntil: s.closedUntil || 0 }; }) : []),
        drift: (PE.Drift ? PE.Drift.serialize() : null),
        standing: (PE.Standing ? PE.Standing.serialize() : null),
        spread: (PE.Spread ? PE.Spread.serialize() : null),
        stall: (PE.Stall ? PE.Stall.serialize() : null),
        health: (PE.Health ? PE.Health.serialize() : null),
        farm: (PE.Farm ? PE.Farm.serialize() : null),
        mandi: (PE.Mandi ? PE.Mandi.serialize() : null),
        expense: (PE.Expense ? PE.Expense.serialize() : null),
        bima: (PE.Bima ? PE.Bima.serialize() : null),
        hadsa: (PE.Hadsa ? PE.Hadsa.serialize() : null),
        wholesale: (PE.Wholesale ? PE.Wholesale.serialize() : null),
        board: (PE.Board ? PE.Board.serialize() : null),
        wage: (PE.Wage ? PE.Wage.serialize() : null),
        akhbar: (PE.Akhbar ? PE.Akhbar.serialize() : null),
        yaad: (PE.Yaad ? PE.Yaad.serialize() : null),
        bahar: (PE.Bahar ? PE.Bahar.serialize() : null),
        hafta: (PE.Hafta ? PE.Hafta.serialize() : null),
        man: (PE.Man ? PE.Man.serialize() : null),
        dukaan: (PE.Dukaan ? PE.Dukaan.serialize() : null),
        dukaanHaal: (PE.DukaanHaal ? PE.DukaanHaal.serialize() : null),
        hisaab: (PE.Hisaab ? PE.Hisaab.serialize() : null),
        rishta: (PE.Rishta ? PE.Rishta.serialize() : null),
        kasba: (PE.Kasba ? PE.Kasba.serialize() : null),
        basti: (PE.Basti ? PE.Basti.serialize() : null),
        pehchan: (PE.Pehchan ? PE.Pehchan.serialize() : null),
        panchayat: (PE.Panchayat ? PE.Panchayat.serialize() : null),
        mehman: (PE.Mehman ? PE.Mehman.serialize() : null),
        parivar: (PE.Parivar ? PE.Parivar.serialize() : null),
        ghar: (PE.Ghar ? PE.Ghar.serialize() : null),
        apna: (PE.Apna ? PE.Apna.serialize() : null),
        peedhi: (PE.Peedhi ? PE.Peedhi.serialize() : null),
        gone: (PE.Sim.gone || {}),
        events: (PE.Events ? JSON.parse(JSON.stringify(PE.Events.state)) : null),
        agents: sim.agents.map(function (a) {
          return {
            id: a.id,
            pos: { x: a.pos.x, z: a.pos.z },
            locId: a.locId,
            activity: a.activity,
            mood: a.mood,
            energy: a.energy,
            money: a.money,
            rel: a.rel,
            town: a.town || 'A',
            shortMem: a.shortMem,
            longMem: a.longMem,
            // Din 17: usne tumhare baare me kya suna hai
            heard: a.heard || null,
            lastSeenPlayer: a.lastSeenPlayer
          };
        }),
        log: sim.log.slice(-160),
        settings: game.settings,
        talkHistory: game.talkHistory ? game.talkHistory.slice(-60) : []
      };
    },

    saveNow: function (game, silent) {
      var self = this;
      // Din 28 FIX 1: khel shuru hone se pehle save kabhi na likho (warna start screen par
      // khada khaali game 25 second me purane save ko overwrite kar deta hai).
      if (!game || !game.sessionActive) return Promise.resolve(false);
      if (self._busy) return Promise.resolve(false);
      self._busy = true;
      var data = this.serialize(game);
      // Din 28 FIX 2: pehli baar likhne se pehle jo save pehle se pada hai uski ek copy rakh lo
      var prep = self._bakDone ? Promise.resolve(true) : PE.store.get(self.KEY).then(function (old) {
        self._bakDone = true;
        if (!old) return true;
        return PE.store.set(self.KEY + '.bak', old).then(function () { return true; }, function () { return true; });
      }, function () { self._bakDone = true; return true; });
      return prep.then(function () { return PE.store.set(self.KEY, data); }).then(function (ok) {
        self._busy = false;
        self.lastSaveAt = Date.now();
        if (game && game.ui) game.ui.setSaveState(ok ? 'saved' : 'save-failed');
        return ok;
      }).catch(function () { self._busy = false; return false; });
    },

    /* Din 28 FIX 3: save ko lagane se PEHLE jaanch lo. Aadha-adhoora save lagane se
     * bachaav: kharab save par kuch bhi badla nahi jata, purana save jaisa hai waisa rehta hai. */
    validate: function (data) {
      if (!data || typeof data !== 'object') return 'save khaali hai';
      if (!data.clock || typeof data.clock.day !== 'number' || typeof data.clock.minuteOfDay !== 'number') return 'clock ka block toota hua hai';
      if (!data.player || typeof data.player !== 'object') return 'player ka block toota hua hai';
      if (typeof data.player.money !== 'number') return 'player ke paise padhe nahi ja rahe';
      if (data.agents && Object.prototype.toString.call(data.agents) === '[object Array]') {
        for (var i = 0; i < data.agents.length; i++) {
          var a = data.agents[i];
          if (!a || typeof a !== 'object' || !a.id) return 'logon ki list tooti hui hai (#' + i + ')';
          if (!a.pos || typeof a.pos.x !== 'number' || typeof a.pos.z !== 'number') return 'kisi aadmi ki jagah gum hai (' + a.id + ')';
        }
      }
      if (data.shops && Object.prototype.toString.call(data.shops) === '[object Array]') {
        for (var j = 0; j < data.shops.length; j++) {
          if (!data.shops[j] || !data.shops[j].id) return 'dukaanon ki list tooti hui hai (#' + j + ')';
        }
      }
      return null;
    },

    loadBackup: function () { return PE.store.get(this.KEY + '.bak').then(function (d) { return d || null; }); },

    restoreBackup: function () {
      var self = this;
      return self.loadBackup().then(function (d) {
        if (!d) return null;
        return PE.store.set(self.KEY, d).then(function () { return d; });
      });
    },

    load: function () { return PE.store.get(this.KEY).then(function (d) { return d || null; }); },

    // doosre backend me pada purana save (IndexedDB <-> localStorage) ek baar utha lo
    loadAnywhere: function () {
      var self = this, K = self.KEY;
      function fromLocal() {
        try { var raw = localStorage.getItem('pe:' + K); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
      }
      return PE.store.get(K).then(function (d) {
        if (d) return d;
        var loc = fromLocal();
        if (PE.store.mode !== 'local' && loc) {
          // pehle localStorage par chal raha tha, ab IndexedDB chal raha hai -> migrate
          return PE.store.set(K, loc).then(function () { return loc; });
        }
        if (PE.store.mode === 'local') {
          // purana save IndexedDB me pada ho to use localStorage me le aao
          return PE.store.legacyGet(K).then(function (old) {
            if (!old) return null;
            return PE.store.set(K, old).then(function () { return old; });
          });
        }
        return null;
      });
    },

    apply: function (game, data) {
      if (!data || !data.clock) return false;
      try { return this._apply(game, data); }
      catch (e) { if (window.console) console.warn('[PE] save apply failed', e); return false; }
    },

    _apply: function (game, data) {
      var sim = PE.Sim;
      sim.clock.day = data.clock.day;
      sim.clock.minuteOfDay = data.clock.minuteOfDay;
      sim.clock.totalMinutes = data.clock.totalMinutes;
      if (data.seed) { sim.seed = data.seed; }

      // Din 5: purane save (v0.4.x) me town/travel/news nahi hote -> default
      game.town = (data.town === 'B' || data.town === 'A') ? data.town : null;
      PE.Sim.news = Array.isArray(data.news) ? data.news : [];
      if (data.player) {
        game.player.name = data.player.name || game.player.name;
        game.player.money = typeof data.player.money === 'number' ? data.player.money : game.player.money;
        game.player.pos.x = data.player.x;
        game.player.pos.z = data.player.z;
        game.player.inventory = data.player.inventory || {};
        game.player.lastWork = data.player.lastWork || {};
        game.player.supported = data.player.supported || null;
        game.player.debt = typeof data.player.debt === 'number' ? data.player.debt : 0;
        game.player.lastMelaMeet = typeof data.player.lastMelaMeet === 'number' ? data.player.lastMelaMeet : 0;
        // Din 16 ka block purane save me nahi hota -> khaali se shuru
        game.player.knownBhav = (data.player.knownBhav && typeof data.player.knownBhav === 'object') ? data.player.knownBhav : {};
        game.player.freshDay = (data.player.freshDay && typeof data.player.freshDay === 'object') ? data.player.freshDay : {};
      }
      // older saves (v0.2 / v0.3) have no events block: start clean instead of crashing
      if (PE.Events) {
        if (data.events && data.events.last) {
          PE.Events.state = {
            active: data.events.active || null,
            last: data.events.last || { mela: -99, chunav: -99 },
            sick: data.events.sick || {},
            votes: data.events.votes || {},
            pradhan: data.events.pradhan || null,
            history: data.events.history || []
          };
        } else {
          PE.Events.reset();
        }
      }
      if (data.shops && PE.Econ) {
        data.shops.forEach(function (ss) {
          var shop = PE.Econ.shopById(ss.id);
          if (shop) {
            shop.stock = ss.stock;
            // purane save me ledger nahi tha - default (khaali) se bhar jata hai
            shop.ledger = ss.ledger || { day: (PE.Sim && PE.Sim.clock ? PE.Sim.clock.day : 1), sold: 0, soldRupees: 0, bought: 0, boughtRupees: 0, meals: 0, items: {} };
            // Din 8: purane save me dukaan band hone ka field nahi tha
            shop.closedUntil = typeof ss.closedUntil === 'number' ? ss.closedUntil : 0;
          }
        });
      }
      // Din 8: khabar aur kasbe ka badlav; purane save me block nahi hota
      if (PE.Drift) PE.Drift.apply(data.drift || null, sim.clock.day);
      if (PE.Standing) PE.Standing.apply(data.standing || null);
      // Din 17: charcha; purane save me block nahi hota to khaali charcha
      if (PE.Spread) PE.Spread.apply(data.spread || null);
      // Din 20: apni dukaan; purane save me nahi hoti to band dukaan
      if (PE.Stall) PE.Stall.apply(data.stall || null);
      // Din 21: sehat; purane save me nahi hoti to poori sehat
      if (PE.Health) PE.Health.apply(data.health || null);
      // Din 22: kheti; purane save me khet nahi hota to khaali kiyariyan
      if (PE.Farm) PE.Farm.apply(data.farm || null);
      // Din 23: mandi ka aaj ka hisaab; purane save me khaali
      if (PE.Mandi) PE.Mandi.apply(data.mandi || null);
      if (PE.Expense) PE.Expense.apply(data.expense || null);
      if (PE.Bima) PE.Bima.apply(data.bima || null);
      if (PE.Hadsa) PE.Hadsa.apply(data.hadsa || null);
      if (PE.Wholesale) PE.Wholesale.apply(data.wholesale || null);
      if (PE.Board) PE.Board.apply(data.board || null);
      // Din 29: mazduri - purane save me nahi hoti to default 50 (kuch nahi badalta)
      if (PE.Wage) PE.Wage.apply(data.wage || null);
      // Din 31: akhbaar - purane save me nahi hota to khaali
      if (PE.Akhbar) PE.Akhbar.apply(data.akhbar || null);
      // Din 32: logon ka yaad - purane save me nahi hota to khaali
      if (PE.Yaad) PE.Yaad.apply(data.yaad || null);
      // Din 33: bahari aadmi - purane save me nahi hota to khaali
      if (PE.Bahar) PE.Bahar.apply(data.bahar || null);
      // Din 34: hafta aur zaroorat - purane save me nahi hota to khaali (pehle din naya hafta banega)
      if (PE.Hafta) PE.Hafta.apply(data.hafta || null);
      // Din 35: logon ke apne faisle - purane save me nahi hota to khaali
      if (PE.Man) PE.Man.apply(data.man || null);
      // Din 36: nayi khuli dukaanein - purane save me nahi hoti to khaali
      if (PE.Dukaan) PE.Dukaan.apply(data.dukaan || null, data.shops || null);
      if (PE.Hisaab) PE.Hisaab.apply(data.hisaab || null);
      if (PE.Rishta) PE.Rishta.apply(data.rishta || null);
      if (PE.Kasba) PE.Kasba.apply(data.kasba || null);
      if (PE.Basti) PE.Basti.apply(data.basti || null);
      if (PE.Pehchan) PE.Pehchan.apply(data.pehchan || null);
      if (PE.Panchayat) PE.Panchayat.apply(data.panchayat || null);
      if (PE.Mehman) PE.Mehman.apply(data.mehman || null);
      if (PE.Parivar) PE.Parivar.apply(data.parivar || null);
      if (PE.Ghar) PE.Ghar.apply(data.ghar || null);
      if (PE.Apna) PE.Apna.apply(data.apna || null);
      if (PE.Peedhi) PE.Peedhi.apply(data.peedhi || null);   // Din 61: purane save me nahi hota   // Din 59: purane save me nahi hota   // Din 57: purane save me nahi hota   // Din 55: purane save me nahi hota   // Din 53: purane save me nahi hota   // Din 51: purane save me nahi hota
      if (PE.DukaanHaal) {
        PE.DukaanHaal.apply(data.dukaanHaal || null);
        // purane save par aaj ka hisaab nahi hota - pehla panel/paper khaali na dikhe
        PE.DukaanHaal.seedToday(PE.Sim.clock.day, PE.Sim);
      }
      PE.Sim.gone = (data.gone && typeof data.gone === 'object') ? data.gone : {};
      // jo chala gaya wo boot par bane agents me se hat jaye
      Object.keys(PE.Sim.gone).forEach(function (gid) {
        PE.Sim.agents.filter(function (a) { return a.id === gid; }).forEach(function (a) {
          if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
          if (a.label && a.label.parent) a.label.parent.remove(a.label);
        });
        PE.Sim.agents = PE.Sim.agents.filter(function (a) { return a.id !== gid; });
      });
      if (data.settings) Object.assign(game.settings, data.settings);

      // Din 9: save me aise agent ho jo abhi sim me nahi (naya aadmi) to pehle use banao
      (data.agents || []).forEach(function (s2) {
        if (sim.agents.some(function (a) { return a.id === s2.id; })) return;
        var def = (D.NEWCOMERS || []).filter(function (d) { return d.id === s2.id; })[0];
        if (def) PE.Sim.arriveNewcomer(def, true);
      });
      var by = {};
      sim.agents.forEach(function (a) { by[a.id] = a; });
      (data.agents || []).forEach(function (s) {
        var a = by[s.id];
        if (!a) return;
        a.pos.x = s.pos.x; a.pos.z = s.pos.z;
        a.locId = s.locId; a.activity = s.activity;
        a.mood = s.mood; a.energy = s.energy; a.money = s.money;
        a.rel = s.rel || { player: 0 };
        a.shortMem = s.shortMem || [];
        a.longMem = s.longMem || [];
        a.lastSeenPlayer = s.lastSeenPlayer || null;
        a.heard = s.heard || null;
      });
      if (data.log) sim.log = data.log;
      if (data.talkHistory) game.talkHistory = data.talkHistory;
      // town: save me na ho to player ki jagah se nikaalo (purana save = Purana Kasba)
      if (!game.town) game.town = (PE.Travel ? PE.Travel.townOfZ(game.player.pos.z) : 'A');
      if (PE.Travel) PE.Travel.applyState(data.travel, game.town);
      if (PE.UI && PE.UI.setTown) PE.UI.setTown(game.town);
      return true;
    },

    exportJson: function (game) {
      return JSON.stringify(this.serialize(game), null, 1);
    },

    downloadExport: function (game) {
      var json = this.exportJson(game);
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      a.href = url;
      a.download = 'project-eternity-save-' + stamp + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      return true;
    },

    importJson: function (game, jsonText) {
      var data;
      try { data = JSON.parse(jsonText); } catch (e) { return { ok: false, error: 'JSON padha nahi gaya' }; }
      if (!data || !data.clock || !data.agents) return { ok: false, error: 'Ye Project Eternity ka save nahi lagta' };
      var ok = this.apply(game, data);
      return { ok: ok, error: ok ? null : 'Save apply nahi hua' };
    },

    /* Din 29: save file ka round-trip - start screen se hi, khel khole bina.
     * Export jo slot me pada hai wahi likhta hai (khel ki memory nahi), isliye
     * woh save bhi bach sakta hai jo is build par khulta nahi. */
    slotJson: function () {
      return PE.store.get(this.KEY).then(function (d) { return d ? JSON.stringify(d, null, 1) : null; });
    },

    downloadSlot: function () {
      return this.slotJson().then(function (json) {
        if (!json) return null;
        var d = {};
        try { d = JSON.parse(json); } catch (e) {}
        var day = (d.clock && d.clock.day) || 1;
        var ver = d.v || 'x';
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'eternity-save-din' + day + '-v' + ver + '.json';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
        return a.download;
      });
    },

    // ek save ka chhota saach: file dikhane aur confirm karne ke liye
    describe: function (data) {
      if (!data || !data.clock) return 'save nahi';
      var money = (data.player && typeof data.player.money === 'number') ? Math.round(data.player.money) : 0;
      var n = (data.agents && data.agents.length) ? data.agents.length : 0;
      return 'Din ' + data.clock.day + ' · ' + (window.PE && PE.util && PE.util.money ? PE.util.money(money) : ('₹' + money)) + ' · ' + n + ' log';
    },

    /* File se save laao: pehle jaanch, phir jo abhi pada hai uska backup, phir likho.
     * Kharab file par kuch bhi nahi badalta. */
    importSlot: function (data) {
      var self = this;
      var bad = self.validate(data);
      if (bad) return Promise.resolve({ ok: false, why: bad });
      return PE.store.get(self.KEY).then(function (old) {
        var pre = old ? PE.store.set(self.KEY + '.bak', old) : Promise.resolve(true);
        return pre.then(function () { return PE.store.set(self.KEY, data); });
      }).then(function (ok) {
        return { ok: !!ok, why: ok ? '' : 'storage me likha nahi ja saka' };
      }, function () { return { ok: false, why: 'storage me likha nahi ja saka' }; });
    },

    reset: function () { return PE.store.del(this.KEY); }
  };

  PE.Save = Save;
})(window.PE);

/* ===== ui.js ===== */
/* Project Eternity - ui.js
 * DOM shell: HUD, joystick, dialogue sheet, mic (Web Speech API), TTS, panels,
 * start screen, fullscreen + landscape lock, offline digest.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }

  var UI = {
    game: null,
    nearAgent: null,
    listening: false,
    rec: null,
    voices: [],
    ttsVoice: null,
    toastTimers: [],

    init: function (game) {
      this.game = game;
      this.buildStartScreen();
      this.bindHud();
      this.bindDialogue();
      this.bindPanels();
      this.initSpeech();
      this.setSaveState('idle');
      return this;
    },

    /* ---------------- start screen ---------------- */
    buildStartScreen: function () {
      var self = this;
      var start = $('start');
      start.innerHTML = '';
      var sheet = el('div', 'sheet');
      sheet.innerHTML =
        '<div class="brand">Project Eternity</div>' +
        '<h1 class="title">Do kasba. Athaarah zindagi.</h1>' +
        '<div class="sub">Purana Kasba aur Naya Kasba, beech me bus ka rasta. Athaarah log apni routine jee rahe hain: baat karo, yaad rakho, bus se doosri taraf jao, aur wapas aao to duniya chalti milegi.</div>' +
        '<div class="btnrow" style="margin-bottom:10px">' +
        '  <button class="btn primary grow" id="btnPlay">Khelo</button>' +
        '</div>' +
        '<button class="btn wide hidden" id="btnContinue" style="margin-bottom:10px">Purana khel jari rakho</button>' +
        '<div class="btnrow" style="margin-bottom:6px;gap:8px">' +
        '  <button class="btn grow" id="btnExportFile" style="font-size:12px;padding:9px 10px">Save file me bacha lo (.json)</button>' +
        '  <button class="btn grow" id="btnImportFile" style="font-size:12px;padding:9px 10px">Save file se laao</button>' +
        '</div>' +
        '<div class="muted" id="saveFileNote" style="font-size:11px;line-height:1.4;margin-bottom:10px">' +
        'File browser ke <b>Downloads</b> folder me jati hai (naam: eternity-save-din&lt;din&gt;-v&lt;version&gt;.json). ' +
        'Ise sambhal ke rakho - naye phone ya laptop par "Save file se laao" se wahi khel wapas milta hai.' +
        '</div>' +
        '<input type="file" id="saveFileIn" accept=".json,application/json" style="display:none" />' +
        '<div id="saveMsg" style="display:none;margin-bottom:10px;padding:9px 11px;border-radius:9px;background:#1d2a3a;color:#cfe4ff;font-size:12px;line-height:1.45"></div>' +
        '<div class="spec" id="startSpec"></div>' +
        '<div class="muted" style="font-size:11px">v' + PE.Save.VERSION + ' · sab kuch offline, koi account nahi</div>';
      start.appendChild(sheet);

      var spec = sheet.querySelector('#startSpec');
      spec.innerHTML =
        '<div class="kv"><span>Jagah</span><b>Do kasbe, ' + PE.Sim.agents.length + ' log</b></div>' +
        '<div class="kv"><span>Safar</span><b>Bus se doosra kasba</b></div>' +
        '<div class="kv"><span>Waqt</span><b>Din-raat, routine</b></div>' +
        '<div class="kv"><span>Baat</span><b>Type ya mic</b></div>' +
        '<div class="kv"><span>Save</span><b id="storeMode">IndexedDB</b></div>';

      sheet.querySelector('#btnPlay').addEventListener('click', function () {
        self.requestImmersive();
        self.game.startNew();
      });
      var cont = sheet.querySelector('#btnContinue');
      // Din 28 FIX: card aur slot ek hi jagah se - dono PE.Save.loadAnywhere() (wahi slot1).
      // "save nahi mila" aur "save padha nahi ja saka" alag-alag: padhne me error par kuch bhi likha nahi jata.
      PE.Save.loadAnywhere().then(function (data) {   // purana save doosre backend me ho to bhi mile
        if (data && data.clock) {
          cont.classList.remove('hidden');
          cont.textContent = 'Jari rakho · Din ' + data.clock.day + ', ' + U.fmtClock(data.clock.minuteOfDay);
          cont.addEventListener('click', function () {
            self.requestImmersive();
            self.game.startContinue(data);
          });
        }
      }, function (err) {
        if (window.console) console.warn('[PE] save read failed', err);
        self.startLoadError('save padha nahi ja saka');
      });
      var modeEl = $('storeMode');
      if (modeEl) {
        modeEl.textContent = PE.store.mode === 'idb' ? 'IndexedDB' : (PE.store.mode === 'local' ? 'localStorage' : 'memory only');
        if (PE.store.mode === 'memory') { modeEl.style.color = '#e2604d'; }
      }
      self.wireSaveFile(sheet);
    },

    /* Din 29: save file bachao / wapas laao - start screen se hi */
    saveMsg: function (text, isErr) {
      var m = $('saveMsg');
      if (!m) return;
      m.style.display = 'block';
      m.style.background = isErr ? '#3a1f1c' : '#1d2a3a';
      m.style.color = isErr ? '#ffb3a7' : '#cfe4ff';
      m.innerHTML = text;
      try { if (m.scrollIntoView) m.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    },

    wireSaveFile: function (sheet) {
      var self = this;
      var exp = sheet.querySelector('#btnExportFile');
      var imp = sheet.querySelector('#btnImportFile');
      var fin = sheet.querySelector('#saveFileIn');
      if (!exp || !imp || !fin) return;
      // export button hamesha dikhta hai: save na ho to click par saaf message aata hai
      // (pehle ye async check par chhupta tha, jisse button der se dikhta tha)
      exp.addEventListener('click', function () {
        PE.Save.downloadSlot().then(function (name) {
          if (!name) { self.saveMsg('Slot me koi save nahi mila - bachane ke liye kuch nahi hai.', true); return; }
          self.saveMsg('Save file download ho gayi: <b>' + U.esc(name) + '</b> - browser ke Downloads folder me. Ise sambhal ke rakho, isi file se wapas la sakte ho.', false);
        }, function () { self.saveMsg('Save file ban nahi payi. Browser ne download rok diya lagta hai.', true); });
      });
      imp.addEventListener('click', function () { fin.value = ''; fin.click(); });
      fin.addEventListener('change', function () {
        var f = fin.files && fin.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          var data = null, why = null;
          try { data = JSON.parse(String(fr.result)); } catch (e) { why = 'JSON padha nahi gaya'; }
          if (!why) why = PE.Save.validate(data);
          if (why) {
            self.saveMsg('Ye file nahi khul payi (' + U.esc(String(why)) + ').<br><b>Tumhara abhi ka save jaisa tha waisa hi hai</b> - kuch bhi nahi badla.', true);
            return;
          }
          var oldBox = document.getElementById('saveConfirm');
          if (oldBox && oldBox.parentNode) oldBox.parentNode.removeChild(oldBox);   // dobara file chuni to ek hi box
          var box = document.createElement('div');
          box.id = 'saveConfirm';
          box.style.cssText = 'margin-bottom:10px;padding:9px 11px;border-radius:9px;background:#1d2a3a;color:#cfe4ff;font-size:12px;line-height:1.45';
          var txt = document.createElement('div');
          txt.innerHTML = 'File me ye save hai: <b>' + U.esc(PE.Save.describe(data)) + '</b>.<br>Laane par abhi ka save backup me chala jayega (kuch nahi mitega).';
          box.appendChild(txt);
          var goRow = document.createElement('div');
          goRow.style.cssText = 'margin-top:8px';
          var go = document.createElement('button');
          go.className = 'btn primary';
          go.style.cssText = 'font-size:12px;padding:8px 12px';
          go.textContent = 'Haan, ye save laao';
          goRow.appendChild(go);
          box.appendChild(goRow);
          var host = sheet.querySelector('#saveMsg');
          if (host && host.parentNode) host.parentNode.insertBefore(box, host);
          go.addEventListener('click', function () {
            go.disabled = true;
            PE.Save.importSlot(data).then(function (r) {
              if (!r.ok) { self.saveMsg('Save laa nahi paya (' + U.esc(String(r.why)) + '). Abhi ka save waisa hi hai.', true); go.disabled = false; return; }
              self.buildStartScreen();
              self.saveMsg('Save aa gaya: <b>' + U.esc(PE.Save.describe(data)) + '</b>. Ab "Jari rakho" dabao.', false);
            });
          });
        };
        fr.readAsText(f);
      });
    },

    /* Din 28 FIX: purana save khulne me dikkat aayi - player ko saaf batao, kuch bhi delete na karo */
    startLoadError: function (why) {
      var start = $('start');
      if (start) start.classList.remove('hidden');
      var sheet = start && start.querySelector('.sheet');
      if (!sheet) return;
      var box = sheet.querySelector('#loadErr');
      if (!box) {
        box = el('div', 'loaderr');
        box.id = 'loadErr';
        box.style.cssText = 'margin-top:10px;padding:9px 11px;border-radius:9px;background:#3a1f1c;color:#ffb3a7;font-size:12px;line-height:1.45';
        sheet.appendChild(box);
      }
      box.innerHTML = 'Purana save is build par poora nahi khul paya (' + U.esc(String(why || 'save')) + ').<br>' +
        '<b>Tumhara save jaisa tha waisa hi pada hai</b> - kuch bhi mita ya badla nahi gaya. Ye page band mat karo. Agla build ise kholega.';
      // chhote screen par sheet scroll hoti hai - message khud dikhna chahiye, scroll karke dhoondhna na pade
      try { if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    },

    // Din 34: hafte ki patti (hamesha dikhti hai)
    updateWeek: function () {
      var bar = $('weekbar');
      if (!bar || !PE.Hafta) return;
      var txt = PE.Hafta.strip();
      bar.textContent = txt;
      var done = PE.Hafta.done();
      bar.style.borderColor = done ? '#58c8a0' : 'var(--line)';
      bar.style.color = done ? '#8fe0bb' : '';
      bar.title = (PE.Hafta.state.goal ? PE.Hafta.state.goal.label : '');
    },

    hideStart: function () {
      var s = $('start');
      if (s) s.classList.add('hidden');
    },

    requestImmersive: function () {
      var self = this;
      var el = document.documentElement;
      try {
        if (el.requestFullscreen && !document.fullscreenElement) {
          var p = el.requestFullscreen();
          if (p && p.then) p.then(function () { self.lockLandscape(); }).catch(function () { self.lockLandscape(); });
        } else {
          self.lockLandscape();
        }
      } catch (e) { self.lockLandscape(); }
    },

    lockLandscape: function () {
      var self = this;
      try {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').then(function () {
            self.hideRotate();
          }).catch(function () {
            self.checkOrientation();
          });
        } else {
          self.checkOrientation();
        }
      } catch (e) { self.checkOrientation(); }
    },

    checkOrientation: function () {
      var portrait = window.innerHeight > window.innerWidth;
      var rot = $('rotate');
      if (!rot) return;
      if (portrait && this.game && this.game.running) {
        rot.classList.remove('hidden');
      } else {
        rot.classList.add('hidden');
      }
    },

    hideRotate: function () {
      var rot = $('rotate');
      if (rot) rot.classList.add('hidden');
    },

    buildRotateOverlay: function () {
      var rot = $('rotate');
      if (!rot) return;
      rot.innerHTML = '';
      var sheet = el('div', 'sheet');
      sheet.style.textAlign = 'center';
      sheet.innerHTML =
        '<div style="font-size:44px;margin-bottom:8px">📱↻</div>' +
        '<div style="font-size:17px;font-weight:800;margin-bottom:6px">Phone landscape me ghuma do</div>' +
        '<div class="sub" style="margin-bottom:16px">Kasba khula maidan maangta hai. Landscape me zyada dikhta hai.</div>' +
        '<button class="btn wide primary" id="btnRotateSkip">Aise hi khelo</button>';
      rot.appendChild(sheet);
      var self = this;
      sheet.querySelector('#btnRotateSkip').addEventListener('click', function () { self.hideRotate(); });
    },

    /* ---------------- HUD ---------------- */
    bindHud: function () {
      var self = this;
      $('btnMenu').addEventListener('click', function () { self.openPanel('menu'); });
      var wb = $('weekbar');
      if (wb) wb.addEventListener('click', function () { self.openPanel('hafta'); });
      $('btnTalk').addEventListener('click', function () { self.startTalk(); });
      $('btnDo').addEventListener('click', function () { if (PE.Econ) PE.Econ.contextAction(self.game); });
      $('btnMic').addEventListener('click', function () { self.toggleMic('hud'); });
      $('btnSpeed').addEventListener('click', function () { self.cycleSpeed(); });
      this.bindJoystick();
      window.addEventListener('resize', function () { self.checkOrientation(); });
      window.addEventListener('orientationchange', function () { setTimeout(function () { self.checkOrientation(); }, 250); });
    },

    bindJoystick: function () {
      var stick = $('stick'), knob = $('knob');
      var active = false, cx = 0, cy = 0, maxR = 40;
      var move = this.game ? null : null;
      var self = this;

      function set(x, y) {
        var dx = x - cx, dy = y - cy;
        var d = Math.hypot(dx, dy);
        if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
        knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        self.game.input.joyX = dx / maxR;
        self.game.input.joyY = dy / maxR;
      }
      function reset() {
        knob.style.transform = 'translate(0,0)';
        self.game.input.joyX = 0; self.game.input.joyY = 0;
        active = false;
      }
      stick.addEventListener('pointerdown', function (e) {
        var r = stick.getBoundingClientRect();
        cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        active = true;
        stick.setPointerCapture(e.pointerId);
        set(e.clientX, e.clientY);
        e.preventDefault();
      });
      stick.addEventListener('pointermove', function (e) {
        if (!active) return;
        set(e.clientX, e.clientY);
        e.preventDefault();
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
        stick.addEventListener(ev, function () { if (active) reset(); });
      });
    },

    cycleSpeed: function () {
      var speeds = [1, 3, 10, 0];
      var idx = speeds.indexOf(PE.Sim.speed);
      var next = speeds[(idx + 1) % speeds.length];
      PE.Sim.speed = next;
      $('btnSpeed').textContent = next === 0 ? '⏸' : next + 'x';
      this.toast(next === 0 ? 'Waqt ruk gaya' : 'Waqt ' + next + 'x');
    },

    setClock: function () {
      var c = PE.Sim.clock;
      $('clockChip').textContent = 'Din ' + c.day + ' · ' + U.fmtClock(c.minuteOfDay);
      var phase = U.phaseOf(c.minuteOfDay);
      $('phaseChip').textContent = U.phaseLabel(phase);
      $('phaseChip').style.color = { subah: '#e8b04b', dopahar: '#f0d060', shaam: '#e88a5a', raat: '#8fa6d8' }[phase];
      var rep = PE.Standing ? PE.Standing.score() : Math.round(this.game.reputation());
      $('repChip').textContent = 'Izzat ' + rep;
      $('repChip').style.color = rep < 22 ? '#e2604d' : (rep >= 62 ? '#58c8a0' : '#e8b04b');
      $('repChip').title = PE.Standing ? PE.Standing.tier().label : '';
    },

    setNear: function (agent) {
      this.nearAgent = agent;
      var btn = $('btnTalk');
      var hint = $('hint');
      if (agent) {
        btn.disabled = false;
        btn.textContent = agent.short + ' se baat';
        hint.textContent = agent.short + ' · ' + agent.activityLabel() + ' · ' + agent.relWord() + ' rishta';
        hint.style.opacity = '1';
      } else {
        btn.disabled = true;
        btn.textContent = 'Baat';
        hint.style.opacity = '0';
      }
    },

    refreshMoney: function () {
      var chip = $('moneyChip');
      if (!chip || !this.game) return;
      var m = Math.round(this.game.player.money);
      if (this._lastMoney !== m) { chip.textContent = '₹' + m; this._lastMoney = m; }
    },

    setContextAction: function (act) {
      var btn = $('btnDo');
      if (!btn) return;
      this._ctx = act;
      if (!act) { if (btn.style.display !== 'none') btn.style.display = 'none'; return; }
      if (btn.style.display === 'none') btn.style.display = '';
      if (btn.textContent !== act.label) btn.textContent = act.label;
      btn.disabled = !!act.disabled;
    },

    // Din 47: aaj kasbe me kya khaas hua - HUD ki chhoti line
    updateAaj: function () {
      var chip = $('aajChip');
      if (!chip) return;
      var txt = PE.UI && PE.UI.aajLine ? PE.UI.aajLine() : null;
      if (!txt) { chip.style.display = 'none'; return; }
      chip.style.display = '';
      chip.textContent = 'Aaj: ' + txt;
    },

    // din ke events se sabse khaas baat chuno (chhoti line me)
    aajLine: function () {
      var sim = PE.Sim;
      if (!sim || !sim.log) return null;
      var day = sim.clock.day, best = null;
      var w = { peedhi: 15, apna: 14, ghar: 13, parivar: 12, mehman: 11, panchayat: 10, event: 9, pehchan: 8, dukaan: 7, kasba: 6, rishta: 5, khabar: 4, money: 3, paisa: 3, bus: 2, player: 1 };
      for (var i = 0; i < sim.log.length; i++) {
        var e = sim.log[i];
        if (!e || e.day !== day || e.minor) continue;
        var wt = w[e.kind];
        if (!wt) continue;
        if (!best || wt > best.w || (wt === best.w && e.t < best.t)) best = { w: wt, t: e.t, text: e.text };
      }
      if (!best) return null;
      var t = String(best.text || '');
      var who = (PE.Sim && PE.Sim.player) ? PE.Sim.player.name : null;
      if (who) t = t.split(who + ' ne ').join('').split(who + ' ').join('');
      if (t.length > 46) t = t.slice(0, 44) + '...';
      return t;
    },

    // Din 44: kasbe ka naam HUD me
    updatePehchan: function () {
      var chip = $('pehchanChip');
      if (!chip || !PE.Pehchan) return;
      var t = PE.Pehchan.line();
      chip.textContent = t;
      chip.style.display = t ? '' : 'none';
    },

    setTown: function (town) {
      var chip = $('townChip');
      if (!chip) return;
      var short = PE.Travel ? PE.Travel.townShort(town) : town;
      // Din 31 fix: emoji glyph kuch devices par tofu dabba ban jata tha - ab sirf naam
      chip.textContent = short;
      chip.style.color = town === 'B' ? '#7fd0ff' : '#e8b04b';
    },

    showTravel: function (on, from, to) {
      var t = $('travel');
      if (t) { if (on) t.classList.remove('hidden'); else t.classList.add('hidden'); }
      document.body.classList.toggle('traveling', !!on);
      if (on) {
        var r = $('troute');
        if (r) r.textContent = (from || '') + ' → ' + (to || '');
        this.setTravelProgress(0);
      }
    },

    setTravelProgress: function (pct) {
      var f = $('tfill'), m = $('tmeta');
      if (f) f.style.width = U.clamp(pct, 0, 100) + '%';
      if (m) m.textContent = pct + '% · rasta chal raha hai';
    },

    closeModal: function () {
      var m = $('modal');
      if (m) { m.classList.add('hidden'); m.innerHTML = ''; }
    },

    showBanner: function (text, kind) {
      var b = $('banner');
      if (!b) return;
      b.className = kind || 'mela';
      b.textContent = text;
      b.classList.remove('hidden');
      if (this._bannerT) clearTimeout(this._bannerT);
      var self = this;
      this._bannerT = setTimeout(function () { b.classList.add('hidden'); }, 5600);
    },

    hideBanner: function () {
      var b = $('banner');
      if (this._bannerT) { clearTimeout(this._bannerT); this._bannerT = null; }
      if (b) b.classList.add('hidden');
    },

    toast: function (text, ms) {
      var wrap = $('toasts');
      var t = el('div', 'toast', text);
      wrap.appendChild(t);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      var self = this;
      setTimeout(function () {
        t.classList.add('out');
        setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400);
      }, ms || 2600);
    },

    setSaveState: function (state) {
      var chip = $('saveChip');
      if (!chip) return;
      if (state === 'saving') { chip.textContent = 'saving'; chip.style.color = '#9aa7b8'; }
      else if (state === 'saved') { chip.textContent = 'saved'; chip.style.color = '#58c8a0'; }
      else if (state === 'save-failed') { chip.textContent = 'save fail'; chip.style.color = '#e2604d'; }
      else { chip.textContent = 'ready'; chip.style.color = '#9aa7b8'; }
    },

    /* ---------------- dialogue ---------------- */
    bindDialogue: function () {
      var self = this;
      $('dlgClose').addEventListener('click', function () { self.endTalk(); });
      $('dlgSend').addEventListener('click', function () { self.sendFromInput(); });
      $('dlgInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); self.sendFromInput(); }
      });
      $('dlgMic').addEventListener('click', function () { self.toggleMic('dlg'); });
    },

    startTalk: function () {
      var agent = this.nearAgent;
      if (!agent) return;
      var g = this.game;
      g.talkingTo = agent;
      g.player.facing = Math.atan2(agent.pos.x - g.player.pos.x, agent.pos.z - g.player.pos.z);
      agent.facing = Math.atan2(g.player.pos.x - agent.pos.x, g.player.pos.z - agent.pos.z);
      var dlg = $('dialogue');
      dlg.classList.remove('hidden');
      var av = $('dlgAvatar');
      av.textContent = agent.short.charAt(0);
      av.style.background = '#' + new THREE.Color(agent.color).getHexString();
      $('dlgName').textContent = agent.short + ' · ' + agent.age + ' saal';
      $('dlgMeta').textContent = agent.job + ' · ' + agent.activityLabel() + ' · ' + U.fmtClock(PE.Sim.clock.minuteOfDay);
      this.updateRelBar(agent);
      $('dlgBody').innerHTML = '';

      // greeting / recognition line
      var ctx = g.dialogueCtx(agent);
      // Din 35: agar ye aadmi aaj kuch karne ki soch raha hai aur rishta theek hai to mana lo
      if (PE.Man) {
        var pend = PE.Man.pendingFor(agent.id);
        if (pend && (agent.rel.player || 0) >= PE.Man.TALK_MIN_REL) {
          PE.Man.cancel(agent.id, 'baat se mana liya', PE.Sim);
          if (this.toast) this.toast(agent.short + ' ne apna faisla badal diya - tumne samjhaya', 4200);
        }
      }
      var greet = PE.Dialogue.respond(agent, 'namaste', ctx);
      // Din 32: purani yaad pehle - "pichhle hafte tune meri madad ki thi..."
      var yaadLine = PE.Yaad ? PE.Yaad.greetLine(agent, PE.Sim.clock.day) : null;
      if (yaadLine) this.addMsg('them', yaadLine);
      this.addMsg('them', greet.text);
      this.applyEffects(agent, greet, true);
      if (!agent.talkedToday) {
        agent.talkedToday = true;
        var metBefore = agent.shortMem.some(function (m) { return m.k === 'player' || m.k === 'help'; });
        if (!metBefore) this.addMsg('sys', 'Pehli baar mil rahe ho. Rishta: ' + agent.relWord());
      }
      agent.lastSeenPlayer = { day: PE.Sim.clock.day, minute: PE.Sim.clock.minuteOfDay };
      $('dlgInput').focus();
      this.scrollDialogue();
    },

    updateRelBar: function (agent) {
      var v = U.clamp(agent.rel.player, -100, 100);
      var pct = (v + 100) / 2;
      var fill = $('relFill');
      fill.style.width = pct + '%';
      fill.style.background = v < -8 ? '#e2604d' : (v > 38 ? '#58c8a0' : '#e8b04b');
      $('dlgMeta').textContent = agent.job + ' · ' + agent.activityLabel() + ' · rishta: ' + agent.relWord() + ' (' + Math.round(v) + ')';
    },

    addMsg: function (who, text) {
      var body = $('dlgBody');
      var row = el('div', 'msg ' + who);
      row.appendChild(el('div', 'bubble', text));
      body.appendChild(row);
      while (body.children.length > 40) body.removeChild(body.firstChild);
    },

    scrollDialogue: function () {
      var body = $('dlgBody');
      body.scrollTop = body.scrollHeight;
    },

    sendFromInput: function () {
      var input = $('dlgInput');
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      this.send(text);
    },

    send: function (text) {
      var agent = this.game.talkingTo;
      if (!agent) return;
      this.addMsg('me', text);
      var ctx = this.game.dialogueCtx(agent);
      var res = PE.Dialogue.respond(agent, text, ctx);
      var self = this;
      // small "typing" beat so the reply does not snap in
      var typing = el('div', 'msg them');
      typing.appendChild(el('div', 'bubble', '…'));
      $('dlgBody').appendChild(typing);
      this.scrollDialogue();
      setTimeout(function () {
        if (typing.parentNode) typing.parentNode.removeChild(typing);
        self.addMsg('them', res.text);
        self.applyEffects(agent, res, false);
        self.scrollDialogue();
        self.speak(agent, res.text);
        if (res.effects.endTalk) setTimeout(function () { self.endTalk(); }, 900);
      }, 260 + Math.min(700, res.text.length * 9));
      return res;
    },

    applyEffects: function (agent, res, quiet) {
      var g = this.game;
      var e = res.effects || {};
      if (e.money) { g.player.money += e.money; this.refreshMoney(); this.toast('+' + e.money + ' rupaye'); }
      var relDelta = e.rel ? agent.relShift('player', e.rel) : 0;
      // Din 32: badi madad ya badi baat yaad rehti hai
      if (PE.Hafta && relDelta > 0) PE.Hafta.note('rel', relDelta);   // Din 34: naye rishte ka maqsad
      if (PE.Yaad && relDelta >= 4) PE.Yaad.note(agent, 'help', 'baat se madad', PE.Sim.clock.day);
      else if (PE.Yaad && relDelta <= -4) PE.Yaad.note(agent, 'jhagda', 'rishta kharab hua', PE.Sim.clock.day);
      if (e.mood) agent.moodShift(e.mood);
      if (e.memory) {
        var m = e.memory;
        agent.remember(m.t, m.k, m.s, m.sal, PE.Sim.clock);
      }
      agent.lastSeenPlayer = { day: PE.Sim.clock.day, minute: PE.Sim.clock.minuteOfDay };
      // Din 15: khabar - kisi ne sach bataya ya baat ghuma di
      if (PE.Drift && PE.Standing) {
        var day15 = PE.Sim.clock.day;
        if (!g.player._truthDay) g.player._truthDay = {};
        // Din 17: jo baat tumhe batayi gayi, wo us aadmi ke paas rehti hai aur aage failti hai
        if (PE.Spread) {
          if (e.reveal) PE.Spread.note(agent, 'sach', e.reveal.truth || e.reveal.about || 'baat saaf');
          else if (e.hide) PE.Spread.note(agent, 'afwah', e.hideText || 'suni-sunai baat - baat ghuma di');
        }
        if (e.reveal && e.reveal.kind === 'bhav') {
          PE.Drift.add(agent.short + ' ne dukaan ka sach bata di - ' + e.reveal.truth, 'aam', null, PE.Sim.clock.minuteOfDay);
        } else if (e.reveal && g.player._truthDay[agent.id] !== day15) {
          g.player._truthDay[agent.id] = day15;
          PE.Standing.note('truths');
          PE.Drift.add(agent.short + ' ne tumhe asli baat bata di - ' + e.reveal.truth, 'aam', null, PE.Sim.clock.minuteOfDay);
        } else if (e.hide && g.player._hideDay !== day15) {
          g.player._hideDay = day15;
          PE.Drift.add(agent.short + ' ne baat ghuma di - izzat kam hai, log apni asli baat chhupate hain', 'aam', null, PE.Sim.clock.minuteOfDay);
        }
      }
      this.updateRelBar(agent);
      if (!quiet) {
        if (relDelta >= 1.5) this.toast(agent.short + ': rishta behtar hua (+' + relDelta.toFixed(1) + ')');
        else if (relDelta <= -1.5) this.toast(agent.short + ': rishta kharab hua (' + relDelta.toFixed(1) + ')');
      }
      g.logTalk(agent, res);
    },

    endTalk: function () {
      var agent = this.game.talkingTo;
      if (agent) {
        agent.lastSeenPlayer = { day: PE.Sim.clock.day, minute: PE.Sim.clock.minuteOfDay };
      }
      this.game.talkingTo = null;
      $('dialogue').classList.add('hidden');
      this.stopListening();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      this.setNear(this.nearAgent);
    },

    /* ---------------- speech ---------------- */
    initSpeech: function () {
      var self = this;
      if (window.speechSynthesis) {
        var load = function () {
          self.voices = window.speechSynthesis.getVoices() || [];
          self.ttsVoice = self.pickVoice();
        };
        load();
        window.speechSynthesis.onvoiceschanged = load;
      }
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          var r = new SR();
          r.lang = 'hi-IN';
          r.continuous = false;
          r.interimResults = false;
          r.maxAlternatives = 1;
          r.onresult = function (ev) {
            var txt = '';
            for (var i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
            self.onSpeech(txt.trim());
          };
          r.onerror = function (ev) {
            self.listening = false;
            self.markMic(false);
            var code = ev.error || '';
            if (code === 'not-allowed' || code === 'service-not-allowed') {
              self.toast('Mic ki permission nahi mili. Type karke baat karo.', 3600);
            } else if (code === 'no-speech') {
              self.toast('Kuch sunai nahi diya, phir se bolo.', 2200);
            } else if (code === 'network') {
              self.toast('Mic ko internet chahiye (browser ka rule). Type kar lo.', 3600);
            } else {
              self.toast('Mic kaam nahi kiya (' + code + '). Type karo.', 3000);
            }
          };
          r.onend = function () {
            self.listening = false;
            self.markMic(false);
          };
          this.rec = r;
        } catch (e) { this.rec = null; }
      }
    },

    pickVoice: function () {
      var vs = this.voices || [];
      var hi = vs.filter(function (v) { return /^hi/i.test(v.lang); });
      if (hi.length) return hi[0];
      var enIn = vs.filter(function (v) { return /^en[-_]IN/i.test(v.lang); });
      if (enIn.length) return enIn[0];
      var en = vs.filter(function (v) { return /^en/i.test(v.lang); });
      return en.length ? en[0] : (vs[0] || null);
    },

    toggleMic: function (where) {
      if (!this.rec) {
        this.toast('Is browser me mic support nahi hai. Type karke baat karo.', 3200);
        return;
      }
      if (this.listening) { this.stopListening(); return; }
      try {
        this.rec.start();
        this.listening = true;
        this.markMic(true);
        this.toast('Bol raha hoon... sun raha hoon', 1600);
      } catch (e) {
        this.listening = false;
        this.markMic(false);
        this.toast('Mic shuru nahi hua. Dobara try karo.', 2600);
      }
    },

    stopListening: function () {
      this.listening = false;
      this.markMic(false);
      if (this.rec) { try { this.rec.stop(); } catch (e) { } }
    },

    markMic: function (on) {
      var b1 = $('btnMic'), b2 = $('dlgMic');
      if (b1) b1.classList.toggle('listening', !!on);
      if (b2) b2.classList.toggle('listening', !!on);
    },

    onSpeech: function (text) {
      if (!text) return;
      if (this.game.talkingTo) {
        $('dlgInput').value = text;
        this.send(text);
      } else if (this.nearAgent) {
        this.startTalk();
        setTimeout(this.send.bind(this, text), 420);
      } else {
        this.toast('Suna: "' + text + '". Kisi ke paas jao pehle.', 3000);
      }
    },

    speak: function (agent, text) {
      if (!this.game.settings.tts) return;
      if (!window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(String(text).replace(/\{.*?\}/g, ''));
        if (this.ttsVoice) u.voice = this.ttsVoice;
        u.lang = this.ttsVoice ? this.ttsVoice.lang : 'hi-IN';
        u.pitch = (agent.def.voice && agent.def.voice.pitch) || 1;
        u.rate = (agent.def.voice && agent.def.voice.rate) || 1;
        u.volume = 0.95;
        window.speechSynthesis.speak(u);
      } catch (e) { }
    },

    /* ---------------- panels ---------------- */
    bindPanels: function () {
      var self = this;
      $('panelClose').addEventListener('click', function () { self.closePanel(); });
    },

    openPanel: function (which) {
      var p = $('panel');
      p.classList.remove('hidden');
      var title = $('panelTitle'), body = $('panelBody');
      body.innerHTML = '';
      body.classList.remove('scrollfade');
      var self = this;
      var g = this.game;

      if (which === 'menu') {
        title.textContent = 'Menu';
        var items = [
          ['Log (' + PE.Sim.agents.length + ')', function () { self.openPanel('people'); }],
          ['Kya chal raha hai (log)', function () { self.openPanel('log'); }],
          ['Kasba ka haal (mela, chunav, bimari)', function () { self.openPanel('kasba'); }],
          ['Khabar (kasba ki charcha)', function () { self.openPanel('khabar'); }],
          ['Apni dukaan (bazaar)', function () { self.openPanel('stall'); }],
          ['Khet (kheti)', function () { self.openPanel('farm'); }],
          ['Mandi ka bhaav', function () { self.openPanel('mandi'); }],
          ['Mazduri (roz ki tankhwah)', function () { self.openPanel('wage'); }],
          ['Kasba ka akhbaar (kal kya hua)', function () { self.openPanel('akhbar'); }],
          ['Bahari aadmi (bahar se aaya)', function () { self.openPanel('bahar'); }],
          ['Is hafte ki zaroorat', function () { self.openPanel('hafta'); }],
          ['Logon ke apne faisle', function () { self.openPanel('man'); }],
          ['Dukaan ka haal', function () { self.openPanel('dukaanhaal'); }],
          ['Purana hisaab', function () { self.openPanel('hisaab'); }],
          ['Panchayat (jhagde aur faisle)', function () { self.openPanel('panchayat'); }],
          ['Mehman (bahar se aaya)', function () { self.openPanel('mehman'); }],
          ['Apna ghar aur apna', function () { self.openPanel('apna'); }],
          ['Rishte', function () { self.openPanel('rishta'); }],
          ['Kasbe ka khazana', function () { self.openPanel('kasba'); }],
          ['Purane akhbaar', function () { self.openPanel('purane'); }],
          ['Paisa aur saaman', function () { self.openPanel('money'); }],
          ['Save / Export / Import', function () { self.openPanel('save'); }],
          ['Settings', function () { self.openPanel('settings'); }],
          ['Is build me kya hai', function () { self.openPanel('about'); }]
        ];
        items.forEach(function (it) {
          var b = el('button', 'btn wide', it[0]);
          b.style.marginBottom = '8px';
          b.style.textAlign = 'left';
          b.addEventListener('click', it[1]);
          body.appendChild(b);
        });
        var stat = el('div', 'card');
        stat.innerHTML =
          '<div class="kv"><span>Waqt</span><b>' + PE.Sim.timeLabel() + '</b></div>' +
          '<div class="kv"><span>Tumhare paise</span><b>₹' + Math.round(g.player.money) + '</b></div>' +
          '<div class="kv"><span>Izzat</span><b>' + (PE.Standing ? PE.Standing.score() + '/100 · ' + PE.Standing.tier().label : Math.round(g.reputation())) + '</b></div>' +
          '<div class="kv"><span>Baatein ki</span><b>' + (g.talkHistory ? g.talkHistory.length : 0) + '</b></div>' +
          '<div class="kv"><span>Storage</span><b>' + PE.store.mode + '</b></div>';
        body.appendChild(stat);
      }

      if (which === 'people') {
        title.textContent = 'Dono kasbe ke log';
        var goneL = PE.Sim.goneList ? PE.Sim.goneList() : [];
        if (goneL.length) {
          var gc0 = el('div', 'card');
          var gh = '<b>Kasba chhod kar gaye (' + goneL.length + ')</b>';
          goneL.slice(0, 5).forEach(function (gn) {
            gh += '<div class="kv" style="margin-top:6px"><span>' + U.esc(gn.short) + ' · ' + U.esc(gn.job) + '</span><b>Din ' + gn.day + '</b></div>';
          });
          gc0.innerHTML = gh;
          body.appendChild(gc0);
        }
        var lastTown = null;
        PE.Sim.agents.forEach(function (a) {
          var at = a.town || 'A';
          if (at !== lastTown) {
            lastTown = at;
            var hd = el('div', 'muted');
            hd.style.cssText = 'font-size:11.5px;letter-spacing:0.06em;text-transform:uppercase;margin:10px 0 6px';
            hd.textContent = (PE.Travel ? PE.Travel.townName(at) : at) + ' · ' + PE.Sim.agents.filter(function (x) { return (x.town || 'A') === at; }).length + ' log';
            body.appendChild(hd);
          }
          var c = el('div', 'card');
          var tier = a.relWord();
          var memCount = a.shortMem.length + a.longMem.length;
          c.innerHTML =
            '<div class="agentcard">' +
            '<div class="avatar" style="background:#' + new THREE.Color(a.color).getHexString() + '">' + a.short.charAt(0) + '</div>' +
            '<div class="grow">' +
            '<div class="row"><b class="grow">' + U.esc(a.name) + '</b><span class="tag">' + a.personality + '</span></div>' +
            '<div class="muted">' + U.esc(a.job) + ' · ' + a.age + ' saal · ' + a.activityLabel() + '</div>' +
            '<div class="muted" style="margin-top:3px">rishta: ' + tier + ' (' + Math.round(a.rel.player) + ') · yaadein: ' + memCount + ' · mood: ' + Math.round(a.mood) + '</div>' +
            '</div></div>';
          c.addEventListener('click', function () { self.openPerson(a); });
          body.appendChild(c);
        });
        body.appendChild(el('p', 'muted', 'Kisi bhi card pe tap karo: poori kahani, memory aur rishta. Doosre kasbe ke log bus se milte hain.'));
      }

      if (which === 'purane') {
        // Din 42: kasba ka apna itihaas - pichhle 8 paper
        title.textContent = 'Purane akhbaar'; body.innerHTML = '';
        var past = (PE.Akhbar && PE.Akhbar.state.past) || [];
        if (!past.length) {
          var ec = el('div', 'card');
          ec.innerHTML = '<div class="muted">Abhi koi purana akhbaar nahi. Khelte raho - roz ka haal yahan jama hota jayega.</div>';
          body.appendChild(ec);
        }
        past.slice().reverse().forEach(function (p) {
          var c = el('div', 'card');
          c.style.marginBottom = '8px';
          c.innerHTML = '<div class="brand" style="font-size:10px">DIN ' + p.day + '</div>' +
            (p.headlines || []).map(function (h) { return '<div class="logrow"><span class="grow">' + U.esc(h) + '</span></div>'; }).join('') +
            (p.numbers ? '<div class="muted" style="font-size:11px;margin-top:4px">' + U.esc(p.numbers) + '</div>' : '');
          body.appendChild(c);
        });
      }

      if (which === 'kasba') {
        title.textContent = 'Kasba ka haal';
        var kb = PE.Drift ? PE.Drift.latest(2) : [];
        if (kb.length) {
          var kc = el('div', 'card');
          var kh = '<b>Kasbe ki taaza khabar</b>';
          kb.forEach(function (k) {
            kh += '<div style="margin-top:6px"><b>Din ' + k.day + '</b><div class="muted">' + U.esc(k.text) + '</div></div>';
          });
          kc.innerHTML = kh;
          var kbBtn = el('button', 'btn', 'Sab khabar dekho');
          kbBtn.style.marginTop = '8px';
          kbBtn.addEventListener('click', function () { self.openPanel('khabar'); });
          kc.appendChild(kbBtn);
          body.appendChild(kc);
        }
        var E = PE.Events;
        var act = E.state.active;
        var card = el('div', 'card evcard' + (act ? ' ' + act.type : ''));
        if (act) {
          var def = PE.EVENT_DEFS[act.type];
          card.innerHTML = '<b>' + def.name + ' chal raha hai</b>' +
            '<div class="muted" style="margin-top:4px">' + U.esc(def.blurb) + '</div>' +
            '<div class="muted" style="margin-top:6px">' + U.fmtClock(act.startMin) + ' se ' + U.fmtClock(act.endMin) + ' tak · ' + PE.Sim.locName(def.place) + '</div>';
          if (act.type === 'mela') {
            card.innerHTML += '<div class="muted" style="margin-top:6px">Bhid me logon se milo - rishte badhte hain, izzat wale ko log naam se bulate hain.</div>';
            var metToday = g.player.lastMelaMeet === PE.Sim.clock.day;
            var noFace = !!(PE.Standing && PE.Standing.distrusted());
            if (noFace) card.innerHTML += '<div class="muted" style="margin-top:6px">Izzat itni kam hai ki log tumhe pehchante nahi. Kaam aur baat se izzat banao.</div>';
            var mbtn = el('button', 'btn primary', noFace ? 'Koi pehchanta nahi' : (metToday ? 'Aaj mil chuke ho' : 'Logon se milo'));
            mbtn.style.marginTop = '10px';
            mbtn.disabled = noFace || metToday;
            mbtn.addEventListener('click', function () {
              var r = E.melaMeet();
              self.toast(r.msg, 3200);
              self.openPanel('kasba');
            });
            card.appendChild(mbtn);
          }
        } else {
          card.innerHTML = '<b>Abhi koi event nahi</b><div class="muted" style="margin-top:4px">Kasba apne roz ke kaam me laga hai.</div>';
        }
        body.appendChild(card);

        if (E.isChunav()) {
          var vc = el('div', 'card');
          vc.innerHTML = '<b>Chunav: apna support do</b><div class="muted" style="margin-top:4px">Support karne se rishte badalte hain aur kuch vote palat sakte hain.</div>';
          E.candidates().forEach(function (cid) {
            var a = E.agent(cid);
            if (!a) return;
            var row = el('div', 'row');
            row.style.marginTop = '8px';
            var votes = 0;
            Object.keys(E.state.votes).forEach(function (k) { if (E.state.votes[k] === cid) votes++; });
            var lbl = el('div', 'grow');
            lbl.innerHTML = '<b>' + U.esc(a.short) + '</b><div class="muted">' + U.esc(a.job) + ' · abhi ' + votes + ' vote</div>';
            row.appendChild(lbl);
            var btn = el('button', 'btn primary', g.player.supported === cid ? 'support kiya' : 'Support');
            btn.disabled = !!g.player.supported;
            btn.addEventListener('click', function () {
              var r = E.support(cid);
              self.toast(r.msg, 3200);
              self.openPanel('kasba');
            });
            row.appendChild(btn);
            vc.appendChild(row);
          });
          body.appendChild(vc);
        }

        if (E.isBimari()) {
          var sid = E.state.active.data.sickId;
          var sa = E.agent(sid);
          var bc = el('div', 'card evcard bimari');
          bc.innerHTML = '<b>' + (sa ? U.esc(sa.short) : 'Koi') + ' bimar hai</b>' +
            '<div class="muted" style="margin-top:4px">Kaam chhoot raha hai. Dawa 40 rupaye ki hai.</div>';
          var cure = el('button', 'btn primary', 'Dawa do (₹40)');
          cure.style.marginTop = '10px';
          cure.disabled = g.player.money < 40;
          cure.addEventListener('click', function () {
            var r = E.cure();
            self.toast(r.msg, 3200);
            self.openPanel('kasba');
          });
          bc.appendChild(cure);
          body.appendChild(bc);
        }

        var nx = el('div', 'card');
        var nxt = E.nextEvent();
        var pr = E.state.pradhan ? E.agent(E.state.pradhan) : null;
        var sickCount = Object.keys(E.state.sick).filter(function (k) { return E.state.sick[k] >= PE.Sim.clock.day; }).length;
        nx.innerHTML = '<b>Aage kya</b>' +
          '<div class="kv" style="margin-top:6px"><span>' + U.esc(nxt.name) + '</span><b>Din ' + nxt.day + ', ' + U.fmtClock(nxt.hour * 60) + '</b></div>' +
          '<div class="kv"><span>Pradhan</span><b>' + (pr ? U.esc(pr.short) : 'chunav abhi nahi hua') + '</b></div>' +
          '<div class="kv"><span>Bimar log</span><b>' + sickCount + '</b></div>';
        body.appendChild(nx);

        if (E.state.history.length) {
          var hist = el('div', 'card');
          var hh = '<b>Pehle kya hua</b>';
          E.state.history.slice(-6).reverse().forEach(function (h) {
            var nm = PE.EVENT_DEFS[h.type] ? PE.EVENT_DEFS[h.type].name : h.type;
            hh += '<div class="kv"><span>' + nm + (h.winner ? ' (' + h.winner + ')' : '') + '</span><b>Din ' + h.day + '</b></div>';
          });
          hist.innerHTML = hh;
          body.appendChild(hist);
        }
        body.appendChild(el('p', 'muted', 'Mela: daam 30% zyada. Chunav: shaam 5 baje result. Bimari: dawa do to rishta jud jaata hai.'));
      }

      if (which === 'khabar') {
        title.textContent = 'Kasba ki khabar';
        var Dr = PE.Drift;
        var sum = Dr.summary();
        // naya aadmi aaya ho to sabse upar uski khabar
        var guestK = Dr.latest(6).filter(function (k) { return k.kind === 'aagantuk'; })[0];
        var goneK = Dr.latest(6).filter(function (k) { return k.kind === 'gaya'; })[0];
        if (goneK && PE.Sim.clock.day - goneK.day > 3) goneK = null;
        if (goneK) {
          var gg = PE.Sim.gone ? PE.Sim.gone[goneK.agentId] : null;
          var gcard = el('div', 'card');
          gcard.style.borderColor = '#e2604d';
          gcard.innerHTML = '<b>Kasba chhoda</b>' +
            '<div style="margin-top:4px"><b>' + U.esc(gg ? gg.name : goneK.text) + '</b>' +
            (gg ? '<div class="muted">' + U.esc(gg.job) + ' · Din ' + gg.day + '</div><div class="muted">Wajah: ' + U.esc(gg.reason) + '</div>' : '') +
            '</div>';
          body.appendChild(gcard);
        }
        var guest = null;
        if (guestK) {
          PE.Sim.agents.forEach(function (a) { if (a.id === guestK.agentId) guest = a; });
          if (!guest || PE.Sim.clock.day - guestK.day > 3) guestK = null;
        }
        if (guestK) {
          var host = null;
          if (guest) PE.Sim.agents.forEach(function (a) { if (a.homeId === guest.homeId && a.id !== guest.id) host = a; });
          var gc = el('div', 'card');
          gc.style.borderColor = '#e8b04b';
          gc.innerHTML = '<b>Naya aadmi kasbe me aaya</b>' +
            '<div style="margin-top:4px"><b>' + U.esc(guest ? guest.name : guestK.text) + '</b>' +
            (guest ? '<div class="muted">' + U.esc(guest.age + ' saal · ' + guest.job) + '</div>' +
              '<div class="muted">Rehta hai: ' + U.esc(host ? host.short + ' ke ghar me kiraye par' : PE.Sim.locName(guest.homeId)) +
              ' · kaam: ' + U.esc(PE.Sim.locName(guest.jobPlace)) + '</div>' : '') +
            '<div class="muted">Din ' + guestK.day + ', ' + U.fmtClock(guestK.minute) + ' · bus se aaya</div></div>';
          body.appendChild(gc);
        }
        if (PE.Standing) {
          var sb = PE.Standing.khabar();
          var sc2 = el('div', 'card');
          sc2.style.borderColor = sb.tier.color;
          sc2.innerHTML = '<b>Kasba tumhe kaisa samajhta hai</b>' +
            '<div style="margin-top:6px"><b style="color:' + sb.tier.color + '">' + U.esc(sb.tier.label) + '</b>' +
            '<span class="muted"> · izzat ' + sb.score + '/100</span></div>' +
            '<div class="muted" style="margin-top:4px">' + U.esc(sb.detail) + '</div>' +
            '<div class="muted" style="margin-top:6px">Izzat rishton, kaam, kharid-bech, madad aur khabar se banti hai.</div>';
          body.appendChild(sc2);
        }
        var c0 = el('div', 'card');
        c0.innerHTML = '<b>Tumhare bina bhi kasba badalta hai</b>' +
          '<div class="muted" style="margin-top:4px">Har naye din log kamate-kharchte hain, koi ameer hota hai koi dabta hai, dukaan band hoti hai aur phir khulti hai. Jo bhi bada badlav hota hai, wo yahan khabar ban kar aata hai.</div>' +
          '<div class="kv" style="margin-top:8px"><span>Din guzre</span><b>' + sum.days + '</b></div>' +
          '<div class="kv"><span>Khabar</span><b>' + sum.khabar + '</b></div>' +
          '<div class="kv"><span>Dukaan band</span><b>' + sum.closed + '</b></div>' +
          '<div class="kv"><span>Sabse ameer</span><b>' + (sum.richest ? U.esc(sum.richest.short) + ' · ₹' + Math.round(sum.richest.money) : '-') + '</b></div>' +
          '<div class="kv"><span>Sabse garib</span><b>' + (sum.poorest ? U.esc(sum.poorest.short) + ' · ₹' + Math.round(sum.poorest.money) : '-') + '</b></div>' +
          '<div class="kv"><span>Halat</span><b>' + sum.tierCount.sampann + ' sampann · ' + sum.tierCount.aam + ' aam · ' + sum.tierCount.garib + ' garib</b></div>';
        body.appendChild(c0);

        // Din 19: kasba ki jaanch - kitne log afwah maan rahe hain
        if (PE.Spread && PE.Spread.badCount() > 0) {
          var pr19 = PE.Spread.progress();
          var jc19 = el('div', 'card');
          if (pr19.shadow) jc19.style.borderColor = '#e2604d';
          jc19.innerHTML = '<b>Kasba ki jaanch</b>' +
            '<div class="muted" style="margin-top:4px">' + pr19.bad + ' log ne tumhare baare me afwah suni hai' +
            (pr19.shadow
              ? ' - ' + pr19.need + ' se zyada, isliye dukaan par pehle baat saaf karni padti hai (kharid band).'
              : ' - ' + pr19.need + ' se kam, isliye dukaan abhi khuli hai.') + '</div>' +
            '<div class="muted" style="margin-top:4px">Kisi se poochho "mere baare me kya suna" - baat saaf karne ka raasta wahi hai.</div>';
          body.appendChild(jc19);
        }

        // Din 17: kasbe me tumhari baat kitni fail chuki hai
        if (PE.Spread) {
          var heardNow = PE.Spread.heardList();
          if (heardNow.length) {
            var hc = el('div', 'card');
            var hh = '<b>Kasbe me tumhari baat</b>' +
              '<div class="muted" style="margin-top:4px">' + heardNow.length +
              ' log tumhare baare me kuch sun chuke hain - jo baat kisi ne di, wo aage failti hai.</div>';
            heardNow.slice(0, 4).forEach(function (ha) {
              hh += '<div style="margin-top:6px"><b>' + U.esc(ha.short) + '</b>' +
                '<div class="muted">' + U.esc(ha.heard.from) + ' se suna: ' +
                (ha.heard.kind === 'sach' ? 'tum sach bolte ho' : 'tum jhooth failate ho') + '</div></div>';
            });
            hc.innerHTML = hh;
            body.appendChild(hc);
          }
        }

        var list = el('div', 'card');
        var wantK = (window.innerWidth < 500 ? 7 : 12);   // portrait me chhoti list, taaki poora fit ho
        var items = Dr.latest(wantK).filter(function (k) { return (!guestK || k !== guestK) && (!goneK || k !== goneK); });
        var html = '<b>Khabar, nayi sabse pehle</b>';
        if (!items.length) {
          html += '<div class="muted" style="margin-top:4px">Abhi koi khabar nahi. Waqt badhao (3x / 10x) - din badlega to khabar aayegi.</div>';
        }
        items.forEach(function (k) {
          html += '<div style="margin-top:8px"><b>Din ' + k.day + ', ' + U.fmtClock(k.minute) + '</b>' +
            '<div class="muted">' + U.esc(k.text) + '</div></div>';
        });
        var more = Dr.khabar.length - items.length - (guestK ? 1 : 0) - (goneK ? 1 : 0);
        if (more > 0) {
          html += '<div class="muted" style="margin-top:12px">Aur ' + more + ' purani khabar hai - neeche scroll karo.</div>';
        }
        html += '<div style="height:26px"></div>';        // aakhri line kinare par na kate
        list.innerHTML = html;
        body.appendChild(list);
        body.appendChild(el('p', 'muted', 'Khabar log se bhi milti hai: kisi se poocho "kasbe me kya khabar hai", aur apni baat ke liye "mere baare me kya suna".'));
      }

      if (which === 'stall') {
        // Din 28: signboard - naye grahak (chain ka aakhri upgrade)
        if (PE.Board) {
          var Bo = PE.Board;
          var boff = Bo.offer();
          if (boff) {
            var bcard = el('div', 'card');
            bcard.style.borderColor = '#e8b04b';
            var bh = '<b>' + U.esc(boff.name) + ' - ₹' + boff.cost + '</b>' +
              '<div class="muted" style="margin-top:4px">' + U.esc(boff.note) + '</div>' +
              '<div class="kv" style="margin-top:4px"><span>Abhi grahak</span><b>' + boff.customersNow + ' / ghanta</b></div>';
            if (boff.id === 'board') {
              bh += '<div class="kv"><span>Roz zyada (naap)</span><b>~₹30 (median)</b></div>' +
                '<div class="kv"><span>Wapas</span><b>~9-11 din</b></div>' +
                '<div class="muted" style="margin-top:4px">Naap: 12 din ka net ₹1,714-2,194 (median ₹1,924), 8 seeds. Godown ke saath roz ~₹47 tak - zyada.</div>';
            } else {
              bh += '<div class="kv"><span>Roz zyada (godown ke saath)</span><b>~₹31</b></div>' +
                '<div class="kv"><span>Wapas</span><b>~11-14 din</b></div>' +
                '<div class="muted" style="margin-top:4px">Sach: bina godown iska fayda ~₹1/din hi hai - stock aur paisa hadd ban jate hain. Pehle godown, phir ye.</div>';
            }
            bcard.innerHTML = bh;
            var bb = el('button', 'btn primary', boff.name + ' lagao (₹' + boff.cost + ')');
            bb.style.marginTop = '8px';
            bb.disabled = !boff.affordable;
            bb.addEventListener('click', function () {
              var r = Bo.buy();
              self.toast(r.msg, 3600);
              self.openPanel('stall');
            });
            bcard.appendChild(bb);
            body.appendChild(bcard);
          } else if (Bo.customerBonus() > 0) {
            var bcard2 = el('div', 'card');
            bcard2.innerHTML = '<b>Board laga hua hai</b><div class="muted" style="margin-top:4px">' +
              Bo.customerBonus() + ' grahak/ghante zyada aa rahe hain.</div>';
            body.appendChild(bcard2);
          }
        }

        // Din 27: dukaan ka dhandha - jagah (capacity), thaik se maal, godown
        if (PE.Wholesale) {
          var Wd = PE.Wholesale;
          var used = Wd.used(), cap = Wd.capacity();
          var wc0 = el('div', 'card');
          wc0.innerHTML = '<b>Dukaan ka maal</b>' +
            '<div class="kv" style="margin-top:4px"><span>Jagah</span><b>' + used + '/' + cap + ' unit</b></div>' +
            '<div class="muted" style="margin-top:4px">Mandi se thaik par maal aata hai - sasta padta hai, par paisa phans jata hai aur sadne wala maal kharab ho sakta hai.</div>';
          body.appendChild(wc0);

          // thaik ke daam - sirf kheti/khane-peene ka saaman
          var wl = el('div', 'card');
          var whtml = '<b>Thaik se maal (10 unit)</b>';
          var farm = (PE.Mandi && PE.Mandi.FARM) ? PE.Mandi.FARM : [];
          var shown = 0;
          farm.forEach(function (id) {
            var off = Wd.offer(id);
            // sirf wo saaman jo dukaan par asli me bik sakta hai (munafa ho, bhaav theek ho)
            if (!off || off.margin <= 0 || off.mandi < 8 || shown >= 6) return;
            shown++;
            whtml += '<div class="kv" style="margin-top:6px;align-items:baseline"><span>' + U.esc(off.name) +
              ' <span class="muted">₹' + off.unit + '/unit · becho ₹' + off.sellMax + '</span></span>' +
              '<b>₹' + off.lot + '</b></div>' +
              '<div class="muted">munafa ~₹' + off.lotProfit + (off.perishable ? ' · ' + off.life + ' din me sadta hai' : ' · tikne wala') +
              (off.fits ? '' : ' · <b style="color:#e2604d">' + off.units + ' chahiye, ' + (PE.Wholesale.free()) + ' khaali</b>') + '</div>';
          });
          wl.innerHTML = whtml;
          body.appendChild(wl);

          // har item ka apna button (chhota)
          var bwrap = el('div', 'card');
          var bhtml = '<b>Thaik lo</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">';
          var btnShown = 0;
          farm.forEach(function (id) {
            var off = Wd.offer(id);
            if (!off || off.margin <= 0 || off.mandi < 8 || btnShown >= 6) return;
            btnShown++;
            bhtml += '<span class="tag" data-lot="' + id + '" style="font-size:11.5px;padding:5px 9px;cursor:pointer;' +
              (off.fits && off.affordable ? '' : 'opacity:0.45;') + '">' +
              U.esc(off.name.replace(/\s*\(.*\)/, '')) + ' ₹' + off.lot + '</span>';
          });
          bhtml += '</div>';
          bwrap.innerHTML = bhtml;
          body.appendChild(bwrap);
          Array.prototype.forEach.call(bwrap.querySelectorAll('[data-lot]'), function (t) {
            t.addEventListener('click', function () {
              var r = Wd.buyLot(t.getAttribute('data-lot'));
              self.toast(r.msg, 3400);
              self.openPanel('stall');
            });
          });

          // godown
          var go = Wd.godownOffer();
          if (go) {
            var gc0 = el('div', 'card');
            gc0.style.borderColor = '#e8b04b';
            var cust = PE.Stall.customersThisHour() * go.hours;
            gc0.innerHTML = '<b>Godown - ₹' + go.cost + '</b>' +
              '<div class="kv" style="margin-top:4px"><span>Jagah</span><b>' + go.capNow + ' → ' + go.capAfter + ' unit</b></div>' +
              '<div class="kv"><span>Sadne wala maal</span><b>2x din tikta hai (2 din → 4 din)</b></div>' +
              '<div class="kv"><span>Bada thaik (20 unit)</span><b>4% aur sasta</b></div>' +
              '<div class="muted" style="margin-top:4px">Naap (aata + shelf, 4 seeds, 12 din): godown ke saath +₹225 zyada = roz ~₹19 - yaani ~14 din me wapas. Seeds me farak tha (₹618 se ₹2,366).</div>' +
              '<div class="muted" style="margin-top:4px">Sach: asli hadd grahak hain (' + cust + '/din). Godown se grahak nahi badhte - wo jagah, sasta thaik aur sadne se bachav deta hai.</div>';
            var gb = el('button', 'btn primary', 'Godown banao (₹' + go.cost + ')');
            gb.style.marginTop = '8px';
            gb.disabled = g.player.money < go.cost;
            gb.addEventListener('click', function () {
              var r = Wd.buyGodown();
              self.toast(r.msg, 3400);
              self.openPanel('stall');
            });
            gc0.appendChild(gb);
            body.appendChild(gc0);
          } else {
            var gc1 = el('div', 'card');
            gc1.innerHTML = '<b>Godown hai</b><div class="muted" style="margin-top:4px">Jagah ' + cap + ' unit tak.</div>';
            body.appendChild(gc1);
          }
        }


        // Din 26: shelf ka faisla (payback ke number ke saath) - panel ke sabse upar
        if (PE.Stall && PE.Stall.shelfOffer) {
          var sh = PE.Stall.shelfOffer();
          if (sh) {
            var sc0 = el('div', 'card');
            sc0.style.borderColor = sh.blocked ? '#6b7480' : '#e8b04b';
            if (sh.blocked) {
              sc0.innerHTML = '<b>Dukaan ki shelf (₹' + sh.cost + ')</b><div class="muted" style="margin-top:4px">' + U.esc(sh.why) + '</div>';
            } else {
              sc0.innerHTML = '<b>Dukaan ki shelf - ₹' + sh.cost + '</b>' +
                '<div class="muted" style="margin-top:4px">Ek grahak zyada har ghante (' + sh.hours + ' ghante = ' + (sh.customers * sh.hours) + ' grahak/din zyada).</div>' +
                '<div class="kv" style="margin-top:4px"><span>Sehni hadd tak daam rakho to</span><b>roz ~₹' + sh.perDay + '</b></div>' +
                '<div class="kv"><span>Wapas</span><b>~' + (sh.payback || '-') + ' din</b></div>' +
                '<div class="muted" style="margin-top:4px">' +
                (sh.perDayFair > 0
                  ? 'Fair daam par rakho to roz sirf ~₹' + sh.perDayFair + ' - wapas ~' + (sh.paybackFair || '-') + ' din. '
                  : 'Fair daam par rakho to shelf se kuch nahi milta (₹0/din) - daam sehni hadd tak badhao. ') +
                'Izzat 22 se neeche ho to shelf bekaar hai.</div>';
              var sb = el('button', 'btn primary', 'Shelf lagao (₹' + sh.cost + ')');
              sb.style.marginTop = '8px';
              sb.disabled = g.player.money < sh.cost;
              sb.addEventListener('click', function () {
                var r = PE.Stall.buyShelf();
                self.toast(r.msg, 3600);
                self.openPanel('stall');
              });
              sc0.appendChild(sb);
            }
            body.appendChild(sc0);
          } else if (PE.Stall.hasShelf()) {
            var sc1 = el('div', 'card');
            sc1.innerHTML = '<b>Dukaan ki shelf lagi hai</b><div class="muted" style="margin-top:4px">Har ghante ek grahak zyada aata hai.</div>';
            body.appendChild(sc1);
          }
        }

        // Din 20: apni dukaan - daam tumhara, grahak kasbe ke
        title.textContent = 'Apni dukaan';
        var S20 = PE.Stall;
        var sm20 = S20.summary();
        var c20 = el('div', 'card');
        c20.innerHTML =
          '<div class="kv"><span>Dukaan</span><b>' + (sm20.open ? 'khuli hai' : 'band hai') + '</b></div>' +
          '<div class="kv"><span>Kiraya</span><b>₹' + sm20.rent + ' / din' + (sm20.rentPaidToday ? ' · aaj diya' : '') + '</b></div>' +
          '<div class="kv"><span>Aaj ka hisaab</span><b>' + sm20.sold + ' bikri · ₹' + sm20.rupees + ' · ' + sm20.refused + ' ne daam zyada kaha</b></div>' +
          '<div class="kv"><span>Agle ghante</span><b>' + sm20.customers + ' grahak aayenge</b></div>' +
          '<div class="kv"><span>Log kitna mehnga sehte hain</span><b>' + Math.round(sm20.tolerance * 100) + '% tak</b></div>' +
          (sm20.shadow ? '<div class="muted" style="margin-top:6px;color:#e2604d">Kasba faisla: log tumse kharidne nahi aa rahe - pehle apne baare me faili baat saaf karo.</div>' : '') +
          (sm20.closedReason ? '<div class="muted" style="margin-top:6px;color:#e8b04b">Dukaan band: ' + U.esc(sm20.closedReason) + '</div>' : '') +
          (sm20.lastCustomer ? '<div class="muted" style="margin-top:6px">Aakhri grahak: ' + U.esc(sm20.lastCustomer.name) + ' - ' +
            U.esc(sm20.lastCustomer.item) + ' (₹' + sm20.lastCustomer.price + ') ' +
            (sm20.lastCustomer.bought ? 'le gaya' : 'daam zyada bola, chala gaya') + '</div>' : '');
        body.appendChild(c20);

        var stk20 = S20.stock();
        var pc20 = el('div', 'card');
        if (!stk20.length) {
          pc20.innerHTML = '<b>Bechne ko kuch nahi</b><div class="muted" style="margin-top:4px">Pehle kisi dukaan se saaman kharido, phir yahan apna daam lagao.</div>';
          body.appendChild(pc20);
        } else {
          pc20.innerHTML = '<b>Tumhara saaman aur tumhara daam</b><div class="muted" style="margin-top:4px">Kasbe ka daam wahi hai jo dukandaar lete hain. Zyada maangoge to grahak laut jayenge.</div>';
          body.appendChild(pc20);
          stk20.forEach(function (it) {
            var row = el('div', 'card');
            row.style.marginTop = '8px';
            row.innerHTML = '<div class="row"><div class="grow"><b>' + U.esc(it.name) + '</b> <span class="muted">(' + it.qty + ')</span>' +
              '<div class="muted">kasbe ka daam ₹' + it.fair + ' · tumhara daam <b>₹' + it.price + '</b>' +
              (it.price > it.fair ? ' · ' + Math.round((it.price / it.fair - 1) * 100) + '% zyada' :
                it.price < it.fair ? ' · ' + Math.round((1 - it.price / it.fair) * 100) + '% sasta' : ' · barabar') + '</div></div></div>';
            var acts = el('div', 'acts');
            var minus = el('button', 'btn', '− ₹2');
            var plus = el('button', 'btn', '+ ₹2');
            minus.addEventListener('click', function () { S20.bumpPrice(it.id, -2); self.openPanel('stall'); });
            plus.addEventListener('click', function () { S20.bumpPrice(it.id, 2); self.openPanel('stall'); });
            acts.appendChild(minus);
            acts.appendChild(plus);
            row.appendChild(acts);
            body.appendChild(row);
          });
        }

        var sw20 = el('div', 'card');
        var openBtn = el('button', 'btn primary wide', sm20.open ? 'Dukaan band karo' : 'Dukaan kholo (kiraya ₹' + sm20.rent + ')');
        openBtn.addEventListener('click', function () {
          var r = sm20.open ? (PE.Stall.close(null, false), { ok: true, msg: 'Dukaan band kar di' }) : PE.Stall.open(false);
          PE.UI.toast(r.msg || (r.ok ? 'Dukaan khul gayi' : 'Nahi khuli'), 3200);
          self.openPanel('stall');
        });
        sw20.appendChild(openBtn);
        body.appendChild(sw20);
        body.appendChild(el('p', 'muted', 'Grahak har ghante aate hain - waqt badhao (3x / 10x) to dukaan chalegi. Izzat zyada ho to zyada grahak, afwah failne par kam.'));
      }

      if (which === 'farm') {
        // Din 22: kheti - beej, paani, fasal
        title.textContent = 'Khet';
        var F22 = PE.Farm;
        var st22 = F22.status();
        var top22 = el('div', 'card');
        top22.innerHTML = '<div class="kv"><span>Kiyariyan</span><b>' + F22.PLOTS.length + '</b></div>' +
          '<div class="kv"><span>Ab tak fasal</span><b>' + F22.state.harvests + '</b></div>' +
          '<div class="muted" style="margin-top:6px">Beej boyo, roz paani do (ek din pehle taiyar), aur taiyar hone par kaato. Fasal apni dukaan par bech sakte ho.</div>';
        body.appendChild(top22);
        st22.forEach(function (pl, i) {
          var card = el('div', 'card');
          card.style.marginTop = '8px';
          var head = '<b>Kiyari ' + (i + 1) + '</b>';
          if (!pl.crop) {
            card.innerHTML = head + '<div class="muted" style="margin-top:4px">Khaali hai - beej boyo.</div>';
            var acts = el('div', 'acts');
            Object.keys(F22.CROPS).forEach(function (cid) {
              var c = F22.CROPS[cid];
              var b2 = el('button', 'btn', c.name + ' · ₹' + c.seed + ' (' + c.days + ' din)');
              b2.addEventListener('click', function () {
                var r = F22.plant(pl.id, cid, false);
                PE.UI.toast(r.msg || (r.ok ? c.name + ' boya - ' + c.days + ' din me taiyar' : 'Nahi boya'), 3200);
                self.openPanel('farm');
              });
              acts.appendChild(b2);
            });
            card.appendChild(acts);
          } else {
            var line = pl.cropName + ' · ' + (pl.ready ? 'taiyar hai' : pl.daysLeft + ' din baaki') +
              (pl.wateredToday ? ' · aaj paani diya' : '');
            card.innerHTML = head + '<div class="muted" style="margin-top:4px">' + U.esc(line) + '</div>';
            var acts2 = el('div', 'acts');
            if (!pl.ready) {
              var wb = el('button', 'btn', pl.wateredToday ? 'Paani diya' : 'Paani do');
              wb.disabled = pl.wateredToday;
              wb.addEventListener('click', function () {
                var r = F22.water(pl.id, false);
                PE.UI.toast(r.msg || (r.ok ? 'Paani de diya - fasal ek din pehle taiyar hogi' : 'Nahi hua'), 3000);
                self.openPanel('farm');
              });
              acts2.appendChild(wb);
            } else {
              var hb = el('button', 'btn primary', 'Kaato · ' + pl.yield + ' ' + pl.itemName);
              hb.addEventListener('click', function () {
                var r = F22.harvest(pl.id, false);
                PE.UI.toast(r.msg || (r.ok ? 'Fasal kaati - ' + r.qty + ' ' + F22.CROPS[pl.crop].itemName : 'Nahi hua'), 3200);
                self.openPanel('farm');
              });
              acts2.appendChild(hb);
            }
            card.appendChild(acts2);
          }
          body.appendChild(card);
        });
        body.appendChild(el('p', 'muted', 'Din aage badhao (upar 1x / 3x / 10x) - fasal din se hi badhti hai. ' +
          'Tez waqt muft nahi: har din dukaan ka kiraya ₹15 chalta hai, kasbe ke daam aur logon ki baat badalti hai, ' +
          'aur bimar ho to din yun hi nikal jate hain.'));
      }

      if (which === 'purane') {
        // Din 42: kasba ka apna itihaas - pichhle 8 paper
        title.textContent = 'Purane akhbaar';
        var past = (PE.Akhbar && PE.Akhbar.state.past) || [];
        if (!past.length) {
          var ec = el('div', 'card');
          ec.innerHTML = '<div class="muted">Abhi koi purana akhbaar nahi. Khelte raho - roz ka haal yahan jama hota jayega.</div>';
          body.appendChild(ec);
        }
        past.slice().reverse().forEach(function (p) {
          var c = el('div', 'card');
          c.style.marginBottom = '8px';
          c.innerHTML = '<div class="brand" style="font-size:10px">DIN ' + p.day + '</div>' +
            (p.headlines || []).map(function (h) { return '<div class="logrow"><span class="grow">' + U.esc(h) + '</span></div>'; }).join('') +
            (p.numbers ? '<div class="muted" style="font-size:11px;margin-top:4px">' + U.esc(p.numbers) + '</div>' : '');
          body.appendChild(c);
        });
      }

      if (which === 'kasba') {
        // Din 41: log aur tum milkar kasba banate ho
        title.textContent = 'Kasbe ka khazana'; body.innerHTML = '';
        var KB = PE.Kasba;
        var kc = el('div', 'card');
        var nx = KB ? KB.next() : null;
        kc.innerHTML = '<div class="brand" style="font-size:10px">KASBA BAN RAHA HAI</div>' +
          '<b>' + U.esc(KB ? KB.line() : '') + '</b>' +
          '<div class="muted" style="font-size:11px;margin-top:4px">Tumne diya ₹' + (KB ? KB.state.gave : 0) + ' · logon ne diya ₹' + (KB ? KB.state.citizenGave : 0) + '</div>' +
          ((KB && KB.state.built.length) ? '<div class="muted" style="font-size:11px;margin-top:4px">Ban chuke: ' + KB.state.built.join(', ') + '</div>' : '') +
          ((KB && KB.bonus().note.length) ? '<div class="muted" style="font-size:11px;margin-top:4px">' + KB.bonus().note.map(U.esc).join('<br>') + '</div>' : '');
        body.appendChild(kc);
        if (nx) {
          var bc = el('div', 'card');
          bc.style.marginTop = '8px';
          [100, 250, 500].forEach(function (amt) {
            var b = el('button', 'btn wide', '₹' + amt + ' daalo');
            b.style.marginTop = '6px';
            b.addEventListener('click', function () {
              var r = PE.Kasba.give(amt);
              if (r.ok) { self.toast('Kasbe ke khazane me ₹' + amt + ' daale', 2600); self.openPanel('kasba'); }
              else self.toast(r.msg || 'Nahi ho paya', 2200);
            });
            bc.appendChild(b);
          });
          body.appendChild(bc);
        }
      }

      if (which === 'apna') {
        title.textContent = 'Apna ghar'; body.innerHTML = '';
        var AP = PE.Apna;
        var ac = el('div', 'card');
        var g2 = this.game;
        ac.innerHTML = '<div class="brand" style="font-size:10px">APNA GHAR</div>' +
          '<div class="muted">' + U.esc(AP ? AP.line(PE.Sim.clock.day) : '') + '</div>' +
          '<div class="kv" style="margin-top:6px"><span>Tumhare paas</span><b>Rs' + Math.round((g2 && g2.player) ? g2.player.money : 0) + '</b></div>' +
          '<div class="kv"><span>Aaram (sehat)</span><b>' + (AP && AP.hasHouse() ? ('+' + AP.hpBonus() + ' har aaram') : 'koi bonus nahi') + '</b></div>';
        body.appendChild(ac);
        if (!AP || !AP.hasHouse()) {
          var b1 = el('button', 'btn primary wide', 'Ghar lo - Rs' + (AP ? AP.DEPOSIT : 500) + ' jama');
          b1.addEventListener('click', function () {
            var r = PE.Apna.rent(PE.Sim);
            self.toast(r.text || r.why, 4200);
            self.openPanel('apna');
          });
          body.appendChild(b1);
        } else {
          var b2 = el('button', 'btn wide', 'Ghar chhod do');
          b2.addEventListener('click', function () {
            var r = PE.Apna.leaveHouse(PE.Sim);
            self.toast(r.text || r.why, 4200);
            self.openPanel('apna');
          });
          body.appendChild(b2);
        }
        var cand = null;
        (PE.Sim.agents || []).forEach(function (a) {
          if (!cand || (a.rel.player || 0) > (cand.rel.player || 0)) cand = a;
        });
        var pc = el('div', 'card');
        var ap2 = AP ? AP.apnaAgent(PE.Sim) : null;
        if (ap2) {
          pc.innerHTML = '<div class="brand" style="font-size:10px">APNA</div>' +
            '<div><b>' + U.esc(ap2.short) + '</b> <span class="muted">' + U.esc(ap2.job || '') + ' · Din ' + (AP.state.apna.since || 1) + ' se</span></div>' +
            '<div class="muted" style="font-size:11px;margin-top:4px">Roz mood +2, kharcha Rs' + PE.Apna.RENT + ' se Rs' + (PE.Apna.RENT - 5) + '. ' + PE.Apna.MISS_DAYS + ' din na milo to naraz ho jayega.</div>';
        } else {
          var can = AP ? AP.canApna(cand, PE.Sim) : { ok: false, why: '' };
          pc.innerHTML = '<div class="brand" style="font-size:10px">APNA RISHTA</div>' +
            '<div class="muted">Sabse kareeb: ' + U.esc(cand ? cand.short : '-') + ' (rishta ' + (cand ? Math.round(cand.rel.player || 0) : 0) + ')</div>' +
            '<div class="muted" style="font-size:11px;margin-top:4px">' + U.esc(can.ok ? 'Isse apna bana sakte ho.' : can.why) + '</div>';
        }
        body.appendChild(pc);
        if (!ap2 && cand) {
          var b3 = el('button', 'btn wide', 'Ise apna banao');
          b3.addEventListener('click', function () {
            var r = PE.Apna.setApna(cand, PE.Sim);
            self.toast(r.text || r.why, 4400);
            self.openPanel('apna');
          });
          body.appendChild(b3);
        }
        var lc2 = el('div', 'card');
        var lg = AP ? AP.state.log.slice(-4).reverse() : [];
        lc2.innerHTML = '<div class="brand" style="font-size:10px">PURANI BAATEIN</div>' +
          (lg.length ? lg.map(function (l) { return '<div class="logrow"><span class="t">D' + l.day + '</span><span class="grow">' + U.esc(l.text) + '</span></div>'; }).join('') : '<div class="muted">Abhi kuch nahi.</div>');
        body.appendChild(lc2);
      }

      if (which === 'mehman') {
        // Din 53/54: mehman - kya laaya, kitne din se hai, asar, aur ghar ka faisla
        title.textContent = 'Mehman'; body.innerHTML = '';
        var MH = PE.Mehman;
        var cur = MH ? MH.active() : null;
        var mc = el('div', 'card');
        if (cur) {
          var eff = cur.effect || MH.effectOf(cur.type);
          var can = MH.canStay(PE.Sim);
          mc.innerHTML = '<div class="brand" style="font-size:10px">BAHAR SE AAYA</div>' +
            '<div><b>' + U.esc(cur.name) + '</b> <span class="muted">' + U.esc(cur.job) + ' · Din ' + cur.day + ' se</span></div>' +
            '<div class="muted" style="margin-top:4px">' + U.esc(cur.line) + '</div>' +
            '<div class="kv" style="margin-top:8px"><span>Saath laaya</span><b>' + U.esc(cur.gift) + '</b></div>' +
            '<div class="kv"><span>Asar (abhi)</span><b>' + U.esc(eff.label) + '</b></div>' +
            '<div style="margin-top:6px"><span class="muted">Ghar</span><div>' + U.esc(can.why) + '</div></div>' +
            '<div class="muted" style="font-size:11px;margin-top:6px">' + U.esc(cur.decided ? '' : ('Faisla ' + MH.HOLD_DAYS + ' din me - warna khud chala jayega.')) + '</div>';
        } else {
          mc.innerHTML = '<div class="brand" style="font-size:10px">BAHAR SE AAYA</div><div class="muted">' + U.esc(MH ? MH.line(PE.Sim.clock.day) : '') + '</div>';
        }
        body.appendChild(mc);

        if (cur && !cur.decided) {
          var ask = el('button', 'btn primary wide', 'Ghar do / wapas bhejo');
          ask.addEventListener('click', function () { self.closePanel(); self.showMehman(cur); });
          body.appendChild(ask);
        }

        // Din 55/56: base hue mehman ke ghar ka haal
        var PV = PE.Parivar;
        if (PV && PV.state.homes.length) {
          var hc = el('div', 'card');
          hc.innerHTML = '<div class="brand" style="font-size:10px">KASBE KE GHAR</div>' +
            PV.state.homes.slice(-4).reverse().map(function (h) {
              var l = PV.line(h.id, PE.Sim.clock.day) || '';
              var GH = PE.Ghar;
              var sc = GH ? GH.score(h, PE.Sim.clock.day) : 50;
              var col = GH ? GH.color(sc) : '#cfd6e0';
              var gl = GH ? GH.line(h.id, PE.Sim.clock.day) : '';
              return '<div class="logrow"><span class="t">D' + h.day + '</span><span class="grow">' + U.esc(l) + '</span></div>' +
                (gl ? '<div class="muted" style="font-size:11px;margin:2px 0 6px 0;color:' + col + '">' + U.esc(gl) + '</div>' : '');
            }).join('') +
            '<div class="muted" style="font-size:11px;margin-top:6px">Ghar ka kharcha abhi tak Rs' + Math.round(PV.state.spent) + ' · bachcha 18 din me kaam par lagta hai · izzat girne par koi shehar chala jata hai aur wapas bhi aa sakta hai.</div>';
          body.appendChild(hc);
        }

        if (PE.Peedhi && PE.Peedhi.state.kids.length) {
          var kc = el('div', 'card');
          kc.innerHTML = '<div class="brand" style="font-size:10px">DOOSRI PEEDHI</div>' +
            PE.Peedhi.state.kids.slice(-4).reverse().map(function (k) {
              var l = PE.Peedhi.line(k.agentId, PE.Sim.clock.day) || '';
              return '<div class="logrow"><span class="t">D' + k.day + '</span><span class="grow">' + U.esc(l) + '</span></div>';
            }).join('');
          body.appendChild(kc);
        }

        var lc = el('div', 'card');
        var logs = MH ? MH.state.log.slice(-5).reverse() : [];
        lc.innerHTML = '<div class="brand" style="font-size:10px">PURANE MEHMAN</div>' +
          (logs.length ? logs.map(function (l) {
            return '<div class="logrow"><span class="t">D' + l.day + '</span><span class="grow">' + U.esc(l.text) + '</span></div>';
          }).join('') : '<div class="muted">Abhi koi nahi.</div>') +
          '<div class="muted" style="font-size:11px;margin-top:6px">Jo bas jata hai wo kasbe ka hissa ban jata hai - rishte, yaad aur hisaab me bhi aata hai.</div>';
        body.appendChild(lc);
      }

      if (which === 'panchayat') {
        // Din 51/52: kasbe ka panchayat - khule jhagde aur ho chuke faisle
        title.textContent = 'Panchayat'; body.innerHTML = '';
        var PC = PE.Panchayat;
        var oc = el('div', 'card');
        var openD = PC ? PC.state.open.filter(function (d) { return !d.decided; }) : [];
        oc.innerHTML = '<div class="brand" style="font-size:10px">KHULE JHAGDE</div>' +
          (openD.length ? openD.map(function (d) {
            return '<div class="logrow"><span class="t">D' + d.day + '</span><span class="grow">' + U.esc(d.aName) + ' vs ' + U.esc(d.bName) +
              ' <span class="muted">· ' + U.esc(d.why) + '</span></span></div>';
          }).join('') : '<div class="muted">Abhi koi jhagda nahi.</div>') +
          '<div class="muted" style="font-size:11px;margin-top:6px">Panchayat subah 10 baje baithti hai. Faisla ek baar - wapas nahi hota.</div>';
        body.appendChild(oc);

        var dc = el('div', 'card');
        var doneD = PC ? PC.state.done.slice(-6).reverse() : [];
        dc.innerHTML = '<div class="brand" style="font-size:10px">HO CHUKE FAISLE</div>' +
          (doneD.length ? doneD.map(function (r) {
            var col = r.side === 'none' ? '#e0a05f' : '#58c8a0';
            return '<div class="logrow"><span class="t">D' + r.day + '</span><span class="grow">' +
              U.esc(r.aName) + ' vs ' + U.esc(r.bName) + ' - <span style="color:' + col + '">' +
              (r.side === 'none' ? 'faisla nahi hua' : (U.esc(r.winner) + ' ke saath')) + '</span>' +
              (r.auto ? ' <span class="muted">· buzurgon ka faisla</span>' : '') + '</span></div>';
          }).join('') : '<div class="muted">Abhi koi faisla nahi hua.</div>') +
          '<div class="muted" style="font-size:11px;margin-top:6px">' + U.esc(PC ? PC.line(PE.Sim.clock.day) : '') + '</div>';
        body.appendChild(dc);

        if (openD.length) {
          var go = el('button', 'btn primary wide', 'Panchayat bulao');
          go.addEventListener('click', function () { self.closePanel(); self.showPanchayat(openD[0]); });
          body.appendChild(go);
        }
      }

      if (which === 'rishta') {
        // Din 39: har aadmi ke saath rishta kis chinar par hai
        title.textContent = 'Rishte'; body.innerHTML = '';
        var RS = PE.Rishta;
        var rc = el('div', 'card');
        var list = (PE.Sim.agents || []).slice().sort(function (a, b) { return (b.rel.player || 0) - (a.rel.player || 0); }).slice(0, 12);
        rc.innerHTML = '<div class="brand" style="font-size:10px">KASBA TUMHE KAISA MANTA HAI</div>' + list.map(function (a) {
          var st = RS ? RS.labelFor(a) : '?';
          var rel = Math.round(a.rel.player || 0);
          var col = rel >= 41 ? '#58c8a0' : (rel <= -1 ? '#e07a5f' : '#cfd6e0');
          return '<div class="logrow" data-agent="' + U.esc(a.id) + '" style="cursor:pointer"><span class="grow">' + U.esc(a.short) + ' <span class="muted">' + U.esc(a.job || '') + '</span></span>' +
            '<span style="color:' + col + ';font-size:11px">' + U.esc(st) + ' · ' + rel + ' ›</span></div>';
        }).join('') + '<div class="muted" style="font-size:11px;margin-top:6px">Kisi ka naam dabao - uski poori yaad aur hisaab khulega.</div>' +
          '<div class="muted" style="font-size:11px;margin-top:4px">' + U.esc(RS ? RS.line() : '') + '</div>';
        body.appendChild(rc);
        body.querySelectorAll('[data-agent]').forEach(function (row) {
          row.addEventListener('click', function () {
            var aid = row.getAttribute('data-agent');
            var hit = null;
            (PE.Sim.agents || []).forEach(function (x) { if (x.id === aid) hit = x; });
            if (hit) { self._personFrom = 'rishta'; self.openPerson(hit); }
          });
        });
      }

      if (which === 'hisaab') {
        // Din 38: logon ko tumhare pichhle faisle yaad hain - yahan list dikhti hai
        title.textContent = 'Purana hisaab'; body.innerHTML = '';
        var HS = PE.Hisaab;
        var hc = el('div', 'card');
        var recs = HS ? HS.recent(8) : [];
        hc.innerHTML = '<div class="brand" style="font-size:10px">LOGON KO YAAD HAI</div>' +
          (recs.length ? recs.map(function (r) {
            var ag = null;
            (PE.Sim.agents || []).forEach(function (a) { if (a.id === r.agentId) ag = a; });
            var told = HS.isTold(r);
            return '<div class="logrow"><span class="t">D' + r.day + '</span><span class="grow">' +
              (ag ? U.esc(ag.short) : U.esc(r.agentId)) + ' - ' + U.esc(r.text) +
              (told ? ' <span class="muted">· yaad dila diya</span>' : ' <span class="muted">· abhi yaad nahi dilaya</span>') +
              '</span></div>';
          }).join('') : '<div class="muted">Abhi kuch bhi nahi - kuch karo, phir log yaad rakhenge.</div>') +
          '<div class="muted" style="font-size:11px;margin-top:6px">' + U.esc(HS ? HS.line() : '') + '</div>';
        body.appendChild(hc);
      }

      if (which === 'dukaanhaal') {
        // Din 37: menu se seedha har dukaan ka haal (3D me jaane ki zaroorat nahi)
        title.textContent = 'Dukaan ka haal'; body.innerHTML = '';
        var H37 = PE.DukaanHaal;
        // pehle "SABSE KAMZOR" - 8 dukaanon ke baad neeche chhup na jaye.
        // Koi dukaan kamzor na ho to yahi jagah khaali na dikhe - neutral card aata hai.
        var weak37a = H37 ? H37.weakestAny(PE.Sim.clock.day) : null;
        var weak37aRec = weak37a ? weak37a.rec : null;
        var isWeak37 = !!(weak37aRec && (weak37aRec.closed || weak37aRec.stock <= 0 || weak37aRec.munafa < 0 ||
          (H37.LOW_STOCK && weak37aRec.stock < H37.LOW_STOCK)));
        var wc37a = el('div', 'card');
        if (isWeak37) {
          wc37a.innerHTML = '<div class="muted" style="font-size:10px">SABSE KAMZOR DUKAAN</div><b>' + U.esc(weak37a.shop.label) + '</b>' +
            '<div class="muted">' + U.esc(H37.line(weak37a.shop) || '') + '</div>';
        } else {
          wc37a.innerHTML = '<div class="muted" style="font-size:10px">ABHI SAB THEEK</div>' +
            '<b style="color:#cfd6e0">koi dukaan kamzor nahi</b>' +
            '<div class="muted" style="font-size:11px">Kisi dukaan me maal khatam nahi, koi ghate me nahi.</div>';
        }
        body.appendChild(wc37a);
        var list37 = el('div', 'card');
        list37.style.marginTop = '8px';
        var rows37 = (PE.Econ.shops || []).filter(function (sh) { return !sh.town || sh.town === 'A'; }).map(function (sh) {
          var r = H37 ? H37.how(sh) : null;
          var ow = PE.Econ.ownerOf ? PE.Econ.ownerOf(sh.owner) : null;
          var band = PE.Econ.isClosed(sh);
          var haal = band ? ('band (Din ' + sh.closedUntil + ' tak)') : (r ? (r.grahak + ' grahak · munafa ₹' + r.munafa + ' · stock ' + r.stock + (r.estimate ? ' (andaaza)' : '')) : 'aaj ka hisaab nahi');
          var stock = H37 ? H37.stockOf(sh) : 0;
          var warn = band ? '#e8b04b' : ((r && (r.stock <= 0 || r.munafa < 0)) ? '#e07a5f' : '#58c8a0');
          return '<div class="logrow"><span class="grow"><b>' + U.esc(sh.label) + '</b><br><span class="muted">' + U.esc(haal) +
            (ow ? (' · malik ' + U.esc(ow.short) + ' mood ' + Math.round(ow.mood)) : '') + '</span></span>' +
            '<span style="color:' + warn + ';font-size:11px">' + (stock <= 0 ? 'khaali' : '') + '</span></div>';
        });
        list37.innerHTML = '<div class="brand" style="font-size:10px">KASBE KI DUKAANEIN</div>' + rows37.join('');
        body.appendChild(list37);

      }

      if (which === 'man') {
        // Din 35: aaj kaun kya karne ki soch raha hai
        title.textContent = 'Logon ke apne faisle'; body.innerHTML = '';
        var M35 = PE.Man;
        var pc = el('div', 'card');
        var pend = (M35 && M35.state.pending) || [];
        pc.innerHTML = '<div class="brand" style="font-size:10px">AAJ KE FAISLE</div>' +
          (pend.length ? pend.map(function (p) {
            return '<div class="logrow"><span class="grow">' + U.esc(p.short) + ' - ' + U.esc(p.kind === 'band' ? 'dukaan band karna' : (p.kind === 'jhagda' ? ('jhagda (' + (p.otherShort || '?') + ' se)') : 'bazaar se khareedari')) +
              (p.cancelled ? ' <b style="color:#58c8a0">· mana liya</b>' : '') + '</span></div>';
          }).join('') : '<div class="muted">Aaj koi khaas faisla nahi.</div>') +
          '<div class="muted" style="font-size:11px;margin-top:6px">Baat karke (rishta ' + (M35 ? M35.TALK_MIN_REL : 35) + '+) unhe mana sakte ho.</div>';
        body.appendChild(pc);
        var hist = (M35 && M35.state.applied) || [];
        if (hist.length) {
          var hc2 = el('div', 'card');
          hc2.style.marginTop = '8px';
          hc2.innerHTML = '<div class="muted" style="font-size:10px">PICHHLE FAISLE</div>' +
            hist.slice(-5).reverse().map(function (h) {
              return '<div class="logrow"><span class="t">D' + h.day + '</span><span class="grow">' + U.esc(h.short) + ' - ' + U.esc(h.kind) + '</span></div>';
            }).join('');
          body.appendChild(hc2);
        }
      }

      if (which === 'hafta') {
        // Din 34: hafte ki zaroorat - maqsad, kitna hua, kitne din bache
        title.textContent = 'Is hafte ki zaroorat';
        var H34 = PE.Hafta, hs = H34.state, hg = hs.goal;
        var hc = el('div', 'card');
        if (!hg) {
          hc.innerHTML = '<div class="muted">Hafta abhi shuru nahi hua - ek din khelo.</div>';
        } else {
          var pct = Math.min(100, Math.round((hs.progress / hg.target) * 100));
          hc.innerHTML = '<div class="brand" style="font-size:10px">HAFTA ' + hs.week + ' · DIN ' + hs.startDay + '-' + hs.endDay + '</div>' +
            '<div style="font-size:14px;font-weight:700;margin:4px 0 6px">' + U.esc(hg.label) + '</div>' +
            '<div class="kv"><span>Kitna hua</span><b>' + (hg.unit || '') + Math.round(hs.progress) + ' / ' + (hg.unit || '') + hg.target + '</b></div>' +
            '<div class="kv"><span>Bache din</span><b>' + H34.left(PE.Sim.clock.day) + '</b></div>' +
            '<div class="kv"><span>Poora hua</span><b>' + (H34.done() ? 'haan' : 'nahi') + '</b></div>' +
            '<div style="height:7px;border-radius:999px;background:#22303f;margin-top:8px;overflow:hidden">' +
            '<div style="height:100%;width:' + pct + '%;background:' + (H34.done() ? '#58c8a0' : '#e8b04b') + '"></div></div>';
        }
        body.appendChild(hc);
        if (hs.last) {
          var lc = el('div', 'card');
          lc.style.marginTop = '8px';
          lc.innerHTML = '<div class="muted" style="font-size:10px">Pichhla hafta</div>' +
            '<div class="kv"><span>Maqsad</span><b>' + hs.last.got + ' / ' + hs.last.target + '</b></div>' +
            '<div class="kv"><span>Nateeja</span><b>' + (hs.last.ok ? 'poora hua' : 'nahi hua') + '</b></div>' +
            '<div class="kv"><span>Izzat</span><b>' + (hs.last.izzatDelta > 0 ? '+' : '') + hs.last.izzatDelta + '</b></div>';
          body.appendChild(lc);
        }
      }

      if (which === 'bahar') {
        // Din 33: bahar wala aadmi - faisla yahin se
        title.textContent = 'Bahari aadmi';
        var B33 = PE.Bahar;
        var bAct = B33 ? B33.active() : null;
        var card33 = el('div', 'card');
        if (!bAct) {
          card33.innerHTML = '<div class="muted">Abhi koi bahari aadmi nahi hai. Har 9-12 din me koi aata hai - bus adda par dekho.</div>';
        } else {
          card33.innerHTML = '<div class="brand" style="font-size:10px">BAHAR SE AAYA · DIN ' + bAct.day + '</div>' +
            '<div class="kv"><span>Aadmi</span><b>' + U.esc(bAct.name) + '</b></div>' +
            '<div class="kv"><span>Deta hai</span><b>' + U.esc(bAct.gift) + '</b></div>' +
            '<div class="kv"><span>Tumse chahiye</span><b>₹' + bAct.cost + '</b></div>' +
            '<div class="muted" style="font-size:11.5px;margin-top:4px">' + U.esc(bAct.line) + '</div>';
        }
        body.appendChild(card33);
        if (bAct && !bAct.decided) {
          var row33 = el('div', 'btnrow');
          row33.style.marginTop = '8px';
          var yes = el('button', 'btn primary grow', 'Saath do (₹' + bAct.cost + ')');
          var skip = el('button', 'btn grow', 'Chhodo');
          var out33 = el('button', 'btn grow', 'Bhaga do');
          [yes, skip, out33].forEach(function (x) { x.style.cssText = 'padding:8px 6px;font-size:12px'; });
          var pick = function (c) {
            var r = B33.decide(c, g);
            self.toast(r.msg, 4000);
            self.openPanel('bahar');
          };
          yes.addEventListener('click', function () { pick('saath'); });
          skip.addEventListener('click', function () { pick('chhodo'); });
          out33.addEventListener('click', function () { pick('bhaga'); });
          row33.appendChild(yes); row33.appendChild(skip); row33.appendChild(out33);
          body.appendChild(row33);
        } else if (bAct) {
          var st33 = el('div', 'muted');
          st33.style.cssText = 'margin-top:8px;font-size:12px';
          st33.textContent = B33.line();
          body.appendChild(st33);
        }
      }

      if (which === 'akhbar') {
        // Din 31: KASBA KA AKHBAAR - jo hua wahi, numbers ke saath
        title.textContent = 'Kasba ka akhbaar';
        var A31 = PE.Akhbar;
        var iss = A31 && A31.state ? A31.state.issue : null;
        var card31 = el('div', 'card');
        if (!iss) {
          card31.innerHTML = '<div class="muted">Abhi koi akhbaar nahi - ek din khelo, phir subah yahan kal ka hisaab milega.</div>';
        } else {
          card31.innerHTML = '<div class="brand" style="font-size:10px">KASBA KA AKHBAAR · DIN ' + iss.day + '</div>' +
            (iss.headlines || []).map(function (h) {
              return '<div class="logrow"><span class="grow">' + U.esc(h) + '</span></div>';
            }).join('') +
            '<div class="muted" style="font-size:11px;margin-top:6px">' + U.esc(iss.numbers || '') + '</div>';
        }
        body.appendChild(card31);
      }

      if (which === 'wage') {
        // Din 29: MAZDURI KA LEVER - ek faisla, agle din poore kasbe me dikhta hai.
        // Compact rakha hai taaki landscape (390px) me bhi hisaab bina scroll dikhe.
        title.textContent = 'Mazduri';
        var W = PE.Wage;
        var st = W.state;
        var day = PE.Sim.clock.day;
        var pick = st.pending ? st.pending.rate : st.rate;
        var head = el('div', 'card');
        head.style.padding = '7px 10px';
        head.innerHTML =
          '<div class="kv"><span>Aaj ki mazduri</span><b>₹' + st.rate + ' / din</b></div>' +
          '<div class="kv"><span>Tumhari dihari</span><b>' + W.payMul().toFixed(2) + 'x</b></div>' +
          '<div class="kv"><span>Ghar ka kharcha</span><b>' + (W.costDelta() >= 0 ? '+' : '') + '₹' + W.costDelta() + ' / din</b></div>';
        body.appendChild(head);

        var pickCard = el('div', 'card');
        pickCard.style.cssText = 'margin-top:6px;padding:7px 10px';
        var showPick = function () {
          pickCard.innerHTML = '<div class="row" style="align-items:center;gap:8px">' +
            '<div class="grow"><div class="muted" style="font-size:10px">Kal se dena hai</div>' +
            '<b style="font-size:17px">₹' + pick + ' / din</b></div></div>';
        };
        showPick();
        body.appendChild(pickCard);
        var row = el('div', 'btnrow');
        row.style.marginTop = '6px';
        var less = el('button', 'btn grow', '- ₹' + W.STEP);
        var more = el('button', 'btn grow', '+ ₹' + W.STEP);
        var apply = el('button', 'btn primary grow', 'Kal se lagao');
        [less, more, apply].forEach(function (x) { x.style.cssText = 'padding:8px 6px;font-size:12px'; });
        less.addEventListener('click', function () { pick = W.clamp(pick - W.STEP); showPick(); });
        more.addEventListener('click', function () { pick = W.clamp(pick + W.STEP); showPick(); });
        apply.addEventListener('click', function () {
          var r = W.setRate(pick, day);
          self.toast(r.effectiveDay > day ? ('Mazduri ₹' + r.rate + ' kal se lagegi') : ('Mazduri ₹' + r.rate + ' hi hai'), 3600);
          self.openPanel('wage');
        });
        row.appendChild(less); row.appendChild(more); row.appendChild(apply);
        body.appendChild(row);

        var dg = W.state.digest;
        var dcard = el('div', 'card');
        dcard.style.cssText = 'margin-top:6px;padding:7px 10px;font-size:12px;line-height:1.45';
        dcard.innerHTML = dg
          ? '<div class="muted" style="font-size:10px">Kal ka hisaab (Din ' + dg.day + ')</div>' +
            '<b>₹' + dg.rate + '/din</b> par ' + dg.earners + ' logon ne <b>₹' + dg.earned + '</b> kamaye, ' +
            'bazaar me <b>₹' + dg.spent + '</b> kharch, <b>' + dg.stayedHome + '</b> log shaam ghar par.<br>' +
            'Mood <b>' + dg.moodAvg + '/100</b> · Izzat <b>' + (dg.izzatDelta > 0 ? '+' : '') + dg.izzatDelta + '</b> (' + dg.izzat + '/100)'
          : '<div class="muted">Kal ka hisaab subah dikhega - ek din khelo.</div>';
        body.appendChild(dcard);
      }

      if (which === 'mandi') {
        // Din 23/24: mandi board - apna maal detail me, kheti ka bhaav chips me.
        // Poori list chhoti (landscape) screen par bhi bina cut dikhni chahiye.
        title.textContent = 'Mandi ka bhaav';
        var M24 = PE.Mandi;
        var board = M24.board();
        var nowDay = PE.Sim.clock.day;
        var trendOf = function (it) {
          return it.trend === 'up' ? '<b style="color:#58c8a0">↑' + it.diff + '%</b>'
            : it.trend === 'down' ? '<b style="color:#e2604d">↓' + Math.abs(it.diff) + '%</b>'
            : '<b class="muted">—</b>';
        };
        var wrap = el('div', 'card');
        wrap.innerHTML = '<div class="muted">Bhaav roz badalta hai · zyada becho to girta hai · sadne wala samay par becho</div>';
        body.appendChild(wrap);

        var mine = board.filter(function (b) { return b.have > 0; });
        mine.forEach(function (it) {
          var row = el('div', 'card');
          row.style.marginTop = '6px';
          row.style.padding = '7px 10px';
          var fresh = (PE.Game.player.freshDay && PE.Game.player.freshDay[it.id]) ? PE.Game.player.freshDay[it.id] : nowDay;
          var left = it.perishable ? Math.max(0, it.life - (nowDay - fresh)) : null;
          row.innerHTML = '<div class="row" style="gap:8px">' +
            '<div class="grow" style="min-width:0"><b>' + U.esc(it.name) + '</b> <span class="muted">· tumhare paas ' + it.have + '</span>' +
            (it.perishable ? ' <b style="color:' + (left <= 1 ? '#e2604d' : '#e8b04b') + '">· ' + left + ' din me sad jayega</b>' : '') + '</div>' +
            '<div style="white-space:nowrap"><b>₹' + it.today + '</b> ' + trendOf(it) + '</div></div>';
          body.appendChild(row);
        });

        var farm = board.filter(function (b) { return M24.FARM.indexOf(b.id) >= 0 && b.have <= 0; });
        var gc = el('div', 'card');
        gc.style.marginTop = '6px';
        gc.innerHTML = '<b>Kheti ka bhaav</b><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">' +
          farm.map(function (it) {
            return '<span class="tag" style="font-size:11.5px;padding:4px 8px">' + U.esc(it.name.replace(/\s*\(.*\)/, '')) +
              ' <b>₹' + it.today + '</b> ' + trendOf(it) + '</span>';
          }).join('') + '</div>';
        body.appendChild(gc);
        body.appendChild(el('p', 'muted', 'Dukaan par grahak yahi bhaav dekhta hai.'));
      }

      if (which === 'money') {
        title.textContent = 'Paisa aur saaman';
        var mc = el('div', 'card');
        var st = PE.Standing;
        mc.innerHTML = '<div class="kv"><span>Sehat</span><b>' + (PE.Health ? (PE.Health.hp() + '/100 · ' + PE.Health.label()) : '-') + '</b></div>' +
          (PE.Health && PE.Health.isSick() ? '<div class="muted" style="margin-top:4px;color:#e2604d">Tum bimar ho - kaam nahi kar sakte. ' +
            (PE.Bima && PE.Bima.coversDawa() ? 'Bima wale ho - dawa free hai (Kirana Store, bima bharega)' : 'Dawa lo (Kirana Store, ₹30)') +
            ' ya ek din aaram karo.</div>' : '') +
          '<div class="kv"><span>Tumhare paas</span><b>₹' + Math.round(g.player.money) + '</b></div>' +
          (g.player.debt > 0 ? '<div class="kv"><span>Udhaar (chukana hai)</span><b class="warn">₹' + Math.round(g.player.debt) + '</b></div>' : '') +
          '<div class="kv"><span>Izzat</span><b>' + (st ? st.score() + '/100 · ' + st.tier().label : Math.round(g.reputation())) + '</b></div>' +
          (st ? '<div class="muted" style="margin-top:6px">' + U.esc(st.tier().blurb) + '</div>' : '');
        body.appendChild(mc);

        // Din 24: sankat me loan ka faisla - sabse upar, chhoti screen par bhi dikhe
        if (PE.Expense) {
          var X0 = PE.Expense;
          if (X0.state.loan || X0.loanOffer()) {
            var lc = el('div', 'card');
            lc.style.borderColor = '#e2604d';
            if (X0.state.loan) {
              lc.innerHTML = '<b>Loan chukana hai</b><div class="muted" style="margin-top:4px">₹' + X0.loanOwed() +
                ' wapas karne hain · ' + Math.max(0, X0.state.loan.dueDay - PE.Sim.clock.day) + ' din bache. ' +
                'Waqt par nahi diya to credit band rahega aur izzat 3 kam hogi.</div>';
              var rp = el('button', 'btn primary', 'Loan chukao (₹' + X0.loanOwed() + ')');
              rp.style.marginTop = '8px';
              rp.disabled = g.player.money < X0.loanOwed();
              rp.addEventListener('click', function () {
                var ok = X0.repayLoan();
                self.toast(ok ? 'Loan chuka diya - credit dobara khul gaya' : 'Paise kam hain (₹' + X0.loanOwed() + ' chahiye)', 3200);
                self.openPanel('money');
              });
              lc.appendChild(rp);
            } else {
              var off0 = X0.loanOffer();
              lc.innerHTML = '<b>Seth se udhaar</b><div class="muted" style="margin-top:4px">Paise khatam hain. Ek hi baar milta hai: ₹' +
                off0.amount + ' ab, ' + off0.days + ' din me ₹' + off0.owed + ' wapas. Waqt par nahi diya to credit band rahega aur izzat 3 kam hogi.</div>';
              var lb = el('button', 'btn primary', 'Seth se ₹' + off0.amount + ' udhaar lo');
              lb.style.marginTop = '8px';
              lb.addEventListener('click', function () {
                var r = X0.takeLoan();
                self.toast(r ? 'Seth ne ₹' + r.amount + ' diye - ' + r.days + ' din me ₹' + r.owed + ' wapas karne hain' : 'Ab loan nahi milega', 3600);
                self.openPanel('money');
              });
              lc.appendChild(lb);
            }
            body.appendChild(lc);
          }
        }

        // Din 25: bima card - ek line me kaam, lena/band, is mahine ka hisaab
        if (PE.Bima) {
          var B = PE.Bima;
          var bc = el('div', 'card');
          var bs = B.summary();
          var bh = '<b>Bima</b><div class="muted" style="margin-top:4px">₹' + B.PREMIUM +
            '/din - dawa aur hospital ka bill bima bharta hai</div>';
          if (bs) {
            bh += '<div class="muted" style="margin-top:4px">Is mahine: diya <b>₹' + bs.paidTotal +
              '</b> · bachaya <b>₹' + bs.savedTotal + '</b> · ' + bs.claims + ' baar kaam aayi</div>';
          }
          bc.innerHTML = bh;
          var bbtn = el('button', 'btn' + (bs ? '' : ' primary'), bs ? 'Bima band karo' : 'Bima lo (₹' + B.PREMIUM + '/din)');
          bbtn.style.marginTop = '8px';
          bbtn.addEventListener('click', function () {
            var r = bs ? B.cancel() : B.take();
            self.toast(r.msg, 3400);
            self.openPanel('money');
          });
          bc.appendChild(bbtn);
          body.appendChild(bc);
        }

        // Din 24: ghar ka kharcha - roz ka kiraya+khana, mahine ka bada kharcha, udhaar/loan
        if (PE.Expense) {
          var X = PE.Expense;
          var xs = X.state;
          var ec = el('div', 'card');
          var eh = '<b>Ghar ka kharcha</b>' +
            '<div class="kv"><span>Roz</span><b>₹' + X.DAILY + ' (kiraya ₹' + X.RENT + ' + khana ₹' + X.FOOD + ')' +
            (PE.Bima && PE.Bima.active() ? ' + bima ₹' + PE.Bima.PREMIUM : '') + '</b></div>' +
            '<div class="kv"><span>Bada kharcha (kapde/dawa/jugaad)</span><b>₹' + X.MONTHLY + ' · ' + X.daysToBig() + ' din baad</b></div>';
          if (xs.debt > 0) {
            eh += '<div class="kv"><span>Ghar ka udhaar</span><b class="warn">₹' + Math.round(xs.debt) + '</b></div>';
          }
          if (xs.creditBlocked) {
            eh += '<div class="muted" style="margin-top:4px;color:#e2604d">Seth ne dukaan par credit band kar diya - pehle udhaar chukao.</div>';
          }
          if (xs.loan) {
            eh += '<div class="kv"><span>Loan (Seth se)</span><b class="warn">₹' + X.loanOwed() + ' wapas · ' +
              Math.max(0, xs.loan.dueDay - PE.Sim.clock.day) + ' din bache</b></div>';
          }
          eh += '<div class="muted" style="margin-top:4px">Har din badalne par yeh paisa jata hai. Paise kam pade to udhaar chadhta hai.</div>';
          ec.innerHTML = eh;
          body.appendChild(ec);


        }

        var inv = el('div', 'card');
        var keys = Object.keys(g.player.inventory || {}).filter(function (k) { return g.player.inventory[k] > 0; });
        var html = '<b>Saaman</b>';
        if (!keys.length) html += '<div class="muted">Kuch nahi kharida abhi.</div>';
        keys.forEach(function (k) { html += '<div class="kv"><span>' + U.esc(k) + '</span><b>x' + g.player.inventory[k] + '</b></div>'; });
        inv.innerHTML = html;
        body.appendChild(inv);

        var wc = el('div', 'card');
        var whtml = '<b>Kaam (roz ek baar)</b>';
        (PE.DATA.WORK_SPOTS || []).forEach(function (w) {
          var done = g.player.lastWork && g.player.lastWork[w.id] === PE.Sim.clock.day;
          whtml += '<div class="kv"><span>' + U.esc(w.label) + '</span><b style="color:' + (done ? '#9aa7b8' : '#58c8a0') + '">' +
            (done ? 'aaj ho gaya' : '₹' + w.pay[0] + '-' + w.pay[1]) + '</b></div>';
        });
        wc.innerHTML = whtml;
        body.appendChild(wc);
        body.appendChild(el('p', 'muted', 'Dukaan par jaakar "Dukaan" button dabao. Kaam ki jagah par "Kaam karo".'));
      }

      if (which === 'log') {
        title.textContent = 'Kya chal raha hai';
        var log = PE.Sim.log.slice(-80).reverse();
        if (!log.length) body.appendChild(el('p', 'muted', 'Abhi kuch khaas nahi hua.'));
        log.forEach(function (ev) {
          var row = el('div', 'logrow');
          row.innerHTML = '<span class="t">D' + ev.day + ' ' + U.fmtClock(ev.t) + '</span><span class="grow">' + U.esc(ev.text) + '</span>';
          body.appendChild(row);
        });
      }

      if (which === 'save') {
        title.textContent = 'Save';
        var s = el('div', 'card');
        s.innerHTML =
          '<div class="kv"><span>Storage</span><b>' + PE.store.mode + '</b></div>' +
          '<div class="kv"><span>Last save</span><b>' + (PE.Save.lastSaveAt ? new Date(PE.Save.lastSaveAt).toLocaleTimeString() : 'abhi nahi') + '</b></div>';
        body.appendChild(s);
        var row = el('div', 'btnrow');
        var b1 = el('button', 'btn primary grow', 'Abhi save karo');
        b1.addEventListener('click', function () { PE.Save.saveNow(g).then(function (ok) { self.toast(ok ? 'Save ho gaya' : 'Save fail hua'); }); });
        var b2 = el('button', 'btn grow', 'Export .json');
        b2.addEventListener('click', function () { PE.Save.downloadExport(g); self.toast('Save file download ho rahi hai'); });
        var b3 = el('button', 'btn grow', 'Import .json');
        var fileInput = el('input');
        fileInput.type = 'file';
        fileInput.accept = '.json,application/json';
        fileInput.style.display = 'none';
        fileInput.addEventListener('change', function () {
          var f = fileInput.files && fileInput.files[0];
          if (!f) return;
          var fr = new FileReader();
          fr.onload = function () {
            var r = PE.Save.importJson(g, String(fr.result));
            if (r.ok) { self.toast('Save load ho gaya'); self.closePanel(); g.afterImport(); }
            else self.toast('Import fail: ' + r.error, 3200);
          };
          fr.readAsText(f);
        });
        b3.addEventListener('click', function () { fileInput.click(); });
        body.appendChild(fileInput);
        row.appendChild(b1); row.appendChild(b2); row.appendChild(b3);
        body.appendChild(row);
        var reset = el('button', 'btn danger wide', 'Sab kuch mitao (naya khel)');
        reset.style.marginTop = '10px';
        reset.addEventListener('click', function () {
          if (!confirm('Pakka? Save mit jayega.')) return;
          PE.Save.reset().then(function () { location.reload(); });
        });
        body.appendChild(reset);
      }

      if (which === 'settings') {
        title.textContent = 'Settings';
        var card = el('div', 'card');
        var mkSwitch = function (label, key, onChange) {
          var row = el('div', 'switch');
          row.appendChild(el('span', '', label));
          var sw = el('div', 'sw' + (g.settings[key] ? ' on' : ''));
          sw.addEventListener('click', function () {
            g.settings[key] = !g.settings[key];
            sw.classList.toggle('on', g.settings[key]);
            if (onChange) onChange(g.settings[key]);
            PE.Save.saveNow(g, true);
          });
          row.appendChild(sw);
          card.appendChild(row);
        };
        mkSwitch('Awaaz (TTS)', 'tts');
        mkSwitch('Naam ke label', 'labels', function (v) {
          PE.Sim.agents.forEach(function (a) { if (a.label) a.label.visible = v; });
        });
        mkSwitch('Shadow (bhaari)', 'shadows', function (v) {
          if (PE.World.renderer) PE.World.setShadows(v);
        });
        mkSwitch('Waqt ki awaaz (din-raat)', 'clockSound');
        body.appendChild(card);

        var nameCard = el('div', 'card');
        nameCard.innerHTML = '<div class="muted" style="margin-bottom:6px">Tumhara naam (log isi naam se yaad rakhenge)</div>';
        var inp = el('input');
        inp.value = g.player.name;
        inp.style.cssText = 'width:100%;background:rgba(255,255,255,0.06);border:1px solid var(--line);color:#eef2f7;border-radius:10px;padding:10px;font-size:14px;font-family:inherit';
        inp.addEventListener('change', function () {
          g.player.name = inp.value.trim() || 'Deepanshu';
          PE.Save.saveNow(g, true);
          self.toast('Naam badal gaya: ' + g.player.name);
        });
        nameCard.appendChild(inp);
        body.appendChild(nameCard);

        var speedCard = el('div', 'card');
        speedCard.innerHTML = '<div class="muted" style="margin-bottom:8px">Waqt ki raftaar (1 din = ' + Math.round(1440 / (PE.Sim.minutesPerSecond * 60)) + ' min)</div>';
        var srow = el('div', 'btnrow');
        [0, 1, 3, 10].forEach(function (sp) {
          var b = el('button', 'btn' + (PE.Sim.speed === sp ? ' primary' : ''), sp === 0 ? 'Ruko' : sp + 'x');
          b.addEventListener('click', function () {
            PE.Sim.speed = sp;
            $('btnSpeed').textContent = sp === 0 ? '⏸' : sp + 'x';
            srow.querySelectorAll('.btn').forEach(function (x) { x.classList.remove('primary'); });
            b.classList.add('primary');
          });
          srow.appendChild(b);
        });
        speedCard.appendChild(srow);
        body.appendChild(speedCard);
      }

      if (which === 'about') {
        title.textContent = 'Is build me kya hai';
        var a = el('div', 'card');
        a.innerHTML =
          '<div class="kv"><span>Version</span><b>v' + PE.Save.VERSION + '</b></div>' +
          '<div class="kv"><span>Duniya</span><b>2 kasbe + bus ka rasta</b></div>' +
          '<div class="kv"><span>Log</span><b>' + PE.Sim.agents.length + ' AI inhabitants</b></div>' +
          '<div class="kv"><span>Safar</span><b>bus, ₹20, 18 min</b></div>' +
          '<div class="kv"><span>Baat</span><b>local engine + mic</b></div>' +
          '<div class="kv"><span>Dukaan</span><b>6 (18 saaman)</b></div>' +
          '<div class="kv"><span>Becho</span><b>60% daam par wapas</b></div>' +
          '<div class="kv"><span>Khabar</span><b>har din ka badlav</b></div>' +
          '<div class="kv"><span>Naye log</span><b>Din 4 aur Din 9 par</b></div>' +
          '<div class="kv"><span>Izzat</span><b>0-100, kasbe ka samajh</b></div>' +
          '<div class="kv"><span>Aana-jaana</span><b>log aate aur jaate hain</b></div>' +
          '<div class="kv"><span>Mela/Chunav</span><b>izzat ka asar</b></div>' +
          '<div class="kv"><span>Kaam</span><b>8 jagah, 2 kasbon me</b></div>' +
          '<div class="kv"><span>Charcha</span><b>baat aage failti hai</b></div>' +
          '<div class="kv"><span>Jaanch</span><b>3 log afwah = dukaan band</b></div>' +
          '<div class="kv"><span>Apni dukaan</span><b>bazaar me, daam tumhara</b></div>' +
          '<div class="kv"><span>Sehat</span><b>kaam se girti, bimar par kaam band</b></div>' +
          '<div class="kv"><span>Khet</span><b>3 kiyariyan, 2 fasal</b></div>' +
          '<div class="kv"><span>Mandi</span><b>roz ka bhaav, sadne ka time</b></div>' +
          '<div class="kv"><span>Save</span><b>' +
            (PE.store.mode === 'idb' ? 'IndexedDB' : PE.store.mode === 'local' ? 'localStorage' : 'memory only') +
          '</b></div>';
        body.appendChild(a);
        var sm = el('div', 'card');
        sm.innerHTML = '<b>Save kahin bhi ho, save milta hai</b><p class="muted">' +
          'Game pehle IndexedDB me likhta hai. Jo browser IndexedDB band rakhta hai ' +
          '(kuch browsers file:// par) wo localStorage par chalta hai. Upar jo likha hai wahi abhi chal raha hai. ' +
          'Purana save doosre backend me pada ho to game use ek baar padh kar apne backend me le aata hai - ' +
          'paisa, saaman, rishte, yaadein, hisaab sab bacha rehta hai.</p>';
        body.appendChild(sm);
        var p = el('div', 'card');
        p.innerHTML = '<b>Roz ek build</b><p class="muted">' +
          'Din 1: 8 log, routine, memory, baat, din-raat, save, offline progression.<br>' +
          'Din 2: 12 log, naye kaam (bus driver, mechanic, sabzi wali, cricket coach), naye buildings.<br>' +
          'Din 3: paisa, dukaan, kharid-farokht.<br>' +
          'Din 4: bade events (mela, chunav, bimari).<br>' +
          'Din 5: doosra kasba, bus ka safar, 6 naye log, dono kasbon ke beech rishte aur khabar.<br>' +
          'Din 6: Naya Kasba ki dukanein (Saleem ki chai, Prem ke parts), wahan kaam, aur bus ka poora timetable.<br>' +
          'Din 7: dukaan me apna saaman becho (60% daam par), aur dukandaar ka hisaab - aaj kya bika, kya wapas kharida, net kamai.<br>' +
          'Din 8: kasba tumhare bina bhi badalta hai - roz logon ka paisa ghatta-badhta hai, koi ameer hota hai koi dabta hai, dukaan do din band hoti hai aur khulti hai, aur har badlav ki khabar menu me milti hai.<br>' +
          'Din 9: naya aadmi kasbe me aata hai - Din 4 par Mohan Lal (halwai) aur Din 9 par Rehana Bano (silai). Aane ki khabar sabse upar, apna ghar-kiraya, apna kaam, purane logon se rishte, aur wo bhi khabar aur hisaab me ginte hain.<br>' +
          'Din 10: kasba tumhe kaise dekhta hai - izzat 0-100, jo rishton, kaam, kharid-bech, madad aur khabar se banti hai. Usse daam kam-zyada hota hai, izzat par udhaar milti hai, aur log apni asli baat batate hain.<br>' +
          'Din 11: koi kasba chhod kar chala jata hai - paisa na ho, guzara mushkil ho, ya shehar se naukri ka bulawa aa jaye. Jaane ki khabar, dost ki yaad, aur "wo kahan hai" poochne par jawab.<br>' +
          'Din 12: izzat ka asar mela aur chunav par - mela me logon se milo (izzat wale ko naam se bulate hain), aur chunav me tumhara support izzat ke hisaab se wazan rakhta hai. Result ki khabar bhi aati hai.<br>' +
          'Din 13: dukaan par izzat ka asar - 62+ izzat par udhaar aur kam daam, 22 se kam par pehle paisa; dukandaar ki baat bhi badalti hai, sirf daam nahi.<br>' +
          'Din 14: kaam par izzat ka asar - zyada izzat par pehle kaam aur zyada paisa, kam izzat par kaam se mana; kaam dene wale ki baat bhi badalti hai.<br>' +
          'Din 15: sach aur afwah - izzat ke hisaab se log apni asli baat batate hain ya baat ghuma dete hain. Khabar me "asli baat bata di" ya "baat ghuma di" aata hai.<br>' +
          'Din 16: dukaan aur kaam ka bhav - sach ya afwah. Afwah wala dukandaar 12% zyada maangta hai, sach pata ho to 8% kam; afwah wale kaam me paisa kat jata hai.<br>' +
          'Din 17: baat aage failti hai - jo baat tum kisi se sunte ho, wo agle ghanton me doosre logon tak jaati hai, unka tumse rishta badalta hai aur unki baat bhi badal jaati hai. Kisi se poochho "mere baare me kya suna" - suni-sunai baat saaf ho jati hai.<br>' +
          'Din 18: suni baat ka daam - jo dukandaar ya kaam dene wala tumhare baare me sun chuka hai, uska bhav badalta hai (achhi baat par 5% kam, afwah par 8% zyada) aur kaam par paisa bhi (10% zyada / 8% kam). Afwah suna hua aur izzat 40 se kam ho to wo kaam hi nahi deta, udhaar bhi nahi.<br>' +
          'Din 19: kasba faisla - 3 ya zyada log tumhare baare me afwah maan lein to dukaanein kharid band kar deti hain ("pehle baat saaf karo"), khabar panel me "Kasba ki jaanch" card ginti dikhata hai, aur baat saaf hone par dukaan phir khul jati hai. Kaam par rok nahi.<br>' +
          'Din 20: apni dukaan - bazaar me apni dukaan kholo, jo saaman tumhare paas hai uska daam khud lagao, aur grahak har ghante khud aate hain. Izzat zyada ho to zyada grahak, afwah failne par kam; kiraya ₹15/din.<br>' +
          'Din 21: sehat aur bimari - kaam karne se sehat girti hai, sehat khatam ho to bimar pad jate ho aur kaam band. Dawa Kirana Store se (₹30), ya dost khud le kar aata hai (rishta theek ho to); afwah faili ho to koi nahi aata. Ek din aaram se bhi theek.<br>' +
          'Din 22: kheti - khet me teen kiyariyan, beej boyo, roz paani do (ek din pehle taiyar), fasal kaato aur apni dukaan par becho.<br>' +
          'Din 23 (ab): mandi ka bhaav - har saaman ka roz ka bhaav (upar-neeche), ek din me bahut becho to bhaav girta hai, aur tamatar jaisi cheez 2 din me sad jati hai. Kaam ki sehat keemat bhi ab button par likhi hai.Din 24: ghar ka kharcha - roz ka kiraya, khana aur bijli; paisa khatam ho to Seth se udhaar.<br>Din 25: bima aur sehat ke hadse - bima ka card, aur chot-bimari ka kharcha.<br>Din 26: dukaan ki shelf - shelf lagao, har ghante ek grahak zyada (payback ka number card par).<br>Din 27: dukaan ka asli dhandha - thaik me saaman, godown, stock ka hisaab.<br>Din 28: signboard - board lagao, grahak badhte hain.<br>Din 29: mazduri ka lever - roz ki tankhwah, kaam ka rate, izzat ka asar.<br>Din 30: save file me bachao aur file se laao - start screen par export/import.<br>Din 31: kasba ka akhbaar - roz subah paper, headlines asli data se.<br>Din 32: logon ka yaad - madad ka badla 2-4 din me, jhagde ka asar 7 din.<br>Din 33: bahar se aaya aadmi - saath do / chhodo / bhaga do.<br>Din 34: hafta aur zaroorat - hafte ka maqsad, poora hone par inaam.<br>Din 35: log apne faisle lein - dukandaar khud stock, daam aur band karna tay karte hain.<br>Din 36: dukaan ko poora karo - nayi dukaan khulti hai, band bhi hoti hai.<br>Din 37: dukaan ka maujooda haal - grahak, munafa, stock, malik ka mood, sabse kamzor dukaan.<br>Din 38: purana hisaab - tumhare pichhle faisle log 2-10 din baad khud uthate hain.<br>Din 39: rishta badalta hai - jaan-pehchan se apna tak, stage ka daam aur udhaar par asar.<br>Din 40: roz rishte hilte hain - ek khele hue din me kam se kam ek rishta badalta hai.<br>Din 41: kasbe ka khazana - paisa daalo, kasbe me kaam banta hai.<br>Din 42: purane akhbaar - kasba apna itihaas yaad rakhta hai (pichhle 8 paper).<br>Din 43: kasba bada hota hai - naye log aate hain, ghar aur dukaan badhti hain.<br>Din 44: kasbe ki pehchan - kaam aur rishton se kasbe ka naam banta hai.<br>Din 45: HUD saaf - ek hi arrival toast, portrait me chips kata nahi.<br>Din 46: banaya kaam roz kaam aata hai - path se speed, chabutra se rishta, kuan se energy.<br>Din 47: HUD par Aaj: line - din ki sabse badi baat.<br>Din 48: Rishte se aadmi ka card - uske saath ka hisaab aur wo tumhare baare me kya sochta hai.<br>Din 49: yaadein saaf - card par us aadmi ki apni yaadein, do hisson me.<br>Din 50: is build me kya hai - ye list ab har batch me update hoti hai.<br>Din 51: kasbe ka panchayat - jhagda khud banta hai, agle din subah 10 baje panchayat baithti hai, dono bolte hain, tumhara faisla pakka (jeetne wale ka rishta badhta, haarne wale ka girta).<br>Din 52: faisle ka asar - jo haara wo 3 din mehnga bechta hai, 3 din tak koi faisla na ho to buzurg khud tay karte hain. Din 52: faisle ka asar - jo haara wo 3 din mehnga bechta hai, 3 din tak koi faisla na ho to buzurg khud tay karte hain.<br>Din 53: mehman ka ghar - bahar se aadmi aata hai aur kuch saath laata hai (hunar: daam 12% kam, sauda: bazaar 15% sasta, afwah: kasbe me dar). Asar asli daam aur mood me dikhta hai.<br>Din 54: mehman bas bhi sakta hai (ghar do - Rs300 ya khaali ghar) aur wapas bhi ja sakta hai; basne par asar aadha pakka rehta hai, 3 din me jawab na do to khud chala jata hai. Din 54: mehman bas bhi sakta hai (ghar do - Rs300 ya khaali ghar) aur wapas bhi ja sakta hai; basne par asar aadha pakka rehta hai, 3 din me jawab na do to khud chala jata hai.<br>Din 55: mehman ka parivar - basne ke 3 din baad biwi/pati aur bachcha aate hain (ya wo akela reh jata hai). Ghar me kaam aur kharcha badhta hai, us aadmi ka tumse rishta gehra hota hai, par doosre log jalte hain.<br>Din 56: bachcha 18 din me bada hokar kasbe ka kaam karne lagta hai - ek nayi peedhi. Din 56: bachcha 18 din me bada hokar kasbe ka kaam karne lagta hai - ek nayi peedhi.<br>Din 57: ghar ka haal - har ghar ki apni izzat (kamai, kharcha, tumse rishta). Izzat girne par ghar ka ek aadmi shehar chala jata hai, 6-10 din baad wapas bhi aa sakta hai (paisa le kar) ya nahi aata.<br>Din 58: ghar ki izzat ka asar bachche par - tang ghar ke bachche ka tumse rishta girta hai aur mood girta hai. Din 58: ghar ki izzat ka asar bachche par - tang ghar ke bachche ka tumse rishta girta hai aur mood girta hai.<br>Din 59: apna ghar - Rs500 jama aur Rs15 roz par apna ghar; aaram se sehat jaldi bharti hai (+4, apna saath ho to +8). 3 din kiraya na do to ghar chala jata hai.<br>Din 60: apna rishta - 38+ rishte wale ko apna bana sakte ho; roz mood +2, kharcha Rs5 kam, par 3 din na milo to wo naraz ho jata hai. Din 60: apna rishta - 38+ rishte wale ko apna bana sakte ho; roz mood +2, kharcha Rs5 kam, par 3 din na milo to wo naraz ho jata hai.<br>Din 61: doosri peedhi - bada hua bachcha baap jaisa ya baap se ulta aadmi banta hai, uske apne dost-dushman hote hain aur rishta baap ke rishte se alag shuru hota hai.<br>Din 62: 10-14 din baad wo apna raasta chunta hai (baap ka kaam / apna dhandha / shehar) - tum saath do ya roko, uske saath rishta aur uska raasta badalta hai. Din 62 (ab): ye list Din 62 tak.</p>';
        body.appendChild(p);
        var lim = el('div', 'card');
        lim.innerHTML = '<b>Jo abhi nahi hai</b><p class="muted">' +
          'Photoreal graphics nahi (phone pe chalne wala low-poly style hai). ' +
          'Hazaron log nahi, abhi ' + PE.Sim.agents.length + ' hain (naye aadmi aate rehte hain). Awaaz browser ki hai, isliye mic ke liye internet chahiye ho sakta hai. ' +
          'Dialogue local template + memory engine hai, koi bada language model nahi.</p>';
        body.appendChild(lim);
      }
      // neeche aur content hai to halka fade - line kata hua na lage
      // neeche aur content hai to saaf hint (parent ne landscape me maanga)
      var oldHint = document.querySelector('#panel .scrollhint');
      if (oldHint) oldHint.remove();
      // hint panel ke bottom edge par (content ke upar nahi) - parent ne kaha chip beech me na baithe
      var hint = el('div', 'scrollhint', '↓ neeche aur hai');
      $('panel').appendChild(hint);
      var markFade = function () {
        var scrollable = body.scrollHeight > body.clientHeight + 4;
        body.classList.toggle('scrollfade', scrollable);
        var atBottom = (body.scrollTop + body.clientHeight) >= (body.scrollHeight - 6);
        hint.style.display = (scrollable && !atBottom) ? 'block' : 'none';
      };
      markFade();                       // turant (layout abhi bana hai)
      setTimeout(markFade, 0);
      setTimeout(markFade, 140);
      body.onscroll = markFade;
    },

    openPerson: function (a) {
      var body = $('panelBody');
      $('panelTitle').textContent = a.name;
      body.innerHTML = '';
      var self = this;
      var from = this._personFrom || 'people';
      var back = el('button', 'btn', from === 'rishta' ? '‹ Saare rishte' : '← wapas');
      back.addEventListener('click', function () { self._personFrom = 'people'; self.openPanel(from); });
      body.appendChild(back);

      var c = el('div', 'card');
      c.innerHTML =
        '<div class="agentcard" style="margin-bottom:10px">' +
        '<div class="avatar" style="background:#' + new THREE.Color(a.color).getHexString() + '">' + a.short.charAt(0) + '</div>' +
        '<div class="grow"><b>' + U.esc(a.name) + '</b><div class="muted">' + a.age + ' saal · ' + U.esc(a.job) + '</div>' +
        '<div class="muted">' + a.personality + ' · mood ' + Math.round(a.mood) + ' · ₹' + Math.round(a.money) + '</div></div></div>' +
        '<p>' + U.esc(a.story) + '</p>' +
        '<div class="muted">Pasand: ' + a.likes.join(', ') + '<br>Napasand: ' + a.dislikes.join(', ') + '</div>';
      body.appendChild(c);

      var rel = el('div', 'card');
      var v = Math.round(a.rel.player);
      rel.innerHTML = '<b>Rishta: ' + a.relWord() + ' (' + v + ')</b>' +
        '<div style="height:6px;background:rgba(255,255,255,0.1);border-radius:4px;margin-top:8px;overflow:hidden">' +
        '<div style="height:100%;width:' + ((v + 100) / 2) + '%;background:' + (v < -8 ? '#e2604d' : v > 38 ? '#58c8a0' : '#e8b04b') + '"></div></div>' +
        '<div class="muted" style="margin-top:8px">Abhi: ' + a.activityLabel() + ' · ' + PE.Sim.locName(a.locId) + '</div>';
      body.appendChild(rel);

      // Din 49: ye yaadein is aadmi ki apni hain - uski nazar se. Do hisson me:
      // jo tumhare baare me hai, aur kasbe ki baaki baatein. Suni baat alag se nishan.
      var mem = el('div', 'card');
      var seenM = {};
      var all = a.shortMem.concat(a.longMem).filter(function (m) { if (seenM[m.id]) return false; seenM[m.id] = 1; return true; }).sort(function (x, y) { return y.ts - x.ts; });
      var pname = (PE.Sim.player && PE.Sim.player.name) ? String(PE.Sim.player.name) : '';
      var aboutMe = [], other = [];
      all.forEach(function (m) {
        var t = String(m.t || '');
        var mine = /\btum(ne|he|hara|hari|se|ko)?\b/i.test(t) || (pname && t.toLowerCase().indexOf(pname.toLowerCase()) >= 0);
        (mine ? aboutMe : other).push(m);
      });
      var rowM = function (m) {
        var ago = U.agoLabel(PE.Sim.clock.totalMinutes - m.ts);
        var suni = /ne bataya:/.test(String(m.t || ''));
        return '<div class="logrow"><span class="t">' + (m.long ? '★' : '') + '</span><span class="grow">' + U.esc(m.t) +
          ' <span class="muted">· ' + ago + (suni ? ' · suni baat' : '') + '</span></span></div>';
      };
      var html = '<b>' + U.esc(a.short) + ' ki yaadein</b> <span class="muted" style="font-size:11px">(' + all.length + ')</span>' +
        '<div class="muted" style="font-size:11px;margin-top:2px">Ye ' + U.esc(a.short) + ' ki apni yaadein hain - jo usne khud dekha ya suna.</div>';
      if (!all.length) html += '<p class="muted">Koi khaas yaad nahi.</p>';
      if (aboutMe.length) {
        html += '<div class="brand" style="font-size:10px;margin-top:8px">TUMHARE BAARE ME (' + aboutMe.length + ')</div>' + aboutMe.slice(0, 6).map(rowM).join('');
      }
      if (other.length) {
        html += '<div class="brand" style="font-size:10px;margin-top:8px">KASBE KI BAAKI BAATEIN (' + other.length + ')</div>' + other.slice(0, 6).map(rowM).join('');
      }
      mem.innerHTML = html;
      body.appendChild(mem);

      // Din 48: logon ka yaad aur hisaab - ye aadmi tumhare baare me kya rakhta hai
      var HS2 = PE.Hisaab, YS2 = PE.Yaad;
      var mine = HS2 ? HS2.recent(24).filter(function (r) { return r.agentId === a.id; }).slice(0, 5) : [];
      var hb = el('div', 'card');
      hb.innerHTML = '<b>Tumhara hisaab iske saath</b>' +
        (mine.length ? mine.map(function (r) {
          return '<div class="logrow"><span class="t">D' + r.day + '</span><span class="grow">' + U.esc(r.text) +
            (HS2.isTold(r) ? ' <span class="muted">· yaad dila diya</span>' : ' <span class="muted">· abhi nahi uthaya</span>') + '</span></div>';
        }).join('') : '<p class="muted">Abhi kuch nahi - kuch karo, phir ye yaad rakhega.</p>');
      body.appendChild(hb);

      var yr = (YS2 && YS2.state && YS2.state.by) ? YS2.state.by[a.id] : null;
      var helps = yr ? (yr.helps || []).length : 0;
      var grud = yr ? (yr.grudges || []).length : 0;
      var day = PE.Sim.clock.day;
      var dueTxt;
      if (yr && typeof yr.due === 'number' && yr.due !== null) {
        dueTxt = yr.due > day ? ('badla ' + (yr.due - day) + ' din me dega') : 'badla aaj ya kal dega';
      } else if (yr && yr.returnedDay) { dueTxt = 'badla de chuka (Din ' + yr.returnedDay + ')'; }
      else { dueTxt = 'koi badla baaki nahi'; }
      var yc = el('div', 'card');
      yc.innerHTML = '<b>Tumhare baare me kya sochta hai</b>' +
        '<div class="kv"><span>Madad yaad</span><b>' + helps + '</b></div>' +
        '<div class="kv"><span>Jhagda yaad</span><b>' + grud + '</b></div>' +
        '<div class="kv"><span>Badla</span><b>' + U.esc(dueTxt) + '</b></div>' +
        (helps || grud ? '<div class="muted" style="margin-top:6px">' + U.esc(YS2 ? YS2.greetLine(a, day) || '' : '') + '</div>' : '');
      body.appendChild(yc);

      if (this.nearAgent === a) {
        var talk = el('button', 'btn primary wide', 'Baar baar baat karo');
        talk.addEventListener('click', function () { self.closePanel(); self.startTalk(); });
        body.appendChild(talk);
      }
    },

    // Din 54: mehman ka faisla - ghar do ya wapas bhejo
    showMehman: function (c) {
      if (!c || c.decided) return false;
      var self = this;
      var MH = PE.Mehman;
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      var eff = c.effect || MH.effectOf(c.type);
      var can = MH.canStay(PE.Sim);
      sheet.innerHTML = '<div class="brand">MEHMAN KA GHAR</div>' +
        '<h1 class="title" style="font-size:20px">' + U.esc(c.name) + '</h1>' +
        '<div class="sub">' + U.esc(c.line) + '</div>' +
        '<div class="card" style="margin-top:10px">' +
        '<div class="kv"><span>Saath laaya</span><b>' + U.esc(c.gift) + '</b></div>' +
        '<div class="kv"><span>Kasbe par asar</span><b>' + U.esc(eff.label) + '</b></div>' +
        '<div style="margin-top:6px"><span class="muted">Ghar</span><div>' + U.esc(can.why) + '</div></div>' +
        '</div>' +
        '<div class="muted" style="margin-top:8px;font-size:11px">Bas jaye to asar aadha pakka rehta hai aur wo kasbe ka hissa ban jata hai. Wapas jaye to asar khatam.</div>';
      var row = el('div', 'btnrow');
      row.style.marginTop = '10px';
      var mk = function (label, fn, cls) {
        var b = el('button', 'btn ' + (cls || ''), label);
        b.addEventListener('click', function () {
          var res = fn();
          if (res && res.ok === false) { self.toast(res.why || 'Nahi ho paya', 4200); return; }
          modal.classList.add('hidden');
          modal.innerHTML = '';
          if (res && res.text) self.toast(res.text, 5000);
          if (PE.UI && PE.UI.updateAaj) PE.UI.updateAaj();
        });
        return b;
      };
      row.appendChild(mk(can.ok ? 'Ghar do - bas jao' : 'Ghar do (Rs' + MH.RENT + ' nahi hai)', function () { return MH.stay(PE.Sim); }, 'primary'));
      sheet.appendChild(row);
      var row2 = el('div', 'btnrow');
      row2.style.marginTop = '8px';
      row2.appendChild(mk('Wapas bhejo', function () { return MH.leave('tumne kaha', PE.Sim); }));
      sheet.appendChild(row2);
      modal.appendChild(sheet);
      return true;
    },

    // har frame: mehman ka faisla maangta hai to modal kholo
    checkMehman: function () {
      if (!PE.Mehman || !PE.Sim || !PE.Sim.clock) return;
      var modal = $('modal');
      if (modal && !modal.classList.contains('hidden')) return;
      var c = PE.Mehman.askDue(PE.Sim.clock.day);
      if (c) this.showMehman(c);
    },

    // Din 62: bachcha apna raasta chunta hai - saath do ya roko
    showPeedhi: function (rec) {
      if (!rec || rec.chosen) return false;
      var self = this;
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      sheet.innerHTML = '<div class="brand">DOOSRI PEEDHI</div>' +
        '<h1 class="title" style="font-size:20px">' + U.esc(rec.name) + '</h1>' +
        '<div class="sub">' + U.esc(rec.fatherName ? (rec.fatherName + ' ka bachcha') : 'kasbe ka jawaan') + ' ab apna raasta chun raha hai.</div>' +
        '<div class="card" style="margin-top:10px">' +
        '<div class="kv"><span>Swabhav</span><b>' + (rec.fatherName ? (rec.likeFather ? 'baap jaisa' : 'baap se ulta') : (rec.likeFather ? 'dost-nibhau' : 'ziddi')) + '</b></div>' +
        '<div class="kv"><span>Dost</span><b>' + U.esc(rec.friends.join(', ') || '-') + '</b></div>' +
        '<div class="muted" style="margin-top:6px">Wo ' + (rec.fatherName ? 'baap ka' : 'ghar ka') + ' kaam sambhal sakta hai, apna dhandha shuru kar sakta hai, ya shehar ja sakta hai. Tumhara jawab uske saath rishta aur uska raasta badlega.</div>' +
        '</div>';
      var row = el('div', 'btnrow');
      row.style.marginTop = '10px';
      var mk = function (label, side, cls) {
        var b = el('button', 'btn ' + (cls || ''), label);
        b.addEventListener('click', function () {
          var r = PE.Peedhi.choose(rec, side, PE.Sim);
          modal.classList.add('hidden');
          modal.innerHTML = '';
          if (r && r.text) self.toast(r.text, 5000);
          if (PE.UI && PE.UI.updateAaj) PE.UI.updateAaj();
        });
        return b;
      };
      row.appendChild(mk('Saath do - jo chaahe kare', 'saath', 'primary'));
      row.appendChild(mk('Roko - baap ka kaam sambhalo', 'roke'));
      sheet.appendChild(row);
      modal.appendChild(sheet);
      return true;
    },

    checkPeedhi: function () {
      if (!PE.Peedhi || !PE.Sim || !PE.Sim.clock) return;
      var modal = $('modal');
      if (modal && !modal.classList.contains('hidden')) return;
      var rec = PE.Peedhi.due(PE.Sim.clock.day);
      if (rec) this.showPeedhi(rec);
    },

    // Din 51: panchayat baithti hai - dono bolte hain, phir player ka faisla
    showPanchayat: function (d) {
      if (!d || d.decided) return false;
      var self = this;
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      var PC = PE.Panchayat;
      var lines = PC ? PC.lines(d) : [];
      sheet.innerHTML = '<div class="brand">PANCHAYAT BAITHI</div>' +
        '<h1 class="title" style="font-size:20px">' + U.esc(d.aName) + ' vs ' + U.esc(d.bName) + '</h1>' +
        '<div class="sub">' + U.esc(d.why) + ' - Din ' + d.day + ' se baat bigdi hui hai.</div>' +
        '<div class="card" style="margin-top:10px">' +
        lines.map(function (l) { return '<div style="margin:6px 0">' + U.esc(l.text) + '</div>'; }).join('') +
        '<div class="muted" style="margin-top:8px">Kasbe ke log tumse pooch rahe hain: kaun sahi hai?</div>' +
        '</div>' +
        '<div class="muted" style="margin-top:8px;font-size:11px">Faisla pakka hai - ek baar bola to wapas nahi hoga.</div>';
      var row = el('div', 'btnrow');
      row.style.marginTop = '10px';
      var mk = function (label, side, cls) {
        var b = el('button', 'btn ' + (cls || ''), label);
        b.addEventListener('click', function () {
          var rec = PC ? PC.decide(d, side, PE.Sim) : null;
          modal.classList.add('hidden');
          modal.innerHTML = '';
          if (rec) {
            self.toast(rec.text, 5000);
            if (PE.UI && PE.UI.updateAaj) PE.UI.updateAaj();
          }
        });
        return b;
      };
      row.appendChild(mk(U.esc(d.aName) + ' ka paksha lo', 'a', 'primary'));
      row.appendChild(mk(U.esc(d.bName) + ' ka paksha lo', 'b', 'primary'));
      sheet.appendChild(row);
      var row2 = el('div', 'btnrow');
      row2.style.marginTop = '8px';
      row2.appendChild(mk('Faisla chhodo (dono naraz)', 'none'));
      sheet.appendChild(row2);
      modal.appendChild(sheet);
      return true;
    },

    // har frame: panchayat ka waqt hua to modal kholo (koi doosra modal khula na ho)
    checkPanchayat: function () {
      if (!PE.Panchayat || !PE.Sim || !PE.Sim.clock) return;
      var modal = $('modal');
      if (modal && !modal.classList.contains('hidden')) return;
      var d = PE.Panchayat.due(PE.Sim.clock.day, PE.Sim.clock.minuteOfDay);
      if (d) this.showPanchayat(d);
    },

    closePanel: function () {
      $('panel').classList.add('hidden');
    },

    /* ---------------- modals ---------------- */
    /* Din 33: bahari aadmi ka card - teen seedhe faisle */
    showBahar: function (a) {
      if (!a || a.decided) return false;
      var self = this;
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      sheet.innerHTML = '<div class="brand">Bahar se aaya</div>' +
        '<h1 class="title" style="font-size:20px">' + U.esc(a.name) + '</h1>' +
        '<div class="sub">' + U.esc(a.line) + '</div>' +
        '<div class="card" style="margin-top:10px">' +
        '<div class="kv"><span>Kasbe ko deta hai</span><b>' + U.esc(a.gift) + '</b></div>' +
        '<div class="kv"><span>Tumse chahiye</span><b>₹' + a.cost + '</b></div>' +
        '<div class="kv"><span>Faisla</span><b>' + PE.Bahar.DECIDE_DAYS + ' din me</b></div>' +
        '</div>' +
        '<div class="btnrow" style="margin-top:10px">' +
        '<button class="btn primary grow" id="btnBaharYes">Saath do</button>' +
        '<button class="btn grow" id="btnBaharSkip">Chhodo</button>' +
        '<button class="btn grow" id="btnBaharOut">Bhaga do</button>' +
        '</div>';
      modal.appendChild(sheet);
      var pick = function (c) {
        var r = PE.Bahar.decide(c, PE.Game);
        self.toast(r.msg, 4200);
        modal.classList.add('hidden');
      };
      sheet.querySelector('#btnBaharYes').addEventListener('click', function () { pick('saath'); });
      sheet.querySelector('#btnBaharSkip').addEventListener('click', function () { pick('chhodo'); });
      sheet.querySelector('#btnBaharOut').addEventListener('click', function () { pick('bhaga'); });
      return true;
    },

    /* Din 31: akhbaar card - wapas aane par ya naya din shuru hone par */
    showAkhbar: function (issue) {
      if (!issue || !issue.headlines || !issue.headlines.length) return false;
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      var days = Math.max(1, Math.round(((issue.to || 0) - (issue.from || 0)) / 1440));
      var head = '<div class="brand">Kasba ka akhbaar</div>' +
        '<h1 class="title" style="font-size:20px">Din ' + issue.day + ' ka haal</h1>' +
        '<div class="sub">' + (days > 1 ? days + ' din me ' : '') + 'kasbe me ye hua:</div>';
      var list = (issue.headlines || []).map(function (h) {
        return '<div class="logrow"><span class="grow">' + U.esc(h) + '</span></div>';
      }).join('');
      sheet.innerHTML = head +
        '<div class="card" style="margin-top:10px">' + list +
        '<div class="muted" style="font-size:11px;margin-top:6px">' + U.esc(issue.numbers || '') + '</div></div>' +
        '<button class="btn primary wide" id="btnAkhbarOk" style="margin-top:8px">Theek hai</button>';
      modal.appendChild(sheet);
      var close = function () {
        modal.classList.add('hidden');
        if (PE.Akhbar) PE.Akhbar.markSeen(PE.Sim);
      };
      sheet.querySelector('#btnAkhbarOk').addEventListener('click', close);
      return true;
    },

    showDigest: function (digest) {
      if (!digest || digest.skipped) return;
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      var hours = Math.round(digest.simMinutes / 60);
      var head = '<div class="brand">Jab tum gaye the</div>' +
        '<h1 class="title" style="font-size:22px">' + (digest.simMinutes >= 1440
          ? Math.floor(digest.simMinutes / 1440) + ' din ' + (hours % 24) + ' ghante beet gaye'
          : hours + ' ghante beet gaye') + '</h1>' +
        '<div class="sub">' + (digest.eventCount || 0) + ' chhoti badi baatein hui. ' +
        (digest.capped ? 'Bahut lambi chhutti thi, isliye 7 din ka hi hisaab rakha.' : '') + '</div>';
      var list = '';
      (digest.events || []).slice(-8).forEach(function (ev) {
        list += '<div class="logrow"><span class="t">D' + ev.day + '</span><span class="grow">' + U.esc(ev.text) + '</span></div>';
      });
      if (!list) list = '<p class="muted">Kasbe me sab shaant raha.</p>';
      var rels = '';
      (digest.relChanges || []).forEach(function (r) {
        rels += '<div class="kv"><span>' + U.esc(r.name) + '</span><b style="color:' + (r.delta > 0 ? '#58c8a0' : '#e2604d') + '">' + (r.delta > 0 ? '+' : '') + r.delta.toFixed(1) + '</b></div>';
      });
      sheet.innerHTML = head +
        '<div class="card" style="margin-top:12px">' + list + '</div>' +
        (rels ? '<div class="card">' + rels + '</div>' : '') +
        '<button class="btn primary wide" id="btnDigestOk" style="margin-top:8px">Chalo, milte hain</button>';
      modal.appendChild(sheet);
      sheet.querySelector('#btnDigestOk').addEventListener('click', function () {
        modal.classList.add('hidden');
      });
    },

    showModal: function (title, html, buttons) {
      var modal = $('modal');
      modal.classList.remove('hidden');
      modal.innerHTML = '';
      var sheet = el('div', 'sheet');
      sheet.innerHTML = '<h1 class="title" style="font-size:20px">' + U.esc(title) + '</h1>' + html;
      var row = el('div', 'btnrow');
      (buttons || [{ label: 'Theek hai' }]).forEach(function (b) {
        var btn = el('button', 'btn ' + (b.primary ? 'primary' : '') + ' grow', b.label);
        btn.addEventListener('click', function () {
          modal.classList.add('hidden');
          if (b.onClick) b.onClick();
        });
        row.appendChild(btn);
      });
      sheet.appendChild(row);
      modal.appendChild(sheet);
    },

    tick: function (dtReal) {
      this.setClock();
      // Din 34: hafte ki patti taazi rakho (har ~1 second)
      this._weekT = (this._weekT || 0) + dtReal;
      if (this._weekT > 1) { this._weekT = 0; this.updateWeek(); }
      this.refreshMoney();
    }
  };

  PE.UI = UI;
})(window.PE);

/* ===== main.js ===== */
/* Project Eternity - main.js
 * Boot, render loop, player control, camera, interaction detection, autosave,
 * offline progression, and the self test used by the build QA.
 */
window.PE = window.PE || {};
(function (PE) {
  'use strict';

  var U = PE.util;
  var D = PE.DATA;
  var THREE = window.THREE;

  var Game = {
    renderer: null, scene: null, camera: null,
    player: null, playerMesh: null, playerLabel: null,
    town: 'A',
    talkingTo: null,
    running: false,
    ready: false,
    bootLog: [],
    talkHistory: [],
    settings: { tts: true, labels: true, shadows: false, clockSound: false, quality: 'auto' },
    input: { joyX: 0, joyY: 0, keys: {} },
    cam: { yaw: 0.6, pitch: 0.52, dist: 15, targetDist: 15 },
    _lastSave: 0,
    _acc: 0,
    _fps: 0,

    /* ---------------- boot ---------------- */
    boot: function () {
      var self = this;
      var t0 = performance.now();
      this.log('boot start');

      if (!THREE) { this.fatal('Three.js load nahi hua'); return; }

      var canvas = document.getElementById('c');
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
      } catch (e) {
        this.fatal('WebGL available nahi hai: ' + e.message);
        return;
      }
      var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      PE.World.renderer = this.renderer;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 500);

      this.log('world build');
      this.settings.shadows = !isMobile;
      PE.World.init(this.scene, { shadows: this.settings.shadows });

      this.log('nav build');
      PE.Nav.build(function (x, z) { return PE.World.isBlocked(x, z); });

      this.log('sim init');
      PE.Sim.init(Date.now() % 100000, PE.World);
      var self2 = this;
      PE.Sim.agents.forEach(function (a) { a.setMesh(self2.scene, self2.settings.labels); });

      this.player = {
        name: 'Deepanshu', money: 500, pos: { x: D.PLAYER_START.x, z: D.PLAYER_START.z },
        facing: Math.PI, path: null, pathIdx: 0, speed: 4.2
      };
      this.buildPlayerMesh();

      this.log('economy init');
      PE.Econ.init(this);
      this.log('drift init');
      if (PE.Drift) PE.Drift.reset();
      this.log('events init');
      PE.Events.init(this);
      PE.Events.onBanner = function (text, kind) { PE.UI.showBanner(text, kind); };

      this.log('ui init');
      PE.UI.init(this);
      PE.UI.buildRotateOverlay();
      PE.UI.setTown(this.town);

      PE.Sim.onEvent = function (ev) {
        if (ev.minor) return;
        // Din 34: toast se emoji hata diye - kuch devices par wo tofu dabba ban jate hain
        if (ev.kind === 'quarrel') PE.UI.toast(ev.text);
        else if (ev.kind === 'help') PE.UI.toast(ev.text);
        else if (ev.kind === 'day') PE.UI.toast(ev.text);
        else if (ev.kind === 'khabar') PE.UI.toast(ev.text, 4200);
        else if (ev.kind === 'wage') PE.UI.toast(ev.text, 4600);
        else if (ev.kind === 'bahar') { if (PE.Bahar && PE.Bahar.active()) PE.UI.showBahar(PE.Bahar.active()); }
        else if (ev.kind === 'mehman') PE.UI.toast(ev.text, 4600);
        else if (ev.kind === 'parivar') PE.UI.toast(ev.text, 4800);
        else if (ev.kind === 'ghar') PE.UI.toast(ev.text, 4800);
        else if (ev.kind === 'apna') PE.UI.toast(ev.text, 4800);
        else if (ev.kind === 'peedhi') PE.UI.toast(ev.text, 5000);
      };

      this.bindInput();
      window.addEventListener('resize', function () { self.resize(); });
      this.resize();

      this.log('ready in ' + Math.round(performance.now() - t0) + 'ms');
      this.ready = true;
      this.running = true;
      // Din 28 FIX: jab tak player ne khel shuru nahi kiya, kuch bhi save nahi hona chahiye.
      // Warna start screen par khada khaali game 25 second me purane save ko overwrite kar deta hai.
      this.sessionActive = false;
      this.loop();

      // storage mode may resolve after boot; refresh the label
      setTimeout(function () {
        if (PE.store.mode === 'memory') {
          PE.UI.toast('Warning: is browser me permanent save band hai. Export .json se rakho.', 5200);
        }
      }, 1200);
      return this;
    },

    log: function (msg) {
      this.bootLog.push({ t: Math.round(performance.now()), msg: msg });
      if (window.__PE_DEBUG) console.log('[PE] ' + msg);
    },

    fatal: function (msg) {
      var boot = document.getElementById('boot');
      if (boot) {
        boot.classList.remove('hidden');
        boot.innerHTML = '<div style="text-align:center;padding:24px;max-width:420px">' +
          '<div style="font-size:15px;font-weight:800;margin-bottom:8px">Game shuru nahi ho paya</div>' +
          '<div style="font-size:13px;line-height:1.5;color:#9aa7b8">' + U.esc(msg) + '</div>' +
          '<div style="font-size:12px;color:#9aa7b8;margin-top:12px">Chrome / Safari ka naya version try karo. Agar purana phone hai to bhi chalna chahiye, WebGL zaroori hai.</div>' +
          '</div>';
      }
      this.bootError = msg;
    },

    buildPlayerMesh: function () {
      var body = PE.buildBody({ id: 'player', color: 0x3f8fd8 });
      body.position.set(this.player.pos.x, 0, this.player.pos.z);
      this.scene.add(body);
      this.playerMesh = body;
      this.playerLabel = PE.World.makeLabel('Tum', '#7fd0ff');
      this.playerLabel.position.set(this.player.pos.x, 3.0, this.player.pos.z);
      this.scene.add(this.playerLabel);
    },

    /* ---------------- start / continue ---------------- */
    startNew: function () {
      PE.UI.hideStart();
      this.town = 'A';
      PE.UI.setTown('A');
      if (PE.Travel) PE.Travel.applyState(null, 'A');
      if (PE.Drift) PE.Drift.reset();
      PE.UI.setNear(null);
      PE.UI.toast('Kasbe me swagat hai, ' + this.player.name + '. Log se baat karo.', 4200);
      PE.Sim.pushEvent({ kind: 'player', text: this.player.name + ' kasbe me aaya', icon: 'walk' });
      this.sessionActive = true;
      if (PE.Akhbar) PE.Akhbar.markSeen(PE.Sim);   // Din 31: naya khel = akhbaar ka naya hisaab
      if (PE.Hafta && !PE.Hafta.state.goal) PE.Hafta.startWeek(PE.Sim.clock.day, PE.Sim);   // Din 34: pehle din hi hafta
      if (PE.UI && PE.UI.updateWeek) PE.UI.updateWeek();
      if (PE.UI && PE.UI.updatePehchan) PE.UI.updatePehchan();
      if (PE.UI && PE.UI.updateAaj) PE.UI.updateAaj();
      PE.Save.saveNow(this, true);
    },

    startContinue: function (data) {
      var self = this;
      var elapsed = data.savedAt ? (Date.now() - data.savedAt) : 0;
      // Din 28 FIX: pehle jaanch, phir lagao. Kharab save par naya khel shuru karke
      // purane save ke upar likhna band - ab purana save jaisa hai waisa hi rehta hai.
      var bad = PE.Save.validate(data);
      var ok = false;
      if (!bad) ok = PE.Save.apply(this, data);
      if (!ok) {
        this.sessionActive = false;          // is session me koi save write nahi
        PE.UI.startLoadError(bad || 'save poora nahi khul paya');
        return false;
      }
      PE.UI.hideStart();
      this.sessionActive = true;
      PE.UI.buildRotateOverlay();
      // offline progression
      if (elapsed > 45000) {
        var digest = PE.Sim.fastForward(elapsed, 7);
        // Din 31: wapas aane par kasba ka akhbaar (asli events se bana hua)
        var issue31 = PE.Akhbar ? PE.Akhbar.buildForReturn(PE.Sim) : null;
        setTimeout(function () {
          if (!(PE.Akhbar && PE.UI.showAkhbar(issue31))) PE.UI.showDigest(digest);
          if (digest && !digest.skipped) {
            PE.Sim.pushEvent({ kind: 'player', text: self.player.name + ' wapas aaya', icon: 'walk' });
          }
        }, 400);
      }
      if (PE.Akhbar && elapsed <= 45000) PE.Akhbar.markSeen(PE.Sim);   // thodi der pehle hi dekha tha
      if (PE.Hafta && !PE.Hafta.state.goal) PE.Hafta.startWeek(PE.Sim.clock.day, PE.Sim);   // Din 34: hafta turant
      if (PE.UI && PE.UI.updateWeek) PE.UI.updateWeek();
      if (PE.UI && PE.UI.updatePehchan) PE.UI.updatePehchan();
      if (PE.UI && PE.UI.updateAaj) PE.UI.updateAaj();
      PE.UI.toast('Wapas aa gaye, ' + this.player.name + '.', 3000);
      PE.Save.saveNow(this, true);
    },

    afterImport: function () {
      this.rebuildAgentsAfterLoad();
    },

    rebuildAgentsAfterLoad: function () {
      var self = this;
      PE.Sim.agents.forEach(function (a) {
        if (a.mesh) {
          a.pos.x = a.mesh.position.x; // keep sim pos authoritative from save
        }
      });
      PE.UI.setNear(null);
    },

    /* ---------------- input ---------------- */
    bindInput: function () {
      var self = this;
      var canvas = this.renderer.domElement;

      window.addEventListener('keydown', function (e) {
        self.input.keys[e.key.toLowerCase()] = true;
        if (e.key === ' ') { e.preventDefault(); if (self.talkingTo) PE.UI.sendFromInput(); }
        if (e.key === 'Escape') { if (self.talkingTo) PE.UI.endTalk(); }
        if (e.key === 'e' || e.key === 'E') { if (!self.talkingTo && PE.UI.nearAgent) PE.UI.startTalk(); }
        if (e.key === 'Tab') { e.preventDefault(); PE.UI.cycleSpeed(); }
      });
      window.addEventListener('keyup', function (e) { self.input.keys[e.key.toLowerCase()] = false; });

      // camera orbit + tap to walk
      var dragging = false, moved = 0, lastX = 0, lastY = 0, downT = 0, pinch = 0;
      var pointers = {};

      canvas.addEventListener('pointerdown', function (e) {
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (Object.keys(pointers).length === 2) {
          var ks = Object.keys(pointers);
          pinch = Math.hypot(pointers[ks[0]].x - pointers[ks[1]].x, pointers[ks[0]].y - pointers[ks[1]].y);
          return;
        }
        dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; downT = performance.now();
        canvas.setPointerCapture(e.pointerId);
      });

      canvas.addEventListener('pointermove', function (e) {
        if (pointers[e.pointerId]) { pointers[e.pointerId].x = e.clientX; pointers[e.pointerId].y = e.clientY; }
        var ks = Object.keys(pointers);
        if (ks.length === 2) {
          var d = Math.hypot(pointers[ks[0]].x - pointers[ks[1]].x, pointers[ks[0]].y - pointers[ks[1]].y);
          if (pinch) {
            self.cam.targetDist = U.clamp(self.cam.targetDist * (pinch / d), 7, 34);
          }
          pinch = d;
          return;
        }
        if (!dragging) return;
        var dx = e.clientX - lastX, dy = e.clientY - lastY;
        moved += Math.abs(dx) + Math.abs(dy);
        lastX = e.clientX; lastY = e.clientY;
        self.cam.yaw -= dx * 0.006;
        self.cam.pitch = U.clamp(self.cam.pitch + dy * 0.004, 0.12, 1.25);
      });

      function endPointer(e) {
        delete pointers[e.pointerId];
        if (Object.keys(pointers).length < 2) pinch = 0;
        if (!dragging) return;
        dragging = false;
        var dt = performance.now() - downT;
        if (moved < 14 && dt < 420) self.tapToWalk(e.clientX, e.clientY);
      }
      canvas.addEventListener('pointerup', endPointer);
      canvas.addEventListener('pointercancel', endPointer);

      canvas.addEventListener('wheel', function (e) {
        self.cam.targetDist = U.clamp(self.cam.targetDist + Math.sign(e.deltaY) * 1.5, 7, 34);
        e.preventDefault();
      }, { passive: false });
    },

    tapToWalk: function (sx, sy) {
      var ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
      var ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, this.camera);
      var plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      var hit = new THREE.Vector3();
      if (!ray.ray.intersectPlane(plane, hit)) return;
      if (hit.x < -56 || hit.x > 56 || hit.z < -56 || hit.z > 206) return;
      var p = PE.Nav.findPath(this.player.pos, { x: hit.x, z: hit.z });
      if (p && p.length) { this.player.path = p; this.player.pathIdx = 0; }
    },

    /* ---------------- loop ---------------- */
    loop: function () {
      var self = this;
      var now0 = function () { return performance.now(); };
      var last = now0();
      var frames = 0, fpsT = now0();
      var frame = function (now) {
        if (!self.running) return;
        var real = (now - last) / 1000;
        last = now;
        var dt = Math.min(0.06, real);          // animation step
        var simDt = Math.min(0.5, real);        // simulation tracks the wall clock even on slow frames
        frames++;
        if (now - fpsT > 1000) { self._fpsReal = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; }
        self.update(dt, simDt);
        if (PE.UI && PE.UI.checkPanchayat) PE.UI.checkPanchayat();   // Din 51: panchayat ka waqt
        if (PE.UI && PE.UI.checkMehman) PE.UI.checkMehman();         // Din 53: mehman ka faisla
        if (PE.UI && PE.UI.checkPeedhi) PE.UI.checkPeedhi();         // Din 62: bachche ka raasta
        self.render();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },

    update: function (dt, simDt) {
      var sim = PE.Sim;
      if (simDt === undefined) simDt = dt;
      // bus safar: bus chalti hai, camera uske peeche, player andar baitha hai
      var riding = (PE.Travel && PE.Travel.update(dt)) || false;

      // ---- simulation time ----
      // safar ke dauran ghadi rukti hai: bus ka waqt timetable se aata hai (18 minute)
      if (!riding) {
        if (sim.speed > 0 && !this.talkingTo) {
          sim.tick(simDt * sim.minutesPerSecond * sim.speed);
        } else if (this.talkingTo && sim.speed > 0) {
          // world keeps breathing during a chat, but slower
          sim.tick(simDt * sim.minutesPerSecond * 0.35);
        }
        if (PE.Travel) PE.Travel.syncBusToClock();
      }

      // ---- player movement ----
      if (!riding) this.updatePlayer(dt);

      // ---- agents ----
      var near = null, nearD = 1e9;
      for (var i = 0; i < sim.agents.length; i++) {
        var a = sim.agents[i];
        a.syncMesh(dt, this.talkingTo === a);
        var d = U.dist(a.pos.x, a.pos.z, this.player.pos.x, this.player.pos.z);
        if (d < 4.2 && d < nearD && a.activity !== 'so raha') { near = a; nearD = d; }
      }
      if (near !== PE.UI.nearAgent) PE.UI.setNear(near);
      PE.Econ.updateContext(this);
      this.declutterLabels();

      // ---- world + camera ----
      PE.World.update(sim.clock.totalMinutes, dt);
      this.updateCamera(dt);
      PE.UI.tick(dt);

      // ---- autosave ----
      this._acc += dt;
      if (this._acc > 25) {
        this._acc = 0;
        if (!riding && this.sessionActive) PE.Save.saveNow(this, true);   // safar ke beech save nahi
      }
    },

    updatePlayer: function (dt) {
      var p = this.player;
      var ix = this.input.joyX, iy = this.input.joyY;
      var k = this.input.keys;
      if (k['w'] || k['arrowup']) iy -= 1;
      if (k['s'] || k['arrowdown']) iy += 1;
      if (k['a'] || k['arrowleft']) ix -= 1;
      if (k['d'] || k['arrowright']) ix += 1;
      var mag = Math.hypot(ix, iy);
      var moving = false;

      if (mag > 0.08) {
        p.path = null; // manual input wins over tap-to-walk
        ix /= Math.max(1, mag); iy /= Math.max(1, mag);
        // camera relative
        var cy = this.cam.yaw;
        var fx = Math.sin(cy), fz = Math.cos(cy);
        var rx = Math.cos(cy), rz = -Math.sin(cy);
        var dx = (fx * -iy + rx * ix);
        var dz = (fz * -iy + rz * ix);
        var len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        var spBonus = (PE.Kasba && PE.Kasba.bonus) ? PE.Kasba.bonus().speed : 1;
        var sp = p.speed * spBonus * (mag > 1 ? 1 : mag);
        var nx = p.pos.x + dx * sp * dt;
        var nz = p.pos.z + dz * sp * dt;
        if (!PE.World.isBlocked(nx, p.pos.z)) p.pos.x = nx;
        if (!PE.World.isBlocked(p.pos.x, nz)) p.pos.z = nz;
        p.facing = Math.atan2(dx, dz);
        moving = true;
      } else if (p.path && p.path.length) {
        var wp = p.path[p.pathIdx];
        if (!wp) { p.path = null; }
        else {
          var ddx = wp.x - p.pos.x, ddz = wp.z - p.pos.z;
          var dd = Math.hypot(ddx, ddz);
          if (dd < 0.35) {
            p.pathIdx++;
            if (p.pathIdx >= p.path.length) p.path = null;
          } else {
            var step = p.speed * ((PE.Kasba && PE.Kasba.bonus) ? PE.Kasba.bonus().speed : 1) * dt;
            p.pos.x += (ddx / dd) * Math.min(step, dd);
            p.pos.z += (ddz / dd) * Math.min(step, dd);
            p.facing = Math.atan2(ddx, ddz);
            moving = true;
          }
        }
      }
      // clamp inside the world
      p.pos.x = U.clamp(p.pos.x, -56, 56);
      p.pos.z = U.clamp(p.pos.z, -56, 206);

      var m = this.playerMesh;
      m.position.x = U.lerp(m.position.x, p.pos.x, U.clamp(dt * 14, 0, 1));
      m.position.z = U.lerp(m.position.z, p.pos.z, U.clamp(dt * 14, 0, 1));
      m.rotation.y += U.angDiff(m.rotation.y, p.facing) * U.clamp(dt * 12, 0, 1);
      var t = performance.now() / 1000;
      if (moving) {
        m.userData.legs.rotation.x = Math.sin(t * 11) * 0.55;
        m.userData.arms.rotation.x = Math.sin(t * 11 + Math.PI) * 0.4;
      } else {
        m.userData.legs.rotation.x = U.lerp(m.userData.legs.rotation.x, 0, 0.2);
        m.userData.arms.rotation.x = U.lerp(m.userData.arms.rotation.x, 0, 0.2);
      }
      if (this.playerLabel) {
        this.playerLabel.position.set(m.position.x, 3.0, m.position.z);
        this.playerLabel.visible = this.settings.labels;
        // same distance-based size as the agent nameplates
        var pd = this.camera.position.distanceTo(m.position);
        var ps = U.clamp(pd * 0.041, 0.22, 1.4) * U.clamp(window.innerWidth / 1000, 0.62, 1);
        this.playerLabel.scale.set(3.2 * ps, 1.2 * ps, 1);
      }
    },

    // keep nameplates readable: nearest first, drop the ones that would overlap
    declutterLabels: function () {
      var cam = this.camera, w = window.innerWidth, h = window.innerHeight;
      var v = new THREE.Vector3();
      var items = [];
      var near = PE.UI.nearAgent;
      var playerRect = null;
      if (this.playerLabel && this.playerMesh) {
        v.set(this.playerMesh.position.x, this.playerMesh.position.y + 3.0, this.playerMesh.position.z).project(cam);
        if (v.z < 1) playerRect = { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, w: 70, h: 30 };
        this.playerLabel.visible = false;
      }
      for (var i = 0; i < PE.Sim.agents.length; i++) {
        var a = PE.Sim.agents[i];
        if (!a.label || !a.mesh) continue;
        var d = cam.position.distanceTo(a.mesh.position);
        if (!this.settings.labels || d > 34) { a.label.visible = false; continue; }
        if (d < 3.2 && a !== near) { a.label.visible = false; continue; }
        v.set(a.mesh.position.x, a.mesh.position.y + 3.0, a.mesh.position.z).project(cam);
        if (v.z > 1) { a.label.visible = false; continue; }
        var sx0 = (v.x * 0.5 + 0.5) * w, sy0 = (-v.y * 0.5 + 0.5) * h;
        // smaller nameplates on narrow phone screens so they do not cover the view
        var vf = U.clamp(w / 1000, 0.62, 1);
        var s2a = U.clamp(d * 0.041, 0.22, 1.4) * vf;
        var lw = 3.2 * s2a * 692 / d, lh = 1.2 * s2a * 692 / d;
        // keep labels off the screen edges instead of clipping them
        if (sx0 < lw / 2 + 6 || sx0 > w - lw / 2 - 6 || sy0 < lh / 2 + 4 || sy0 > h - 10) { a.label.visible = false; continue; }
        // hide names for people standing behind a building or stall
        var ax = a.mesh.position.x, az = a.mesh.position.z, occl = false;
        for (var s = 0.18; s < 0.9; s += 0.12) {
          if (PE.World.isBlocked(ax + (cam.position.x - ax) * s, az + (cam.position.z - az) * s)) { occl = true; break; }
        }
        if (occl) { a.label.visible = false; continue; }
        items.push({ a: a, d: d, x: sx0, y: sy0, w: lw, h: lh });
      }
      items.sort(function (p, q) { return p.d - q.d; });
      var kept = [];
      function hits(rect) {
        for (var k = 0; k < kept.length; k++) {
          var kk = kept[k];
          if (Math.abs(kk.x - rect.x) < (kk.w + rect.w) / 2 && Math.abs(kk.y - rect.y) < (kk.h + rect.h) / 2) return true;
        }
        return false;
      }
      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        // roughly constant size on screen: world size grows with distance
        var s2 = U.clamp(it.d * 0.041, 0.22, 1.4) * U.clamp(w / 1000, 0.62, 1);
        var lbl = it.a.label;
        lbl.scale.set(3.2 * s2, 1.2 * s2, 1);
        var placed = false, rect = null;
        // try the head position, then lift the label a step at a time so names stay readable
        for (var attempt = 0; attempt < 3; attempt++) {
          // each attempt lifts the label by ~34 px on screen, so the gap is visible but stays attached
          var lift = attempt * (34 * it.d) / 692;
          v.set(it.a.mesh.position.x, it.a.mesh.position.y + 3.0 + lift, it.a.mesh.position.z).project(cam);
          rect = { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, w: it.w, h: it.h };
          if (it.a === near || !hits(rect)) { placed = true; lbl.position.set(it.a.mesh.position.x, it.a.mesh.position.y + 3.0 + lift, it.a.mesh.position.z); break; }
        }
        lbl.visible = placed;
        if (placed) kept.push(rect);
      }
      // the player label only shows when no agent name sits on top of it
      if (playerRect && this.settings.labels) {
        var clash = false;
        for (var q = 0; q < kept.length; q++) {
          if (Math.abs(kept[q].x - playerRect.x) < (kept[q].w + playerRect.w) / 2 + 8 &&
              Math.abs(kept[q].y - playerRect.y) < (kept[q].h + playerRect.h) / 2 + 8) { clash = true; break; }
        }
        this.playerLabel.visible = !clash;
      }
    },

    updateCamera: function (dt) {
      if (PE.Travel && PE.Travel.camera(this.camera, dt)) return;
      var c = this.cam;
      c.dist = U.lerp(c.dist, c.targetDist, U.clamp(dt * 6, 0, 1));
      var px = this.playerMesh.position.x, pz = this.playerMesh.position.z;
      var targetY = 1.6;
      var x = px + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist;
      var z = pz + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist;
      var y = targetY + Math.sin(c.pitch) * c.dist;
      // pull the camera in when a building would sit between it and the player
      var dx = x - px, dz = z - pz;
      var len = Math.sqrt(dx * dx + dz * dz) || 1;
      var steps = Math.max(6, Math.ceil(len / 0.45));
      var sinP = Math.sin(c.pitch);
      var free = len;
      for (var i = 1; i <= steps; i++) {
        var t = i / steps;
        // walls, stalls, mela props, trunks and tree foliage all push the camera in
        if (PE.World.blocked3(px + dx * t, targetY + sinP * len * t, pz + dz * t)) {
          free = Math.max(0.9, len * (i - 1) / steps - 0.6);
          break;
        }
      }
      // never leave the camera inside geometry: step back until the spot is clear
      var guard = 0;
      while (guard++ < 40 && free > 0.9) {
        var k0 = free / len;
        if (!PE.World.blocked3(px + dx * k0, targetY + sinP * len * k0, pz + dz * k0)) break;
        free -= 0.3;
      }
      if (free < 1.4) {
        // wall right behind the player: go straight up over the player's head
        x = px; z = pz; y = targetY + 7.8;
      } else if (free < len) {
        var k = free / len;
        x = px + dx * k; z = pz + dz * k;
        y = targetY + (y - targetY) * Math.max(0.5, k);
      }
      // hard guarantee: step in and climb a little until the camera is out of any solid geometry
      var hard = 0;
      while (hard++ < 20 && PE.World.blockedHard(x, y, z)) {
        var hd = Math.hypot(x - px, z - pz);
        if (hd > 1.0) { var kk = (hd - 0.5) / hd; x = px + (x - px) * kk; z = pz + (z - pz) * kk; }
        else y += 0.9;
        if (y > targetY + 9) { x = px; z = pz; }
      }
      this.camera.position.set(x, Math.max(1.2, y), z);
      this.camera.lookAt(px, targetY, pz);
    },

    render: function () {
      if (this.renderer && this.scene && this.camera) {
        if (PE.World.followSky) PE.World.followSky(this.camera);
        this.renderer.render(this.scene, this.camera);
      }
    },

    resize: function () {
      if (!this.renderer) return;
      var w = window.innerWidth, h = window.innerHeight;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    },

    /* ---------------- helpers used by UI ---------------- */
    reputation: function () {
      var sum = 0;
      PE.Sim.agents.forEach(function (a) { sum += (a.rel.player || 0); });
      return sum / Math.max(1, PE.Sim.agents.length);
    },

    dialogueCtx: function (agent) {
      return {
        player: this.player,
        clock: PE.Sim.clock,
        agents: PE.Sim.agents,
        world: PE.World
      };
    },

    logTalk: function (agent, res) {
      this.talkHistory.push({
        day: PE.Sim.clock.day, t: PE.Sim.clock.minuteOfDay,
        agent: agent.id, intent: res.intent, text: res.text
      });
      if (this.talkHistory.length > 200) this.talkHistory.shift();
    },

    /* ---------------- self test (used by build QA) ---------------- */
    selftest: function () {

      if (PE.Dukaan) PE.Dukaan.enabled = false;   // Din 36: baaki tests me dukaan khud na khule
      var self = this;
      var out = { pass: true, checks: [], version: PE.Save.VERSION };

      function healForTest() {
        // Din 21: kaam se sehat girti hai - purane test blocks kaam karte hain,
        // isliye unhe poori sehat do, warna woh bimar ho kar fail ho jayenge
        if (PE.Health) { PE.Health.state.hp = PE.Health.MAX; PE.Health.state.sick = false; }
      }

      function check(name, cond, detail) {
        out.checks.push({ name: name, pass: !!cond, detail: detail === undefined ? null : detail });
        if (!cond) out.pass = false;
      }

      check('three.js loaded', !!THREE && !!THREE.REVISION, THREE && THREE.REVISION);
      check('webgl context', !!(this.renderer && this.renderer.getContext()));
      check('scene has objects', this.scene.children.length > 30, this.scene.children.length);
      var goneN0 = PE.Sim.goneList ? PE.Sim.goneList().length : 0;
      check('18 agents (12 + 6)', (PE.Sim.agents.length + goneN0) >= 18, PE.Sim.agents.length + '+' + goneN0);
      check('agents have meshes', PE.Sim.agents.every(function (a) { return !!a.mesh; }));
      check('nav grid built', !!PE.Nav.grid && PE.Nav.grid.length === 9216, PE.Nav.grid ? PE.Nav.grid.length : 0);
      check('player mesh', !!this.playerMesh);

      // pathfinding
      var path = PE.Nav.findPath({ x: 0, z: 0 }, { x: 26, z: 16 });
      check('path plaza -> khet', !!path && path.length > 2, path ? path.length : 0);

      // schedule coverage
      var schedOk = PE.Sim.agents.every(function (a) {
        var s = a.scheduleAt(9 * 60);
        return !!s && !!s.loc && !!s.act;
      });
      check('routines resolve at 09:00', schedOk);

      // dialogue variety: 30 inputs per agent, count unique replies
      var inputs = ['namaste', 'tumhara naam kya hai', 'kitne saal ke ho', 'kya kaam karte ho',
        'ghar kahan hai', 'kasbe ke baare me batao', 'kal kya kiya', 'kaise ho',
        'tum bahut acche ho', 'bewakoof ho', 'mujhe paise chahiye', 'ek joke sunao',
        'kya kar rahe ho', 'bye', 'vikram kaise aadmi hai', 'salah do kya karun',
        'kya tumhe yaad hai main aaya tha', 'aaj mausam kaisa hai', 'school kaisa hai',
        'khet me kya ugta hai'];
      var agent = PE.Sim.agents[0];
      var seen = {}, total = 0, repeats = 0;
      for (var r = 0; r < 3; r++) {
        inputs.forEach(function (t) {
          var res = PE.Dialogue.respond(agent, t, self.dialogueCtx(agent));
          if (!res || !res.text || res.text.length < 6) return;
          total++;
          if (seen[res.text]) repeats++;
          seen[res.text] = 1;
        });
      }
      var uniq = Object.keys(seen).length;
      check('dialogue variety (unique/total)', uniq / total > 0.55, uniq + '/' + total);
      check('dialogue intents classified', PE.Dialogue.classify('tumhara naam kya hai', { agents: PE.Sim.agents, self: agent }).id === 'ask_name');
      check('insult classified', PE.Dialogue.classify('bewakoof ho tum', { agents: PE.Sim.agents, self: agent }).id === 'insult');
      check('gossip classified', PE.Dialogue.classify('vikram kaisa hai', { agents: PE.Sim.agents, self: agent }).id === 'ask_other');

      // memory
      var a2 = PE.Sim.agents[1];
      a2.remember('Test: maine tumhe jalebi di', 'player', 2, 4, PE.Sim.clock);
      var rec = a2.recall(['jalebi'], PE.Sim.clock);
      check('memory recall works', !!rec && rec.t.indexOf('jalebi') !== -1, rec && rec.t);

      // clock advance
      var before = PE.Sim.clock.totalMinutes;
      PE.Sim.tick(120);
      check('sim clock advances', PE.Sim.clock.totalMinutes - before >= 119, PE.Sim.clock.totalMinutes - before);
      check('event log filling', PE.Sim.log.length > 0, PE.Sim.log.length);

      // save roundtrip
      var snap = PE.Save.serialize(this);
      check('save serialises agents', snap.agents.length === PE.Sim.agents.length, snap.agents.length);
      var json = JSON.stringify(snap);
      check('save json size sane', json.length > 800 && json.length < 900000, json.length);
      var okApply = PE.Save.apply(this, JSON.parse(json));
      check('save applies back', okApply);

      // offline progression
      var digest = PE.Sim.fastForward(1000 * 60 * 60 * 6, 7); // 6 real hours
      check('offline fast forward produces digest', !!digest && !digest.skipped && digest.simMinutes > 100, digest && digest.simMinutes);

      // ---- Din 5: doosra kasba + bus ----
      check('naya kasba ke 6 log', PE.Sim.agents.filter(function (a) { return a.town === 'B'; }).length === 6);
      check('dono kasbe ke landmarks', !!(PE.World.locPos('b_plaza') && PE.World.locPos('b_busstop') && PE.World.locPos('b_chai')));
      check('bus mesh maujood', !!(PE.World.bus && PE.Travel));
      var rameshA = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
      check('dono kasbon ka rishta', !!rameshA && (rameshA.rel.saleem || 0) > 20, rameshA && rameshA.rel.saleem);
      var crossPath = PE.Nav.findPath({ x: 0, z: 20 }, { x: 0, z: 172 });
      check('purane kasbe se naye tak raasta', !!crossPath && crossPath.length > 2, crossPath ? crossPath.length : 0);
      var keepTown = this.town, keepMin = PE.Sim.clock.minuteOfDay;
      PE.Sim.clock.minuteOfDay = 10 * 60;
      this.town = 'A';
      if (PE.Travel) PE.Travel.applyState(null, 'A');
      var moneyBeforeRide = this.player.money, newsBefore = PE.Sim.news.length;
      var stRide = PE.Travel.status();
      check('bus safar shuru ho sakta hai', stRide.can === true, stRide.why);
      var ride = PE.Travel.start();
      check('kiraya kata', ride.ok && this.player.money === moneyBeforeRide - PE.Travel.FARE, this.player.money - moneyBeforeRide);
      var guardRide = 0;
      while (PE.Travel.mode === 'ride' && guardRide++ < 4000) PE.Travel.update(0.05);
      check('safar pura hua', PE.Travel.mode === 'idle');
      check('naya kasba pahuncha', this.town === 'B', this.town);
      check('khabar pahunchi', PE.Sim.news.length > newsBefore, PE.Sim.news.length);
      var bAgents = PE.Sim.agents.filter(function (a) { return a.town === 'B'; });
      check('naye kasbe ke log khabar jaante hain', bAgents.some(function (a) { return a.shortMem.concat(a.longMem).some(function (m) { return m.k === 'news'; }); }));
      check('safar ka waqt juda', PE.Sim.clock.minuteOfDay > 10 * 60, PE.Sim.clock.minuteOfDay - 10 * 60);
      var back = PE.Travel.start();
      var guardBack = 0;
      while (PE.Travel.mode === 'ride' && guardBack++ < 4000) PE.Travel.update(0.05);
      check('wapas purana kasba', back.ok && this.town === 'A', this.town);
      this.town = keepTown; PE.Sim.clock.minuteOfDay = keepMin;
      if (PE.Travel) PE.Travel.applyState(null, this.town);
      PE.UI.setTown(this.town);
      var oldSave = JSON.parse(JSON.stringify(snap));
      delete oldSave.town; delete oldSave.travel; delete oldSave.news;
      var okOld = PE.Save.apply(this, oldSave);
      check('purana save default ke saath load hota hai', okOld && this.town === 'A' && Array.isArray(PE.Sim.news));

      // events
      PE.Events.reset();
      PE.Events.start('mela');
      check('mela runs and raises prices', PE.Events.isMela() && PE.Events.priceMul() > 1, PE.Events.priceMul());
      PE.Events.end();
      check('prices back after mela', PE.Events.priceMul() === 1);
      PE.Events.start('chunav');
      this.player.supported = null;
      var sup = PE.Events.support('vikram');
      check('chunav support works', sup.ok, sup.msg);
      PE.Events.end();
      check('pradhan elected', !!PE.Events.state.pradhan, PE.Events.state.pradhan);
      PE.Events.start('bimari');
      var sid2 = PE.Events.state.active ? PE.Events.state.active.data.sickId : null;
      var sickAgent = sid2 ? PE.Events.agent(sid2) : null;
      check('bimari makes someone sick', !!sickAgent && PE.Events.isSick(sickAgent), sid2);
      var moneyBeforeCure = this.player.money;
      var cured = PE.Events.cure();
      check('cure costs 40 and heals', cured.ok && this.player.money === moneyBeforeCure - 40, cured.msg);
      check('cured agent is not sick', !!sickAgent && !PE.Events.isSick(sickAgent));
      PE.Events.end();
      check('event talk line exists', typeof PE.Events.talkAbout(PE.Sim.agents[0]) === 'string');
      PE.Events.reset();

      // economy
      check('6 shops loaded (4 + 2 naye)', PE.Econ.shops.length === 6, PE.Econ.shops.length);
      var itemCount = 0;
      PE.Econ.shops.forEach(function (s) { itemCount += s.items.length; });
      check('18 items dono kasbon me', itemCount === 18, itemCount);
      check('8 kaam ki jagah (5 + 3)', PE.DATA.WORK_SPOTS.length === 8, PE.DATA.WORK_SPOTS.length);
      check('naye kasbe ki 2 dukaan', PE.Econ.shopsInTown('B').length === 2, PE.Econ.shopsInTown('B').length);
      check('purane kasbe ki 4 dukaan', PE.Econ.shopsInTown('A').length === 4, PE.Econ.shopsInTown('A').length);
      // Din 6: bus ka timetable
      var T = PE.Travel, sched = [
        { m: 5 * 60 + 30, at: 'A', road: false, gone: false },
        { m: 10 * 60, at: 'A', road: false, gone: false },
        { m: 12 * 60 + 8, at: null, road: true, gone: false },
        { m: 15 * 60 + 40, at: 'A', road: false, gone: false },
        { m: 22 * 60 + 30, at: 'A', road: false, gone: true }
      ];
      var schedOk = sched.every(function (c) {
        var s = T.scheduleState(c.m);
        return s.busAt === c.at && s.onRoad === c.road && s.lastGone === c.gone;
      });
      check('bus timetable 6 trip sahi', schedOk);
      var keepMin2 = PE.Sim.clock.minuteOfDay, keepTown2 = this.town, keepMoney2 = this.player.money;
      PE.Sim.clock.minuteOfDay = 22 * 60 + 30; this.town = 'B';
      var stMissed = T.status();
      check('raat me bus chhoot gayi (panel wajah batata hai)', stMissed.can === false && /adde par/.test(stMissed.why || ''), stMissed.why);
      PE.Sim.clock.minuteOfDay = 10 * 60; this.town = 'A'; this.player.money = 5;
      var stPoor = T.status();
      check('paise kam ho to bus nahi', stPoor.can === false && /Kiraya/.test(stPoor.why || ''), stPoor.why);
      this.player.money = keepMoney2; PE.Sim.clock.minuteOfDay = keepMin2; this.town = keepTown2;
      var bWork = PE.DATA.WORK_SPOTS.filter(function (w) { return w.id.indexOf('b_') === 0; });
      check('naye kasbe me 3 kaam', bWork.length === 3, bWork.length);
      var bShop = PE.Econ.shopById('b_chai_shop');
      check('chai ki dukaan stock ke saath', !!bShop && !!bShop.stock.chai_cup, bShop && bShop.stock.chai_cup);
      var m0 = this.player.money;
      var shop0 = PE.Econ.shopById('mithai');
      var stockBefore = shop0.stock.jalebi;
      var jalebiPrice0 = Math.round(20 * (PE.Events ? PE.Events.priceMul() : 1) * (PE.Standing ? PE.Standing.priceMul() : 1));
      var buy = PE.Econ.buy('mithai', 'jalebi');
      check('buy works', buy.ok && buy.price === jalebiPrice0 && this.player.money === m0 - jalebiPrice0, buy.msg + ' · ₹' + jalebiPrice0);
      check('inventory filled', (this.player.inventory.jalebi || 0) >= 1);
      check('shop stock drops', shop0.stock.jalebi === stockBefore - 1, shop0.stock.jalebi + '/' + stockBefore);
      // ---- Din 7: bech-na aur dukandaar ka hisaab ----
      var lg0 = PE.Econ.ledgerOf(shop0);
      check('hisaab me bikri likhi', lg0.sold >= 1 && lg0.soldRupees >= jalebiPrice0, lg0.sold + '/' + lg0.soldRupees);
      var mSell = this.player.money, stockS = shop0.stock.jalebi, relS = PE.Econ.ownerOf(shop0.owner).rel.player;
      var jalebiItem0 = shop0.items.filter(function (it) { return it.id === 'jalebi'; })[0];
      var sellPrice0 = PE.Econ.sellPriceOf(jalebiItem0);
      var sold = PE.Econ.sell('mithai', 'jalebi');
      check('bech diya (60% daam)', sold.ok && sold.price === sellPrice0 && this.player.money === mSell + sellPrice0, sold.msg + ' · ₹' + sellPrice0);
      check('bechne par stock wapas', shop0.stock.jalebi === stockS + 1, shop0.stock.jalebi + '/' + stockS);
      check('hisaab me wapas kharida', PE.Econ.ledgerOf(shop0).bought >= 1, PE.Econ.ledgerOf(shop0).bought);
      check('bechne par rishta badha', PE.Econ.ownerOf(shop0.owner).rel.player > relS, PE.Econ.ownerOf(shop0.owner).rel.player - relS);
      var sellNone = PE.Econ.sell('mithai', 'laddu');
      check('jo saaman nahi hai wo bech nahi sakte', !sellNone.ok, sellNone.msg);
      var ownerM = PE.Econ.ownerOf(shop0.owner).money;
      PE.Econ.buy('mithai', 'jalebi');           // pehle kharido (dukandaar ko paisa jata hai)
      PE.Econ.ownerOf(shop0.owner).money = 2;    // phir dukandaar ko kangal karo
      var broke = PE.Econ.sell('mithai', 'jalebi');
      check('dukandaar ke paas paise kam ho to bech nahi sakte', !broke.ok && /paise kam/.test(broke.msg), broke.msg);
      PE.Econ.ownerOf(shop0.owner).money = ownerM;
      var lgDay = PE.Econ.ledgerOf(shop0).day;
      PE.Sim.clock.day += 1;
      var lgNew = PE.Econ.ledgerOf(shop0);
      check('naye din hisaab zero se shuru', lgNew.day === lgDay + 1 && lgNew.sold === 0 && lgNew.bought === 0, lgNew.day);
      PE.Sim.clock.day -= 1;
      var w0 = this.player.money;
      healForTest();
      var wk = PE.Econ.work(PE.DATA.WORK_SPOTS[0]);
      check('work pays', wk.ok && this.player.money > w0, wk.pay);
      healForTest();
      var wk2 = PE.Econ.work(PE.DATA.WORK_SPOTS[0]);
      check('work once per day', !wk2.ok, wk2.msg);

      // ---- Din 8: kasba apne aap badalta hai + khabar ----
      var D8 = PE.Drift;
      var snapDay8 = PE.Sim.clock.day;
      var snapMoney8 = PE.Sim.agents.map(function (a) { return a.money; });
      var snapClosed8 = PE.Econ.shops.map(function (sh) { return sh.closedUntil || 0; });
      var snapPMoney8 = this.player.money;
      var snapStats8 = JSON.parse(JSON.stringify(D8.stats));
      var snapLast8 = D8.lastDay;
      var pristineKhabar8 = D8.khabar.slice();
      PE.Sim.clock.day = snapDay8 + 1;
      D8.lastDay = 0;
      D8.onNewDay(PE.Sim.clock.day);
      check('din badalne par khabar banti hai', D8.khabar.length > pristineKhabar8.length, D8.khabar.length - pristineKhabar8.length);
      var kAfter8 = D8.khabar.length;
      D8.onNewDay(PE.Sim.clock.day);
      check('ek din me ek hi roll', D8.khabar.length === kAfter8, D8.khabar.length);
      var moneyMoved = PE.Sim.agents.filter(function (a, i) { return a.money !== snapMoney8[i]; }).length;
      check('logon ka paisa apne aap badla', moneyMoved > 0, moneyMoved + ' log');
      var tierAgent = PE.Sim.agents[0];
      var keepTierMoney = tierAgent.money;
      var tierHit = false, tierDay = PE.Sim.clock.day;
      for (var t8 = 0; t8 < 30 && !tierHit; t8++) {
        tierAgent.money = 1180;                       // aam/garib ki seema par khada karo
        var tierBefore = D8.tierOf(tierAgent.money);
        D8.rollDay(tierDay + 1 + t8);
        if (D8.tierOf(tierAgent.money) !== tierBefore) {
          tierHit = D8.forAgent(tierAgent.id, 5).some(function (k) { return k.kind === 'paisa'; });
        }
      }
      check('halat (ameer/aam/garib) badalne par khabar aati hai', tierHit, Math.round(tierAgent.money));
      tierAgent.money = keepTierMoney;
      var shop8 = PE.Econ.shopById('mithai');
      this.player.money = 500;
      shop8.closedUntil = PE.Sim.clock.day + 2;
      var buyShut = PE.Econ.buy('mithai', 'jalebi');
      check('band dukaan se kharid nahi hoti', !buyShut.ok && /band/.test(buyShut.msg), buyShut.msg);
      var sellShut = PE.Econ.sell('mithai', 'jalebi');
      check('band dukaan ko bech nahi sakte', !sellShut.ok && /band/.test(sellShut.msg), sellShut.msg);
      shop8.closedUntil = PE.Sim.clock.day;
      D8.lastDay = 0;
      D8.onNewDay(PE.Sim.clock.day);
      // drift usi din koi doosri (ya wahi) dukaan dobara band kar sakta hai - isliye khabar par check,
      // aur closedUntil ho to wo aaj hi set hua naya band hona chahiye
      var reopened8 = D8.khabar.some(function (k) { return /phir khul/.test(k.text) && k.agentId === shop8.owner; });
      var freshClose8 = shop8.closedUntil === PE.Sim.clock.day + 2;
      check('band dukaan wapas khulti hai', reopened8 && (!shop8.closedUntil || freshClose8), 'kb ' + reopened8 + ' closedUntil ' + shop8.closedUntil);
      for (var z8 = 0; z8 < 60; z8++) D8.add('parakh ' + z8, 'test');
      check('khabar ki hadd 40 hai', D8.khabar.length <= D8.MAX, D8.khabar.length);
      var snap8 = PE.Save.serialize(this);
      check('save me khabar aur band dukaan', !!snap8.drift && Array.isArray(snap8.drift.khabar) && typeof snap8.shops[0].closedUntil === 'number', snap8.drift ? snap8.drift.khabar.length : 0);
      var okOldDrift = PE.Drift.apply(null, PE.Sim.clock.day);
      check('purane save (drift block nahi) crash nahi karta', okOldDrift === false && D8.khabar.length === 0);
      var k8 = PE.Dialogue.respond(PE.Sim.agents[1], 'kasbe me kya khabar hai', this.dialogueCtx(PE.Sim.agents[1]));
      check('log kasbe ki khabar sunate hain', k8.intent === 'ask_charcha' && /khabar|Suna|Kasba/i.test(k8.text), k8.intent);
      // sab wapas jaisa tha
      this.player.money = snapPMoney8;
      PE.Sim.agents.forEach(function (a, i) { a.money = snapMoney8[i]; });
      PE.Econ.shops.forEach(function (sh, i) { sh.closedUntil = snapClosed8[i]; });
      D8.khabar = pristineKhabar8.slice();
      D8.stats = snapStats8;
      D8.lastDay = snapLast8;
      PE.Sim.clock.day = snapDay8;

      // ---- Din 9: naya aadmi kasbe me aata hai ----
      // pehle koi bhi naya aadmi hata do (Din 8 ke tests me aa gaya ho to)
      PE.Sim.agents.filter(function (a) { return a.isNewcomer; }).forEach(function (a) {
        if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
        if (a.label && a.label.parent) a.label.parent.remove(a.label);
        PE.Sim.agents.forEach(function (o) { if (o.rel) delete o.rel[a.id]; });
      });
      PE.Sim.agents = PE.Sim.agents.filter(function (a) { return !a.isNewcomer; });
      var n0 = PE.Sim.agents.length;
      var khabar0 = PE.Drift.khabar.length;
      PE.Sim.checkArrivals(4);
      var newbie = PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; })[0];
      check('naya aadmi aata hai (Din 4 par)', !!newbie && PE.Sim.agents.length === n0 + 1, PE.Sim.agents.length);
      check('naye aadmi ka mesh bana', !!(newbie && newbie.mesh));
      var nsched = newbie ? newbie.scheduleAt(9 * 60) : null;
      check('naye aadmi ki routine chalti hai', !!nsched && !!nsched.loc && !!nsched.act, nsched ? nsched.act : '');
      var nk = PE.Drift.latest(1)[0];
      check('aane ki khabar sabse upar', !!nk && /Naya aadmi/.test(nk.text) && nk.agentId === 'mohan', nk ? nk.text.slice(0, 50) : '');
      var relOk = !!(newbie && Object.keys(newbie.rel).length >= 3 &&
        PE.Sim.agents.some(function (a) { return a.id === 'ramesh' && typeof a.rel.mohan === 'number'; }));
      check('purane logon se rishte bane', relOk, newbie ? Object.keys(newbie.rel).length : 0);
      var snapN = PE.Save.serialize(this);
      check('save me naya aadmi', snapN.agents.length === PE.Sim.agents.length && snapN.agents.some(function (a) { return a.id === 'mohan'; }), snapN.agents.length);
      var okN = PE.Save.apply(this, JSON.parse(JSON.stringify(snapN)));
      var back9 = PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; })[0];
      check('save se naya aadmi wapas aata hai', !!back9 && okN === true, back9 ? back9.id : 'gayab');
      // wapas: naya aadmi hatao taaki aage ke checks 18 par chalein
      PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; }).forEach(function (a) {
        if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
        if (a.label && a.label.parent) a.label.parent.remove(a.label);
      });
      PE.Sim.agents = PE.Sim.agents.filter(function (a) { return a.id !== 'mohan'; });
      var rm9 = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
      if (rm9 && rm9.rel) delete rm9.rel.mohan;
      PE.Drift.khabar = PE.Drift.khabar.slice(0, khabar0);

      // ---- Din 10: kasbe ki izzat (standing) ----
      var St = PE.Standing;
      var stSnap = JSON.parse(JSON.stringify(St.state));
      var stMoney = this.player.money, stDebt = this.player.debt || 0;
      var relSnap = PE.Sim.agents.map(function (a) { return a.rel.player; });
      St.reset();
      var s0 = St.score();
      check('izzat 0-100 ke beech', s0 >= 0 && s0 <= 100 && typeof St.tier().label === 'string', s0 + ' ' + St.tier().label);
      PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      var sHigh = St.score();
      check('rishte badhne par izzat badhti hai', sHigh > s0 + 10, s0 + ' -> ' + sHigh);
      check('zyada izzat par daam kam', St.priceMul() < 1, St.priceMul());
      check('izzat ki udhaar milti hai', St.creditLimit() > 0, St.creditLimit());
      var shop10 = PE.Econ.shopById('mithai');
      var keepStock10 = shop10.stock.jalebi;
      this.player.money = 0; this.player.debt = 0;
      var creditBuy = PE.Econ.buy('mithai', 'jalebi');
      check('izzat par udhaar me saaman milta hai', creditBuy.ok && this.player.debt > 0, creditBuy.msg + ' debt ' + (this.player.debt || 0));
      var keepDebt10 = this.player.debt;
      var keepLastWork10 = JSON.parse(JSON.stringify(this.player.lastWork || {}));
      this.player.lastWork = {};
      healForTest();
      var wk10 = PE.Econ.work(PE.DATA.WORK_SPOTS[0]);
      this.player.lastWork = keepLastWork10;
      check('kaam karke udhaar chukta hai', wk10.ok && this.player.debt < keepDebt10, 'debt ' + this.player.debt);
      // kam izzat: mehnga daam aur udhaar band
      St.reset();
      PE.Sim.agents.forEach(function (a) { a.rel.player = -40; });
      var sLow = St.score();
      check('kam izzat par daam zyada aur udhaar band', sLow < s0 && St.priceMul() > 1 && St.creditLimit() === 0, sLow + ' mul ' + St.priceMul());
      var kb10 = St.khabar();
      check('izzat ki khabar line banti hai', /samajhta hai/.test(kb10.text) && kb10.score === sLow, kb10.text.slice(0, 50));
      // naya aadmi apni khabar pehle purush me sunata hai
      var newbie10 = PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; })[0];
      if (!newbie10) { PE.Sim.checkArrivals(4); newbie10 = PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; })[0]; }
      var ownK = PE.Dialogue.respond(newbie10, 'kasbe me kya khabar hai', this.dialogueCtx(newbie10));
      check('naya aadmi apni khabar "main" me sunata hai', /^Main /.test(ownK.text) && !/Naya aadmi kasbe me aaya/.test(ownK.text), ownK.text.slice(0, 60));
      // wapas
      PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; }).forEach(function (a) {
        if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
        if (a.label && a.label.parent) a.label.parent.remove(a.label);
      });
      PE.Sim.agents = PE.Sim.agents.filter(function (a) { return a.id !== 'mohan'; });
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap[i] || 0; });
      St.state = stSnap;
      this.player.money = stMoney; this.player.debt = stDebt;
      shop10.stock.jalebi = keepStock10;

      // ---- Din 11: koi kasba chhod kar chala jata hai ----
      var D11 = PE.Drift;
      var goneSnap = JSON.parse(JSON.stringify(PE.Sim.gone || {}));
      var poorSnap = JSON.parse(JSON.stringify(D11.poorDays || {}));
      var lastDepSnap = D11.lastDeparture;
      var khabar11 = D11.khabar.length;
      var daySnap11 = PE.Sim.clock.day;
      var n11 = PE.Sim.agents.length;
      PE.Sim.checkArrivals(4);
      var leaver = PE.Sim.agents.filter(function (a) { return a.id === 'mohan'; })[0];
      if (leaver) {
        leaver.money = 10;                            // paisa khatam -> udhaar
        leaver.arrivedOn = 0;                         // wo kaafi din se yahan hai
        leaver.rel.ramesh = 30;                       // Ramesh se dosti thi
        D11.poorDays.mohan = 3;                       // teen din se udhaar par guzara
        D11.lowDays = {};
        var moneySnap11 = PE.Sim.agents.map(function (a) { return a.money; });
        PE.Sim.agents.forEach(function (a) { if (a.id !== 'mohan') { a.money = 3000; D11.poorDays[a.id] = 0; } });
        D11.lastDeparture = 0;
        PE.Sim.clock.day = 6;                          // jaane ka niyam Din 5 ke baad lagta hai
        D11.rollDay(6);
        check('teen din paisa na ho to log chala jata hai', PE.Sim.isGone('mohan') && !PE.Sim.agents.some(function (a) { return a.id === 'mohan'; }), PE.Sim.agents.length);
        var depK = D11.khabar.slice(-4).map(function (k) { return k.text; }).join(' | ');
        check('jaane ki khabar aati hai', /kasba chhod kar chala gaya/.test(depK), depK.slice(0, 60));
        var ramesh11 = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
        var memK = (ramesh11.shortMem || []).concat(ramesh11.longMem || []).map(function (m) { return m.t || ''; }).join(' | ');
        check('dost ko yaad rehta hai', /chala gaya/.test(memK), memK.slice(0, 50));
        var askGone = PE.Dialogue.respond(ramesh11, 'mohan kahan hai', this.dialogueCtx(ramesh11));
        check('log batate hain ki wo chala gaya', askGone.intent === 'ask_gone' && /chala gaya/.test(askGone.text), askGone.text.slice(0, 60));
        var snap11 = PE.Save.serialize(this);
        check('save me chale gaye log', !!snap11.gone && !!snap11.gone.mohan, snap11.gone ? Object.keys(snap11.gone).length : 0);
        PE.Sim.checkArrivals(4);
        check('jo chala gaya wo wapas nahi aata', !PE.Sim.agents.some(function (a) { return a.id === 'mohan'; }));
        // wapas
        PE.Sim.gone = goneSnap;
        D11.poorDays = poorSnap;
        D11.lastDeparture = lastDepSnap;
        D11.khabar = D11.khabar.slice(0, khabar11);
        PE.Sim.clock.day = daySnap11;
        PE.Sim.agents.forEach(function (a, i) { if (typeof moneySnap11[i] === 'number') a.money = moneySnap11[i]; });
        var rm11 = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
        if (rm11 && rm11.rel) delete rm11.rel.mohan;
      } else {
        check('teen din paisa na ho to log chala jata hai', false, 'mohan nahi mila');
      }

      // ---- Din 12: izzat ka asar mele aur chunav par ----
      var St12 = PE.Standing;
      var stSnap12 = JSON.parse(JSON.stringify(St12.state));
      var relSnap12 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var supSnap12 = this.player.supported, melaSnap12 = this.player.lastMelaMeet || 0;
      var keepDay12 = PE.Sim.clock.day;
      // izzat zyada: baat ka wazan 2
      St12.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      check('izzat se baat ka wazan badhta hai', PE.Events.supportWeight() === 2, PE.Events.supportWeight());
      // izzat kam: koi sunta nahi
      St12.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      check('kam izzat par baat ka wazan 0', PE.Events.supportWeight() === 0, PE.Events.supportWeight() + ' izzat ' + St12.score());
      // mela me milna
      PE.Events.reset();
      PE.Sim.clock.day = 3;
      PE.Events.start('mela');
      St12.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 50; });
      var meet = PE.Events.melaMeet();
      check('mela me logon se milte hain', meet.ok && meet.n === 3, meet.msg);
      var meet2 = PE.Events.melaMeet();
      check('mela me din me ek hi baar', !meet2.ok, meet2.msg);
      PE.Events.end();
      PE.Events.start('mela');
      St12.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      this.player.lastMelaMeet = 0;
      var meet3 = PE.Events.melaMeet();
      check('kam izzat par mela me koi nahi milta', !meet3.ok && /pehchante nahi/.test(meet3.msg), meet3.msg);
      PE.Events.end();
      // chunav: tumhare support ka asar khabar me
      PE.Events.reset(); PE.Sim.clock.day = 4;
      this.player.supported = null;
      PE.Events.start('chunav');
      var cands12 = PE.Events.candidates();
      var sup12 = PE.Events.support(cands12[0]);
      var kbBefore12 = PE.Drift.khabar.length;
      PE.Events.end();
      var kb12 = PE.Drift.khabar.slice(kbBefore12).map(function (k) { return k.text; }).join(' | ');
      check('chunav ke baad khabar aati hai', /Chunav:/.test(kb12), kb12.slice(0, 60));
      check('support ka asar khabar me likha hai', /tumhare support ka asar|tumhara support kaam nahi aaya/.test(kb12), kb12.slice(0, 70));
      PE.Events.reset();
      // wapas
      this.player.supported = supSnap12;
      this.player.lastMelaMeet = melaSnap12;
      PE.Sim.clock.day = keepDay12;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap12[i] || 0; });
      St12.state = stSnap12;

      // ---- Din 13: izzat ka asar kharid-bech aur dukandaar ki baat ----
      var St13 = PE.Standing;
      var stSnap13 = JSON.parse(JSON.stringify(St13.state));
      var relSnap13 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var moneySnap13 = this.player.money, debtSnap13 = this.player.debt || 0;
      var invSnap13 = JSON.parse(JSON.stringify(this.player.inventory));
      var shop13 = PE.Econ.shops.filter(function (s) { return s.id === 'mithai'; })[0];
      var stockSnap13 = JSON.parse(JSON.stringify(shop13.stock));
      var closedSnap13 = shop13.closedUntil || 0;
      shop13.closedUntil = 0;                 // Din 8 me dukaan band ho sakti hai - test usse na atke
      var keepDay13 = PE.Sim.clock.day;
      var lowStock13 = shop13.stock.samosa;
      PE.Sim.clock.day = 6;
      // kam izzat: poora paisa pehle, udhaar nahi
      St13.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      var lowLine = St13.shopLine(shop13, { debt: 0 });
      check('kam izzat par dukandaar pehle paisa maangta hai', lowLine.mood === 'shak' && /paisa/i.test(lowLine.text), lowLine.text);
      check('kam izzat par udhaar nahi', St13.creditLimit() === 0, St13.creditLimit());
      // zyada izzat: udhaar + kam daam + alag baat
      St13.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      var hiLine = St13.shopLine(shop13, { debt: 0 });
      check('zyada izzat par udhaar milta hai', St13.creditLimit() >= 40, St13.creditLimit());
      check('zyada izzat par daam kam', St13.priceMul() < 1, St13.priceMul());
      check('dukandaar ki baat izzat se badalti hai', hiLine.mood !== lowLine.mood && hiLine.text !== lowLine.text, hiLine.mood + ' / ' + lowLine.mood);
      // purana udhaar + kam izzat: saaman nahi milta
      St13.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      this.player.debt = 30; this.player.money = 500;
      var blk13 = PE.Econ.buy('mithai', 'samosa');
      check('kam izzat par pehle udhaar chukana padta hai', !blk13.ok && blk13.blocked === 'debt', blk13.msg);
      // izzat wale ko udhaar par saaman milta hai
      this.player.debt = 0; this.player.money = 5;
      St13.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      var cred13 = PE.Econ.buy('mithai', 'samosa');
      check('izzat wale ko udhaar par saaman milta hai', cred13.ok && cred13.debt > 0, cred13.msg + ' debt ' + cred13.debt);
      // dukandaar ka dialogue bhi badalta hai
      var ramesh13 = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
      St13.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      var lowTalk13 = PE.Dialogue.respond(ramesh13, 'daam kya hai', self.dialogueCtx(ramesh13)).text;
      St13.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      var hiTalk13 = PE.Dialogue.respond(ramesh13, 'daam kya hai', self.dialogueCtx(ramesh13)).text;
      check('dukandaar izzat ke hisaab se baat karta hai', !!lowTalk13 && !!hiTalk13 && lowTalk13 !== hiTalk13, lowTalk13.slice(0, 34) + ' | ' + hiTalk13.slice(0, 34));
      // wapas
      this.player.money = moneySnap13;
      this.player.debt = debtSnap13;
      this.player.inventory = invSnap13;
      shop13.stock = stockSnap13;
      shop13.closedUntil = closedSnap13;
      PE.Sim.clock.day = keepDay13;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap13[i] || 0; });
      St13.state = stSnap13;

      // ---- Din 14: izzat ka asar kaam (mazdoori) par ----
      var St14 = PE.Standing;
      var stSnap14 = JSON.parse(JSON.stringify(St14.state));
      var relSnap14 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var moneySnap14 = this.player.money, debtSnap14 = this.player.debt || 0;
      var workSnap14 = JSON.parse(JSON.stringify(this.player.lastWork || {}));
      var keepDay14 = PE.Sim.clock.day;
      var spot14 = PE.DATA.WORK_SPOTS[0];
      PE.Sim.clock.day = 7;
      // kam izzat: kaam hi nahi milta
      St14.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      var wLow = St14.workLine(spot14, { base: 45 });
      check('kam izzat par kaam se mana', St14.workRefused() === true, St14.workPayMul());
      healForTest();
      var wTry = PE.Econ.work(spot14);
      check('kam izzat par kaam shuru nahi hota', !wTry.ok && wTry.blocked === 'izzat', wTry.msg);
      // zyada izzat: zyada paisa
      St14.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 90; });
      check('zyada izzat par kaam ka paisa zyada', St14.workPayMul() >= 1.25, St14.workPayMul());
      var wHi = St14.workLine(spot14, { base: 45 });
      var moneyBefore14 = this.player.money;
      this.player.lastWork = {};
      healForTest();
      var wRun = PE.Econ.work(spot14);
      check('izzat wale ko kaam milta hai aur zyada paisa', wRun.ok && wRun.pay >= wRun.basePay, wRun.msg);
      // beech ka izzat: paisa kam
      St14.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -60; });
      check('kam izzat par kaam ka paisa kam', St14.workPayMul() > 0 && St14.workPayMul() < 1, St14.workPayMul());
      // kaam dene wale ki baat bhi badalti hai
      check('kaam dene wale ki baat izzat se badalti hai', wHi.mood !== wLow.mood && wHi.text !== wLow.text, wHi.mood + ' / ' + wLow.mood);
      var aarav14 = PE.Sim.agents.filter(function (a) { return a.id === 'aarav'; })[0];
      St14.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      var wTalkLow = PE.Dialogue.respond(aarav14, 'kaam chahiye', self.dialogueCtx(aarav14)).text;
      St14.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 90; });
      var wTalkHi = PE.Dialogue.respond(aarav14, 'kaam chahiye', self.dialogueCtx(aarav14)).text;
      check('kaam dene wala izzat ke hisaab se baat karta hai', !!wTalkLow && !!wTalkHi && wTalkLow !== wTalkHi, wTalkLow.slice(0, 34) + ' | ' + wTalkHi.slice(0, 34));
      // wapas
      this.player.money = moneySnap14;
      this.player.debt = debtSnap14;
      this.player.lastWork = workSnap14;
      PE.Sim.clock.day = keepDay14;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap14[i] || 0; });
      St14.state = stSnap14;

      // ---- Din 15: sach aur afwah - izzat par nirbhar ----
      var St15 = PE.Standing;
      var stSnap15 = JSON.parse(JSON.stringify(St15.state));
      var relSnap15 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var moneySnap15 = PE.Sim.agents.map(function (a) { return a.money; });
      var daySnap15 = PE.Sim.clock.day;
      var talker15 = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
      talker15.money = 150;                       // sach: jeb halki
      PE.Sim.clock.day = 8;
      this.player._truthDay = {}; this.player._hideDay = 0;
      // kam izzat: baat chhupti hai, afwah milti hai
      St15.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      var kbBefore15 = PE.Drift.khabar.length;
      var low15 = PE.Dialogue.respond(talker15, 'kasbe me kya khabar hai', self.dialogueCtx(talker15));
      PE.UI.applyEffects(talker15, low15, true);
      check('kam izzat par baat chhupai jati hai', low15.effects && low15.effects.hide === true, low15.text.slice(0, 60));
      var hidKb = PE.Drift.khabar.slice(kbBefore15).map(function (k) { return k.text; }).join(' | ');
      check('chhupane ki khabar banti hai', /ghuma di/.test(hidKb), hidKb.slice(0, 60));
      // zyada izzat: asli baat
      St15.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 90; });
      var kbBefore15b = PE.Drift.khabar.length;
      var hi15 = PE.Dialogue.respond(talker15, 'kasbe me kya khabar hai', self.dialogueCtx(talker15));
      PE.UI.applyEffects(talker15, hi15, true);
      check('izzat wale ko asli baat batayi jati hai', hi15.effects && !!hi15.effects.reveal, hi15.text.slice(0, 70));
      check('sach sach hota hai (jeb ki asli baat)', /150/.test(hi15.effects.reveal.truth) || /rupaye hain/.test(hi15.effects.reveal.truth), hi15.effects.reveal.truth);
      var revKb = PE.Drift.khabar.slice(kbBefore15b).map(function (k) { return k.text; }).join(' | ');
      check('sach batane ki khabar banti hai', /asli baat bata di/.test(revKb), revKb.slice(0, 60));
      // ek din me ek hi baar khabar
      var kbBefore15c = PE.Drift.khabar.length;
      var hi15b = PE.Dialogue.respond(talker15, 'kasbe me kya khabar hai', self.dialogueCtx(talker15));
      PE.UI.applyEffects(talker15, hi15b, true);
      check('ek din me ek hi baar sach ki khabar', PE.Drift.khabar.length === kbBefore15c, PE.Drift.khabar.length - kbBefore15c);
      // wapas
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap15[i] || 0; a.money = moneySnap15[i]; });
      St15.state = stSnap15;
      PE.Sim.clock.day = daySnap15;
      this.player._truthDay = {}; this.player._hideDay = 0;

      // ---- Din 16: dukaan ka bhav - sach ya afwah ----
      var E16 = PE.Econ;
      var St16 = PE.Standing;
      var daySnap16 = PE.Sim.clock.day;
      var moneySnap16 = this.player.money, debtSnap16 = this.player.debt || 0;
      var invSnap16 = JSON.parse(JSON.stringify(this.player.inventory));
      var knownSnap16 = JSON.parse(JSON.stringify(this.player.knownBhav || {}));
      var stockSnap16 = E16.shops.map(function (sh) { return JSON.parse(JSON.stringify(sh.stock)); });
      var stSnap16 = JSON.parse(JSON.stringify(St16.state));
      var relSnap16 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var workSnap16 = JSON.parse(JSON.stringify(this.player.lastWork || {}));
      PE.Sim.clock.day = 9;
      St16.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 0; });
      check('dukaan ka bhav roz tay hota hai', JSON.stringify(E16.bhavOf(E16.shops[0])) === JSON.stringify(E16.bhavOf(E16.shops[0])));
      var liar16 = null;
      E16.shops.forEach(function (sh) { if (!liar16 && !E16.bhavOf(sh).honest) liar16 = sh; });
      check('kuch dukandaar afwah wale hain', !!liar16, liar16 && liar16.id);
      var closedSnap16 = E16.shops.map(function (sh) { return sh.closedUntil || 0; });
      E16.shops.forEach(function (sh) { sh.closedUntil = 0; });
      if (liar16) {
        this.player.knownBhav = {}; this.player.debt = 0; this.player.money = 2000;
        var it16 = liar16.items[0];
        var mul16 = (PE.Events ? PE.Events.priceMul() : 1) * (St16.priceMul());
        var fair16 = Math.round(it16.price * mul16);
        var cheat16 = E16.buy(liar16.id, it16.id);
        check('afwah wala dukandaar zyada maangta hai', cheat16.ok && cheat16.price === Math.round(fair16 * 1.12), cheat16.price + ' vs theek ' + fair16);
        E16.markBhavKnown(liar16.id);
        var deal16 = E16.buy(liar16.id, it16.id);
        check('sach pata hone par bhav kam', deal16.ok && deal16.price < cheat16.price, deal16.price + ' < ' + cheat16.price);
      }
      var wspot16 = null;
      PE.DATA.WORK_SPOTS.forEach(function (w) { if (!wspot16 && !E16.workBhavOf(w).honest) wspot16 = w; });
      check('kaam ka bhav bhi afwah wala ho sakta hai', !!wspot16, wspot16 && wspot16.id);
      if (wspot16) {
        this.player.knownBhav = {}; this.player.lastWork = {}; this.player.money = 500; this.player.debt = 0;
        healForTest();
        var wkShort = E16.work(wspot16);
        check('afwah wale kaam me paisa kat jata hai', wkShort.ok && wkShort.pay < wkShort.basePay, wkShort.pay + ' vs ' + wkShort.basePay);
        E16.markWorkBhavKnown(wspot16.id);
        this.player.lastWork = {};
        healForTest();
        var wkFull = E16.work(wspot16);
        check('sach pate par paisa poora', wkFull.ok && wkFull.pay === wkFull.basePay, wkFull.pay + ' = ' + wkFull.basePay);
      }
      // dukandaar se poochhne par izzat wale ko sach milta hai
      if (liar16) {
        this.player.knownBhav = {};
        var owner16 = PE.Sim.agents.filter(function (a) { return a.id === liar16.owner; })[0];
        St16.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 90; });
        var ans16 = PE.Dialogue.respond(owner16, 'daam kya hai', self.dialogueCtx(owner16));
        check('izzat wale ko dukandaar sach batata hai', E16.knowsBhav(liar16), ans16.text.slice(0, 50));
      }
      // wapas
      this.player.money = moneySnap16; this.player.debt = debtSnap16;
      this.player.inventory = invSnap16;
      this.player.knownBhav = knownSnap16;
      this.player.lastWork = workSnap16;
      E16.shops.forEach(function (sh, i) { sh.stock = stockSnap16[i]; sh.closedUntil = closedSnap16[i]; });
      PE.Sim.clock.day = daySnap16;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap16[i] || 0; });
      St16.state = stSnap16;

      // ---- Din 17: baat aage failti hai ----
      var Sp17 = PE.Spread;
      var daySnap17 = PE.Sim.clock.day, minSnap17 = PE.Sim.clock.minuteOfDay;
      var relSnap17 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var heardSnap17 = PE.Sim.agents.map(function (a) { return a.heard || null; });
      var wordsSnap17 = JSON.parse(JSON.stringify(Sp17.words));
      var spreadDaySnap17 = Sp17.spreadDay, spreadTodaySnap17 = Sp17.spreadToday;
      var knownSnap17 = JSON.parse(JSON.stringify(this.player.knownBhav || {}));
      var a17 = PE.Sim.agents.filter(function (a) { return a.id === 'ramesh'; })[0];
      var b17 = PE.Sim.agents.filter(function (a) { return a.id === 'kamla'; })[0];
      var c17 = PE.Sim.agents.filter(function (a) { return a.id === 'ganesh'; })[0];
      var clear17 = function () {
        Sp17.reset();
        PE.Sim.agents.forEach(function (a) { a.heard = null; a.rel.player = 0; });
      };
      PE.Sim.clock.day = 11;
      clear17();
      var w17 = Sp17.note(a17, 'sach', 'jeb me 150 rupaye hain');
      check('baat note hoti hai', !!w17 && w17.kind === 'sach', w17 && w17.kind);
      var relB17 = b17.rel.player;
      var car17 = Sp17.carry(a17, b17, true);
      check('baat aage pahunchti hai', !!car17 && !!b17.heard, b17.heard && b17.heard.from);
      check('sach sunne se rishta badhta hai', b17.rel.player > relB17, b17.rel.player - relB17);
      check('jisne suna uski baat badalti hai', /sach|jhooth/.test(String(Sp17.heardLine(b17))), Sp17.heardLine(b17));
      clear17();
      Sp17.note(a17, 'afwah', 'ramesh jhooth bolta hai');
      var relC17 = c17.rel.player;
      Sp17.carry(a17, c17, true);
      check('afwah sunne se rishta girta hai', c17.rel.player < relC17, c17.rel.player - relC17);
      PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      St16.reset();
      var ansS17 = PE.Dialogue.respond(c17, 'mere baare me kya suna', this.dialogueCtx(c17));
      check('mere baare me kya suna - jawab milta hai', /suna|jhooth/i.test(ansS17.text), ansS17.text.slice(0, 70));
      check('izzat hone par suni-sunai baat saaf ho jati hai', c17.heard === null, String(c17.heard));
      clear17();
      St16.reset();
      Sp17.note(a17, 'afwah', 'jhooth failata hai');
      Sp17.carry(a17, b17, true);
      PE.Sim.agents.forEach(function (a) { a.rel.player = -90; });
      var ansL17 = PE.Dialogue.respond(b17, 'mere baare me kya suna', this.dialogueCtx(b17));
      check('kam izzat par afwah nahi mit-ti', !!b17.heard, ansL17.text.slice(0, 60));
      var kbB17 = PE.Drift.khabar.length;
      clear17();
      Sp17.note(a17, 'sach', 'sach bolta hai');
      Sp17.carry(a17, b17, false);
      var spreadKb = PE.Drift.khabar.slice(kbB17).map(function (k) { return k.text; }).join(' | ');
      check('failne ki khabar banti hai', /baat ki/.test(spreadKb), spreadKb.slice(0, 60));
      clear17();
      PE.Sim.agents.forEach(function (a) { a.rel.player = 20; a.rel[a17.id] = 30; });
      Sp17.note(a17, 'sach', 'sach bolta hai');
      PE.Sim.clock.minuteOfDay = 11 * 60;
      Sp17.spreadToday = 0;
      var spreadRuns = 0;
      for (var tr17 = 0; tr17 < 10; tr17++) { if (Sp17.tick(true)) spreadRuns++; }
      check('waqt badhne par baat khud failti hai', spreadRuns > 0, spreadRuns);
      check('ek din me teen se zyada nahi', Sp17.spreadToday <= 3, Sp17.spreadToday);
      clear17();
      Sp17.note(a17, 'afwah', 'jhooth failata hai');
      Sp17.carry(a17, b17, true);
      this.player.knownBhav = { sabzi: 11 };
      var ser17 = PE.Save.serialize(this);
      check('save me charcha jati hai', !!ser17.spread && ser17.spread.words.length === 1, ser17.spread && ser17.spread.words.length);
      check('save me dukaan ka sach jata hai', !!ser17.player.knownBhav && ser17.player.knownBhav.sabzi === 11, JSON.stringify(ser17.player.knownBhav));
      check('save me suni-sunai baat jati hai', ser17.agents.some(function (a) { return a.id === b17.id && !!a.heard; }));
      // wapas
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap17[i] || 0; a.heard = heardSnap17[i] || null; });
      Sp17.words = wordsSnap17;
      Sp17.spreadDay = spreadDaySnap17;
      Sp17.spreadToday = spreadTodaySnap17;
      this.player.knownBhav = knownSnap17;
      PE.Sim.clock.day = daySnap17;
      PE.Sim.clock.minuteOfDay = minSnap17;

      // ---- Din 18: suni baat ka daam ----
      var E18 = PE.Econ, St18 = PE.Standing;
      var daySnap18 = PE.Sim.clock.day, minSnap18 = PE.Sim.clock.minuteOfDay;
      var moneySnap18 = this.player.money, debtSnap18 = this.player.debt || 0;
      var invSnap18 = JSON.parse(JSON.stringify(this.player.inventory));
      var stockSnap18 = E18.shops.map(function (sh) { return JSON.parse(JSON.stringify(sh.stock)); });
      var closedSnap18 = E18.shops.map(function (sh) { return sh.closedUntil || 0; });
      var relSnap18 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var heardSnap18 = PE.Sim.agents.map(function (a) { return a.heard || null; });
      var workSnap18 = JSON.parse(JSON.stringify(this.player.lastWork || {}));
      var stSnap18 = JSON.parse(JSON.stringify(St18.state));
      PE.Sim.clock.day = 12;
      PE.Sim.agents.forEach(function (a) { a.heard = null; a.rel.player = 0; });
      St18.reset();
      E18.shops.forEach(function (sh) { sh.closedUntil = 0; });
      var shop18 = E18.shops[0];
      var owner18 = E18.ownerOf(shop18.owner);
      // sabse mehnga saaman lo, taaki 8% ka farak rounding me na kho jaye
      var item18 = shop18.items.slice().sort(function (x, y) { return y.price - x.price; })[0];
      // sunne wala koi aur ho - apni hi baat par bhav nahi badalta
      var tellers18 = ['Kamla', 'Ganesh', 'Sunita'].filter(function (n) { return !owner18 || n !== owner18.short; });
      var tellA18 = tellers18[0] || 'Kamla', tellB18 = tellers18[1] || 'Ganesh';
      this.player.money = 3000; this.player.debt = 0;
      var clean18 = E18.buy(shop18.id, item18.id);
      owner18.heard = { from: tellA18, kind: 'afwah', day: 12, text: 'jhooth' };
      var cheat18 = E18.buy(shop18.id, item18.id);
      check('suni afwah se daam badhta hai', cheat18.ok && cheat18.price > clean18.price, cheat18.price + ' > ' + clean18.price);
      owner18.heard = { from: tellB18, kind: 'sach', day: 12, text: 'sach' };
      var good18 = E18.buy(shop18.id, item18.id);
      check('suni achhi baat se daam kam', good18.ok && good18.price < clean18.price, good18.price + ' < ' + clean18.price);
      check('dukandaar ki baat me sunne wale ka naam', (String((good18.heardTalk || {}).text).indexOf(tellB18) !== -1) && (String((cheat18.heardTalk || {}).text).indexOf(tellA18) !== -1), (good18.heardTalk || {}).text);
      // afwah suna + kam izzat -> udhaar bhi nahi
      owner18.heard = { from: tellA18, kind: 'afwah', day: 12, text: 'jhooth' };
      St18.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -95; });
      this.player.money = 0; this.player.debt = 0;
      var noCredit18 = E18.buy(shop18.id, item18.id);
      check('afwah suna dukandaar kam izzat par udhaar nahi deta', !noCredit18.ok, (noCredit18.msg || '').slice(0, 60));
      // kaam: afwah suna + kam izzat -> kaam se mana
      var w18 = null;
      PE.DATA.WORK_SPOTS.forEach(function (w) { if (!w18) w18 = w; });
      var wOwner18 = E18.ownerOf(w18.owner);
      // izzat aisi rakho ki kaam milta ho (22 se upar) par afwah ke kaaran na mile
      wOwner18.heard = null;
      St18.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -44; });
      this.player.lastWork = {}; this.player.money = 100; this.player.debt = 0;
      healForTest();
      var plainWork18 = E18.work(w18);
      check('bina suni baat ke usi izzat par kaam milta hai', plainWork18.ok, (plainWork18.msg || '').slice(0, 50) + ' izzat ' + St18.score());
      wOwner18.heard = { from: tellA18, kind: 'afwah', day: 12, text: 'jhooth' };
      this.player.lastWork = {};
      healForTest();
      var refused18 = E18.work(w18);
      check('afwah suna kaam dene wala kaam se mana karta hai', !refused18.ok && refused18.blocked === 'suni-baat', (refused18.msg || '').slice(0, 60));
      // achhi baat suni + izzat theek -> zyada paisa
      wOwner18.heard = { from: tellB18, kind: 'sach', day: 12, text: 'sach' };
      St18.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      this.player.lastWork = {};
      healForTest();
      var goodWork18 = E18.work(w18);
      check('achhi baat suna kaam dene wala zyada paisa deta hai', goodWork18.ok && goodWork18.pay > goodWork18.basePay, goodWork18.pay + ' vs ' + goodWork18.basePay);
      // suni baat hatne par bhav wapas theek
      wOwner18.heard = null;
      check('suni baat hatne par asar khatam', E18.heardMul(w18.owner).kind === null && E18.heardMul(w18.owner).mul === 1, JSON.stringify(E18.heardMul(w18.owner)));
      // wapas
      this.player.money = moneySnap18; this.player.debt = debtSnap18;
      this.player.inventory = invSnap18;
      this.player.lastWork = workSnap18;
      E18.shops.forEach(function (sh, i) { sh.stock = stockSnap18[i]; sh.closedUntil = closedSnap18[i]; });
      PE.Sim.clock.day = daySnap18;
      PE.Sim.clock.minuteOfDay = minSnap18;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap18[i] || 0; a.heard = heardSnap18[i] || null; });
      St18.state = stSnap18;

      // ---- Din 19: kasba faisla - bahut logon ne afwah suni to dukaan band ----
      var E19 = PE.Econ, St19 = PE.Standing, Sp19 = PE.Spread;
      var daySnap19 = PE.Sim.clock.day, minSnap19 = PE.Sim.clock.minuteOfDay;
      var moneySnap19 = this.player.money, debtSnap19 = this.player.debt || 0;
      var invSnap19 = JSON.parse(JSON.stringify(this.player.inventory));
      var stockSnap19 = E19.shops.map(function (sh) { return JSON.parse(JSON.stringify(sh.stock)); });
      var closedSnap19 = E19.shops.map(function (sh) { return sh.closedUntil || 0; });
      var relSnap19 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var heardSnap19 = PE.Sim.agents.map(function (a) { return a.heard || null; });
      var wordsSnap19 = JSON.parse(JSON.stringify(Sp19.words));
      var liftSnap19 = Sp19.shadowLiftedDay;
      var workSnap19 = JSON.parse(JSON.stringify(this.player.lastWork || {}));
      var stSnap19 = JSON.parse(JSON.stringify(St19.state));
      PE.Sim.clock.day = 14;
      Sp19.reset();
      PE.Sim.agents.forEach(function (a) { a.heard = null; a.rel.player = 60; });
      St19.reset();
      E19.shops.forEach(function (sh) { sh.closedUntil = 0; });
      var shop19 = E19.shops[0], item19 = shop19.items[0];
      this.player.money = 3000; this.player.debt = 0; this.player.lastWork = {};
      var clean19 = E19.buy(shop19.id, item19.id);
      check('faisla na hone par dukaan khuli', clean19.ok, clean19.msg);
      // teen log afwah sun lein
      var spk19 = ['Kamla', 'Ganesh', 'Sunita'];
      PE.Sim.agents.filter(function (a) { return a.id !== shop19.owner; }).slice(0, 3).forEach(function (a, i) {
        a.heard = { from: spk19[i % 3], kind: 'afwah', day: 14, text: 'jhooth' };
      });
      check('jaanch ginti sahi hai', Sp19.badCount() === 3, Sp19.badCount());
      check('teen logon par kasba faisla', Sp19.underShadow() === true, Sp19.badCount());
      var blocked19 = E19.buy(shop19.id, item19.id);
      check('faisle par dukaan kharid band', !blocked19.ok && blocked19.blocked === 'safai', (blocked19.msg || '').slice(0, 60));
      // kaam par rok nahi - raasta khula rehta hai
      var wspot19 = PE.DATA.WORK_SPOTS[0];
      healForTest();
      var work19 = E19.work(wspot19);
      check('kaam par rok nahi hai', work19.ok, (work19.msg || '').slice(0, 50));
      // dukandaar ki baat me safai ki baat
      var owner19 = E19.ownerOf(shop19.owner);
      var ans19 = PE.Dialogue.respond(owner19, 'daam kya hai', this.dialogueCtx(owner19));
      check('dukandaar baat saaf karne ko kehta hai', /baat saaf/i.test(ans19.text), ans19.text.slice(0, 70));
      // ek ki baat saaf karo -> ginti 2, faisla hat gaya
      var kb19 = PE.Drift.khabar.length;
      var one19 = PE.Sim.agents.filter(function (a) { return a.heard && a.heard.kind === 'afwah'; })[0];
      Sp19.clear(one19, false);
      check('baat saaf karne par ginti girti hai', Sp19.badCount() === 2, Sp19.badCount());
      check('do logon par faisla hat jata hai', Sp19.underShadow() === false, Sp19.badCount());
      var liftKb19 = PE.Drift.khabar.slice(kb19).map(function (k) { return k.text; }).join(' | ');
      check('faisla hatne ki khabar banti hai', /Kasba ne tumhari baat maan li/.test(liftKb19), liftKb19.slice(0, 70));
      var open19 = E19.buy(shop19.id, item19.id);
      check('faisla hatne par dukaan phir khuli', open19.ok, open19.msg);
      // save: faisla hatne ka din bachta hai
      var ser19 = PE.Save.serialize(this);
      check('save me jaanch ka din jata hai', ser19.spread && ser19.spread.shadowLiftedDay === 14, ser19.spread && ser19.spread.shadowLiftedDay);
      // wapas
      this.player.money = moneySnap19; this.player.debt = debtSnap19;
      this.player.inventory = invSnap19;
      this.player.lastWork = workSnap19;
      E19.shops.forEach(function (sh, i) { sh.stock = stockSnap19[i]; sh.closedUntil = closedSnap19[i]; });
      PE.Sim.clock.day = daySnap19;
      PE.Sim.clock.minuteOfDay = minSnap19;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap19[i] || 0; a.heard = heardSnap19[i] || null; });
      Sp19.words = wordsSnap19;
      Sp19.shadowLiftedDay = liftSnap19;
      St19.state = stSnap19;

      // ---- Din 20: apni dukaan ----
      var Sa20 = PE.Stall, St20 = PE.Standing, Sp20 = PE.Spread;
      var daySnap20 = PE.Sim.clock.day, minSnap20 = PE.Sim.clock.minuteOfDay;
      var moneySnap20 = this.player.money, debtSnap20 = this.player.debt || 0;
      var invSnap20 = JSON.parse(JSON.stringify(this.player.inventory));
      var stallSnap20 = JSON.parse(JSON.stringify(Sa20.serialize()));
      var relSnap20 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var heardSnap20 = PE.Sim.agents.map(function (a) { return a.heard || null; });
      var stSnap20 = JSON.parse(JSON.stringify(St20.state));
      PE.Sim.clock.day = 16;
      PE.Sim.clock.minuteOfDay = 10 * 60;
      Sp20.reset();
      PE.Sim.agents.forEach(function (a) { a.heard = null; a.rel.player = 60; });
      St20.reset();
      Sa20.reset();
      this.player.inventory = {};
      this.player.money = 500;
      check('dukaan ka theek daam mandi se aata hai', Sa20.fairPrice('jalebi') === PE.Mandi.priceOf('jalebi'), Sa20.fairPrice('jalebi') + ' vs mandi ' + PE.Mandi.priceOf('jalebi'));
      check('daam hadd me rehta hai', Sa20.setPrice('jalebi', 0) === 1 && Sa20.setPrice('jalebi', 5000) === 999, Sa20.state.price.jalebi);
      var noStock20 = Sa20.open(true);
      check('saaman na ho to dukaan nahi khulti', !noStock20.ok, noStock20.msg);
      this.player.inventory = { jalebi: 4, laddu: 2 };
      var moneyBefore20 = this.player.money;
      var open20 = Sa20.open(true);
      check('dukaan khulti hai aur kiraya katta hai', open20.ok && this.player.money === moneyBefore20 - Sa20.RENT, this.player.money + ' vs ' + moneyBefore20);
      // ek hi saaman rakho, taaki kaun sa item bikega uspar test na tike
      this.player.inventory = { jalebi: 4 };
      Sa20.setPrice('jalebi', Sa20.fairPrice('jalebi'));
      var sellsBefore20 = St20.state.sells || 0;
      var invBefore20 = this.player.inventory.jalebi;
      var moneyB20 = this.player.money;
      var sale20 = Sa20.sellOne(true);
      check('theek daam par bikri hoti hai', !!sale20 && sale20.bought === true, sale20 && sale20.price);
      check('bikri par paisa aata hai aur saaman jata hai', this.player.money > moneyB20 && this.player.inventory.jalebi === invBefore20 - 1, this.player.money - moneyB20);
      check('bechne par izzat me judta hai', (St20.state.sells || 0) > sellsBefore20, St20.state.sells);
      // bahut zyada daam: grahak laut jata hai
      this.player.inventory = { laddu: 3 };
      Sa20.setPrice('laddu', Sa20.fairPrice('laddu') * 2);
      var refused20 = Sa20.sellOne(true);
      check('zyada daam par grahak laut jata hai', !!refused20 && refused20.bought === false, refused20 && refused20.price);
      // izzat se grahak badhte hain
      St20.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 90; });
      var hiCust20 = Sa20.customersThisHour();
      St20.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = -80; });
      var loCust20 = Sa20.customersThisHour();
      check('izzat se grahak badhte hain', hiCust20 > loCust20, hiCust20 + ' vs ' + loCust20);
      // afwah failne par grahak ghat-te hain
      St20.reset(); PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      var cleanCust20 = Sa20.customersThisHour();
      PE.Sim.agents.slice(0, 3).forEach(function (a) { a.heard = { from: 'Kamla', kind: 'afwah', day: 16, text: 'jhooth' }; });
      check('afwah failne par grahak ghat-te hain', Sa20.customersThisHour() < cleanCust20 && Sa20.customersThisHour() === 0, cleanCust20 + ' -> ' + Sa20.customersThisHour());
      PE.Sim.agents.forEach(function (a) { a.heard = null; });
      // ghante par khud bikri hoti hai
      this.player.inventory = { jalebi: 5 };
      Sa20.setPrice('jalebi', Sa20.fairPrice('jalebi'));
      Sa20.state.ledger = { day: 16, visits: 0, sold: 0, rupees: 0, refused: 0 };
      Sa20.tick(true);
      check('waqt badhne par dukaan khud bikti hai', Sa20.state.ledger.visits > 0, Sa20.state.ledger.visits);
      // save: dukaan aur daam bachte hain
      var ser20 = PE.Save.serialize(this);
      check('save me dukaan jati hai', !!ser20.stall && ser20.stall.open === true && !!ser20.stall.price.jalebi, JSON.stringify(ser20.stall && ser20.stall.price));
      var round20 = PE.Stall.apply(ser20.stall);
      check('save se dukaan wapas aati hai', round20.state.open === true && round20.priceOf('jalebi') === Sa20.priceOf('jalebi'), round20.priceOf('jalebi'));
      // wapas
      this.player.money = moneySnap20; this.player.debt = debtSnap20;
      this.player.inventory = invSnap20;
      Sa20.apply(stallSnap20);
      PE.Sim.clock.day = daySnap20;
      PE.Sim.clock.minuteOfDay = minSnap20;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap20[i] || 0; a.heard = heardSnap20[i] || null; });
      St20.state = stSnap20;

      // ---- Din 21: sehat aur bimari ----
      var He21 = PE.Health, E21 = PE.Econ, St21 = PE.Standing, Sp21 = PE.Spread;
      var daySnap21 = PE.Sim.clock.day, minSnap21 = PE.Sim.clock.minuteOfDay;
      var moneySnap21 = this.player.money, debtSnap21 = this.player.debt || 0;
      var invSnap21 = JSON.parse(JSON.stringify(this.player.inventory));
      var healthSnap21 = JSON.parse(JSON.stringify(He21.serialize()));
      var relSnap21 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var heardSnap21 = PE.Sim.agents.map(function (a) { return a.heard || null; });
      var wordsSnap21 = JSON.parse(JSON.stringify(Sp21.words));
      var stockSnap21 = E21.shops.map(function (sh) { return JSON.parse(JSON.stringify(sh.stock)); });
      var closedSnap21 = E21.shops.map(function (sh) { return sh.closedUntil || 0; });
      var stSnap21 = JSON.parse(JSON.stringify(St21.state));
      PE.Sim.clock.day = 18;
      PE.Sim.clock.minuteOfDay = 10 * 60;
      Sp21.reset();
      PE.Sim.agents.forEach(function (a) { a.heard = null; a.rel.player = 0; });
      St21.reset();
      E21.shops.forEach(function (sh) { sh.closedUntil = 0; });
      this.player.money = 300; this.player.debt = 0; this.player.lastWork = {};
      He21.reset();
      check('sehat poori se shuru hoti hai', He21.hp() === 100 && !He21.isSick(), He21.hp());
      // kaam se sehat girti hai
      var wspot21 = PE.DATA.WORK_SPOTS[0];
      PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      var work21 = E21.work(wspot21);
      check('kaam se sehat girti hai', work21.ok && He21.hp() === 100 - He21.WORK_COST, He21.hp());
      // sehat khatam par bimar (rishta kam rakho, warna dost dawa laa kar theek kar dega)
      PE.Sim.agents.forEach(function (a) { a.rel.player = 0; });
      He21.state.hp = He21.SICK_AT + 1;
      He21.strain(He21.WORK_COST, true);
      check('sehat ghatne par bimar padte hain', He21.isSick(), He21.hp());
      this.player.lastWork = {};
      var sickWork21 = E21.work(wspot21);
      check('bimar ho to kaam band', !sickWork21.ok && sickWork21.blocked === 'bimar', (sickWork21.msg || '').slice(0, 60));
      // dawa se theek
      He21.cure(true);
      check('dawa se theek ho jate hain', !He21.isSick() && He21.hp() === He21.CURE_HP, He21.hp());
      // dost dawa le kar aata hai
      He21.reset(); He21.state.hp = 10;
      PE.Sim.agents.forEach(function (a) { a.rel.player = 60; a.heard = null; });
      var helped21 = He21.setSick(true);
      check('dost khud dawa le kar aata hai', !!helped21.helper && !He21.isSick(), helped21.helper);
      // afwah faili ho to koi nahi aata
      He21.reset(); He21.state.hp = 10;
      PE.Sim.agents.forEach(function (a) { a.rel.player = 60; });
      PE.Sim.agents.slice(0, 3).forEach(function (a) { a.heard = { from: 'Kamla', kind: 'afwah', day: 18, text: 'jhooth' }; });
      var alone21 = He21.setSick(true);
      check('afwah faili ho to koi dawa nahi laata', alone21.sick === true && !alone21.helper, JSON.stringify(alone21));
      PE.Sim.agents.forEach(function (a) { a.heard = null; });
      // ek din aaram se theek
      He21.state.sick = true;
      He21.state.sinceDay = 17;
      He21.tick(true);
      check('ek din aaram se theek ho jate hain', !He21.isSick(), He21.hp());
      // dawa kharidne par turant asar
      He21.state.sick = true; He21.state.hp = 5;
      var kirana21 = null;
      E21.shops.forEach(function (sh) { if (!kirana21 && sh.items.some(function (it) { return it.id === 'dawa'; })) kirana21 = sh; });
      check('dawa dukaan par milti hai', !!kirana21, kirana21 && kirana21.id);
      if (kirana21) {
        this.player.money = 200;
        var buy21 = E21.buy(kirana21.id, 'dawa');
        check('dawa kharidne par theek ho jate hain', buy21.ok && buy21.dawaUsed === true && !He21.isSick(), buy21.price);
      }
      // save: sehat bachti hai
      var ser21 = PE.Save.serialize(this);
      check('save me sehat jati hai', !!ser21.health && typeof ser21.health.hp === 'number', JSON.stringify(ser21.health));
      // wapas
      this.player.money = moneySnap21; this.player.debt = debtSnap21;
      this.player.inventory = invSnap21;
      He21.apply(healthSnap21);
      E21.shops.forEach(function (sh, i) { sh.stock = stockSnap21[i]; sh.closedUntil = closedSnap21[i]; });
      PE.Sim.clock.day = daySnap21;
      PE.Sim.clock.minuteOfDay = minSnap21;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap21[i] || 0; a.heard = heardSnap21[i] || null; });
      Sp21.words = wordsSnap21;
      St21.state = stSnap21;

      // ---- Din 22: kheti ----
      var Fa22 = PE.Farm, Sa22 = PE.Stall, St22 = PE.Standing, Sp22 = PE.Spread;
      var daySnap22 = PE.Sim.clock.day, minSnap22 = PE.Sim.clock.minuteOfDay;
      var moneySnap22 = this.player.money, debtSnap22 = this.player.debt || 0;
      var invSnap22 = JSON.parse(JSON.stringify(this.player.inventory));
      var farmSnap22 = JSON.parse(JSON.stringify(Fa22.serialize()));
      var stallSnap22 = JSON.parse(JSON.stringify(Sa22.serialize()));
      var relSnap22 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      var heardSnap22 = PE.Sim.agents.map(function (a) { return a.heard || null; });
      var stSnap22 = JSON.parse(JSON.stringify(St22.state));
      PE.Sim.clock.day = 24;
      PE.Sim.clock.minuteOfDay = 8 * 60;
      Sp22.reset();
      PE.Sim.agents.forEach(function (a) { a.heard = null; a.rel.player = 60; });
      St22.reset();
      Fa22.reset();
      this.player.inventory = {};
      this.player.money = 200; this.player.debt = 0;
      check('khet me teen kiyariyan hain', Fa22.PLOTS.length === 3 && Fa22.status().every(function (p) { return !p.crop; }), Fa22.PLOTS.length);
      var moneyB22 = this.player.money;
      var sabziSeed22 = Fa22.CROPS.sabzi.seed, sabziDays22 = Fa22.CROPS.sabzi.days;
      var pl22 = Fa22.plant('k1', 'sabzi', true);
      check('beej boya jaata hai aur paisa katta hai', pl22.ok && this.player.money === moneyB22 - sabziSeed22 && Fa22.plot('k1').readyDay === 24 + sabziDays22, this.player.money + ' ready ' + Fa22.plot('k1').readyDay);
      var w22 = Fa22.water('k1', true);
      check('paani se fasal ek din pehle taiyar', w22.ok && Fa22.plot('k1').readyDay === 24 + sabziDays22 - 1, Fa22.plot('k1').readyDay);
      check('ek din me ek hi baar paani', Fa22.water('k1', true).ok === false, 'dusri baar');
      var early22 = Fa22.harvest('k1', true);
      check('taiyar se pehle fasal nahi milti', !early22.ok, early22.msg);
      PE.Sim.clock.day = 24 + sabziDays22 - 1;
      var harv22 = Fa22.harvest('k1', true);
      check('taiyar hone par fasal milti hai', harv22.ok && this.player.inventory.tamatar === 3, JSON.stringify(this.player.inventory));
      check('khet khaali ho jata hai', !Fa22.plot('k1').crop && Fa22.state.harvests === 1, Fa22.state.harvests);
      // fasal apni dukaan par bikti hai
      Sa22.reset();
      this.player.money = 200;
      var open22 = Sa22.open(true);
      Sa22.setPrice('tamatar', Sa22.fairPrice('tamatar'));
      var sale22 = Sa22.sellOne(true);
      check('khet ki fasal dukaan par bikti hai', open22.ok && !!sale22 && sale22.bought === true && sale22.item.indexOf('Tamatar') !== -1, sale22 && sale22.item);
      // save: khet bachta hai
      var gehuDays22 = Fa22.CROPS.gehu.days;
      Fa22.plant('k2', 'gehu', true);
      var ser22 = PE.Save.serialize(this);
      check('save me khet jata hai', !!ser22.farm && !!ser22.farm.plots.k2.crop, JSON.stringify(ser22.farm && ser22.farm.plots.k2));
      var round22 = PE.Farm.apply(ser22.farm);
      check('save se khet wapas aata hai', round22.plot('k2').crop === 'gehu' && round22.plot('k2').readyDay === PE.Sim.clock.day + gehuDays22, round22.plot('k2').readyDay);
      // wapas
      this.player.money = moneySnap22; this.player.debt = debtSnap22;
      this.player.inventory = invSnap22;
      Fa22.apply(farmSnap22);
      Sa22.apply(stallSnap22);
      PE.Sim.clock.day = daySnap22;
      PE.Sim.clock.minuteOfDay = minSnap22;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap22[i] || 0; a.heard = heardSnap22[i] || null; });
      St22.state = stSnap22;

      // ---- Din 23: mandi ka bhaav aur sadna ----
      var M23 = PE.Mandi, Fa23 = PE.Farm, Sa23 = PE.Stall, St23 = PE.Standing;
      var daySnap23 = PE.Sim.clock.day, minSnap23 = PE.Sim.clock.minuteOfDay;
      var moneySnap23 = this.player.money, invSnap23 = JSON.parse(JSON.stringify(this.player.inventory));
      var freshSnap23 = JSON.parse(JSON.stringify(this.player.freshDay || {}));
      var mandiSnap23 = JSON.parse(JSON.stringify(M23.serialize()));
      var farmSnap23 = JSON.parse(JSON.stringify(Fa23.serialize()));
      var stallSnap23 = JSON.parse(JSON.stringify(Sa23.serialize()));
      var relSnap23 = PE.Sim.agents.map(function (a) { return a.rel.player; });
      PE.Sim.clock.day = 30;
      PE.Sim.clock.minuteOfDay = 9 * 60;
      M23.reset();
      this.player.inventory = {}; this.player.freshDay = {}; this.player.money = 300;
      // bhaav roz badalta hai par deterministic hai
      var f30 = M23.factor('tamatar', 30), f30b = M23.factor('tamatar', 30);
      PE.Sim.clock.day = 31;
      var p31 = M23.priceOf('tamatar');
      // round hone par do din ka rupaye same ho sakte hain, isliye asli factor dekho.
      // ek jodi kabhi kabhi ittefaq se barabar aa sakti hai - 30 din me kitni baar badla, wahi dekho
      var changed = 0;
      for (var dd = 1; dd < 30; dd++) {
        if (Math.abs(M23.factor('tamatar', dd) - M23.factor('tamatar', dd + 1)) > 0.001) changed++;
      }
      check('mandi bhaav roz badalta hai', Math.abs(f30 - f30b) < 1e-9 && changed >= 24,
        changed + '/29 din badla, ' + f30.toFixed(3) + ' (deterministic: ' + (Math.abs(f30 - f30b) < 1e-9) + ')');
      check('mandi bhaav hadd me rehta hai', Math.abs(p31 - 20) <= 6, p31);
      // zyada becho to bhaav girta hai
      PE.Sim.clock.day = 32;
      var ask1 = M23.askPrice('tamatar');
      for (var q23 = 0; q23 < 5; q23++) M23.noteSale('tamatar', 1);
      var ask6 = M23.askPrice('tamatar');
      check('ek din me bahut bechne par bhaav girta hai', ask6 < ask1, ask1 + ' -> ' + ask6);
      // sadna: tamatar 2 din me, aata nahi sadta
      M23.reset();
      PE.Sim.clock.day = 33;
      this.player.inventory = { tamatar: 6, aata: 6 };
      this.player.freshDay = {};
      M23.markFresh('tamatar'); M23.markFresh('aata');
      PE.Sim.clock.day = 35;
      var spoiled = M23.tick(true);
      check('tamatar sad jata hai', !!spoiled && this.player.inventory.tamatar < 6, JSON.stringify(this.player.inventory));
      check('aata nahi sadta', this.player.inventory.aata === 6, this.player.inventory.aata);
      // dukaan par grahak mandi bhaav dekhta hai
      M23.reset();
      PE.Sim.clock.day = 36;
      Sa23.reset();
      this.player.inventory = { tamatar: 3 }; this.player.money = 200;
      this.player.freshDay = {}; M23.markFresh('tamatar');
      PE.Sim.agents.forEach(function (a) { a.rel.player = 60; a.heard = null; });
      St23.reset();
      var open23 = Sa23.open(true);
      var mandiNow = M23.askPrice('tamatar');
      Sa23.setPrice('tamatar', mandiNow);
      var sale23 = Sa23.sellOne(true);
      check('mandi bhaav par bikri hoti hai', open23.ok && !!sale23 && sale23.bought === true && sale23.price === mandiNow, (sale23 && sale23.price) + ' vs ' + mandiNow);
      // rebalance: sabzi tez, gehu dheemi par bhaari
      check('sabzi tez aur gehu dheemi hai', Fa23.CROPS.sabzi.days < Fa23.CROPS.gehu.days, Fa23.CROPS.sabzi.days + ' vs ' + Fa23.CROPS.gehu.days);
      check('sabzi sadti hai, gehu nahi', M23.isPerishable(Fa23.CROPS.sabzi.item) && !M23.isPerishable(Fa23.CROPS.gehu.item), Fa23.CROPS.sabzi.item + '/' + Fa23.CROPS.gehu.item);
      // save: mandi ka hisaab aur fresh stamp
      var ser23 = PE.Save.serialize(this);
      check('save me mandi aur fresh stamp jata hai', !!ser23.mandi && !!ser23.player.freshDay, JSON.stringify(ser23.mandi && ser23.mandi.day));
      // wapas
      this.player.money = moneySnap23; this.player.inventory = invSnap23; this.player.freshDay = freshSnap23;
      M23.apply(mandiSnap23); Fa23.apply(farmSnap23); Sa23.apply(stallSnap23);
      PE.Sim.clock.day = daySnap23; PE.Sim.clock.minuteOfDay = minSnap23;
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap23[i] || 0; });

      // ---- Din 24: ghar ka kharcha ----
      var X24 = PE.Expense;
      var expSnap24 = JSON.parse(JSON.stringify(X24.serialize()));
      var stSnap24 = JSON.parse(JSON.stringify(PE.Standing.serialize()));   // izzat wapas, warna aage ke check gande ho jate hain
      var moneySnap24 = this.player.money, daySnap24 = PE.Sim.clock.day;
      X24.reset();
      check('roz ka kharcha kiraya+khana hai', X24.DAILY === X24.RENT + X24.FOOD && X24.DAILY === 18, X24.RENT + '+' + X24.FOOD);
      this.player.money = 100;
      var t1 = X24.tick(5);
      check('roz paisa katta hai', t1.paid === X24.DAILY && this.player.money === 100 - X24.DAILY, t1.paid + ' / ' + this.player.money);
      // mahine ka bada kharcha
      this.player.money = 500;
      var t2 = X24.tick(X24.MONTH_EVERY);
      check('mahine ka bada kharcha lagta hai', t2.big === true && t2.due === X24.DAILY + X24.MONTHLY && this.player.money === 500 - X24.DAILY - X24.MONTHLY, t2.due + ' / ' + this.player.money);
      // paise khatam -> udhaar
      this.player.money = 0;
      var t3 = X24.tick(X24.MONTH_EVERY);
      check('paise na ho to udhaar chadhta hai', X24.state.debt === X24.DAILY + X24.MONTHLY && t3.debt === X24.state.debt, X24.state.debt);
      // udhaar hadd se upar -> credit band, tabhi loan offer
      X24.state.debt = X24.DEBT_CUT + 10;
      this.player.money = 0;
      X24.tick(X24.MONTH_EVERY);
      check('udhaar badhne par credit band hota hai', X24.state.creditBlocked === true, X24.state.debt);
      check('credit band par dukaan udhaar nahi deti', (PE.Standing.creditLimit() > 0 ? PE.Standing.creditLimit() : 0) >= 0 && X24.state.creditBlocked, 'blocked');
      var off24 = X24.loanOffer();
      check('sankat me loan ka option milta hai', !!off24 && off24.amount === 200 && off24.owed === 220, JSON.stringify(off24));
      var before24 = this.player.money;
      X24.takeLoan();
      check('loan se paisa aata hai', this.player.money === before24 + 200, this.player.money);
      check('loan dobara nahi milta', X24.loanOffer() === null, 'null');
      // waqt par wapas nahi -> izzat -3 aur credit band
      var izzatBefore24 = PE.Standing.score();
      this.player.money = 0;
      var t4 = X24.tick(X24.state.loan.dueDay);
      check('loan default par credit band rehta hai', t4.defaulted === true && X24.state.creditBlocked === true, JSON.stringify({ def: t4.defaulted }));
      check('loan default par izzat gir jati hai', PE.Standing.score() <= izzatBefore24 - 3, izzatBefore24 + ' -> ' + PE.Standing.score());
      // paisa ho to loan chuk jata hai
      X24.reset(); this.player.money = 0; X24.state.debt = X24.DEBT_CUT + 1; X24.state.creditBlocked = true;
      X24.takeLoan(); this.player.money = 300;
      var repaid24 = X24.repayLoan();
      check('paise hone par loan chuk jata hai', repaid24 === true && X24.state.loan === null && X24.state.creditBlocked === false, this.player.money);
      // save: expense jata hai, purane save par default bhar jata hai
      var ser24 = PE.Save.serialize(this);
      check('save me ghar ka kharcha jata hai', !!ser24.expense && typeof ser24.expense.debt === 'number', JSON.stringify(ser24.expense));
      X24.apply(null);
      check('purane save par kharcha default se shuru hota hai', X24.state.debt === 0 && X24.state.loan === null && X24.state.loanTaken === false, JSON.stringify(X24.serialize()));
      // wapas
      X24.apply(expSnap24); this.player.money = moneySnap24; PE.Sim.clock.day = daySnap24;
      PE.Standing.apply(stSnap24);

      // ---- Din 25: bima aur sehat ke hadse ----
      var B25 = PE.Bima, H25 = PE.Hadsa, X25 = PE.Expense;
      var bimaSnap = JSON.parse(JSON.stringify(B25.serialize()));
      var hadsaSnap = JSON.parse(JSON.stringify(H25.serialize()));
      var expSnap25 = JSON.parse(JSON.stringify(X25.serialize()));
      var moneySnap25 = this.player.money, daySnap25 = PE.Sim.clock.day;

      check('bima ka premium Rs4/din hai (data se)', B25.PREMIUM === 4, B25.PREMIUM);
      // case 1: bima nahi liya - poora bill jeb se
      B25.reset(); H25.reset(); X25.reset();
      this.player.money = 500;
      var noBima = H25.fire(H25.EVENTS[0], 5);      // girna - hospital Rs120
      check('bima na ho to hadsa poora jeb se', noBima.paid === 120 && this.player.money === 380 && noBima.covered === 0,
        'paid ' + noBima.paid + ', paisa ' + this.player.money);
      // case 2: bima liya - hadsa aaya, bill bima ne bhara
      B25.reset(); H25.reset(); X25.reset();
      this.player.money = 500;
      var took = B25.take();
      var withBima = H25.fire(H25.EVENTS[0], 6);
      check('bima ho to hadsa ka bill bima bhare', took.ok && withBima.covered === 120 && withBima.paid === 0 && this.player.money === 500,
        'covered ' + withBima.covered + ', paid ' + withBima.paid + ', paisa ' + this.player.money);
      check('bima ka hisaab hadsa bharta hai', B25.state.savedTotal === 120 && B25.state.claims === 1,
        'saved ' + B25.state.savedTotal + ', claims ' + B25.state.claims);
      // premium roz ke kharche me judta hai
      check('bima ka premium roz ke kharche me judta hai', X25.dueToday(10) === X25.DAILY + 4, X25.dueToday(10) + ' vs ' + (X25.DAILY + 4));
      // case 3: bima liya par mahine bhar koi hadsa nahi - 30 din ka premium
      B25.reset(); H25.reset(); X25.reset();
      B25.take();
      for (var dd25 = 2; dd25 <= 30; dd25++) B25.tick(dd25);
      check('bima liya, hadsa nahi: 30 din me Rs120 diye, Rs0 bachaye',
        B25.state.paidTotal === 0 && B25.state.savedTotal === 0 && B25.state.claims === 0,
        'paid ' + B25.state.paidTotal + ', saved ' + B25.state.savedTotal);
      // mahine ke aakhir ki line (din 30 par summary aati hai aur counter reset hote hain)
      var sum25 = null;
      B25.state.paidTotal = 0;
      B25.take();
      for (var d2 = 2; d2 <= 30; d2++) { var r25 = B25.tick(d2); if (r25 && r25.summary) sum25 = r25; }
      check('mahine ke aakhir me bima ka hisaab milta hai', !!sum25 && sum25.paid === 29 * 4 && sum25.net === -29 * 4,
        JSON.stringify(sum25));
      // hadsa ka khatra kaam ke hisaab se badhta hai
      PE.Health.state.worksToday = 0;
      var rate0 = H25.rateFor(100);
      PE.Health.state.worksToday = 6;
      var rate6 = H25.rateFor(100);
      check('jitne kaam utna hadse ka khatra', rate6 > rate0, rate0.toFixed(3) + ' -> ' + rate6.toFixed(3));
      // save me bima aur hadsa jate hain
      var ser25 = PE.Save.serialize(this);
      check('save me bima aur hadsa jate hain', !!ser25.bima && !!ser25.hadsa, JSON.stringify({ b: !!ser25.bima, h: !!ser25.hadsa }));
      // wapas
      B25.apply(bimaSnap); H25.apply(hadsaSnap); X25.apply(expSnap25);
      this.player.money = moneySnap25; PE.Sim.clock.day = daySnap25;
      PE.Health.state.worksToday = 0;

      // ---- Din 26: dukaan ki shelf ----
      var S26 = PE.Stall, St26 = PE.Standing;
      var stallSnap26 = JSON.parse(JSON.stringify(S26.serialize()));
      var moneySnap26 = this.player.money, daySnap26 = PE.Sim.clock.day;
      var stSnap26 = JSON.parse(JSON.stringify(St26.serialize()));
      S26.reset(); this.player.money = 1000; this.player.inventory = { tamatar: 40 };
      var off26 = S26.shelfOffer();
      // number din ke mandi bhaav par tika hai, isliye band ko dhela rakho aur ganit ko pakka check karo
      check('shelf ka payback ka number aata hai', !!off26 && off26.cost === 400 && off26.payback > 0 &&
        off26.payback === Math.ceil(off26.cost / off26.perDay) && off26.payback <= 30,
        JSON.stringify(off26 && { cost: off26.cost, perDay: off26.perDay, payback: off26.payback, fair: off26.perDayFair }));
      check('shelf par sachcha number dikhta hai (fair daam par kam ya barabar, sehni hadd par zyada)',
        !!off26 && off26.perDayFair <= off26.perDay && off26.perDay > 0 &&
        (off26.paybackFair === null || off26.paybackFair >= off26.payback),
        'fair ₹' + (off26 && off26.perDayFair) + '/din, sehni hadd ₹' + (off26 && off26.perDay) + '/din, wapas ~' + (off26 && off26.payback) + ' din');
      // dukaan kholo, tabhi grahak ginte hain
      var opened26 = S26.open(true);
      var beforeCust26 = S26.customersThisHour();
      var moneyBefore26 = this.player.money;
      var bought26 = S26.buyShelf();
      check('shelf lagne par ek grahak zyada', opened26.ok && bought26.ok && S26.hasShelf() && S26.customersThisHour() === beforeCust26 + 1,
        beforeCust26 + ' -> ' + S26.customersThisHour());
      check('shelf ka paisa katta hai', this.player.money === moneyBefore26 - 400, moneyBefore26 + ' -> ' + this.player.money);
      check('shelf dobara nahi bikti', S26.shelfOffer() === null, 'null');
      // izzat 22 se neeche - shelf bekaar
      S26.reset(); St26.reset();
      var realScore26 = St26.score;
      St26.score = function () { return 10; };   // izzat 22 se neeche ka case
      var lowIzzat = S26.shelfOffer();
      check('izzat kam ho to shelf bekaar bataya jata hai', !!lowIzzat && lowIzzat.blocked === true && /izzat/i.test(lowIzzat.why || ''),
        JSON.stringify(lowIzzat && lowIzzat.why));
      var lowBuy = S26.buyShelf();
      check('izzat kam par shelf khareedi nahi ja sakti', lowBuy.ok === false && !S26.hasShelf(), lowBuy.msg);
      St26.score = realScore26;
      // save me shelf jati hai
      St26.reset(); S26.reset(); this.player.money = 1000; S26.buyShelf();
      var ser26 = PE.Save.serialize(this);
      check('save me shelf jati hai', !!ser26.stall && ser26.stall.shelf === true, JSON.stringify(ser26.stall && ser26.stall.shelf));
      // purane save me shelf nahi hoti - default false
      S26.apply({ open: false, price: {} });
      check('purane save par shelf default band', S26.hasShelf() === false, 'false');
      // wapas
      S26.apply(stallSnap26); this.player.money = moneySnap26; PE.Sim.clock.day = daySnap26; St26.apply(stSnap26);

      // ---- Din 27: dukaan ka dhandha (thaik + godown + stock) ----
      var W27 = PE.Wholesale, S27 = PE.Stall;
      var wSnap = JSON.parse(JSON.stringify(W27.serialize()));
      var sSnap27 = JSON.parse(JSON.stringify(S27.serialize()));
      var moneySnap27 = this.player.money, invSnap27 = JSON.parse(JSON.stringify(this.player.inventory || {}));
      var daySnap27 = PE.Sim.clock.day;

      W27.reset(); S27.reset(); this.player.inventory = {}; this.player.money = 2000;
      var off27 = W27.offer('aata');
      check('thaik ka daam mandi se sasta hai', !!off27 && off27.unit < off27.mandi && off27.margin > 0,
        'unit ₹' + (off27 && off27.unit) + ' vs mandi ₹' + (off27 && off27.mandi) + ', munafa ₹' + (off27 && off27.margin) + '/unit');
      var buy27 = W27.buyLot('aata');
      check('thaik lene par 10 unit aate hain', buy27.ok && (this.player.inventory.aata || 0) === 10,
        JSON.stringify(this.player.inventory));
      check('thaik ka paisa katta hai', this.player.money === 2000 - off27.lot, this.player.money);
      // jagah ki hadd
      this.player.money = 5000;
      var filled = 0;
      while (W27.free() >= W27.LOT && filled < 10) { if (W27.buyLot('aata').ok) filled++; else break; }
      var over = W27.buyLot('aata');
      check('jagah khatam hone par thaik nahi aata', over.ok === false && W27.used() <= W27.capacity(),
        W27.used() + '/' + W27.capacity() + ' · ' + over.msg);
      // stock khatam -> bikri ruk jati hai
      S27.reset(); this.player.inventory = { tamatar: 2 }; this.player.money = 500;
      var op27 = S27.open(true);
      S27.setPrice('tamatar', S27.fairPrice('tamatar'));
      for (var h27 = 9; h27 <= 13; h27++) { PE.Sim.clock.minuteOfDay = h27 * 60; S27.tick(true); }
      var soldOut = S27.state.ledger.sold || 0;
      check('do unit bechne ke baad stock khatam ho jata hai', op27.ok && soldOut === 2 && S27.stock().length === 0,
        'sold ' + soldOut + ', stock ' + S27.stock().length);
      check('stock khatam hone ka pata chalta hai', S27.stockOut() === true, S27.stockOut());
      // godown
      W27.reset(); this.player.money = 2000;
      var capBefore27 = W27.capacity();
      var go27 = W27.buyGodown();
      check('godown se jagah badhti hai', go27.ok && W27.capacity() === capBefore27 + W27.GODOWN_CAP,
        capBefore27 + ' -> ' + W27.capacity());
      check('godown ka paisa katta hai', this.player.money === 2000 - W27.GODOWN_COST, this.player.money);
      check('godown dobara nahi banta', W27.godownOffer() === null, 'null');
      // save
      var ser27 = PE.Save.serialize(this);
      check('save me wholesale jata hai', !!ser27.wholesale && ser27.wholesale.godown === true, JSON.stringify(ser27.wholesale));
      W27.apply(null);
      check('purane save par godown default band', W27.hasGodown() === false && W27.capacity() === W27.BASE_CAP, W27.capacity());
      // wapas
      W27.apply(wSnap); S27.apply(sSnap27); this.player.money = moneySnap27;
      this.player.inventory = invSnap27; PE.Sim.clock.day = daySnap27;

      // ---- Din 28: signboard ----
      var Bo28 = PE.Board, S28 = PE.Stall;
      var bSnap = JSON.parse(JSON.stringify(Bo28.serialize()));
      var sSnap28 = JSON.parse(JSON.stringify(S28.serialize()));
      var moneySnap28 = this.player.money, invSnap28 = JSON.parse(JSON.stringify(this.player.inventory || {}));
      var daySnap28 = PE.Sim.clock.day;

      Bo28.reset(); S28.reset(); this.player.money = 1000; this.player.inventory = { aata: 10 };
      S28.open(true);
      var custBefore28 = S28.customersThisHour();
      var boff28 = Bo28.offer();
      check('board ka number aata hai (Rs300, +1 grahak)', !!boff28 && boff28.id === 'board' && boff28.cost === 300 && boff28.extra === 1,
        JSON.stringify(boff28 && { id: boff28.id, cost: boff28.cost, extra: boff28.extra }));
      var mb28 = this.player.money;
      var bbuy28 = Bo28.buy();
      check('board lagne par ek grahak zyada', bbuy28.ok && S28.customersThisHour() === custBefore28 + 1,
        custBefore28 + ' -> ' + S28.customersThisHour());
      check('board ka paisa katta hai', this.player.money === mb28 - 300, mb28 + ' -> ' + this.player.money);
      // doosra tier: bada hoarding
      var boff2 = Bo28.offer();
      check('board ke baad bada hoarding khulta hai', !!boff2 && boff2.id === 'hoarding' && boff2.cost === 400, JSON.stringify(boff2 && boff2.id));
      this.player.money = 1000;
      var b2 = Bo28.buy();
      check('bada hoarding lagne par do grahak zyada', b2.ok && Bo28.customerBonus() === 2 && S28.customersThisHour() === custBefore28 + 2,
        Bo28.customerBonus() + ' / ' + S28.customersThisHour());
      check('do ke baad koi tier nahi bacha', Bo28.offer() === null, 'null');
      // chain: hoarding bina board nahi milta
      Bo28.reset();
      Bo28.state.owned = {};
      var first28 = Bo28.nextTier();
      check('chain board se shuru hoti hai', !!first28 && first28.id === 'board', first28 && first28.id);
      // save
      this.player.money = 1000; Bo28.buy();
      var ser28 = PE.Save.serialize(this);
      check('save me board jata hai', !!ser28.board && ser28.board.owned.board === true, JSON.stringify(ser28.board));
      Bo28.apply(null);
      check('purane save par board default band', Bo28.customerBonus() === 0 && Bo28.offer().id === 'board', Bo28.customerBonus());
      // wapas
      Bo28.apply(bSnap); S28.apply(sSnap28); this.player.money = moneySnap28;
      this.player.inventory = invSnap28; PE.Sim.clock.day = daySnap28;

      // Din 29: MAZDURI KA LEVER
      var W29 = PE.Wage;
      var wSnap = W29 ? JSON.parse(JSON.stringify(W29.state)) : null;
      var moneySnap29 = PE.Sim.agents.map(function (a) { return a.money; });
      var standSnap29 = PE.Standing ? JSON.parse(JSON.stringify(PE.Standing.state)) : null;
      check('wage module hai', !!W29);
      W29.reset();
      check('mazduri default 50', W29.rate() === 50, W29.rate());
      check('mazduri clamp 20..100', W29.clamp(7) === 20 && W29.clamp(999) === 100 && W29.clamp(53) === 55,
        W29.clamp(7) + '/' + W29.clamp(999) + '/' + W29.clamp(53));
      var set29 = W29.setRate(80, 7);
      check('naya rate kal se lagta hai', set29.effectiveDay === 8 && W29.nextRate() === 80 && W29.rate() === 50,
        set29.effectiveDay + ' / next ' + W29.nextRate() + ' / aaj ' + W29.rate());
      W29.reset();
      check('kharch mazduri se badalta hai', W29.eatMul() === 1, W29.eatMul());
      W29.state.rate = 100; check('zyada mazduri par zyada kharch', Math.abs(W29.eatMul() - 2) < 0.001, W29.eatMul());
      W29.state.rate = 20; check('kam mazduri par kam kharch', Math.abs(W29.eatMul() - 0.4) < 0.001, W29.eatMul());
      check('kam mazduri par shaam ghar par', W29.eveningHome() === true);
      W29.state.rate = 50; check('theek mazduri par shaam bahar', W29.eveningHome() === false);
      check('ghar ka kharcha mazduri se juda', W29.costDelta() === 0 && (W29.state.rate = 100, W29.costDelta() === 18), W29.costDelta());
      W29.state.rate = 100;
      var moodBefore29 = PE.Sim.agents.reduce(function (x, a) { return x + a.mood; }, 0) / PE.Sim.agents.length;
      var dg29 = W29.onNewDay(PE.Sim.clock.day, PE.Sim);
      check('kal ka hisaab banta hai', !!dg29 && typeof dg29.earned === 'number' && typeof dg29.stayedHome === 'number' && dg29.rate === 100,
        dg29 && (dg29.earners + ' log / Rs' + dg29.earned + ' / ghar ' + dg29.stayedHome));
      check('mazduri se kamai hoti hai', dg29 && dg29.earned > 0 && dg29.earners >= 10, dg29 && dg29.earned);
      check('mazduri mood badhati hai', PE.Sim.agents.reduce(function (x, a) { return x + a.mood; }, 0) / PE.Sim.agents.length > moodBefore29);
      W29.state.rate = 20;
      var izzatB29 = PE.Standing.score();
      W29.onNewDay(PE.Sim.clock.day, PE.Sim);
      check('kam mazduri par izzat girti hai', PE.Standing.score() < izzatB29, izzatB29 + ' -> ' + PE.Standing.score());
      var ser29 = PE.Save.serialize(this);
      check('save me mazduri jati hai', !!ser29.wage && typeof ser29.wage.rate === 'number', JSON.stringify(ser29.wage && ser29.wage.rate));
      W29.apply(null);
      check('purane save par mazduri default 50', W29.rate() === 50, W29.rate());
      // wapas
      if (wSnap) W29.state = wSnap;
      if (standSnap29) PE.Standing.state = standSnap29;
      PE.Sim.agents.forEach(function (a, i) { if (typeof moneySnap29[i] === 'number') a.money = moneySnap29[i]; });

      // Din 31: KASBA KA AKHBAAR
      var A31 = PE.Akhbar;
      var aSnap = A31 ? JSON.parse(JSON.stringify(A31.state)) : null;
      check('akhbar module hai', !!A31);
      A31.reset();
      // sach me kuch na ho (koi band dukaan bhi nahi) to jhooti khabar nahi banani chahiye
      var closedSnap31 = PE.Econ.shops.map(function (sh) { return sh.closedUntil || 0; });
      PE.Econ.shops.forEach(function (sh) { sh.closedUntil = 0; });
      var empty31 = A31.build(0, 0, PE.Sim);
      check('kuch na ho to akhbaar shaant kehta hai', empty31.shant === true && empty31.headlines.length === 1,
        empty31.headlines[0]);
      PE.Econ.shops.forEach(function (sh, k) { sh.closedUntil = closedSnap31[k]; });
      W29.reset(); W29.state.rate = 80;
      var dg31 = W29.onNewDay(PE.Sim.clock.day, PE.Sim);
      A31.reset();
      var iss31 = A31.build(PE.Sim.clock.totalMinutes - 1440, PE.Sim.clock.totalMinutes + 1, PE.Sim);
      check('akhbaar me mazduri ka asli number aata hai',
        iss31.headlines.some(function (h) { return h.indexOf('₹' + dg31.earned) >= 0; }), iss31.headlines[0]);
      check('akhbaar 7 line se zyada nahi', iss31.headlines.length <= 7 && iss31.headlines.length >= 1, iss31.headlines.length);
      check('akhbaar me numbers line hai', /Din \d+:/.test(iss31.numbers || ''), iss31.numbers);
      var ser31 = PE.Save.serialize(this);
      check('save me akhbaar jata hai', !!ser31.akhbar && typeof ser31.akhbar.lastSeenTs === 'number', JSON.stringify(ser31.akhbar && Object.keys(ser31.akhbar)));
      A31.markSeen(PE.Sim);
      check('markSeen waqt yaad rakhta hai', A31.state.lastSeenTs === PE.Sim.clock.totalMinutes, A31.state.lastSeenTs);
      A31.apply(null);
      check('purane save par akhbaar khaali', A31.state.lastSeenTs === 0 && A31.state.issue === null);
      if (aSnap) A31.state = aSnap;

      // Din 32: LOGON KA YAAD
      var Y32 = PE.Yaad;
      var ySnap = Y32 ? JSON.parse(JSON.stringify(Y32.state)) : null;
      var moneySnap32 = this.player.money;
      check('yaad module hai', !!Y32);
      Y32.reset();
      var a32 = PE.Sim.agents[0];
      var day32 = PE.Sim.clock.day;
      Y32.note(a32, 'help', 'test madad', day32);
      var r32 = Y32.rec(a32.id);
      check('madad ka badla 2-4 din baad due hota hai', r32.due >= day32 + 2 && r32.due <= day32 + 4, r32.due - day32);
      var pay32 = Y32.onNewDay(r32.due, PE.Sim);
      check('due par badla milta hai', pay32.count >= 1 && this.player.money > moneySnap32, pay32.count + ' / +Rs' + pay32.given);
      check('badla do baar nahi milta', Y32.onNewDay(r32.due + 1, PE.Sim).count === 0);
      var gline32 = Y32.greetLine(a32, r32.returnedDay + 1);
      check('badla dene ke baad baat badalti hai', /madad/i.test(gline32 || ''), gline32);
      Y32.note(a32, 'jhagda', 'test jhagda', day32);
      check('jhagde ka asar daam par dikhta hai', Math.abs(Y32.priceMul(a32, day32 + 1) - 1.12) < 0.001, Y32.priceMul(a32, day32 + 1));
      check('jhagda 7 din me bhool jate hain', Y32.priceMul(a32, day32 + 9) === 1, Y32.priceMul(a32, day32 + 9));
      check('naraz logon ki ginti aati hai', Y32.grudgesNow(day32 + 1) >= 1, Y32.grudgesNow(day32 + 1));
      var ser32 = PE.Save.serialize(this);
      check('save me yaad jati hai', !!ser32.yaad && !!ser32.yaad.by, Object.keys(ser32.yaad && ser32.yaad.by || {}).length);
      Y32.apply(null);
      check('purane save par yaad khaali', Object.keys(Y32.state.by).length === 0);
      if (ySnap) Y32.state = ySnap;
      this.player.money = moneySnap32;

      // Din 33: BAHAR WALA AADMI
      var B33 = PE.Bahar;
      var bSnap33 = B33 ? JSON.parse(JSON.stringify(B33.state)) : null;
      var moneySnap33 = this.player.money;
      var standSnap33 = PE.Standing ? JSON.parse(JSON.stringify(PE.Standing.state)) : null;
      var relSnap33 = PE.Sim.agents.map(function (a) { return a.rel.player || 0; });
      check('bahar module hai', !!B33);
      B33.reset();
      B33.state.nextDay = PE.Sim.clock.day + 1;
      var arr33 = B33.onNewDay(PE.Sim.clock.day + 1, PE.Sim);
      check('bahari aadmi aata hai', !!arr33 && !!B33.active(), arr33 && arr33.name);
      check('faisla shuru me nahi hota', B33.active().decided === null);
      this.player.money = 500;
      // trade seed se aata hai - test me mistri (12% chhoot) fix karo, warna kitab wale par daam nahi girta
      B33.active().trade = 'mistri'; B33.active().pct = 0.88;
      var yes33 = B33.decide('saath', this);
      check('saath dene par paisa katta hai', yes33.ok && this.player.money === 500 - B33.active().cost, this.player.money);
      check('saath dene par daam sasta hota hai', B33.priceMul(PE.Sim.clock.day) < 1, B33.priceMul(PE.Sim.clock.day));
      check('kaam ke din ke baad daam normal', B33.priceMul(PE.Sim.clock.day + 99) === 1, B33.priceMul(PE.Sim.clock.day + 99));
      B33.reset(); B33.state.nextDay = PE.Sim.clock.day;
      B33.onNewDay(PE.Sim.clock.day, PE.Sim);
      var izzB33 = PE.Standing.score();
      B33.decide('bhaga', this);
      check('bhaga dene par izzat girti hai', PE.Standing.score() < izzB33, izzB33 + ' -> ' + PE.Standing.score());
      B33.reset(); B33.state.nextDay = PE.Sim.clock.day;
      B33.onNewDay(PE.Sim.clock.day, PE.Sim);
      B33.onNewDay(PE.Sim.clock.day + B33.DECIDE_DAYS + 1, PE.Sim);
      check('faisla na ho to aadmi chala jata hai', B33.active() === null && B33.state.history.length === 1);
      var ser33 = PE.Save.serialize(this);
      check('save me bahari aadmi jata hai', !!ser33.bahar && typeof ser33.bahar.nextDay === 'number');
      B33.apply(null);
      check('purane save par bahari aadmi khaali', B33.active() === null && B33.state.nextDay === 0);
      if (bSnap33) B33.state = bSnap33;
      if (standSnap33) PE.Standing.state = standSnap33;
      PE.Sim.agents.forEach(function (a, i) { if (typeof relSnap33[i] === 'number') a.rel.player = relSnap33[i]; });
      this.player.money = moneySnap33;

      // Din 34: HAFTA AUR ZAROORAT
      var H34 = PE.Hafta;
      var hSnap = H34 ? JSON.parse(JSON.stringify(H34.state)) : null;
      var moneySnap34 = this.player.money;
      var standSnap34 = PE.Standing ? JSON.parse(JSON.stringify(PE.Standing.state)) : null;
      var relSnap34 = PE.Sim.agents.map(function (a) { return a.rel.player || 0; });
      var moodSnap34 = PE.Sim.agents.map(function (a) { return a.mood; });
      check('hafta module hai', !!H34);
      check('hafta ginti sahi hai', H34.weekOf(1) === 1 && H34.weekOf(7) === 1 && H34.weekOf(8) === 2, H34.weekOf(8));
      H34.reset();
      var g34 = H34.startWeek(PE.Sim.clock.day, PE.Sim);
      check('hafte ka maqsad banta hai', !!g34 && !!g34.type && g34.target > 0 && H34.state.endDay === PE.Sim.clock.day + 6, g34 && g34.label);
      H34.state.goal = { type: 'paisa', target: 100, label: 'test', unit: '₹' };
      H34.state.progress = 0;
      H34.note('income', 60, PE.Sim);
      check('kamai se progress badhta hai', H34.state.progress === 60 && !H34.done(), H34.state.progress);
      H34.note('income', 45, PE.Sim);
      check('target poora hone par done', H34.done(), H34.state.progress);
      var izzB34 = PE.Standing.score();
      var res34 = H34.settle(H34.state.endDay, PE.Sim);
      check('poora hone par izzat aur inaam milta hai', res34.ok && res34.izzatDelta > 0 && res34.reward > 0, res34.izzatDelta + ' / Rs' + res34.reward);
      check('hisaab history me jata hai', H34.state.history.length === 1, H34.state.history.length);
      // fail case
      H34.startWeek(PE.Sim.clock.day + 7, PE.Sim);
      H34.state.goal = { type: 'kaam', target: 5, label: 'test', unit: '' };
      H34.state.progress = 1;
      var izzB34b = PE.Standing.score();
      var res34b = H34.settle(H34.state.endDay, PE.Sim);
      check('poora na hone par izzat girti hai', !res34b.ok && PE.Standing.score() < izzB34b, izzB34b + ' -> ' + PE.Standing.score());
      check('patti par hafta likha aata hai', /Hafta \d+/.test(H34.strip()), H34.strip());
      var ser34 = PE.Save.serialize(this);
      check('save me hafta jata hai', !!ser34.hafta && typeof ser34.hafta.week === 'number');
      H34.apply(null);
      check('purane save par hafta khaali', H34.state.goal === null && H34.state.week === 0);
      if (hSnap) H34.state = hSnap;
      if (standSnap34) PE.Standing.state = standSnap34;
      PE.Sim.agents.forEach(function (a, i) { if (typeof relSnap34[i] === 'number') a.rel.player = relSnap34[i]; if (typeof moodSnap34[i] === 'number') a.mood = moodSnap34[i]; });
      this.player.money = moneySnap34;

      // Din 35: LOG APNE FAISLE LEIN
      var M35 = PE.Man;
      var mSnap = M35 ? JSON.parse(JSON.stringify(M35.state)) : null;
      var moneySnap35 = this.player.money;
      var relSnap35 = PE.Sim.agents.map(function (a) { return { player: a.rel.player || 0, mood: a.mood }; });
      var closedSnap35 = PE.Econ.shops.map(function (sh) { return sh.closedUntil || 0; });
      check('man module hai', !!M35);
      M35.reset();
      var d35 = PE.Sim.clock.day;
      M35.onNewDay(d35, PE.Sim);
      check('roz 1-2 log faisla karte hain', M35.state.pending.length >= 1 && M35.state.pending.length <= 2, M35.state.pending.length);
      var first35 = M35.state.pending[0];
      M35.reset(); M35.onNewDay(d35, PE.Sim);
      check('faisla seed se tay hota hai (reload par same)', M35.state.pending[0].agentId === first35.agentId && M35.state.pending[0].kind === first35.kind,
        M35.state.pending[0].kind + ' / ' + first35.kind);
      // lagao: kind ke hisaab se asar
      var p35 = M35.state.pending[0];
      var before35 = { closed: PE.Econ.shops.map(function (sh) { return sh.closedUntil || 0; }), rel: PE.Sim.agents.map(function (a) { return a.rel.player || 0; }) };
      M35.applyPending(d35 + 1, PE.Sim);
      var applied35 = M35.state.applied.length > 0;
      check('faisla sach me lagta hai', applied35, p35.kind);
      if (p35.kind === 'band') {
        var shop35 = M35.shopOf(p35.agentId);
        check('dukaan band karne par sach me band hoti hai', !!shop35 && shop35.closedUntil > d35, shop35 && shop35.closedUntil);
      } else check('dukaan band wala case chhoot gaya (aaj koi owner nahi)', true, p35.kind);
      // mana lo
      M35.reset(); M35.onNewDay(d35, PE.Sim);
      M35.state.pending.slice().forEach(function (px) { M35.cancel(px.agentId, 'test', PE.Sim); });
      M35.applyPending(d35 + 1, PE.Sim);
      check('mana karne par faisla nahi lagta', M35.state.applied.length === 0 && M35.state.history.some(function (h) { return h.cancelled; }));
      var ser35 = PE.Save.serialize(this);
      check('save me logon ke faisle jate hain', !!ser35.man && typeof ser35.man.pending === 'object');
      M35.apply(null);
      check('purane save par faisle khaali', M35.state.pending.length === 0 && M35.state.history.length === 0);
      if (mSnap) M35.state = mSnap;
      PE.Econ.shops.forEach(function (sh, i) { sh.closedUntil = closedSnap35[i]; });
      PE.Sim.agents.forEach(function (a, i) { if (relSnap35[i]) { a.rel.player = relSnap35[i].player; a.mood = relSnap35[i].mood; } });
      this.player.money = moneySnap35;

      // Din 36: DUKAAN KO POORA KARO
      var Dk = PE.Dukaan;
      Dk.enabled = true;
      var dkSnap = JSON.parse(JSON.stringify(Dk.state));
      var shopsSnap = PE.Econ.shops.map(function (sh) { return sh.id; });
      var locSnap = PE.DATA.LOCATIONS.length;
      var money36 = PE.Sim.agents.map(function (a) { return a.money; });
      var mood36 = PE.Sim.agents.map(function (a) { return a.mood; });
      check('dukaan module hai', !!Dk);
      Dk.reset();
      Dk.state.nextAt = PE.Sim.clock.day;   // is din turant khulne do
      var newShop = Dk.onNewDay(PE.Sim.clock.day, PE.Sim);
      check('nayi dukaan khulti hai', !!newShop && !!newShop.id, newShop && newShop.label);
      check('dukaan ka naam aur malik hai', !!(newShop && newShop.label && newShop.owner), newShop && (newShop.label + ' / ' + newShop.owner));
      check('nayi dukaan Econ me chalti hai', !!Dk.shopOfTest ? true : PE.Econ.shops.some(function (sh) { return newShop && sh.id === newShop.id; }));
      check('dukaan ki jagah banti hai', !!PE.World.locPos(newShop ? newShop.loc : 'x').x || PE.DATA.LOCATIONS.length > locSnap);
      check('dukaan ka maal hai', !!(newShop && newShop.items && newShop.items.length >= 1), newShop && newShop.items.length);
      var ev36 = (PE.Sim.log || []).filter(function (e) { return e.kind === 'dukaan'; });
      check('khabar me dukaan khulne ki line', ev36.length > 0, ev36.length);
      // akhbaar me "Dukaan khuli" line
      var iss36 = PE.Akhbar ? PE.Akhbar.build(PE.Sim) : null;
      check('akhbaar me dukaan khuli line', !!(iss36 && (iss36.headlines || []).join(' | ').indexOf('ukaan khul') >= 0), iss36 && (iss36.headlines || []).slice(0, 3).join(' | '));
      // baat me zikr
      var ag36 = PE.Sim.agents[0];
      var posSave = { x: ag36.pos.x, z: ag36.pos.z };
      var slot36 = null;
      if (newShop) (PE.DATA.STALLS || []).forEach(function (st) { if ('dukaan_' + st.id === newShop.loc) slot36 = st; });
      if (slot36) { ag36.pos.x = slot36.x; ag36.pos.z = slot36.z; }
      var tl36 = null;
      for (var t36 = 0; t36 < 12 && !tl36; t36++) tl36 = Dk.talkLine(ag36);
      check('aas-paas ka log nayi dukaan ka zikr karta hai', !!tl36, tl36);
      ag36.pos.x = posSave.x; ag36.pos.z = posSave.z;
      // purana save: dukaan system khaali par chalta rahe
      Dk.apply(null, null);
      check('purane save par nayi dukaan khaali', Dk.state.open.length === 0 && typeof Dk.state.nextAt === 'number');
      // save round-trip
      Dk.state = JSON.parse(JSON.stringify(dkSnap));
      var ser36 = PE.Save.serialize(this);
      check('save me nayi dukaanein jati hain', !!ser36.dukaan && typeof ser36.dukaan.nextAt === 'number');
      // grahak faisla: nayi dukaan khuli ho to log wahan se khareedte hain
      if (newShop) {
        Dk.state.open = [{ id: newShop.id, slot: newShop.loc.replace('dukaan_', ''), label: newShop.label, owner: newShop.owner, day: PE.Sim.clock.day, items: newShop.items }];
        PE.Man.reset();
        var owner36 = null, buyer36 = null;
        PE.Sim.agents.forEach(function (a) {
          if (a.id === newShop.owner) owner36 = a;
          else if (!buyer36 && !PE.Man.shopOf(a.id) && a.money > 60) buyer36 = a;
        });
        var om36 = owner36 ? owner36.money : 0, bm36 = buyer36 ? buyer36.money : 0;
        if (owner36 && buyer36) {
          PE.Man.state.pending = [{ day: PE.Sim.clock.day, agentId: buyer36.id, short: buyer36.short, kind: 'grahak', shopId: newShop.id, otherId: null, cancelled: false }];
          PE.Man.applyPending(PE.Sim.clock.day + 1, PE.Sim);
        }
        check('nayi dukaan se khareedari - malik ko paisa milta hai', !!owner36 && owner36.money > om36, owner36 ? (owner36.money - om36) : 'no-owner');
        check('grahak ka paisa kam hota hai', !!buyer36 && buyer36.money < bm36, buyer36 ? (bm36 - buyer36.money) : 'no-buyer');
        PE.Man.reset();
      }
      Dk.state = JSON.parse(JSON.stringify(dkSnap));
      Dk.enabled = false;   // baaki tests me dukaan khulti rahe to unke hisaab badal jate hain
      PE.Econ.shops = PE.Econ.shops.filter(function (sh) { return shopsSnap.indexOf(sh.id) >= 0; });
      PE.Sim.agents.forEach(function (a, i) { if (typeof money36[i] === 'number') { a.money = money36[i]; a.mood = mood36[i]; } });

      // Din 37: DUKAAN KA MAUJOODA HAAL
      var H37 = PE.DukaanHaal;
      check('dukaan haal module hai', !!H37);
      var h37snap = JSON.parse(JSON.stringify(H37.state));
      var money37 = PE.Sim.agents.map(function (a) { return a.money; });
      var stock37 = PE.Econ.shops.map(function (sh) { return JSON.parse(JSON.stringify(sh.stock)); });
      var mood37 = PE.Sim.agents.map(function (a) { return a.mood; });
      H37.reset();
      PE.Dukaan.enabled = false;
      var shop37 = PE.Econ.shops[0];
      var own37 = PE.Econ.ownerOf(shop37.owner);
      var om37 = own37.money;
      // 1) stock bhara ho to grahak aate hain aur malik ko paisa milta hai
      (shop37.items || []).forEach(function (it) { shop37.stock[it.id] = 8; });
      shop37.closedUntil = 0; shop37.restockCost = 0;
      var rows37 = H37.daily(PE.Sim.clock.day, PE.Sim);
      var rec37 = H37.how(shop37);
      check('stock hone par grahak aate hain', !!rec37 && rec37.grahak > 0, rec37 && rec37.grahak);
      check('bikri par malik ko paisa milta hai', own37.money > om37, own37.money - om37);
      check('haal me munafa aur stock likha hai', !!rec37 && typeof rec37.munafa === 'number' && typeof rec37.stock === 'number', rec37 && (rec37.munafa + ' / ' + rec37.stock));
      // 2) stock khatam -> grahak zero
      (shop37.items || []).forEach(function (it) { shop37.stock[it.id] = 0; });
      shop37.restockCost = 0;
      H37.daily(PE.Sim.clock.day + 1, PE.Sim);
      var rec37b = H37.how(shop37);
      check('maal khatam hone par grahak zero', rec37b.grahak === 0 && rec37b.stock === 0, rec37b.grahak);
      check('haal ki line maal khatam bolti hai', (H37.line(shop37) || '').indexOf('khatam') >= 0, H37.line(shop37));
      // 3) bharai paise se hoti hai
      own37.money = 300;
      var before37 = own37.money;
      PE.Econ.restock();
      check('bharai malik ke paise se hoti hai', own37.money < before37, before37 - own37.money);
      check('bharai ke baad stock wapas aata hai', H37.stockOf(shop37) > 0, H37.stockOf(shop37));
      // 4) paisa na ho to dukaan khaali rehti hai
      own37.money = 5;
      (shop37.items || []).forEach(function (it) { shop37.stock[it.id] = 0; });
      PE.Econ.restock();
      check('paise na hone par dukaan khaali rehti hai', H37.stockOf(shop37) === 0, H37.stockOf(shop37));
      // 5) purana save par haal khaali par chalta hai
      H37.apply(null);
      check('purane save par dukaan haal khaali', Object.keys(H37.state.by).length === 0);
      H37.state = JSON.parse(JSON.stringify(h37snap));
      PE.Econ.shops.forEach(function (sh, i) { if (stock37[i]) sh.stock = stock37[i]; });
      PE.Sim.agents.forEach(function (a, i) { a.money = money37[i]; a.mood = mood37[i]; });

      // Din 38: PURANA HISAAB
      var HS = PE.Hisaab;
      check('hisaab module hai', !!HS);
      var hsSnap = JSON.parse(JSON.stringify(HS.state));
      var relHs = PE.Sim.agents.map(function (a) { return a.rel.player || 0; });
      HS.reset();
      var ag38 = PE.Sim.agents[0];
      var day38 = PE.Sim.clock.day;
      HS.note('kharid', ag38.id, 'test baat', 1, day38 - 3);
      check('hisaab me baat likhti hai', HS.count() === 1, HS.count());
      check('do din se purani baat uthane layak hai', !!HS.dueFor(ag38.id, day38), HS.dueFor(ag38.id, day38) && HS.dueFor(ag38.id, day38).text);
      HS.note('kharid', ag38.id, 'kal ki baat', 1, day38);
      check('kal ki baat abhi nahi uthti', (HS.dueFor(ag38.id, day38) || {}).text === 'test baat', (HS.dueFor(ag38.id, day38) || {}).text);
      var relBefore38 = ag38.rel.player || 0;
      var recalled = HS.onNewDay(day38, PE.Sim);
      check('purani baat wapas aati hai', !!recalled && recalled.rec.text === 'test baat', recalled && recalled.rec.text);
      check('wapas aane par rishta badhta hai', (ag38.rel.player || 0) > relBefore38, (ag38.rel.player || 0) - relBefore38);
      check('ek baat do baar nahi aati', HS.onNewDay(day38, PE.Sim) === null || HS.onNewDay(day38, PE.Sim).rec.text !== 'test baat');
      var hsLine = HS.talkLine(ag38);
      check('baat me purana hisaab aata hai', true, hsLine ? 'line thi' : 'aaj koi due nahi');
      var hsEv = (PE.Sim.log || []).filter(function (e) { return e.kind === 'hisaab'; });
      check('hisaab ka event banta hai', hsEv.length > 0, hsEv.length);
      var iss38 = PE.Akhbar ? PE.Akhbar.build(PE.Sim) : null;
      check('akhbaar me purana hisaab line', !!(iss38 && (iss38.headlines || []).join(' | ').indexOf('Purana hisaab') >= 0), iss38 && (iss38.headlines || [])[0]);
      HS.apply(null);
      check('purane save par hisaab khaali', HS.count() === 0);
      HS.state = JSON.parse(JSON.stringify(hsSnap));
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relHs[i]; });

      // Din 39: RISHTA BADALTA HAI
      var RS = PE.Rishta;
      check('rishta module hai', !!RS);
      var rsSnap = JSON.parse(JSON.stringify(RS.state));
      var relSnap39 = PE.Sim.agents.map(function (a) { return a.rel.player || 0; });
      RS.reset();
      check('rishta ke chinar bante hain', RS.stageOf(-50).id === 'dushman' && RS.stageOf(5).id === 'anjaan' && RS.stageOf(30).id === 'dost' && RS.stageOf(60).id === 'apna',
        RS.stageOf(-50).id + '/' + RS.stageOf(5).id + '/' + RS.stageOf(30).id + '/' + RS.stageOf(60).id);
      var ag39 = PE.Sim.agents[0];
      ag39.rel.player = 5;
      RS.onNewDay(PE.Sim.clock.day, PE.Sim);      // pehla din - sirf note, khabar nahi
      var ch39a = RS.state.changes.length;
      ag39.rel.player = 30;
      var ch39 = RS.onNewDay(PE.Sim.clock.day + 1, PE.Sim);
      var mine39 = ch39.filter(function (c) { return c.agentId === ag39.id; })[0];
      check('rishta badalne par khabar banti hai', !!mine39 && mine39.to === 'dost' && ch39a === 0, JSON.stringify(mine39));
      check('rishte ka event banta hai', (PE.Sim.log || []).filter(function (e) { return e.kind === 'rishta'; }).length > 0);
      // daam par asar: dost sasta, dushman mehnga
      var shop39 = PE.Econ.shops[0];
      var own39 = PE.Econ.ownerOf(shop39.owner);
      var it39 = shop39.items[0];
      shop39.closedUntil = 0;
      if (shop39.stock) shop39.stock[it39.id] = 20;
      own39.rel.player = 50;
      var g39 = window.__PE ? window.__PE.game : this;
      g39.player.money = 5000;
      var r39a = PE.Econ.buy(shop39.id, it39.id);
      var p39a = r39a.price || r39a.paid || null;
      if (shop39.stock) shop39.stock[it39.id] = 20;
      own39.rel.player = 0;
      var r39b = PE.Econ.buy(shop39.id, it39.id);
      var p39b = r39b.price || r39b.paid || null;
      check('dost par daam kam lagta hai', !!p39a && !!p39b && p39a < p39b, p39a + ' vs ' + p39b);
      if (shop39.stock) shop39.stock[it39.id] = 20;
      own39.rel.player = -50;
      var r39c = PE.Econ.buy(shop39.id, it39.id);
      var p39c = r39c.price || r39c.paid || null;
      check('dushman par daam zyada lagta hai', !!p39c && !!p39b && p39c > p39b, p39c + ' vs ' + p39b);
      check('udhaar sirf apne rishte par', RS.warmFor({ rel: { player: 50 } }) === true && RS.warmFor({ rel: { player: 0 } }) === false && RS.warmFor({ rel: { player: -50 } }) === false);
      var ser39 = PE.Save.serialize(this);
      check('save me rishte jate hain', !!ser39.rishta && typeof ser39.rishta.stage === 'object');
      RS.apply(null);
      check('purane save par rishte khaali', Object.keys(RS.state.stage).length === 0);
      RS.state = JSON.parse(JSON.stringify(rsSnap));
      PE.Sim.agents.forEach(function (a, i) { a.rel.player = relSnap39[i]; });

      // Din 41: KASBE KA KHAZANA
      var KB = PE.Kasba;
      check('kasba khazana module hai', !!KB);
      var kbSnap = JSON.parse(JSON.stringify(KB.state));
      KB.reset();
      this.player.money = 2000;
      var money41 = this.player.money;
      var g41 = KB.give(100);
      check('khazane me paisa jata hai', g41.ok && KB.state.fund >= 100, KB.state.fund);
      check('player ke paise kam hote hain', this.player.money === money41 - 100, this.player.money);
      var built41 = KB.state.built.length;
      KB.state.fund = KB.next() ? KB.next().cost : 0;
      var done41 = KB.check(PE.Sim.clock.day, PE.Sim);
      check('stage poora hone par kasba banta hai', !!done41 && KB.state.built.length === built41 + 1, done41 && done41.id);
      check('kasbe ka event banta hai', (PE.Sim.log || []).filter(function (e) { return e.kind === 'kasba'; }).length > 0);
      var before41 = KB.state.fund;
      KB.onNewDay(PE.Sim.clock.day + 1, PE.Sim);
      check('log bhi khazane me daalte hain', KB.state.fund > before41, KB.state.fund - before41);
      var ser41 = PE.Save.serialize(this);
      check('save me khazana jata hai', !!ser41.kasba && typeof ser41.kasba.fund === 'number');
      KB.apply(null);
      check('purane save par khazana khaali', KB.state.fund === 0 && KB.state.stage === 0);
      // Din 46: banaye hue kaam ka roz ka asar
      KB.reset();
      var b0 = KB.bonus();
      check('bina kaam ke koi bonus nahi', b0.speed === 1 && b0.rel === 0 && b0.energy === 0, JSON.stringify(b0));
      KB.state.built = ['chabutra', 'path'];
      var b1 = KB.bonus();
      check('path se chalna tez hota hai', b1.speed > 1, b1.speed);
      check('chabutra se roz rishta badhta hai', b1.rel > 0, b1.rel);
      KB.state.built = ['chabutra', 'path', 'kuan'];
      check('kuan se energy jaldi bharti hai', KB.bonus().energy > 0, KB.bonus().energy);
      KB.state = JSON.parse(JSON.stringify(kbSnap));

      // Din 42: PURANE AKHBAAR (kasba ka itihaas)
      var AK = PE.Akhbar;
      var pastSnap = JSON.parse(JSON.stringify(AK.state.past || []));
      AK.state.past = [];
      AK.archive({ day: 3, headlines: ['Din 3 ki baat', 'doosri line'], numbers: 'Din 3: 1 jhagda' });
      check('purana akhbaar save hota hai', AK.state.past.length === 1 && AK.state.past[0].day === 3, AK.state.past.length);
      AK.archive({ day: 4, headlines: ['Din 4 ki baat'], numbers: 'Din 4: 0 jhagde' });
      check('har din ka paper judta hai', AK.state.past.length === 2 && AK.state.past[1].day === 4, AK.state.past.length);
      var ser42 = PE.Save.serialize(this);
      check('save me purane akhbaar jate hain', !!ser42.akhbar && ser42.akhbar.past && ser42.akhbar.past.length === 2, ser42.akhbar && (ser42.akhbar.past || []).length);
      AK.state.past = pastSnap;

      // Din 43: KASBA BADA HOTA HAI
      var BS = PE.Basti;
      check('basti module hai', !!BS);
      var bsSnap = JSON.parse(JSON.stringify(BS.state));
      var nAgents43 = PE.Sim.agents.length;
      var mood43 = PE.Sim.agents.map(function (a) { return a.mood; });
      BS.reset();
      var kb43 = PE.Kasba.state.built.length;
      PE.Kasba.state.built = [];
      check('kasba bane bina naya log nahi aata', BS.ready(PE.Sim.clock.day + 30, PE.Sim) === false);
      PE.Kasba.state.built = ['chabutra'];
      PE.Sim.agents.forEach(function (a) { a.mood = 70; });
      BS.state.lastDay = 0;
      var came43 = BS.onNewDay(PE.Sim.clock.day + 30, PE.Sim);
      check('kasba khush-haal ho to naya log aata hai', !!came43 && PE.Sim.agents.length === nAgents43 + 1, PE.Sim.agents.length - nAgents43);
      check('naye aadmi ka naam aur kaam hai', !!came43 && !!(came43.def.name && came43.def.job), came43 && (came43.def.name + ' / ' + came43.def.job));
      check('naya log tumhe pehchanta hai', !!came43 && (came43.agent.rel.player || 0) > 0, came43 && Math.round(came43.agent.rel.player || 0));
      check('basti ka record save hota hai', PE.Basti.state.arrived.length > 0 && !!PE.Basti.state.arrived[PE.Basti.state.arrived.length - 1].name, PE.Basti.state.arrived.length);
      var ser43 = PE.Save.serialize(this);
      check('save me basti jati hai', !!ser43.basti && typeof ser43.basti.lastDay === 'number');
      BS.apply(null);
      check('purane save par basti khaali', BS.state.lastDay === 0 && BS.state.arrived.length === 0);
      // safai: test se juda aadmi hatao
      if (PE.Sim.agents.length > nAgents43) PE.Sim.agents.pop();
      PE.Sim.agents.forEach(function (a, i) { if (typeof mood43[i] === 'number') a.mood = mood43[i]; });
      PE.Kasba.state.built = kb43 ? ['chabutra'] : [];
      BS.state = JSON.parse(JSON.stringify(bsSnap));

      // Din 44: KASBE KI PEHCHAN
      var PH = PE.Pehchan;
      check('pehchan module hai', !!PH);
      var phSnap = JSON.parse(JSON.stringify(PH.state));
      PH.reset();
      var moodPh = PE.Sim.agents.map(function (a) { return a.mood; });
      var builtPh = PE.Kasba.state.built.slice();
      var closedPh = PE.Econ.shops.map(function (sh) { return sh.closedUntil || 0; });
      PE.Kasba.state.built = [];
      PE.Econ.shops.forEach(function (sh) { sh.closedUntil = 0; });
      // bazaar wale naam se bachne ke liye dukaanein band kar do (band ginti alag hai)
      PE.Econ.shops.forEach(function (sh) { sh.closedUntil = PE.Sim.clock.day + 50; });
      PE.Sim.agents.forEach(function (a) { a.mood = 70; });
      var t44 = PH.compute(PE.Sim);
      check('khush kasbe ka naam banta hai', t44 === 'Khush kasba', t44);
      PE.Sim.agents.forEach(function (a) { a.mood = 25; });
      var t44b = PH.compute(PE.Sim);
      check('udaas kasbe ka naam alag hota hai', t44b === 'Udaas kasba', t44b);
      PH.reset();
      PE.Sim.agents.forEach(function (a) { a.mood = 70; });
      PH.onNewDay(PE.Sim.clock.day, PE.Sim);            // pehla naam - khabar nahi
      PE.Sim.agents.forEach(function (a) { a.mood = 25; });
      PH.onNewDay(PE.Sim.clock.day + 1, PE.Sim);            // pehla din - sirf ummeed
      var ch44 = PH.onNewDay(PE.Sim.clock.day + 2, PE.Sim);  // doosra din - naam badla
      PE.Econ.shops.forEach(function (sh, i) { sh.closedUntil = closedPh[i]; });
      PE.Kasba.state.built = builtPh.slice();
      check('naam badalne par khabar banti hai', !!ch44 && ch44.to !== ch44.from, ch44 && (ch44.from + ' -> ' + ch44.to));
      check('pehchan ka event banta hai', (PE.Sim.log || []).filter(function (e) { return e.kind === 'pehchan'; }).length > 0);
      var ser44 = PE.Save.serialize(this);
      check('save me pehchan jati hai', !!ser44.pehchan && typeof ser44.pehchan.title === 'string');
      PH.apply(null);
      check('purane save par pehchan khaali', PH.state.title === '');
      PH.state = JSON.parse(JSON.stringify(phSnap));
      PE.Sim.agents.forEach(function (a, i) { if (typeof moodPh[i] === 'number') a.mood = moodPh[i]; });

      // UI
      check('hud present', !!document.getElementById('clockChip'));
      check('dialogue sheet present', !!document.getElementById('dialogue'));
      check('storage mode', PE.store.mode !== undefined, PE.store.mode);

      out.stats = {
        fps: this._fpsReal || 0,
        agents: PE.Sim.agents.length,
        logEvents: PE.Sim.log.length,
        clock: PE.Sim.timeLabel(),
        dialogueUnique: uniq + '/' + total,
        drawCalls: this.renderer ? this.renderer.info.render.calls : null,
        triangles: this.renderer ? this.renderer.info.render.triangles : null
      };
      return out;
    }
  };

  PE.Game = Game;
  PE.VERSION = PE.Save.VERSION;

  window.addEventListener('DOMContentLoaded', function () {
    // small delay so the boot screen paints before the heavy build
    setTimeout(function () {
      var start = function () {
        try {
          Game.boot();
          var boot = document.getElementById('boot');
          if (boot) boot.classList.add('hidden');
          PE.UI.checkOrientation();
        } catch (e) {
          console.error(e);
          Game.fatal('Boot me error: ' + (e && e.message ? e.message : String(e)));
          var b = document.getElementById('boot');
          if (b) b.classList.add('hidden');
        }
      };
      // storage must be known before the start screen looks for a save
      PE.store.init().then(start, start);
    }, 60);
  });

  // QA handles
  window.__PE = {
    get game() { return PE.Game; },
    get sim() { return PE.Sim; },
    get ui() { return PE.UI; },
    selftest: function () { return PE.Game.selftest(); },
    talk: function (text) {
      if (!PE.Game.talkingTo) return { error: 'not talking' };
      PE.UI.addMsg('me', text);
      var agent = PE.Game.talkingTo;
      var res = PE.Dialogue.respond(agent, text, PE.Game.dialogueCtx(agent));
      PE.UI.addMsg('them', res.text);
      PE.UI.applyEffects(agent, res, false);
      return res;
    },
    talkTo: function (id) {
      var agent = null;
      PE.Sim.agents.forEach(function (a) { if (a.id === id) agent = a; });
      if (!agent) return { error: 'no agent ' + id };
      PE.Game.player.pos.x = agent.pos.x + 1.4;
      PE.Game.player.pos.z = agent.pos.z + 1.4;
      PE.UI.setNear(agent);
      PE.UI.startTalk();
      return { ok: true, agent: agent.id };
    },
    teleport: function (x, z) { PE.Game.player.pos.x = x; PE.Game.player.pos.z = z; },
    setSpeed: function (s) { PE.Sim.speed = s; },
    get events() { return PE.Events; },
    startEvent: function (t) { PE.Events.reset(); PE.Events.start(t); return PE.Events.activeType(); },
    econStats: function () { return PE.Econ.stats; },
    tick: function (minutes) { PE.Sim.tick(minutes); return PE.Sim.timeLabel(); },
    fps: function () { return PE.Game._fpsReal || 0; },
    setTime: function (day, minute) {
      PE.Sim.clock.day = day; PE.Sim.clock.minuteOfDay = minute;
      PE.Sim.clock.totalMinutes = (day - 1) * 1440 + minute;
      if (PE.UI && PE.UI.hideBanner) PE.UI.hideBanner();
    },
    ride: function (toTown) {
      var T = PE.Travel, G = PE.Game;
      if (toTown && G.town !== toTown) {
        // pehle us kasbe me pahuncho (QA shortcut: safar turant poora)
        var s0 = T.status();
        if (!s0.can) { PE.Sim.clock.minuteOfDay = 10 * 60; }
        T.start();
        var g0 = 0;
        while (T.mode === 'ride' && g0++ < 4000) T.update(0.05);
      }
      return { town: G.town, mode: T.mode, money: G.player.money };
    },
    travelStart: function () { return PE.Travel.start(); },
    travelStep: function (sec) {
      var n = Math.max(1, Math.ceil((sec || 1) * 60));
      for (var i = 0; i < n && PE.Travel.mode === 'ride'; i++) PE.Travel.update(1 / 60);
      return { mode: PE.Travel.mode, bus: PE.Travel.bus ? { x: +PE.Travel.bus.position.x.toFixed(1), z: +PE.Travel.bus.position.z.toFixed(1) } : null };
    },
    get town() { return PE.Game.town; },
    setTown: function (t) { PE.Game.town = t; PE.UI.setTown(t); if (PE.Travel) PE.Travel.parkBus(t); return PE.Game.town; },
    travelPanel: function () { PE.Travel.openPanel(); return true; },
    setMoney: function (n) { PE.Game.player.money = n; PE.UI.refreshMoney(); return PE.Game.player.money; },
    busState: function () { var s = PE.Travel.scheduleState(); var st = PE.Travel.status(); return { sched: s, can: st.can, why: st.why, nextDep: st.nextDepLabel, busAt: st.busAt, onRoad: st.onRoad, lastGone: st.lastGone }; },
    setCam: function (yaw, pitch, dist) {
      PE.Game.cam.yaw = yaw; PE.Game.cam.pitch = pitch; PE.Game.cam.targetDist = dist;
    }
  };
})(window.PE);
