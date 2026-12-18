// Detecção de frequência fundamental (autocorrelação normalizada).
// Alcança do baixo (B0 ~30,9 Hz) até o agudo do violino (E5 ~659 Hz).

let workX = new Float32Array(0);
let workCum = new Float64Array(0);
let workCorr = new Float64Array(0);

export function detectPitch(buf, sampleRate, minFreq = 30) {
  const N = buf.length;

  let rms = 0;
  for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / N);
  if (rms < 0.006) return { freq: 0, rms, clarity: 0 };

  // remove componente contínua
  let mean = 0;
  for (let i = 0; i < N; i++) mean += buf[i];
  mean /= N;
  if (workX.length !== N) workX = new Float32Array(N);
  const x = workX;
  for (let i = 0; i < N; i++) x[i] = buf[i] - mean;

  // energia acumulada (para normalizar em O(1))
  if (workCum.length !== N + 1) workCum = new Float64Array(N + 1);
  const cum = workCum;
  cum[0] = 0;
  for (let i = 0; i < N; i++) cum[i + 1] = cum[i] + x[i] * x[i];

  const minLag = Math.max(2, Math.floor(sampleRate / 1300)); // no máximo ~1300 Hz
  const maxLag = Math.min(Math.floor(N * 0.45), Math.floor(sampleRate / minFreq));
  if (maxLag <= minLag + 2) return { freq: 0, rms, clarity: 0 };

  if (workCorr.length < maxLag + 2) workCorr = new Float64Array(maxLag + 2);
  const corr = workCorr;
  corr.fill(0, 0, maxLag + 2);
  for (let lag = minLag; lag <= maxLag; lag++) {
    const n = N - lag;
    let s = 0;
    for (let i = 0; i < n; i++) s += x[i] * x[i + lag];
    const e1 = cum[n];
    const e2 = cum[N] - cum[lag];
    corr[lag] = s / Math.sqrt(e1 * e2 + 1e-12);
  }

  let maxR = -1;
  for (let lag = minLag; lag <= maxLag; lag++) if (corr[lag] > maxR) maxR = corr[lag];
  if (maxR < 0.55) return { freq: 0, rms, clarity: Math.max(0, maxR) };

  // escolhe o menor período (maior frequência) que já é quase tão bom quanto o pico
  // -> evita erro de oitava abaixo
  const threshold = maxR * 0.93;
  let chosen = -1;
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (corr[lag] < threshold) continue;
    if (corr[lag] >= corr[lag - 1] && corr[lag] >= corr[lag + 1]) { chosen = lag; break; }
  }
  if (chosen < 0) {
    for (let lag = minLag + 1; lag < maxLag; lag++) if (corr[lag] === maxR) { chosen = lag; break; }
  }
  if (chosen < 0) return { freq: 0, rms, clarity: Math.max(0, maxR) };

  // interpolação parabólica para precisão sub-amostra
  const y0 = corr[chosen - 1];
  const y1 = corr[chosen];
  const y2 = corr[chosen + 1];
  const denom = y0 - 2 * y1 + y2;
  const delta = denom !== 0 ? (0.5 * (y0 - y2)) / denom : 0;
  const period = chosen + Math.max(-0.5, Math.min(0.5, delta));

  return {
    freq: sampleRate / period,
    rms,
    clarity: Math.max(0, Math.min(1, maxR)),
  };
}

// Frequência de referência do Lá 4 (padrão 440 Hz; muda em Hz inteiros pelo app).
let refA4 = 440;

export function setReference(hz) {
  if (Number.isFinite(hz) && hz > 380 && hz < 500) refA4 = hz;
}

export function getReference() {
  return refA4;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function freqToNote(freq) {
  const midi = 69 + 12 * Math.log2(freq / refA4);
  const nearest = Math.round(midi);
  return {
    midi: nearest,
    name: NOTE_NAMES[((nearest % 12) + 12) % 12],
    octave: Math.floor(nearest / 12) - 1,
    cents: (midi - nearest) * 100,
  };
}

export function noteNameFromMidi(midi) {
  return {
    name: NOTE_NAMES[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
  };
}

export function midiToFreq(midi) {
  return refA4 * Math.pow(2, (midi - 69) / 12);
}

export function centsBetween(freq, targetFreq) {
  return 1200 * Math.log2(freq / targetFreq);
}
