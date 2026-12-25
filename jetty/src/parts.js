import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
const PARTS = [loadSwim, loadShip];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
