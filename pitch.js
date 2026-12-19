// Detecção de frequência fundamental (autocorrelação normalizada).
// Alcança do baixo de 5 cordas (B0 ~30,9 Hz) até o agudo do violino (E5 ~659 Hz).

let REF = 440; // frequência do Lá central (A4), ajustável
export function setReference(hz) { REF = hz; }

// buffers reaproveitados entre chamadas (evita coleta de lixo a cada quadro)
let bufX = null;
let bufCum = null;
let bufCorr = null;
function ensure(N, L) {
  if (!bufX || bufX.length !== N) { bufX = new Float32Array(N); bufCum = new Float64Array(N + 1); }
  if (!bufCorr || bufCorr.length < L) bufCorr = new Float64Array(L);
}

export function detectPitch(buf, sampleRate, minFreq = 30, maxFreq = 1300) {
  const N = buf.length;

  let rms = 0;
  for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / N);
  if (rms < 0.006) return { freq: 0, rms, clarity: 0 };

  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(Math.floor(N * 0.45), Math.floor(sampleRate / minFreq));
  if (maxLag <= minLag + 2) return { freq: 0, rms, clarity: 0 };
  ensure(N, maxLag + 2);
  const x = bufX;
  const cum = bufCum;
  const corr = bufCorr;

  let mean = 0;
  for (let i = 0; i < N; i++) mean += buf[i];
  mean /= N;
  for (let i = 0; i < N; i++) x[i] = buf[i] - mean;

  cum[0] = 0;
  for (let i = 0; i < N; i++) cum[i + 1] = cum[i] + x[i] * x[i];

  for (let lag = minLag; lag <= maxLag; lag++) {
    const n = N - lag;
    let s = 0;
    for (let i = 0; i < n; i++) s += x[i] * x[i + lag];
    corr[lag] = s / Math.sqrt(cum[n] * (cum[N] - cum[lag]) + 1e-12);
  }

  let maxR = -1;
  for (let lag = minLag; lag <= maxLag; lag++) if (corr[lag] > maxR) maxR = corr[lag];
  if (maxR < 0.55) return { freq: 0, rms, clarity: Math.max(0, maxR) };

  // menor período que já é quase tão bom quanto o pico: evita erro de oitava abaixo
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

  const y0 = corr[chosen - 1];
  const y1 = corr[chosen];
  const y2 = corr[chosen + 1];
  const denom = y0 - 2 * y1 + y2;
  const delta = denom !== 0 ? (0.5 * (y0 - y2)) / denom : 0;
  const period = chosen + Math.max(-0.5, Math.min(0.5, delta));

  return { freq: sampleRate / period, rms, clarity: Math.max(0, Math.min(1, maxR)) };
}

export function freqToNote(freq) {
  const midi = 69 + 12 * Math.log2(freq / REF);
  const nearest = Math.round(midi);
  return { midi: nearest, octave: Math.floor(nearest / 12) - 1, cents: (midi - nearest) * 100 };
}

export function midiToFreq(midi) {
  return REF * Math.pow(2, (midi - 69) / 12);
}

export function centsBetween(freq, targetFreq) {
  return 1200 * Math.log2(freq / targetFreq);
}
