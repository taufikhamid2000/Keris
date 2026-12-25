import { loadSwim } from "./swim.js";
import { loadShore } from "./shore.js";
const PARTS = [loadSwim, loadShore];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
