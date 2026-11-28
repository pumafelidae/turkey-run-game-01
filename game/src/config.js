// Gobble Dash — tuning constants, zones and layout. One job: numbers only.
export const VIEW = { width: 1280, height: 480, groundY: 400 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'gobble-dash-best-distance';
export const TOTAL_METERS = 1200;
export const PX_PER_METER = 4;
export const TOTAL_PX = TOTAL_METERS * PX_PER_METER; // 4800 world px
export const TURKEY = {
  width: 64, height: 56, runSpeed: 260, slideSpeed: 430, slideTime: 0.5,
  jumpSpeed: 640, gravity: 1650, accel: 2200,
};
export const FARMER = {
  width: 58, height: 92, patrolSpeed: 60, chaseSpeed: 278, searchSpeed: 110,
  sightRange: 320, catchRange: 42, slipTime: 2.0, searchTime: 1.5, loseTime: 2.0,
};
export const ZONES = [
  { name: 'FARMYARD', from: 0, to: 400, sky: '#f7c873', ground: '#8a6b3d', grass: '#7fae4e' },
  { name: 'BARN', from: 400, to: 800, sky: '#5a3a28', ground: '#6e4a2c', grass: '#4c3a26' },
  { name: 'KITCHEN', from: 800, to: 1200, sky: '#e8d9b0', ground: '#b08954', grass: '#c9c2b4' },
];
export const HAZARD = { knifeInterval: 2.4, knifeFallSpeed: 520, flameTelegraph: 0.6, flameBurn: 0.8, pumpkinSpeed: 190 };
export const PICKUP = { cornScore: 100, featherScore: 250, featherBoost: 3.0, nearMiss: 50 };
export function zoneAt(meters) {
  for (const z of ZONES) if (meters < z.to) return z;
  return ZONES[ZONES.length - 1];
}
