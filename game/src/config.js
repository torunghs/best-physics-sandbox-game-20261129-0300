// RUNTUH! Bengkel Jembatan — constants: field size, physics tuning, tools,
// challenges and scoring. Nothing here touches the DOM.
export const FIELD = {
  width: 1280,
  height: 720,
  // The canyon: left cliff ends here, right cliff starts here.
  gapLeft: 430,
  gapRight: 850,
  cliffTop: 430,
  riverY: 640,
  groundY: 430,
};

export const STEP = 1 / 60;
export const GRAVITY = 980;
export const GRID = 20;
export const SNAP_DIST = 26;

// Budget: how many parts a player may place (keeps the scene readable and
// the simulation fast). Steel costs more than wood.
export const BUDGET = 60;
export const COST = { wood: 1, steel: 3, rope: 1, wheel: 2, ball: 2, crate: 2 };

// Break strain: a link snaps when stretched past rest * (1 + strain).
export const BREAK = { wood: 0.1, steel: 0.03, rope: 0.22, crate: 0.2 };
export const STRENGTH = { wood: 1, steel: 4, rope: 1, crate: 1 };

// Test ball: the load the bridge must carry (kg, shown in the HUD).
export const TEST_BALL_KG = 50;
export const TEST_BALL_R = 22;

export const TOOLS = [
  { id: 'wood', key: '1', name: 'Balok Kayu', cost: 1, hint: 'Seret dari satu titik ke titik lain' },
  { id: 'steel', key: '2', name: 'Balok Baja', cost: 3, hint: 'Kuat, mahal — untuk bentang panjang' },
  { id: 'rope', key: '3', name: 'Tali', cost: 1, hint: 'Hanya menahan tarikan, lentur' },
  { id: 'wheel', key: '4', name: 'Roda', cost: 2, hint: 'Klik untuk menaruh roda yang menggelinding' },
  { id: 'ball', key: '5', name: 'Bola Besi', cost: 2, hint: 'Klik untuk menjatuhkan beban berat' },
  { id: 'crate', key: '6', name: 'Peti', cost: 2, hint: 'Klik untuk menaruh peti' },
  { id: 'erase', key: '7', name: 'Hapus', cost: 0, hint: 'Klik bagian untuk menghapusnya' },
];

export const CHALLENGES = [
  { id: 'bridge', name: 'JEMBATAN JURANG', desc: 'Bangun jembatan, loloskan bola 50 kg.' },
  { id: 'tower', name: 'MENARA TINGGI', desc: 'Susun menara setinggi mungkin.' },
  { id: 'vehicle', name: 'KENDARAAN', desc: 'Rakit kendaraan, meluncur sejauh mungkin.' },
];

export const BEST_KEY = 'runtuh-bengkel-jembatan-best-v1';
