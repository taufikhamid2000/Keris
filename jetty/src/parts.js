import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
import { loadShore } from "./shore.js";
import { loadWanted } from "./wanted.js";
const PARTS = [loadSwim, loadShip, loadBoat, loadShore, loadWanted];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
