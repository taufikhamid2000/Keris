import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
import { loadShore } from "./shore.js";
import { loadRide } from "./ride.js";
const PARTS = [loadSwim, loadShip, loadBoat, loadShore, loadRide];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
