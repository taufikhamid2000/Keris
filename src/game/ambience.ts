// The town and the player's actions share one audio device and one noise buffer.
import type { Game } from "./engine";
import { CUE_RATE, CUE_SECONDS, FIRST_STEP, renderCue } from "./gameplayAudio";
import { ACTION_SECONDS, renderAction } from "./actionSounds";
import { MOVE_SECONDS, renderMove } from "./moveSounds";
import { chooseVoice, isStep, VOICES, type GameCue } from "./cueMix";
import { crowdSound, MURMUR, renderMurmur } from "./murmur";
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

  // Render before starting the loops, which can detach the noise buffer's sample view.
  const sounds = {} as Record<GameCue, AudioBuffer>;
  function cache<T extends GameCue>(seconds: Record<T, number>, render: (cue: T, out: Float32Array, noise: Float32Array) => void) {
    for (const cue of Object.keys(seconds) as T[]) {
      const buffer = ctx.createBuffer(1, Math.round(seconds[cue] * CUE_RATE), CUE_RATE);
      render(cue, buffer.getChannelData(0), samples);
      sounds[cue] = buffer;
    }
  }
  cache(CUE_SECONDS, renderCue);
  cache(ACTION_SECONDS, renderAction);
  cache(MOVE_SECONDS, renderMove);
  // The town's talk, made a voice at a time as the mix ticks (with noise of its own to keep). Then one loop is heard
  // twice at two speeds, so it is never the same six seconds.
  const talk = new Float32Array(MURMUR.seconds * MURMUR.rate);
  let voicing: Generator<void, void> | null = renderMurmur(talk, samples.slice(0, 40000));
  const murmur = ctx.createGain();
  murmur.gain.value = 0;
  const murmurPan = ctx.createStereoPanner();
  murmur.connect(murmurPan).connect(ctx.destination);
  function voiceTown() {
    if (!voicing?.next().done) return;
    voicing = null;
    const buffer = ctx.createBuffer(1, talk.length, MURMUR.rate);
    buffer.getChannelData(0).set(talk);
    for (const [rate, offset] of [[1, 0], [0.87, 2.7]]) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = rate;
      source.connect(murmur);
      source.start(0, offset);
    }
  }
  const wind = layer("lowpass", 280, 0);
  const water = layer("bandpass", 680, 1);
  const rain = layer("highpass", 1600, 2);

  // One shared compressor catches overlapping transients without ducking the town.
  const bus = ctx.createDynamicsCompressor();
  bus.threshold.value = -6;
  bus.knee.value = 3;
  bus.ratio.value = 16;
  bus.attack.value = 0.001;
  bus.release.value = 0.08;
  bus.connect(ctx.destination);
  const voices = Array.from({ length: VOICES }, () => {
    const gain = ctx.createGain();
    gain.connect(bus);
    return { gain, source: null as AudioBufferSourceNode | null, cue: null as GameCue | null, until: 0 };
  });
  function silence() {
    for (const channel of voices) {
      channel.source?.stop();
      channel.source = null;
      channel.cue = null;
    }
  }
  game.stepPhase = FIRST_STEP;
  game.playCue = (cue, volume = 1) => {
    if (volume <= 0 || game.phase !== "playing" || document.hidden || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const slot = chooseVoice(voices, cue, now);
    if (slot < 0) return;
    const channel = voices[slot];
    try {
      channel.source?.stop();
      const source = ctx.createBufferSource();
      source.buffer = sounds[cue];
      const rate = isStep(cue) ? 0.93 + Math.random() * 0.14 : 1;
      source.playbackRate.value = rate;
      channel.gain.gain.value = volume;
      source.connect(channel.gain);
      source.start();
      channel.source = source;
      channel.cue = cue;
      channel.until = now + sounds[cue].duration / rate;
    } catch {
      // A device that stops accepting sources must not interrupt the game.
      game.playCue = undefined;
    }
  };
  const wet = (x: number, z: number) => game.world ? game.world.waterLevel(x, z) !== null : game.waterAt(x, z);
  function mix() {
    const t = ctx.currentTime;
    if (game.phase !== "playing" || document.hidden) {
      silence();
      for (const gain of [wind.gain, water.gain, rain.gain, murmur.gain]) gain.setTargetAtTime(0, t, 0.04);
      return;
    }
    voiceTown();
    const shore = waterSound(game.p, game.camYaw, wet);
    const dive = game.swim?.under;
    wind.gain.setTargetAtTime(dive ? 0.16 : 0.055 + 0.018 * Math.sin(t * 0.63), t, 0.4);
    rain.gain.setTargetAtTime(game.world && !dive ? game.weather.rain * 0.045 : 0, t, 0.25);
    const swell = 0.14 + 0.05 * Math.sin(t * 1.7);
    water.gain.setTargetAtTime(dive ? 0.035 : shore.volume * swell, t, 0.25);
    water.pan.setTargetAtTime(shore.pan, t, 0.25);
    const crowd = crowdSound(game.p, game.camYaw, [...(game.crowd?.people ?? []), ...(game.homes?.people ?? [])], game.skyLook?.dark ?? 0);
    murmur.gain.setTargetAtTime(dive ? 0 : crowd.volume * 0.16, t, 0.6);
    murmurPan.pan.setTargetAtTime(crowd.pan, t, 0.6);
  }
  mix();
  document.addEventListener("visibilitychange", mix);
  const timer = window.setInterval(mix, 200);
  return () => {
    game.playCue = undefined;
    silence();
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
