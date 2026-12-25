import { loadShip } from "./ship.js";
const PARTS = [
  loadShip,
];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
