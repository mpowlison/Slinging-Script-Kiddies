import type { Material } from './levels'
// Fracture threshold, density in grams per logical square pixel, restitution.
export const materials: Record<Material, [number, number, number]> = {
  cell: [2.5, 0.0012, 0.22],
  weight: [42, 0.006, 0.22],
  gable: [5, 0.0015, 0.14],
  ground: [Infinity, 1, 0.18],
  box: [1.9, 0.00045, 0.08],
  glass: [1.6, 0.0009, 0.05],
  wood: [4.4, 0.00125, 0.12],
  rack: [6, 0.0024, 0.1],
  metal: [10, 0.0031, 0.18],
  shield: [2, 0.001, 0.32],
  coffee: [2.1, 0.0011, 0.25],
  printer: [2.9, 0.0016, 0.15],
  duck: [1.7, 0.0008, 0.91],
  data: [2, 0.001, 0.3],
  enemy: [2.65, 0.0014, 0.22],
  buoy: [Infinity, 0.001, 1.23],
  lift: [Infinity, 1, 0.86],
  swing: [Infinity, 1, 0.88],
  hero: [Infinity, 0.004, 0.43],
  vendor: [Infinity, 0.005, 0.2],
  chair: [Infinity, 0.002, 0.6],
  officeChair: [36, 0.0016, 0.12],
  phone: [1.8, 0.0012, 0.15],
  sprinkler: [Infinity, 1, 0.1],
  shredder: [Infinity, 1, 0],
  ac: [Infinity, 1, 0.1],
  ups: [2.5, 0.0012, 0.22],
  giant: [Infinity, 0.003, 0.83],
  paper: [Infinity, 0.004, 0.35],
}
export const circular = new Set<Material>(['duck', 'buoy', 'hero', 'enemy', 'giant', 'chair', 'weight'])
export const ammunition = new Set<Material>(['hero', 'vendor', 'chair', 'giant', 'paper'])
export const cellRange = 245
export const sprayRadius = 150
export const ventHeight = 260
export const ventRadius = 84
export const fuseTicks = 108
export const words = [
  'BOOM!',
  'BONK!',
  'CTRL+ALT+DEFEAT!',
  'KAPOW!',
  'REBOOTED!',
  'DENIED!',
  'PATCHED!',
  'YEET!',
  '404!',
  'UNSUBSCRIBED!',
  'DECOMMISSIONED!',
  'ESCALATED!',
]
