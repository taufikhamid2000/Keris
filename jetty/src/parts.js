import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
const PARTS = [loadSwim, loadShip, loadBoat];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
