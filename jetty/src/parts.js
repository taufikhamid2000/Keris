import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
const PARTS = [loadSwim, loadBoat];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
