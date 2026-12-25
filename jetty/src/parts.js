import { loadShore } from "./shore.js";

const PARTS = [loadShore];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
