// Tous les sons sont synthétisés à la volée : aucun fichier audio, donc rien à
// télécharger et tout fonctionne hors ligne.
//
// L'ensemble est accordé en ré majeur pour que les signaux s'enchaînent comme une
// phrase : trois bips sur le la (la tension), puis la résolution sur le ré —
// une cloche vers le haut pour le travail, deux notes de bois vers le bas pour le repos.

const D5 = 587.33;
const A5 = 880;
const D6 = 1174.66;
const FS6 = 1479.98;
const A6 = 1760;

function tone(ac, out, t, { f, to, type = 'sine', peak, attack = 0.003, hold = 0, decay = 0.1 }) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const end = t + attack + hold + decay;
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  if (hold) gain.gain.setValueAtTime(peak, t + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(end + 0.02);
}

// Le « tac » du marteau sur le métal : un souffle très court, filtré dans l'aigu.
const noiseCache = new WeakMap();
function noise(ac) {
  let buffer = noiseCache.get(ac);
  if (!buffer) {
    const length = Math.floor(ac.sampleRate * 0.06);
    buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 22222;
    for (let i = 0; i < length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    noiseCache.set(ac, buffer);
  }
  return buffer;
}

function strike(ac, out, t, peak) {
  const src = ac.createBufferSource();
  const band = ac.createBiquadFilter();
  const gain = ac.createGain();
  src.buffer = noise(ac);
  band.type = 'bandpass';
  band.frequency.value = 3800;
  band.Q.value = 0.9;
  gain.gain.setValueAtTime(peak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  src.connect(band).connect(gain).connect(out);
  src.start(t);
  src.stop(t + 0.05);
}

// Cloche de ring : des partiels légèrement faux entre eux, les aigus qui
// s'éteignent d'abord, et deux fondamentales à peine désaccordées pour le battement.
function bell(ac, out, t, { f, peak = 0.3, ring = 1.4 }) {
  const partials = [
    [0.5, 0.2, 1.1],
    [1, 1, 1],
    [1.004, 0.45, 0.95],
    [2, 0.5, 0.6],
    [2.76, 0.3, 0.42],
    [4.07, 0.17, 0.3],
    [5.4, 0.1, 0.2],
  ];
  for (const [ratio, amp, life] of partials) {
    tone(ac, out, t, { f: f * ratio, peak: peak * amp, attack: 0.002, decay: ring * life });
  }
  strike(ac, out, t, peak * 0.6);
}

// Lame de bois frappée à la mailloche : la fondamentale et un harmonique bref.
function mallet(ac, out, t, { f, peak = 0.34, ring = 0.42 }) {
  tone(ac, out, t, { f, peak, attack: 0.003, decay: ring });
  tone(ac, out, t, { f: f * 2, peak: peak * 0.16, attack: 0.003, decay: ring * 0.5 });
  tone(ac, out, t, { f: f * 4, peak: peak * 0.2, attack: 0.002, decay: ring * 0.16 });
}

function click(ac, out, t, f) {
  tone(ac, out, t, { f, to: f * 0.62, peak: 0.16, attack: 0.001, decay: 0.035 });
}

export const VOICES = {
  // Les trois dernières secondes d'une phase.
  pip: {
    length: 0.13,
    play(ac, out, t) {
      tone(ac, out, t, { f: A5, peak: 0.44, hold: 0.05, decay: 0.06 });
      tone(ac, out, t, { f: A5 * 2, type: 'triangle', peak: 0.13, hold: 0.04, decay: 0.05 });
    },
  },
  // Début de la préparation : deux notes qui montent, « en place ».
  prep: {
    length: 0.7,
    play(ac, out, t) {
      mallet(ac, out, t, { f: D5 });
      mallet(ac, out, t + 0.14, { f: A5 });
    },
  },
  // Début du travail : un coup de cloche franc.
  work: {
    length: 1.7,
    play(ac, out, t) {
      bell(ac, out, t, { f: D6, peak: 0.3, ring: 1.5 });
      bell(ac, out, t, { f: A6, peak: 0.12, ring: 0.9 });
    },
  },
  // Début du repos : deux notes qui redescendent.
  rest: {
    length: 0.8,
    play(ac, out, t) {
      mallet(ac, out, t, { f: A5, ring: 0.36 });
      mallet(ac, out, t + 0.16, { f: D5, peak: 0.4, ring: 0.6 });
    },
  },
  // Fin de séance : trois coups de cloche, le dernier en accord.
  done: {
    length: 3,
    play(ac, out, t) {
      bell(ac, out, t, { f: D6, peak: 0.28, ring: 0.5 });
      bell(ac, out, t + 0.21, { f: D6, peak: 0.28, ring: 0.5 });
      bell(ac, out, t + 0.42, { f: D6, peak: 0.26, ring: 2.4 });
      bell(ac, out, t + 0.42, { f: FS6, peak: 0.11, ring: 2 });
      bell(ac, out, t + 0.42, { f: A6, peak: 0.09, ring: 1.7 });
    },
  },
  pause: {
    length: 0.3,
    play(ac, out, t) {
      mallet(ac, out, t, { f: D5, peak: 0.3, ring: 0.22 });
    },
  },
  resume: {
    length: 0.3,
    play(ac, out, t) {
      mallet(ac, out, t, { f: A5, peak: 0.3, ring: 0.22 });
    },
  },
  // Retours tactiles des réglages.
  up: { length: 0.06, play: (ac, out, t) => click(ac, out, t, 1900) },
  down: { length: 0.06, play: (ac, out, t) => click(ac, out, t, 1400) },
  key: { length: 0.06, play: (ac, out, t) => click(ac, out, t, 1650) },
};

// Sortie : un compresseur pour que les bips passent au-dessus de la musique,
// puis un écrêtage doux pour ne jamais saturer le haut-parleur du téléphone.
function master(ac, destination) {
  const input = ac.createGain();
  // On pousse fort dans le compresseur : c'est lui, puis l'écrêtage, qui tiennent le plafond.
  input.gain.value = 1.7;
  const comp = ac.createDynamicsCompressor();
  const shaper = ac.createWaveShaper();
  const curve = new Float32Array(1025);
  const drive = 1.5;
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.tanh(drive * x) / Math.tanh(drive);
  }
  comp.threshold.value = -16;
  comp.knee.value = 8;
  comp.ratio.value = 6;
  comp.attack.value = 0.003;
  comp.release.value = 0.15;
  shaper.curve = curve;
  shaper.oversample = '2x';
  const level = ac.createGain();
  level.gain.value = 0.92;
  input.connect(comp).connect(shaper).connect(level).connect(destination);
  return input;
}

/** Rend un son hors du temps réel, pour en vérifier le niveau sans l'écouter. */
export async function render(name, sampleRate = 44100) {
  const voice = VOICES[name];
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const ac = new Offline(1, Math.ceil(sampleRate * (voice.length + 0.3)), sampleRate);
  voice.play(ac, master(ac, ac.destination), 0.01);
  return (await ac.startRendering()).getChannelData(0);
}

export function createSound() {
  let ac = null;
  let input = null;
  let enabled = true;
  const pending = new Set();

  function context() {
    if (ac) return ac;
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return null;
    // iPhone : on se mélange à la musique en cours au lieu de la couper.
    // Contrepartie imposée par iOS : les sons suivent le bouton silencieux.
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    } catch { /* API absente ou refusée : comportement par défaut */ }
    ac = new Ctx({ latencyHint: 'interactive' });
    input = master(ac, ac.destination);
    return ac;
  }

  function schedule(name, delay) {
    const voice = VOICES[name];
    if (!voice) return;
    // Avec des écouteurs Bluetooth le son sort en retard : on le lance d'autant plus tôt.
    const latency = Math.min(0.2, ac.outputLatency || 0);
    const wait = Math.max(0, delay - latency);
    const t = ac.currentTime + wait + 0.005;
    const bus = ac.createGain();
    bus.connect(input);
    voice.play(ac, bus, t);
    const entry = { bus, t };
    pending.add(entry);
    setTimeout(() => {
      bus.disconnect();
      pending.delete(entry);
    }, (wait + voice.length + 0.4) * 1000);
  }

  return {
    get enabled() {
      return enabled;
    },
    set enabled(value) {
      enabled = Boolean(value);
      if (!enabled) this.cancelPending();
    },

    /** À appeler pendant un geste de l'utilisateur : le navigateur n'autorise le son qu'à ce moment-là. */
    unlock() {
      if (!enabled) return;
      const c = context();
      if (c && c.state !== 'running') c.resume().catch(() => {});
    },

    /** Joue un son, tout de suite ou dans `delay` secondes (calé sur l'horloge audio, précis à l'échantillon). */
    play(name, delay = 0) {
      if (!enabled) return;
      const c = context();
      if (!c) return;
      if (c.state === 'running') {
        schedule(name, delay);
        return;
      }
      // Contexte endormi (premier geste, retour d'arrière-plan) : on le réveille,
      // et on ne joue que si ça revient vite — pas de salve de sons en retard.
      const asked = performance.now();
      c.resume()
        .then(() => {
          const late = (performance.now() - asked) / 1000;
          if (late < 0.5 && enabled) schedule(name, Math.max(0, delay - late));
        })
        .catch(() => {});
    },

    /** Annule les sons programmés qui n'ont pas encore commencé (mise en pause). */
    cancelPending() {
      if (!ac) return;
      for (const entry of pending) {
        if (entry.t > ac.currentTime + 0.01) {
          entry.bus.disconnect();
          pending.delete(entry);
        }
      }
    },
  };
}
