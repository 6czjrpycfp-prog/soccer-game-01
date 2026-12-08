// Aurora Derby — pitch geometry, teams, cup ladder and tuning constants.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 96, right: 1184, top: 124, bottom: 616 };
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.midX = (PITCH.left + PITCH.right) / 2;
PITCH.midY = (PITCH.top + PITCH.bottom) / 2;
export const GOAL = { mouthHalf: 58, depth: 30, postRadius: 5 };

export const HALF_SECONDS = 95;          // real seconds per half
export const CLOCK_PER_HALF = 45 * 60;   // match-clock seconds per half
export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const HOME_TEAM = {
  id: 'aurora', name: 'Aurora City', short: 'AUR',
  kit: '#12b5a5', kitDark: '#0a6e66', shorts: '#f4fbf9', socks: '#0a6e66',
  keeperKit: '#ffd23f',
  players: [
    { role: 'GK', name: 'Sanna', number: 1, home: [0.045, 0.50], skin: '#f2c79b', hair: '#3a2415' },
    { role: 'DF', name: 'Milo', number: 4, home: [0.24, 0.50], skin: '#8a5a3b', hair: '#14100c' },
    { role: 'MF', name: 'June', number: 8, home: [0.40, 0.30], skin: '#f6d7b8', hair: '#b5541e' },
    { role: 'MF', name: 'Theo', number: 10, home: [0.40, 0.70], skin: '#6e452a', hair: '#0d0d0d' },
    { role: 'ST', name: 'Rin', number: 9, home: [0.60, 0.50], skin: '#eec39a', hair: '#20242e' },
  ],
};

// The Aurora Cup ladder: three floodlit nights, each side sharper than the last.
export const CUP_ROUNDS = [
  {
    stage: 'Quarter-final', venue: 'Harbour Lights Ground',
    team: {
      id: 'harbor', name: 'Harbour Athletic', short: 'HAR',
      kit: '#3f7fbf', kitDark: '#26507e', shorts: '#16283d', socks: '#3f7fbf',
      keeperKit: '#e4572e',
      players: [
        { role: 'GK', name: 'Bram', number: 1, home: [0.955, 0.50], skin: '#eec39a', hair: '#5a3a1a' },
        { role: 'DF', name: 'Odo', number: 5, home: [0.76, 0.50], skin: '#6e452a', hair: '#0d0d0d' },
        { role: 'MF', name: 'Pell', number: 6, home: [0.60, 0.32], skin: '#f2c79b', hair: '#2c2c34' },
        { role: 'MF', name: 'Sef', number: 7, home: [0.60, 0.68], skin: '#8a5a3b', hair: '#14100c' },
        { role: 'ST', name: 'Marlo', number: 11, home: [0.42, 0.50], skin: '#f6d7b8', hair: '#8a6a2a' },
      ],
    },
    skill: { speed: 0.92, press: 0.55, shoot: 0.62, keeper: 0.60, passError: 0.16 },
  },
  {
    stage: 'Semi-final', venue: 'Emberworks Arena',
    team: {
      id: 'ember', name: 'Ember Rovers', short: 'EMB',
      kit: '#f59e0b', kitDark: '#9a6206', shorts: '#1c1710', socks: '#f59e0b',
      keeperKit: '#7c3aed',
      players: [
        { role: 'GK', name: 'Voss', number: 1, home: [0.955, 0.50], skin: '#8a5a3b', hair: '#0d0d0d' },
        { role: 'DF', name: 'Kett', number: 3, home: [0.76, 0.50], skin: '#f2c79b', hair: '#3a2415' },
        { role: 'MF', name: 'Ilya', number: 8, home: [0.60, 0.30], skin: '#eec39a', hair: '#20242e' },
        { role: 'MF', name: 'Noor', number: 10, home: [0.60, 0.70], skin: '#6e452a', hair: '#14100c' },
        { role: 'ST', name: 'Dario', number: 9, home: [0.42, 0.50], skin: '#f6d7b8', hair: '#b5541e' },
      ],
    },
    skill: { speed: 1.0, press: 0.75, shoot: 0.74, keeper: 0.74, passError: 0.10 },
  },
  {
    stage: 'The Final', venue: 'Aurora Bowl',
    team: {
      id: 'comets', name: 'Royal Comets', short: 'ROY',
      kit: '#e33e5a', kitDark: '#8f1f36', shorts: '#fdf3f5', socks: '#8f1f36',
      keeperKit: '#22c55e',
      players: [
        { role: 'GK', name: 'Astra', number: 1, home: [0.955, 0.50], skin: '#f6d7b8', hair: '#e8e3d5' },
        { role: 'DF', name: 'Cato', number: 4, home: [0.76, 0.50], skin: '#6e452a', hair: '#0d0d0d' },
        { role: 'MF', name: 'Vega', number: 8, home: [0.60, 0.30], skin: '#f2c79b', hair: '#20242e' },
        { role: 'MF', name: 'Orin', number: 10, home: [0.60, 0.70], skin: '#8a5a3b', hair: '#14100c' },
        { role: 'ST', name: 'Lyra', number: 9, home: [0.42, 0.50], skin: '#eec39a', hair: '#5a3a1a' },
      ],
    },
    skill: { speed: 1.08, press: 0.92, shoot: 0.86, keeper: 0.88, passError: 0.06 },
  },
];

export const COMMENTARY = {
  kickoff: ['Under the lights and away we go!', 'The Aurora Cup crowd finds its voice.'],
  pass: ['Neat triangles in midfield.', 'They are stroking it about nicely.', 'Patient build-up, looking for the gap.'],
  through: ['Threaded through the line!', 'What a ball that is — split them open!'],
  shot: ['He lets fly!', 'Struck with real venom!', 'The crowd rises as it flies…'],
  save: ['What a stop! The keeper read it all the way!', 'Tipped round the post — superb goalkeeping!'],
  post: ['Off the woodwork! So close!', 'It rattles the post and stays out!'],
  tackle: ['Crunching challenge, and the ball is theirs!', 'Won back with a perfectly timed tackle.'],
  goal: ['GOAL! The net bulges and the stand erupts!', 'Buried! Absolutely buried!'],
  out: ['Out of play — they will restart quickly.'],
  half: ['Half-time under a green sky.'],
  full: ['Full-time! The floodlights hum over a famous night.'],
};

export function pitchPoint(nx, ny) {
  return { x: PITCH.left + nx * PITCH.width, y: PITCH.top + ny * PITCH.height };
}
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function lerp(a, b, t) { return a + (b - a) * t; }
