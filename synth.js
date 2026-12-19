// Síntese de notas de violão e piano, calculadas em JavaScript e tocadas como buffers.
// Tudo roda no aparelho, sem arquivos de áudio.

const TWO_PI = Math.PI * 2;

// gerador pseudoaleatório simples e determinístico (a mesma nota soa sempre igual)
function makeRandom(seed) {
  let s = (Math.floor(seed * 1000) ^ 0x9e3779b9) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296 - 0.5;
  };
}

function normalize(out, peak = 0.95) {
  let max = 0;
  for (let i = 0; i < out.length; i++) {
    const v = Math.abs(out[i]);
    if (v > max) max = v;
  }
  if (max > 0) {
    const k = peak / max;
    for (let i = 0; i < out.length; i++) out[i] *= k;
  }
  return out;
}

/* ---------------- cordas dedilhadas (Karplus-Strong) ---------------- */

// Modelo físico simples de uma corda: um laço de atraso com perda. O comprimento do laço
// dá a afinação; o filtro de média apaga os agudos aos poucos, como numa corda de verdade.
function karplus(freq, sampleRate, seconds, o) {
  const len = Math.max(1, Math.ceil(seconds * sampleRate));
  const out = new Float32Array(len);
  const rand = makeRandom(freq + (o.seed || 0));

  // atraso total do laço = período. O filtro de média gasta 0,5 amostra;
  // um filtro passa-tudo ajusta a parte fracionária para a afinação ficar exata.
  const delay = sampleRate / freq - 0.5;
  const N = Math.max(2, Math.floor(delay - 0.5));
  const frac = delay - N;
  const C = (1 - frac) / (1 + frac);

  // excitação: ruído suavizado (palheta/dedo) com efeito da posição do toque na corda
  const line = new Float64Array(N);
  for (let i = 0; i < N; i++) line[i] = rand();
  const a = o.smooth;
  for (let i = 1; i < N; i++) line[i] = a * line[i] + (1 - a) * line[i - 1];
  const k = Math.max(1, Math.round(N * o.pick));
  const shaped = new Float64Array(N);
  for (let i = 0; i < N; i++) shaped[i] = line[i] - o.comb * line[(i + k) % N];
  line.set(shaped);

  const t60 = o.t60(freq);
  const g = Math.min(0.9995, Math.exp(Math.log(0.001) / (freq * t60)));

  let idx = 0;
  let prevX = 0;
  let prevAvg = 0;
  let prevAp = 0;
  for (let n = 0; n < len; n++) {
    const x = line[idx];
    out[n] = x;
    const avg = 0.5 * (x + prevX);
    prevX = x;
    const ap = C * avg + prevAvg - C * prevAp;
    prevAvg = avg;
    prevAp = ap;
    line[idx] = ap * g;
    idx += 1;
    if (idx >= N) idx = 0;
  }
  return out;
}

// Violão: corda de aço/nylon com um pouco de "corpo" de caixa acústica.
export function renderGuitar(freq, sampleRate, seconds) {
  const out = karplus(freq, sampleRate, seconds, {
    smooth: 0.55, pick: 0.14, comb: 0.75, t60: (f) => Math.max(1.8, 5.2 - f / 220),
  });
  let lp = 0;
  const a = Math.min(0.95, (TWO_PI * 900) / (TWO_PI * 900 + sampleRate));
  for (let n = 0; n < out.length; n++) {
    lp += a * (out[n] - lp);
    out[n] = out[n] * 0.78 + lp * 0.55;
  }
  return normalize(out);
}

// Guitarra elétrica (som limpo): mais brilho e sustain, captador perto da ponte,
// leve saturação de amplificador e corte dos agudos mais ásperos.
export function renderElectric(freq, sampleRate, seconds) {
  const out = karplus(freq, sampleRate, seconds, {
    smooth: 0.82, pick: 0.1, comb: 0.9, seed: 3, t60: (f) => Math.max(3.4, 9 - f / 140),
  });
  normalize(out, 0.9);
  const drive = 2.2;
  const norm = Math.tanh(drive);
  let lp = 0;
  const a = 1 - Math.exp((-TWO_PI * 4200) / sampleRate);
  let hp = 0;
  const b = 1 - Math.exp((-TWO_PI * 70) / sampleRate);
  for (let n = 0; n < out.length; n++) {
    const sat = Math.tanh(out[n] * drive) / norm;
    lp += a * (sat - lp);
    hp += b * (lp - hp);
    out[n] = lp - hp;
  }
  return normalize(out);
}

