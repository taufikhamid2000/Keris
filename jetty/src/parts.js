import { loadSwim } from "./swim.js";
const PARTS = [loadSwim];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
