const PARTS = [];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