/* ---------------- piano: síntese aditiva ---------------- */

// Gera uma parcial senoidal com decaimento em dois estágios (rápido + lento),
// usando um fasor girante: bem mais leve do que chamar Math.sin a cada amostra.
function addPartial(out, sampleRate, f, amp, tauSlow, tauFast, fastShare) {
  const w = (TWO_PI * f) / sampleRate;
  const c = Math.cos(w);
  const s = Math.sin(w);
  const dSlow = Math.exp(-1 / (tauSlow * sampleRate));
  const dFast = Math.exp(-1 / (tauFast * sampleRate));
  let aSlow = amp * (1 - fastShare);
  let aFast = amp * fastShare;
  let x = 1;
  let y = 0;
  const len = out.length;
  for (let n = 0; n < len; n++) {
    out[n] += y * (aSlow + aFast);
    const nx = x * c - y * s;
    y = x * s + y * c;
    x = nx;
    aSlow *= dSlow;
    aFast *= dFast;
    if (aSlow + aFast < 1e-5) break;
  }
}

export function renderPiano(freq, sampleRate, seconds) {
  const len = Math.max(1, Math.ceil(seconds * sampleRate));
  const out = new Float32Array(len);
  const rand = makeRandom(freq + 7);

  // cordas reais são levemente "rígidas": os harmônicos ficam um pouco acima do ideal
  const B = 0.0002 + Math.pow(freq / 1000, 2) * 0.0006;
  const nMax = Math.max(3, Math.min(14, Math.floor(9000 / freq)));
  const t60 = Math.min(6, Math.max(1.2, 6.5 - freq / 120));
  const tau1 = t60 / 6.9;

  for (let n = 1; n <= nMax; n++) {
    const fn = n * freq * Math.sqrt(1 + B * n * n);
    if (fn > sampleRate * 0.45) break;
    // o martelo toca a corda perto de 1/7 do comprimento: alguns harmônicos ficam mais fracos
    const hammer = 0.4 + 0.6 * Math.abs(Math.sin(Math.PI * n * 0.14));
    const amp = (hammer / Math.pow(n, 0.85)) * 0.5;
    const tau = tau1 / (1 + 0.55 * (n - 1));
    // duas cordas por nota, levemente desafinadas: dá o "brilho" vivo do piano
    addPartial(out, sampleRate, fn * 0.9996, amp, tau, tau * 0.12, 0.45);
    addPartial(out, sampleRate, fn * 1.0004, amp, tau, tau * 0.12, 0.45);
  }

  // batida do martelo: um estalo curto e abafado
  let lp = 0;
  const thumpLen = Math.min(len, Math.floor(sampleRate * 0.03));
  for (let n = 0; n < thumpLen; n++) {
    lp += 0.25 * (rand() * 2 - lp);
    out[n] += lp * 0.5 * Math.exp(-n / (sampleRate * 0.006));
  }

  // ataque quase instantâneo, sem estalo
  const atk = Math.min(len, Math.floor(sampleRate * 0.003));
  for (let n = 0; n < atk; n++) out[n] *= n / atk;

  return normalize(out);
}

/* ---------------- teclado elétrico (estilo Rhodes, por modulação de frequência) ---------------- */

export function renderEPiano(freq, sampleRate, seconds) {
  const len = Math.max(1, Math.ceil(seconds * sampleRate));
  const out = new Float32Array(len);
  const w = (TWO_PI * freq) / sampleRate;
  const t60 = Math.min(5, Math.max(1.5, 6 - freq / 150));
  const tau = t60 / 6.9;
  let ph = 0;
  for (let n = 0; n < len; n++) {
    const t = n / sampleRate;
    // o índice de modulação começa alto (ataque brilhante, "dente" da palheta) e se acalma
    const index = 1.5 * Math.exp(-t / 0.4) + 0.3;
    const carrier = Math.sin(ph + index * Math.sin(ph));
    const bell = 0.16 * Math.sin(14 * ph) * Math.exp(-t / 0.03);
    const octave = 0.22 * Math.sin(2 * ph) * Math.exp(-t / (tau * 0.35));
    const tremolo = 1 + 0.07 * Math.sin(TWO_PI * 5.2 * t) * Math.min(1, t / 0.4);
    out[n] = (carrier + bell + octave) * Math.exp(-t / tau) * tremolo;
    ph += w;
  }
  const atk = Math.min(len, Math.floor(sampleRate * 0.004));
  for (let n = 0; n < atk; n++) out[n] *= n / atk;
  return normalize(out);
}
