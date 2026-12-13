// A small procedural soundscape. No fetched samples or work on the render loop.
import type { Game } from "./engine";
import { waterSound } from "./soundscape";

function start(ctx: AudioContext, game: Game) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function layer(type: BiquadFilterType, hz: number, offset: number) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const pan = ctx.createStereoPanner();
    source.connect(filter).connect(gain).connect(pan).connect(ctx.destination);
    source.start(0, offset);
    return { gain: gain.gain, pan: pan.pan };
  }

  const wind = layer("lowpass", 280, 0);
  const water = layer("bandpass", 680, 1);
  const rain = layer("highpass", 1600, 2);
  const wet = (x: number, z: number) => game.world ? game.world.waterLevel(x, z) !== null : game.waterAt(x, z);
  function mix() {
    const t = ctx.currentTime;
    if (game.phase !== "playing" || document.hidden) {
      for (const channel of [wind, water, rain]) channel.gain.setTargetAtTime(0, t, 0.04);
      return;
    }
    const shore = waterSound(game.p, game.camYaw, wet);
    const dive = game.swim?.under;
    wind.gain.setTargetAtTime(dive ? 0.16 : 0.055 + 0.018 * Math.sin(t * 0.63), t, 0.4);
    rain.gain.setTargetAtTime(game.world && !dive ? game.weather.rain * 0.045 : 0, t, 0.25);
    const swell = 0.14 + 0.05 * Math.sin(t * 1.7);
    water.gain.setTargetAtTime(dive ? 0.035 : shore.volume * swell, t, 0.25);
    water.pan.setTargetAtTime(shore.pan, t, 0.25);
  }
  mix();
  document.addEventListener("visibilitychange", mix);
  const timer = window.setInterval(mix, 200);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", mix);
  };
}

/** Start only on a gesture and close the audio device when disabled or the game is replaced. */
export function listenToTown(game: Game) {
  if (typeof AudioContext === "undefined") return;
  let ctx: AudioContext | undefined;
  let stop: (() => void) | undefined;
  function enable() {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        stop = start(ctx, game);
      }
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    } catch {
      // A blocked or incomplete Web Audio implementation should never stop play.
      dispose();
    }
  }
  function dispose() {
    window.removeEventListener("pointerdown", enable);
    window.removeEventListener("keydown", enable);
    stop?.();
    if (ctx) void ctx.close().catch(() => {});
  }
  window.addEventListener("pointerdown", enable);
  window.addEventListener("keydown", enable);
  return dispose;
}
