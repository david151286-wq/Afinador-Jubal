// Síntese de áudio do Jubal: todos os sons passam por um mesmo "canal master" com filtro e limitador,
// com ataques e finais suaves (sem degraus de volume) para não gerar estalos.

const buses = new WeakMap();
const waves = new WeakMap();

export function getBus(ctx) {
  let bus = buses.get(ctx);
  if (bus) return bus;
  bus = ctx.createGain();
  bus.gain.value = 0.85;
  const hp = ctx.createBiquadFilter(); // corta ruído abaixo do audível (evita "tum" de DC)
  hp.type = 'highpass';
  hp.frequency.value = 30;
  const limiter = ctx.createDynamicsCompressor(); // segura acordes e arpejos antes de passar de 0 dBFS
  limiter.threshold.value = -14;
  limiter.knee.value = 10;
  limiter.ratio.value = 10;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;
  const out = ctx.createGain();
  out.gain.value = 0.9;
  bus.connect(hp);
  hp.connect(limiter);
  limiter.connect(out);
  out.connect(ctx.destination);
  buses.set(ctx, bus);
  return bus;
}

function wave(ctx, kind) {
  let set = waves.get(ctx);
  if (!set) { set = {}; waves.set(ctx, set); }
  if (!set[kind]) {
    const imag = kind === 'pluck'
      ? [0, 1, 0.5, 0.26, 0.14, 0.08, 0.04, 0.02] // timbre de corda de violão
      : [0, 1, 0.2, 0.05]; // nota de referência: quase pura, boa para afinar
    set[kind] = ctx.createPeriodicWave(new Float32Array(imag.length), Float32Array.from(imag));
  }
  return set[kind];
}

// Nota dedilhada: ataque de 12 ms, brilho que vai sumindo e decaimento natural até zero.
export function pluck(ctx, freq, start, dur = 1.8, level = 0.2) {
  const t0 = Math.max(start, ctx.currentTime + 0.005); // nunca agenda no passado
  const end = t0 + dur;
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(wave(ctx, 'pluck'));
  osc.frequency.value = freq;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.5;
  lp.frequency.setValueAtTime(Math.min(Math.max(freq * 8, 2500), 8000), t0);
  lp.frequency.setTargetAtTime(Math.max(freq * 2.5, 900), t0, 0.3);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(level, t0 + 0.012);
  g.gain.setTargetAtTime(0, t0 + 0.012, Math.max(0.25, dur / 5));
  g.gain.setTargetAtTime(0, end - 0.08, 0.02); // fecha em zero antes de parar o oscilador

  osc.connect(lp);
  lp.connect(g);
  g.connect(getBus(ctx));
  osc.start(t0);
  osc.stop(end + 0.15);
  osc.onended = () => { osc.disconnect(); lp.disconnect(); g.disconnect(); };
}

// Nota contínua (nota de referência do afinador). Devolve um objeto com release() para soltar suave.
export function sustain(ctx, freq, level = 0.16) {
  const t0 = ctx.currentTime + 0.005;
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(wave(ctx, 'soft'));
  osc.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.setTargetAtTime(level, t0, 0.015);
  osc.connect(g);
  g.connect(getBus(ctx));
  osc.start(t0);
  let done = false;
  return {
    release() {
      if (done) return;
      done = true;
      const now = ctx.currentTime;
      g.gain.setTargetAtTime(0, now, 0.03);
      osc.stop(now + 0.3);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
    },
  };
}

// Clique do metrônomo: ataque de 3 ms e queda suave.
export function click(ctx, time, freq, peak) {
  const t = Math.max(time, ctx.currentTime + 0.002);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.003);
  g.gain.setTargetAtTime(0, t + 0.003, 0.014);
  osc.connect(g);
  g.connect(getBus(ctx));
  osc.start(t);
  osc.stop(t + 0.14);
  osc.onended = () => { osc.disconnect(); g.disconnect(); };
}
