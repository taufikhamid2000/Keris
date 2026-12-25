import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadShore } from "./shore.js";
const PARTS = [loadSwim, loadShip, loadShore];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
