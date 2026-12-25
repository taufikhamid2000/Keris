import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
import { loadShore } from "./shore.js";
const PARTS = [loadSwim, loadShip, loadBoat, loadShore];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
