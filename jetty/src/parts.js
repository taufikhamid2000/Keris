import { loadShip } from "./ship.js";
import { loadSwim } from "./swim.js";
import { loadBoat } from "./boat.js";
import { loadShore } from "./shore.js";
import { loadIstana } from "./istana.js";
import { loadHousehold } from "./household.js";
import { loadLockup } from "./lockup.js";
import { loadThief } from "./thief.js";
import { loadKitol } from "./kitol.js";
import { loadWanted } from "./wanted.js";
import { loadRide } from "./ride.js";
import { loadMasjid } from "./masjid.js";
import { loadRocks } from "./rocks.js";
const PARTS = [loadSwim, loadShip, loadBoat, loadShore, loadIstana, loadHousehold, loadLockup, loadThief, loadKitol, loadWanted, loadRide, loadMasjid, loadRocks];

export const loadParts = (kit) => Promise.all(PARTS.map((load) => load(kit)));
