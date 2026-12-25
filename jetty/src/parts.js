import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
import { loadShore } from "./shore.js";
import { loadIstana } from "./istana.js";
const PARTS = [loadSwim, loadShip, loadBoat, loadShore, loadIstana];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
