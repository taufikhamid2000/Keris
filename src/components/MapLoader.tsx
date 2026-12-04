"use client";

import type { LoadView } from "@/game/loadProgress";
import type { Lang } from "@/game/i18n";
import { useT } from "./useT";

/**
 * A loading bar. `pct` undefined: nothing to count yet, so a light runs along it. It moves by transform only, so it
 * keeps moving while the page is busy building the map.
 */
export function Bar({ label, pct }: { label: string; pct?: number }) {
  return (
    <div className="load" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <p>
        <span>{label}</span>
        {pct !== undefined && <b>{pct}%</b>}
      </p>
      <div className={`load-bar${pct === undefined ? " wait" : ""}`}>
        <i style={pct === undefined ? undefined : { transform: `scaleX(${pct / 100})` }} />
        <u />
      </div>
    </div>
  );
}

/** The map's loader on the splash and start screens: towards being able to walk, then the far places, then gone. */
export default function MapLoader({ load, booting, lang }: { load: LoadView | null; /** the game itself is not up yet */ booting: boolean; lang: Lang }) {
  const t = useT(lang);
  if (booting) return <Bar label={t("hud.loading")} />;
  if (!load || load.done) return null;
  if (load.failed) return <p className="load-note">{t("play.world.failed")}</p>;
  if (load.playable) return <Bar label={t("play.load.far")} pct={load.all} />;
  return <Bar label={t(`play.load.${load.stage}`)} pct={load.ready} />;
}
