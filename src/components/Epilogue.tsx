"use client";

import { useEffect, useState } from "react";
import { EPILOGUE } from "@/game/epilogue";
import { isSkipKey } from "@/game/intro";
import type { Lang } from "@/game/i18n";
import { PAD_CONFIRM_EVENT } from "./useInput";
import { useT } from "./useT";

/** The win is already saved. Keep the jetty in view until the score panel opens. */
export default function Epilogue({ lang, hint, finish }: { lang: Lang; hint: string; finish: () => void }) {
  const t = useT(lang);
  const [index, setIndex] = useState(0);
  const line = EPILOGUE[index];
  useEffect(() => {
    let timer: number;
    function schedule() {
      clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(() => {
        if (index + 1 === EPILOGUE.length) finish();
        else setIndex(index + 1);
      }, line.ms);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [index, line, finish]);
  useEffect(() => {
    const skip = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.repeat || !isSkipKey(e.code))) return;
      e.preventDefault();
      finish();
    };
    window.addEventListener("keydown", skip);
    window.addEventListener(PAD_CONFIRM_EVENT, skip);
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener(PAD_CONFIRM_EVENT, skip);
    };
  }, [finish]);
  return (
    <div className="intro epilogue" role="region" aria-label={t("epilogue.title")} onClick={finish}>
      <div className="intro-bar top" />
      <div className="intro-bar bottom" />
      <div aria-live="polite">
        <p key={line.key} className="intro-caption">
          {line.note ? <small>{t(line.key)}</small> : t(line.key)}
        </p>
      </div>
      <button className="btn ghost intro-skip">{t("hud.intro.skip")}</button>
      {hint && <span className="intro-hint">{hint}</span>}
    </div>
  );
}
