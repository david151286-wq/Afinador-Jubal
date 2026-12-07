import { detectPitch, freqToNote, centsBetween, midiToFreq, setReference } from './pitch.js';
import { pluck, sustain, click } from './audio.js';
import { majorScale, signature, fieldChords, circleSvg, posPc, PROGS, LESSONS } from './teoria.js';
import { GUITAR, findShapes, guitarSvg, pianoSvg } from './shapes.js';
import { CHORD_TYPES, CHORD_BY_ID, ROOTS, DEGREE_NAMES, spell, chordMidis } from './chords.js';

/* ---------------- afinações ---------------- */

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// configurações salvas no aparelho (instrumento, tom, BPM, notação, Lá de referência...)
const CFG_KEY = 'jubal-config';
const cfg = (() => {
  try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch (e) { return {}; }
})();
const saveCfg = () => {
  try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) { /* ignora */ }
};
const A4_LIST = [432, 435, 438, 440, 442, 444];
const A4 = A4_LIST.includes(cfg.a4) ? cfg.a4 : 440;
setReference(A4);

const SOL = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
const fmt = (n) => (cfg.solfege ? SOL[n[0]] + n.slice(1) : n);

function noteName(midi, flats = false) {
  const names = flats ? FLAT_NAMES : SHARP_NAMES;
  return fmt(names[((midi % 12) + 12) % 12]);
}

// Afinações-base. O ajuste de tom (meio tom para baixo/cima) vale para todas elas.
const TUNINGS = [
  { name: 'Violão · padrão', midis: [40, 45, 50, 55, 59, 64] },
  { name: 'Violão · Drop D', midis: [38, 45, 50, 55, 59, 64] },
  { name: 'Violão · Open G', midis: [38, 43, 50, 55, 59, 62] },
  { name: 'Violão · Open D', midis: [38, 45, 50, 54, 57, 62] },
  { name: 'Violão · Open E', midis: [40, 47, 52, 56, 59, 64] },
  { name: 'Violão · Open C', midis: [36, 43, 48, 55, 60, 64] },
  { name: 'Violão · DADGAD', midis: [38, 45, 50, 55, 57, 62] },
  { name: 'Violão · 7 cordas', midis: [35, 40, 45, 50, 55, 59, 64] },
  { name: 'Violão · 7 cordas Drop A', midis: [33, 40, 45, 50, 55, 59, 64] },
  { name: 'Guitarra · padrão', midis: [40, 45, 50, 55, 59, 64] },
  { name: 'Guitarra · ½ tom abaixo', midis: [39, 44, 49, 54, 58, 63] },
  { name: 'Guitarra · Drop C', midis: [36, 43, 48, 53, 57, 62] },
  { name: 'Viola caipira · Cebolão Ré', midis: [45, 50, 54, 57, 62] },
  { name: 'Viola caipira · Cebolão Mi', midis: [47, 52, 56, 59, 64] },
  { name: 'Baixo · 4 cordas', midis: [28, 33, 38, 43] },
  { name: 'Baixo · 5 cordas', midis: [23, 28, 33, 38, 43] },
  { name: 'Ukulele', midis: [67, 60, 64, 69] },
  { name: 'Cavaquinho · em Ré', midis: [62, 67, 71, 74] },
  { name: 'Cavaquinho · em Mi', midis: [62, 67, 71, 76] },
  { name: 'Cavaquinho · em Sol', midis: [55, 55, 59, 62] },
  { name: 'Cavaquinho · em Lá', midis: [57, 57, 61, 64] },
  { name: 'Bandolim', midis: [55, 62, 69, 76] },
  { name: 'Bandolim · 10 cordas', midis: [48, 55, 62, 69, 76] },
  { name: 'Banjo · 5 cordas', midis: [67, 50, 55, 59, 62] },
  { name: 'Violino', midis: [55, 62, 69, 76] },
  { name: 'Violoncelo', midis: [36, 43, 50, 57] },
];

const TRANSPOSE_MIN = -6;
const TRANSPOSE_MAX = 6;

const el = {
  stage: document.getElementById('stage'),
  note: document.getElementById('note'),
  octave: document.getElementById('octave'),
  status: document.getElementById('status'),
  cents: document.getElementById('cents'),
  needle: document.getElementById('needle'),
  ticks: document.getElementById('ticks'),
  arcFill: document.getElementById('arc-fill'),
  strings: document.getElementById('strings'),
  startBtn: document.getElementById('start-btn'),
  toneBtn: document.getElementById('tone-btn'),
  tuningSelect: document.getElementById('tuning-select'),
  transposeDown: document.getElementById('transpose-down'),
  transposeUp: document.getElementById('transpose-up'),
  transposeValue: document.getElementById('transpose-value'),
  hint: document.getElementById('hint'),
  installBtn: document.getElementById('install-btn'),
  iosTip: document.getElementById('ios-tip'),
  modeLabel: document.getElementById('mode-label'),
  tunerView: document.getElementById('tuner-view'),
  metroView: document.getElementById('metro-view'),
  segButtons: Array.from(document.querySelectorAll('.seg-btn')),
  bpmValue: document.getElementById('bpm-value'),
  bpmRange: document.getElementById('bpm-range'),
  bpmDown: document.getElementById('bpm-down'),
  bpmUp: document.getElementById('bpm-up'),
  metroBtn: document.getElementById('metro-btn'),
  tapBtn: document.getElementById('tap-btn'),
  meterSelect: document.getElementById('meter-select'),
  subdivSelect: document.getElementById('subdiv-select'),
  beats: document.getElementById('beats'),
  trainView: document.getElementById('train-view'),
  trainPlay: document.getElementById('train-play'),
  trainBoth: document.getElementById('train-both'),
  trainAnswers: document.getElementById('train-answers'),
  trainFeedback: document.getElementById('train-feedback'),
  trainScore: document.getElementById('train-score'),
  trainStreak: document.getElementById('train-streak'),
  trainNext: document.getElementById('train-next'),
  trainModes: document.getElementById('train-modes'),
  trainTitle: document.getElementById('train-title'),
  trainActions: document.querySelector('.train-actions'),
  trainKicker: document.getElementById('train-kicker'),
  trainRecord: document.getElementById('train-record'),
  guideList: document.getElementById('guide-list'),
  trainPrompt: document.getElementById('train-prompt'),
  chordsView: document.getElementById('chords-view'),
  labRoot: document.getElementById('lab-root'),
  labType: document.getElementById('lab-type'),
  labInv: document.getElementById('lab-inv'),
  labName: document.getElementById('lab-name'),
  labNotes: document.getElementById('lab-notes'),
  labFormula: document.getElementById('lab-formula'),
  labDesc: document.getElementById('lab-desc'),
  labStep: document.getElementById('lab-step'),
  labPlay: document.getElementById('lab-play'),
  labArp: document.getElementById('lab-arp'),
  labBuild: document.getElementById('lab-build'),
  notationSelect: document.getElementById('notation-select'),
  a4Select: document.getElementById('a4-select'),
  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toast-msg'),
  toastBtn: document.getElementById('toast-btn'),
  iosTipClose: document.getElementById('ios-tip-close'),
  shapesView: document.getElementById('shapes-view'),
  shRoot: document.getElementById('sh-root'),
  shType: document.getElementById('sh-type'),
  shInv: document.getElementById('sh-inv'),
  shName: document.getElementById('sh-name'),
  shFormula: document.getElementById('sh-formula'),
  shGuitar: document.getElementById('sh-guitar'),
  shInfo: document.getElementById('sh-info'),
  shPrev: document.getElementById('sh-prev'),
  shNext: document.getElementById('sh-next'),
  shPlayGuitar: document.getElementById('sh-play-guitar'),
  shPiano: document.getElementById('sh-piano'),
  shPlayPiano: document.getElementById('sh-play-piano'),
  shArp: document.getElementById('sh-arp'),
  thView: document.getElementById('theory-view'),
  thKey: document.getElementById('th-key'),
  thMode: document.getElementById('th-mode'),
  thSeventh: document.getElementById('th-seventh'),
  thScale: document.getElementById('th-scale'),
  thScalePlay: document.getElementById('th-scale-play'),
  thField: document.getElementById('th-field'),
  thCircle: document.getElementById('th-circle'),
  thCaption: document.getElementById('th-caption'),
  thCycleQ: document.getElementById('th-cycle-q'),
  thCycleF: document.getElementById('th-cycle-f'),
  thCycleInfo: document.getElementById('th-cycle-info'),
  thProg: document.getElementById('th-prog'),
  thProgPlay: document.getElementById('th-prog-play'),
  thProgView: document.getElementById('th-prog-view'),
  thProgDesc: document.getElementById('th-prog-desc'),
  thLessons: document.getElementById('th-lessons'),
};

const HINT_DEFAULT = el.hint.textContent.trim().replace(/\s+/g, ' ');

const state = {
  tuningIndex: Math.min(Math.max(0, cfg.tuning | 0), TUNINGS.length - 1),
  transpose: Math.max(-6, Math.min(6, cfg.transpose | 0)), // semitons aplicados sobre a afinação escolhida
  strings: [],
  selected: -1, // -1 = automático (qualquer corda)
  highlight: 0,
  stream: null,
  ctx: null,
  analyser: null,
  buffer: null,
  raf: 0,
  listening: false,
  smoothFreq: 0,
  lastHit: 0,
  lastUpdate: 0,
  tone: null,
  toneCtx: null,
};

const tuning = () => TUNINGS[state.tuningIndex];

// Monta as cordas já com o ajuste de tom aplicado.
function tuningStrings() {
  const t = tuning();
  const flats = state.transpose < 0;
  return t.midis.map((base, i) => {
    const midi = base + state.transpose;
    return {
      midi,
      name: noteName(midi, flats),
      octave: Math.floor(midi / 12) - 1,
      freq: midiToFreq(midi),
      label: `${t.midis.length - i}ª`,
    };
  });
}

/* ---------------- instrumento ---------------- */

function buildTuningSelect() {
  el.tuningSelect.innerHTML = '';
  TUNINGS.forEach((t, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${t.name} · ${t.midis.map((m) => noteName(m)).join(' ')}`;
    el.tuningSelect.appendChild(o);
  });
  el.tuningSelect.value = String(state.tuningIndex);
}

el.tuningSelect.addEventListener('change', () => {
  state.tuningIndex = Number(el.tuningSelect.value);
  cfg.tuning = state.tuningIndex;
  saveCfg();
  state.selected = -1;
  state.highlight = 0;
  state.smoothFreq = 0;
  stopTone();
  applyTuning();
  resetDisplay(state.listening ? 'Aguardando o som…' : 'Toque em ativar e toque uma corda');
});

/* ---------------- ajuste de tom ---------------- */

function transposeLabel(n) {
  if (n === 0) return 'Tom padrão';
  const semis = Math.abs(n);
  const dir = n < 0 ? 'abaixo' : 'acima';
  if (semis === 1) return `½ tom ${dir}`;
  const tons = semis / 2;
  const text = Number.isInteger(tons) ? String(tons) : tons.toFixed(1).replace('.', ',');
  return `${text} ${tons === 1 ? 'tom' : 'tons'} ${dir}`;
}

function applyTuning() {
  state.strings = tuningStrings();
  el.modeLabel.textContent = state.strings.map((s) => s.name).join(' ');
  updateTransposeUi();
  buildStrings();
}

function updateTransposeUi() {
  const n = state.transpose;
  const label = transposeLabel(n);
  el.transposeValue.textContent = label;
  el.transposeValue.classList.toggle('active', n !== 0);
  el.transposeValue.setAttribute(
    'aria-label',
    n === 0 ? 'Tom padrão' : `${label}. Toque para voltar ao tom padrão`
  );
  el.transposeDown.disabled = n <= TRANSPOSE_MIN;
  el.transposeUp.disabled = n >= TRANSPOSE_MAX;
}

function setTranspose(value) {
  const next = Math.max(TRANSPOSE_MIN, Math.min(TRANSPOSE_MAX, value));
  if (next === state.transpose) return;
  state.transpose = next;
  cfg.transpose = next;
  saveCfg();
  state.smoothFreq = 0;
  stopTone();
  applyTuning();
  resetDisplay(state.listening ? 'Aguardando o som…' : 'Toque em ativar e toque uma corda');
}

el.transposeDown.addEventListener('click', () => setTranspose(state.transpose - 1));
el.transposeUp.addEventListener('click', () => setTranspose(state.transpose + 1));
el.transposeValue.addEventListener('click', () => setTranspose(0));

/* ---------------- cordas ---------------- */

function buildStrings() {
  el.strings.innerHTML = '';

  const auto = document.createElement('button');
  auto.className = 'string' + (state.selected < 0 ? ' active' : '');
  auto.dataset.string = '-1';
  auto.innerHTML = '<span class="s-note">Auto</span><span class="s-hint">todas</span>';
  auto.setAttribute('aria-label', 'Detectar qualquer corda');
  el.strings.appendChild(auto);

  state.strings.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'string';
    b.dataset.string = String(i);
    b.innerHTML = `<span class="s-note">${s.name}</span><span class="s-hint">${s.label}</span>`;
    b.setAttribute('aria-label', `Ouvir a corda ${s.label}, nota ${s.name}${s.octave}`);
    b.title = `Ouvir ${s.name}${s.octave}`;
    el.strings.appendChild(b);
  });

  updateToneButton();
}

function selectString(index) {
  state.selected = index;
  state.smoothFreq = 0;
  stopTone();
  el.strings.querySelectorAll('.string').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.string) === index);
  });
  updateToneButton();
}

el.strings.addEventListener('click', (e) => {
  const btn = e.target.closest('.string');
  if (!btn) return;
  const index = Number(btn.dataset.string);
  selectString(index);
  if (index >= 0) playStringTone(index);
});

/* ---------------- mostrador ---------------- */

function buildTicks() {
  const cx = 120;
  const cy = 126;
  const rOuter = 92;
  const rInner = 84;
  for (let c = -50; c <= 50; c += 10) {
    const angle = (c / 50) * (Math.PI / 3); // ±60°, medido a partir do topo
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const major = c === 0 || Math.abs(c) === 50;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', cx + sin * rInner);
    line.setAttribute('y1', cy - cos * rInner);
    line.setAttribute('x2', cx + sin * (major ? rOuter + 6 : rOuter));
    line.setAttribute('y2', cy - cos * (major ? rOuter + 6 : rOuter));
    if (major) line.classList.add('major');
    el.ticks.appendChild(line);
  }
}

function setNeedle(cents) {
  const clamped = Math.max(-60, Math.min(60, cents));
  el.needle.style.transform = `rotate(${(clamped / 50) * 60}deg)`;
}

function resetDisplay(message) {
  el.note.textContent = '—';
  el.note.classList.add('idle');
  el.octave.textContent = '';
  el.cents.textContent = '';
  if (el.status.textContent !== message) el.status.textContent = message;
  el.status.classList.remove('good');
  el.needle.setAttribute('class', 'needle neutral');
  el.arcFill.classList.remove('on');
  el.stage.style.setProperty('--glow', '0');
}

function paintInTune(on) {
  el.arcFill.classList.toggle('on', on);
  el.stage.style.setProperty('--glow', on ? '1' : '0');
  el.status.classList.toggle('good', on);
}

function highlightString(index) {
  state.highlight = index;
  el.strings.querySelectorAll('.string').forEach((b) => {
    b.classList.toggle('hit', Number(b.dataset.string) === index);
  });
  updateToneButton();
}

function nearestStringIndex(midi) {
  let best = 0;
  let bestDist = Infinity;
  state.strings.forEach((s, i) => {
    const d = Math.abs(s.midi - midi);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return best;
}

/* ---------------- nota de referência ---------------- */

function toneContext() {
  if (!state.toneCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignora */ }
    state.toneCtx = new Ctx({ latencyHint: 'balanced' });
  }
  return state.toneCtx;
}

function referenceString() {
  if (state.selected >= 0) return state.strings[state.selected];
  return state.strings[state.highlight] || state.strings[0];
}

function updateToneButton() {
  const s = referenceString();
  if (!s) return;
  el.toneBtn.textContent = state.tone ? 'Parar som' : `Ouvir ${s.name}${s.octave}`;
  el.toneBtn.classList.toggle('playing', !!state.tone);
  el.toneBtn.setAttribute('aria-label', `Ouvir a nota ${s.name}${s.octave}`);
}

function stopTone() {
  el.strings.querySelectorAll('.string.playing').forEach((b) => b.classList.remove('playing'));
  const tone = state.tone;
  if (!tone) return;
  state.tone = null;
  clearTimeout(tone.timer);
  tone.voice.release();
  updateToneButton();
}

function playStringTone(index) {
  const s = state.strings[index];
  if (!s) return;
  if (state.tone) stopTone();
  playTone(s);
  const btn = el.strings.querySelector(`.string[data-string="${index}"]`);
  if (btn) btn.classList.add('playing');
}

function playTone(target) {
  const s = target || referenceString();
  if (!s) return;
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const voice = sustain(ctx, s.freq);
  const timer = setTimeout(stopTone, 4000);
  state.tone = { ctx, voice, timer };
  updateToneButton();
}

el.toneBtn.addEventListener('click', () => {
  if (state.tone) stopTone();
  else playTone();
});

/* ---------------- microfone ---------------- */

async function startListening() {
  if (state.listening) {
    stopListening();
    return;
  }
  stopTone();
  el.startBtn.disabled = true;
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { /* ignora */ }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    const ctx = toneContext();
    await ctx.resume();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;
    source.connect(analyser);
    state.source = source;

    state.stream = stream;
    state.ctx = ctx;
    state.analyser = analyser;
    state.buffer = new Float32Array(analyser.fftSize);
    state.listening = true;

    el.startBtn.textContent = 'Ouvindo… toque em parar';
    el.startBtn.classList.add('listening');
    el.hint.textContent = 'Toque uma corda perto do microfone e deixe soar.';
    resetDisplay('Aguardando o som…');
    loop();
  } catch (err) {
    el.startBtn.disabled = false;
    el.startBtn.textContent = 'Ativar microfone';
    if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
      resetDisplay('Permissão do microfone negada');
      el.hint.textContent =
        'Libere o microfone nas permissões do navegador (é necessário abrir por https ou usar o app instalado).';
    } else if (err && err.name === 'NotReadableError') {
      resetDisplay('Microfone em uso por outro app');
      el.hint.textContent = 'Feche os outros apps que usam o microfone e tente de novo.';
    } else if (err && err.name === 'NotFoundError') {
      resetDisplay('Nenhum microfone encontrado');
      el.hint.textContent = 'Este aparelho não informou um microfone disponível.';
    } else {
      resetDisplay('Não foi possível acessar o áudio');
      el.hint.textContent = 'Tente novamente. Se o app estiver dentro de outro app, abra no navegador.';
    }
    return;
  }
  el.startBtn.disabled = false;
}

function stopListening() {
  state.listening = false;
  cancelAnimationFrame(state.raf);
  if (state.stream) state.stream.getTracks().forEach((t) => t.stop());
  if (state.source) state.source.disconnect();
  state.source = null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignora */ }
  state.stream = null;
  state.analyser = null;
  state.buffer = null;
  state.smoothFreq = 0;
  el.startBtn.textContent = 'Ativar microfone';
  el.startBtn.classList.remove('listening');
  el.hint.textContent = HINT_DEFAULT;
  resetDisplay('Toque em ativar e toque uma corda');
}

function loop() {
  if (!state.listening) return;
  state.raf = requestAnimationFrame(loop);

  const now = performance.now();
  if (now - state.lastUpdate < 60) return;
  state.lastUpdate = now;

  state.analyser.getFloatTimeDomainData(state.buffer);
  // limita a busca à faixa útil: menos cálculo e menos erro de oitava
  const freqs = state.strings.map((s) => s.freq);
  const sel = state.selected >= 0 ? state.strings[state.selected].freq : 0;
  const lo = sel ? sel / 1.7 : Math.min(...freqs) / 1.4;
  const hi = sel ? sel * 1.7 : Math.max(...freqs) * 2.2;
  const { freq, clarity } = detectPitch(state.buffer, state.ctx.sampleRate, lo, hi);

  if (!freq || freq < 28 || freq > 1300) {
    if (now - state.lastHit > 900) {
      resetDisplay(
        state.selected < 0
          ? 'Aguardando o som…'
          : `Toque a ${state.strings[state.selected].label} corda`
      );
    }
    return;
  }
  state.lastHit = now;

  // suaviza a frequência para o ponteiro não tremer
  state.smoothFreq = state.smoothFreq ? state.smoothFreq * 0.72 + freq * 0.28 : freq;
  const f = state.smoothFreq;

  const showNote = (name, octave) => {
    el.note.textContent = name;
    el.note.classList.remove('idle');
    el.octave.textContent = octave;
  };
  const showCents = (cents) => {
    el.cents.textContent = `${cents >= 0 ? '+' : '−'}${Math.abs(Math.round(cents))} cents`;
    const abs = Math.abs(cents);
    const inTune = abs <= 5 && clarity > 0.6;
    paintInTune(inTune);
    el.needle.setAttribute('class', 'needle' + (inTune ? '' : cents < 0 ? ' low' : ' high'));
    const msg = inTune ? 'No tom' : cents < 0 ? 'Afrouxe a corda' : 'Aperte a corda';
    if (el.status.textContent !== msg) el.status.textContent = msg;
  };

  if (state.selected < 0) {
    const info = freqToNote(f);
    showNote(noteName(info.midi, state.transpose < 0), info.octave);
    showCents(info.cents);
    setNeedle(info.cents);
    highlightString(nearestStringIndex(info.midi));
  } else {
    const target = state.strings[state.selected];
    // corrige erro de oitava: mantém a leitura próxima do alvo escolhido
    let g = f;
    while (g > target.freq * 1.6) g /= 2;
    while (g < target.freq / 1.6) g *= 2;

    const cents = centsBetween(g, target.freq);
    showNote(target.name, target.octave);
    showCents(cents);
    setNeedle(cents);
  }
}

el.startBtn.addEventListener('click', startListening);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state.listening) stopListening();
    stopTone();
    stopMetronome();
  }
});

/* ---------------- metrônomo ---------------- */

const METERS = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '12/8'];
const SUBDIVS = [
  { value: 1, label: 'Sem subdivisão' },
  { value: 2, label: '2 por tempo' },
  { value: 3, label: '3 por tempo' },
  { value: 4, label: '4 por tempo' },
];
const metro = {
  playing: false,
  bpm: 90,
  meter: '4/4',
  beats: 4,
  subdiv: 1,
  beat: 0,
  sub: 0,
  nextTime: 0,
  timer: 0,
};

function setBpm(value) {
  const bpm = Math.max(20, Math.min(300, Math.round(value)));
  metro.bpm = bpm;
  el.bpmValue.textContent = String(bpm);
  el.bpmRange.value = String(bpm);
  cfg.bpm = bpm;
  saveCfg();
}

function paintBeat(index) {
  Array.from(el.beats.children).forEach((dot, i) => {
    dot.classList.toggle('on', i === index);
  });
}

function scheduleClick(time, level, beatIndex) {
  const ctx = toneContext();

  // nível 2 = primeiro tempo do compasso, 1 = tempo normal, 0 = subdivisão
  const freq = level === 2 ? 1568 : level === 1 ? 1046 : 1318;
  const peak = level === 2 ? 0.34 : level === 1 ? 0.2 : 0.11;
  click(ctx, time, freq, peak);

  if (level === 0) return;

  const delay = Math.max(0, (time - ctx.currentTime) * 1000);
  setTimeout(() => {
    if (metro.playing) paintBeat(beatIndex);
  }, delay);
}

function metroTick() {
  const ctx = toneContext();
  const step = 60 / metro.bpm / metro.subdiv;
  // agenda um pouco à frente para o ritmo não depender do setTimeout
  while (metro.nextTime < ctx.currentTime + 0.12) {
    const onBeat = metro.sub === 0;
    const level = onBeat ? (metro.beat === 0 ? 2 : 1) : 0;
    scheduleClick(metro.nextTime, level, metro.beat);
    metro.nextTime += step;
    metro.sub += 1;
    if (metro.sub >= metro.subdiv) {
      metro.sub = 0;
      metro.beat = (metro.beat + 1) % metro.beats;
    }
  }
}

let wakeLock = null;
async function requestWake() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* ignora */ }
}
function releaseWake() {
  try { if (wakeLock) wakeLock.release(); } catch (e) { /* ignora */ }
  wakeLock = null;
}

function startMetronome() {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  metro.playing = true;
  requestWake();
  metro.beat = 0;
  metro.sub = 0;
  metro.nextTime = ctx.currentTime + 0.08;
  metro.timer = setInterval(metroTick, 25);
  el.metroBtn.textContent = 'Parar';
  el.metroBtn.classList.add('listening');
  metroTick();
}

function stopMetronome() {
  if (!metro.playing) return;
  metro.playing = false;
  clearInterval(metro.timer);
  releaseWake();
  el.metroBtn.textContent = 'Começar';
  el.metroBtn.classList.remove('listening');
  paintBeat(-1);
}

el.metroBtn.addEventListener('click', () => {
  stopTone();
  if (metro.playing) stopMetronome();
  else startMetronome();
});

el.bpmRange.addEventListener('input', () => setBpm(Number(el.bpmRange.value)));
el.bpmDown.addEventListener('click', () => setBpm(metro.bpm - 1));
el.bpmUp.addEventListener('click', () => setBpm(metro.bpm + 1));

// tap tempo: calcula o BPM pelo intervalo entre os últimos toques
const tap = { times: [], resetTimer: 0, flashTimer: 0 };
const TAP_RESET_MS = 2000;
const TAP_MAX = 6;

function handleTap() {
  const now = performance.now();

  if (tap.times.length && now - tap.times[tap.times.length - 1] > TAP_RESET_MS) {
    tap.times = [];
  }
  tap.times.push(now);
  if (tap.times.length > TAP_MAX) tap.times.shift();

  el.tapBtn.classList.add('tapped');
  clearTimeout(tap.flashTimer);
  tap.flashTimer = setTimeout(() => el.tapBtn.classList.remove('tapped'), 160);

  clearTimeout(tap.resetTimer);
  tap.resetTimer = setTimeout(() => {
    tap.times = [];
  }, TAP_RESET_MS);

  if (tap.times.length < 2) return;

  const span = tap.times[tap.times.length - 1] - tap.times[0];
  const avg = span / (tap.times.length - 1);
  if (avg > 0) setBpm(60000 / avg);
}

el.tapBtn.addEventListener('click', handleTap);

/* ---------------- compasso e subdivisão ---------------- */

function buildBeatDots(count) {
  el.beats.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'beat' + (i === 0 ? ' first' : '');
    el.beats.appendChild(dot);
  }
}

function setMeter(label) {
  metro.meter = label;
  cfg.meter = label;
  saveCfg();
  metro.beats = Number(label.split('/')[0]);
  metro.beat = 0;
  metro.sub = 0;
  el.meterSelect.value = label;
  buildBeatDots(metro.beats);
  paintBeat(-1);
}

function setSubdiv(value) {
  metro.subdiv = value;
  cfg.subdiv = value;
  saveCfg();
  metro.sub = 0;
  el.subdivSelect.value = String(value);
}

function buildMetroOptions() {
  METERS.forEach((m) => {
    const o = document.createElement('option');
    o.value = m;
    o.textContent = m;
    el.meterSelect.appendChild(o);
  });
  SUBDIVS.forEach((s) => {
    const o = document.createElement('option');
    o.value = String(s.value);
    o.textContent = s.label;
    el.subdivSelect.appendChild(o);
  });
}

el.meterSelect.addEventListener('change', () => setMeter(el.meterSelect.value));
el.subdivSelect.addEventListener('change', () => setSubdiv(Number(el.subdivSelect.value)));

/* ---------------- treino de ouvido ---------------- */

const INTERVALS = [
  { semi: 1, label: '2ª menor' },
  { semi: 2, label: '2ª maior' },
  { semi: 3, label: '3ª menor' },
  { semi: 4, label: '3ª maior' },
  { semi: 5, label: '4ª justa' },
  { semi: 6, label: 'trítono' },
  { semi: 7, label: '5ª justa' },
  { semi: 8, label: '6ª menor' },
  { semi: 9, label: '6ª maior' },
  { semi: 10, label: '7ª menor' },
  { semi: 11, label: '7ª maior' },
  { semi: 12, label: '8ª justa' },
];

const CHORDS = CHORD_BY_ID;
const ALL_CHORDS = CHORD_TYPES.map((t) => t.id);
const INV_LABELS = ['Fundamental', '1ª inversão', '2ª inversão'];

// O desafio fica mais difícil a cada 3 acertos: mais tipos de acorde para distinguir.
const CHORD_LEVELS = [
  ['major', 'minor'],
  ['major', 'minor', 'maj7', 'dom7'],
  ['major', 'minor', 'maj7', 'dom7', 'min7', 'dim'],
  ['major', 'minor', 'maj7', 'dom7', 'min7', 'dim', 'aug', 'sus4'],
  ['major', 'minor', 'maj7', 'dom7', 'min7', 'dim', 'aug', 'sus4', 'sus2', 'six', 'min6', 'add9', 'm7b5'],
  ALL_CHORDS,
];
const FORM_LEVELS = [
  ['major', 'minor', 'dim', 'aug'],
  ['major', 'minor', 'dim', 'aug', 'sus2', 'sus4', 'maj7', 'dom7', 'min7'],
  ALL_CHORDS,
];

const q = (t) => `\u201c${t}\u201d`;
const MODES = {
  interval: { title: 'Qual é o intervalo?', play: 'Ouvir o intervalo', next: 'Próximo intervalo',
    hint: `Toque em ${q('Ouvir o intervalo')} e escolha uma das opções.` },
  note: { title: 'Qual é a nota?', play: 'Ouvir a nota', next: 'Próxima nota',
    hint: `Toque em ${q('Ouvir a nota')} e escolha qual é.` },
  chord: { title: 'O acorde é maior ou menor?', play: 'Ouvir o acorde', next: 'Próximo acorde',
    hint: `Toque em ${q('Ouvir o acorde')} e diga se é maior ou menor.` },
  challenge: { title: 'Que acorde é este?', play: 'Ouvir o acorde', next: 'Continuar',
    hint: `Toque em ${q('Ouvir o acorde')} e diga qual é. A cada 3 acertos entram acordes mais difíceis.` },
  formation: { title: 'Que acorde tem estas notas?', play: 'Ouvir o acorde', next: 'Próximo acorde',
    hint: 'Leia as notas, escolha o acorde e depois ouça como ele é montado, nota por nota.' },
  inversion: { title: 'Qual é a posição do acorde?', play: 'Ouvir o acorde', next: 'Próximo acorde',
    hint: 'Ouça a nota mais grave: fundamental (raiz embaixo), 1ª inversão (terça embaixo) ou 2ª (quinta embaixo).' },
};

const RECORDS_KEY = 'jubal-recordes';

function loadRecords() {
  const out = Object.fromEntries(Object.keys(MODES).map((k) => [k, 0]));
  try {
    const raw = localStorage.getItem(RECORDS_KEY) || localStorage.getItem('afina-ritmo-recordes') || '{}';
    const data = JSON.parse(raw);
    Object.keys(out).forEach((k) => { out[k] = Number(data[k]) || 0; });
  } catch (e) { /* ignora dados inválidos */ }
  return out;
}

const records = loadRecords();

function saveRecords() {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch (e) {
    /* modo privado pode bloquear; o recorde vale só nesta sessão */
  }
}

const train = {
  mode: 'interval',
  root: 60,
  interval: INTERVALS[7],
  chordId: 'major',
  inv: 0,
  over: false,
  target: '',
  options: [],
  answered: false,
  played: false,
  correct: 0,
  total: 0,
  streak: 0,
};

const optLabel = (t) => (t.sym ? `${t.label} · ${t.sym}` : t.label);
const rootMidiFor = (pc) => 55 + ((pc - 7 + 12) % 12); // raízes entre Sol3 e Fá♯4
const pick = (list) => list[randomInt(0, list.length - 1)];

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function challengeLevel() {
  return Math.min(CHORD_LEVELS.length - 1, Math.floor(train.streak / 3));
}

function updateTrainScore() {
  if (train.mode === 'challenge') {
    el.trainScore.textContent = String(train.streak);
    el.trainStreak.textContent = `Nível ${challengeLevel() + 1}`;
  } else {
    el.trainScore.textContent = `${train.correct} de ${train.total}`;
    el.trainStreak.textContent = `Sequência ${train.streak}`;
  }
  el.trainRecord.textContent = `Recorde ${records[train.mode] || 0}`;
  el.trainKicker.textContent = train.mode === 'challenge' ? 'Desafio de ouvido' : 'Treino de ouvido';
}

function updateTrainModeUi() {
  const M = MODES[train.mode];
  el.trainTitle.textContent = M.title;
  el.trainPlay.textContent = M.play;
  el.trainNext.textContent = M.next;
  el.trainBoth.hidden = train.mode !== 'interval';
  el.trainAnswers.classList.toggle('many', train.mode === 'note');
  el.trainActions.classList.toggle('solo', train.mode !== 'interval');
  el.trainModes.querySelectorAll('.train-mode').forEach((b) => {
    const on = b.dataset.mode === train.mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function renderTrainAnswers() {
  el.trainAnswers.innerHTML = '';
  train.options.forEach((label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'train-answer';
    b.dataset.label = label;
    b.textContent = label;
    b.disabled = !train.played;
    el.trainAnswers.appendChild(b);
  });
}

function newTrainQuestion() {
  const m = train.mode;
  train.answered = false;
  train.played = false;
  el.trainPrompt.hidden = true;

  if (m === 'note') {
    train.root = randomInt(55, 76);
    train.target = noteName(train.root);
    train.options = shuffled(SHARP_NAMES.map(fmt));
  } else if (m === 'chord' || m === 'challenge') {
    const pool = m === 'chord' ? CHORD_LEVELS[0] : CHORD_LEVELS[challengeLevel()];
    train.root = randomInt(55, 64);
    train.chordId = pick(pool);
    train.target = CHORDS[train.chordId].label;
    train.options = shuffled(pool.map((id) => CHORDS[id].label));
  } else if (m === 'formation') {
    const pool = FORM_LEVELS[Math.min(FORM_LEVELS.length - 1, Math.floor(train.streak / 3))];
    const rootIdx = randomInt(0, 11);
    train.chordId = pick(pool);
    const type = CHORDS[train.chordId];
    train.root = rootMidiFor(ROOTS[rootIdx][1]);
    train.target = optLabel(type);
    const others = shuffled(pool.filter((id) => id !== train.chordId)).slice(0, 3);
    train.options = shuffled([train.target, ...others.map((id) => optLabel(CHORDS[id]))]);
    train.played = true; // dá para responder lendo as notas; o som vem junto
    el.trainPrompt.innerHTML =
      `${spell(rootIdx, type).map(fmt).join(' · ')}<small>raiz ${fmt(ROOTS[rootIdx][0])} · fórmula ${type.formula}</small>`;
    el.trainPrompt.hidden = false;
  } else if (m === 'inversion') {
    train.root = randomInt(52, 60);
    train.chordId = pick(['major', 'minor']);
    train.inv = randomInt(0, 2);
    train.target = INV_LABELS[train.inv];
    train.options = INV_LABELS.slice();
  } else {
    train.root = randomInt(55, 72);
    let next = train.interval;
    while (next === train.interval) next = INTERVALS[randomInt(0, INTERVALS.length - 1)];
    train.interval = next;
    train.target = next.label;
    const others = shuffled(INTERVALS.filter((i) => i !== next)).slice(0, 3);
    train.options = shuffled([next, ...others]).map((i) => i.label);
  }

  renderTrainAnswers();
  el.trainFeedback.textContent = MODES[m].hint;
  el.trainFeedback.className = 'train-feedback';
  el.trainNext.hidden = true;
  el.trainNext.textContent = MODES[m].next;
  updateTrainScore();
}

// nível por nota: quanto mais notas soando juntas, menor o volume de cada uma (sem estourar)
const voiceLevel = (n) => 0.3 / Math.sqrt(Math.max(1, n));

function scheduleTrainNote(freq, start, duration, level) {
  pluck(toneContext(), freq, start, duration, level);
}

function playChord(chordId, root, at, inv = 0) {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const start = at == null ? ctx.currentTime + 0.08 : at;
  // leve dedilhado: as notas entram quase juntas, como num acorde tocado
  const notes = chordMidis(root, CHORDS[chordId], inv);
  notes.forEach((midi, i) => {
    scheduleTrainNote(midiToFreq(midi), start + i * 0.035, 1.8, voiceLevel(notes.length));
  });
}

// Formação: toca a fundamental sozinha e depois acrescenta uma nota por vez.
function playLayers(midis, onStep) {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const t0 = ctx.currentTime + 0.1;
  midis.forEach((_, k) => {
    const t = t0 + k * 1.15;
    midis.slice(0, k + 1).forEach((m, i) => scheduleTrainNote(midiToFreq(m), t + i * 0.02, 1.05, voiceLevel(k + 1)));
    if (onStep) setTimeout(() => onStep(k), Math.max(0, (t - ctx.currentTime) * 1000));
  });
}

function buildChordGuide() {
  el.guideList.innerHTML = '';
  CHORD_TYPES.forEach((chord) => {
    const li = document.createElement('li');
    li.className = 'guide-item';

    const text = document.createElement('div');
    text.className = 'guide-text';
    const title = document.createElement('strong');
    title.textContent = chord.sym ? `${chord.label} (${chord.sym})` : chord.label;
    const notes = document.createElement('span');
    notes.className = 'guide-notes';
    notes.textContent = `${spell(0, chord).map(fmt).join(' · ')}  |  ${chord.formula}`;
    const desc = document.createElement('p');
    desc.textContent = chord.desc;
    text.append(title, notes, desc);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'guide-play';
    play.dataset.chord = chord.id;
    play.textContent = 'Ouvir';
    play.setAttribute('aria-label', `Ouvir um exemplo de acorde ${chord.label}`);

    li.append(text, play);
    el.guideList.appendChild(li);
  });
}

el.guideList.addEventListener('click', (e) => {
  const btn = e.target.closest('.guide-play');
  if (btn) playChord(btn.dataset.chord, 60);
});

function playTrainQuestion(together = false) {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  if (!train.played) {
    train.played = true;
    el.trainAnswers.querySelectorAll('.train-answer').forEach((b) => { b.disabled = false; });
  }

  const now = ctx.currentTime + 0.08;
  const m = train.mode;
  if (m === 'note') {
    scheduleTrainNote(midiToFreq(train.root), now, 1.3);
  } else if (m === 'inversion') {
    playChord(train.chordId, train.root, now, train.inv);
  } else if (m !== 'interval') {
    playChord(train.chordId, train.root, now);
  } else {
    const low = midiToFreq(train.root);
    const high = midiToFreq(train.root + train.interval.semi);
    if (together) {
      scheduleTrainNote(low, now, 1.6, voiceLevel(2));
      scheduleTrainNote(high, now, 1.6, voiceLevel(2));
    } else {
      scheduleTrainNote(low, now, 0.7);
      scheduleTrainNote(high, now + 0.85, 0.9);
    }
  }
}

el.trainPlay.addEventListener('click', () => playTrainQuestion(false));
el.trainBoth.addEventListener('click', () => playTrainQuestion(true));

el.trainModes.addEventListener('click', (e) => {
  const btn = e.target.closest('.train-mode');
  if (!btn || btn.dataset.mode === train.mode) return;
  train.mode = btn.dataset.mode;
  train.correct = 0;
  train.total = 0;
  train.streak = 0;
  train.over = false;
  updateTrainModeUi();
  newTrainQuestion();
});

el.trainAnswers.addEventListener('click', (e) => {
  const btn = e.target.closest('.train-answer');
  if (!btn || btn.disabled || train.answered) return;

  const m = train.mode;
  const right = btn.dataset.label === train.target;
  const challenge = m === 'challenge';
  const runBefore = train.streak;
  train.answered = true;
  train.total += 1;

  let newRecord = false;
  if (right) {
    train.correct += 1;
    train.streak += 1;
    if (train.streak > (records[m] || 0)) {
      records[m] = train.streak;
      saveRecords();
      newRecord = true;
    }
  } else {
    train.streak = 0;
    if (challenge) train.over = true;
  }

  el.trainAnswers.querySelectorAll('.train-answer').forEach((b) => {
    b.disabled = true;
    if (b.dataset.label === train.target) b.classList.add('right');
  });
  if (!right) btn.classList.add('wrong');

  const targetText = m === 'note' || m === 'formation' ? train.target : train.target.toLowerCase();
  let text;
  if (right) text = newRecord ? 'Acertou! Novo recorde!' : 'Acertou!';
  else if (challenge) text = `Fim: era ${targetText}. Você acertou ${runBefore} antes de errar.`;
  else text = `Quase: era ${targetText}.`;
  el.trainFeedback.textContent = text;
  el.trainFeedback.className = `train-feedback ${right ? 'good' : 'bad'}`;
  el.trainNext.hidden = false;
  if (challenge && !right) el.trainNext.textContent = 'Começar de novo';

  // som de exemplo depois da resposta
  if (m === 'formation') {
    playLayers(chordMidis(train.root, CHORDS[train.chordId], 0));
  } else if (m === 'inversion') {
    const bass = chordMidis(train.root, CHORDS[train.chordId], train.inv)[0];
    el.trainPrompt.innerHTML = `Baixo: ${noteName(bass)}`;
    el.trainPrompt.hidden = false;
  }
  updateTrainScore();
});

el.trainNext.addEventListener('click', () => {
  train.over = false;
  newTrainQuestion();
  playTrainQuestion(false);
});

/* ---------------- laboratório de acordes ---------------- */

const lab = { rootIdx: 0, typeId: 'major', inv: 0 };
const labRootMidi = () => rootMidiFor(ROOTS[lab.rootIdx][1]);

function buildLabOptions() {
  [el.labRoot, el.shRoot].forEach((sel) => {
    sel.innerHTML = '';
    ROOTS.forEach((r, i) => sel.add(new Option(fmt(r[0]), String(i))));
    sel.value = String(lab.rootIdx);
  });
  [el.labType, el.shType].forEach((sel) => {
    if (!sel.options.length) CHORD_TYPES.forEach((t) => sel.add(new Option(optLabel(t), t.id)));
    sel.value = lab.typeId;
  });
}

function fillInv(sel, type) {
  sel.innerHTML = '';
  ['Posição fundamental', '1ª inversão', '2ª inversão', '3ª inversão']
    .slice(0, type.parts.length)
    .forEach((t, i) => sel.add(new Option(t, String(i))));
  sel.value = String(lab.inv);
}

function refreshLab() {
  const type = CHORDS[lab.typeId];
  const names = spell(lab.rootIdx, type).map(fmt);
  lab.inv = Math.min(lab.inv, type.parts.length - 1);

  el.labName.textContent = `${fmt(ROOTS[lab.rootIdx][0])}${cfg.solfege && type.sym ? ' ' : ''}${type.sym}`;
  el.labNotes.innerHTML = '';
  names.forEach((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lab-chip';
    b.dataset.i = String(i);
    b.setAttribute('aria-label', `Ouvir a nota ${n}, ${DEGREE_NAMES[type.parts[i].label] || type.parts[i].label}`);
    b.innerHTML = `${n}<small>${type.parts[i].label}</small>`;
    el.labNotes.appendChild(b);
  });
  el.labFormula.textContent = `${type.label} · fórmula ${type.formula}`;
  el.labDesc.textContent = type.desc;
  el.labStep.textContent = 'Toque numa nota para ouvi-la, ou monte o acorde passo a passo.';

  fillInv(el.labInv, type);
  fillInv(el.shInv, type);
  refreshShapes();
}

function playLab(arpeggio) {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const t0 = ctx.currentTime + 0.08;
  const notes = chordMidis(labRootMidi(), CHORDS[lab.typeId], lab.inv);
  notes.forEach((m, i) => {
    scheduleTrainNote(midiToFreq(m), t0 + i * (arpeggio ? 0.32 : 0.035), arpeggio ? 1.6 : 2, voiceLevel(notes.length));
  });
}

el.labRoot.addEventListener('change', () => { lab.rootIdx = Number(el.labRoot.value); refreshLab(); });
el.labType.addEventListener('change', () => { lab.typeId = el.labType.value; refreshLab(); });
el.labInv.addEventListener('change', () => { lab.inv = Number(el.labInv.value); refreshShapes(); });
el.labPlay.addEventListener('click', () => playLab(false));
el.labArp.addEventListener('click', () => playLab(true));

el.labNotes.addEventListener('click', (e) => {
  const chip = e.target.closest('.lab-chip');
  if (!chip) return;
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const semi = CHORDS[lab.typeId].parts[Number(chip.dataset.i)].semi;
  scheduleTrainNote(midiToFreq(labRootMidi() + semi), ctx.currentTime + 0.05, 1.4);
});

el.labBuild.addEventListener('click', () => {
  const type = CHORDS[lab.typeId];
  const names = spell(lab.rootIdx, type).map(fmt);
  const chips = Array.from(el.labNotes.children);
  playLayers(chordMidis(labRootMidi(), type, 0), (k) => {
    chips.forEach((c, i) => c.classList.toggle('on', i <= k));
    const what = DEGREE_NAMES[type.parts[k].label] || type.parts[k].label;
    el.labStep.textContent = k === 0
      ? `1. ${names[0]}: a fundamental dá o nome ao acorde.`
      : `${k + 1}. + ${names[k]}: ${what}.`;
  });
});

/* ---------------- formas: violão e teclado ---------------- */

const sh = { key: '', list: [], idx: 0 };

function refreshShapes() {
  const type = CHORDS[lab.typeId];
  const rootPc = ROOTS[lab.rootIdx][1];
  const names = spell(lab.rootIdx, type).map(fmt);
  el.shRoot.value = String(lab.rootIdx);
  el.shType.value = lab.typeId;
  el.shInv.value = String(lab.inv);
  el.shName.textContent = el.labName.textContent;
  el.shFormula.textContent = `${type.label} · ${names.join(' · ')} · fórmula ${type.formula}`;

  const key = `${lab.rootIdx}|${lab.typeId}|${lab.inv}`;
  if (key !== sh.key) {
    sh.key = key;
    sh.list = findShapes(rootPc, type, lab.inv);
    sh.idx = 0;
  }
  const n = sh.list.length;
  el.shPrev.disabled = n < 2;
  el.shNext.disabled = n < 2;
  el.shPlayGuitar.disabled = n === 0;
  if (n === 0) {
    el.shGuitar.innerHTML = '';
    el.shInfo.textContent = 'Não há uma forma prática no violão para esta combinação. Tente outra posição.';
  } else {
    const s = sh.list[sh.idx];
    el.shGuitar.innerHTML = guitarSvg(s, type, names);
    const strings = s.frets.map((f, i) => `${6 - i}ª ${f < 0 ? 'X' : f}`).join(' · ');
    el.shInfo.textContent =
      `Forma ${sh.idx + 1} de ${n} · ${s.baseFret > 1 ? `a partir da casa ${s.baseFret}` : 'posição aberta'}` +
      `${s.barre ? ' · com pestana' : ''}. Casas por corda: ${strings}`;
  }
  el.shPiano.innerHTML = pianoSvg(chordMidis(labRootMidi(), type, lab.inv), type, rootPc, names);
}

el.shRoot.addEventListener('change', () => { lab.rootIdx = Number(el.shRoot.value); refreshLab(); });
el.shType.addEventListener('change', () => { lab.typeId = el.shType.value; refreshLab(); });
el.shInv.addEventListener('change', () => { lab.inv = Number(el.shInv.value); refreshLab(); });
el.shPrev.addEventListener('click', () => { sh.idx = (sh.idx - 1 + sh.list.length) % sh.list.length; refreshShapes(); });
el.shNext.addEventListener('click', () => { sh.idx = (sh.idx + 1) % sh.list.length; refreshShapes(); });

el.shPlayGuitar.addEventListener('click', () => {
  const s = sh.list[sh.idx];
  if (!s) return;
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const t0 = ctx.currentTime + 0.08;
  let k = 0;
  const count = s.frets.filter((f) => f >= 0).length;
  s.frets.forEach((f, i) => {
    if (f < 0) return;
    scheduleTrainNote(midiToFreq(GUITAR[i] + f), t0 + k * 0.05, 2.2, voiceLevel(count));
    k += 1;
  });
});
el.shPlayPiano.addEventListener('click', () => playLab(false));
el.shArp.addEventListener('click', () => playLab(true));
el.shPiano.addEventListener('click', (e) => {
  const key = e.target.closest('.pk');
  if (!key) return;
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  scheduleTrainNote(midiToFreq(Number(key.dataset.midi)), ctx.currentTime + 0.05, 1.4);
});

/* ---------------- teoria ---------------- */

const th = { pos: Math.min(11, Math.max(0, cfg.thPos | 0)), minor: !!cfg.thMinor, sev: !!cfg.thSev, prog: 0 };
const chordText = (name, sym) => fmt(name) + (cfg.solfege && sym ? ' ' : '') + sym;
const sigText = (pos) => { const s = signature(pos); return s.n === 0 ? 'sem ♯ ou ♭' : `${s.n}${s.kind}`; };
const thField = () => fieldChords(th.pos, th.minor, th.sev);
const thNotes = (c, q = c.q) => chordMidis(48 + c.pc, CHORD_BY_ID[q], 0);
let thTimers = [];

function saveTheory() {
  cfg.thPos = th.pos; cfg.thMinor = th.minor; cfg.thSev = th.sev;
  saveCfg();
}

function thChord(notes, at, dur = 1.6) {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  const t = at == null ? ctx.currentTime + 0.08 : at;
  notes.forEach((m, i) => scheduleTrainNote(midiToFreq(m), t + i * 0.03, dur, voiceLevel(notes.length)));
}

function thSeq(list, onStep, step = 1.25) {
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  thTimers.forEach(clearTimeout);
  thTimers = [];
  const t0 = ctx.currentTime + 0.1;
  list.forEach((notes, k) => {
    thChord(notes, t0 + k * step, step + 0.5);
    thTimers.push(setTimeout(() => onStep(k), Math.max(0, (t0 + k * step - ctx.currentTime) * 1000)));
  });
  thTimers.push(setTimeout(() => onStep(-1), (t0 + list.length * step - ctx.currentTime) * 1000 + 400));
}

function thProgSteps(p) {
  const f = thField();
  return p.s.map((st) => {
    const d = typeof st === 'number' ? st : st[0];
    const q = typeof st === 'number' ? f[d].q : st[1];
    return { name: f[d].name, sym: CHORD_BY_ID[q].sym, notes: thNotes(f[d], q) };
  });
}

function refreshTheory() {
  const sc = majorScale(th.pos);
  const rot = th.minor ? 5 : 0;
  const field = thField();
  const progs = PROGS[th.minor ? 'minor' : 'major'];
  th.prog = Math.min(th.prog, progs.length - 1);

  el.thKey.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const s = majorScale(i);
    el.thKey.add(new Option(`${fmt(th.minor ? s[5].name : s[0].name)} ${th.minor ? 'menor' : 'maior'}${i === 0 ? '' : ` · ${sigText(i)}`}`, String(i)));
  }
  el.thKey.value = String(th.pos);
  el.thMode.value = th.minor ? 'minor' : 'major';
  el.thSeventh.checked = th.sev;

  el.thScale.innerHTML = '';
  for (let k = 0; k < 7; k++) {
    const b = document.createElement('div');
    b.className = 'th-chip';
    b.innerHTML = `<b>${k + 1}</b><span>${fmt(sc[(k + rot) % 7].name)}</span>`;
    el.thScale.appendChild(b);
  }

  el.thField.innerHTML = '';
  field.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `th-chip fn-${c.fn}`;
    b.dataset.d = String(c.d);
    b.setAttribute('aria-label', `Ouvir ${c.numeral}, ${chordText(c.name, c.sym)}`);
    b.innerHTML = `<b>${c.numeral}</b><span>${chordText(c.name, c.sym)}</span>`;
    el.thField.appendChild(b);
  });

  el.thCircle.innerHTML = circleSvg(th.pos, th.minor, fmt);
  const tonic = fmt(sc[rot].name);
  const other = th.minor ? `${fmt(sc[0].name)} maior` : `${fmt(sc[5].name)} menor`;
  el.thCaption.textContent =
    `${tonic} ${th.minor ? 'menor' : 'maior'}: armadura ${sigText(th.pos)}; mesmas notas de ${other}. ` +
    `${field[3].numeral} (${chordText(field[3].name, field[3].sym)}), ${field[0].numeral} (${chordText(field[0].name, field[0].sym)}) ` +
    `e ${field[4].numeral} (${chordText(field[4].name, field[4].sym)}) ficam lado a lado no ciclo. Toque num tom do círculo para mudar.`;

  el.thProg.innerHTML = '';
  progs.forEach((p, i) => el.thProg.add(new Option(`${p.n ? `${p.n}: ` : ''}${p.l}`, String(i))));
  el.thProg.value = String(th.prog);
  const prog = progs[th.prog];
  el.thProgDesc.textContent = prog.d;
  const steps = thProgSteps(prog);
  const nums = prog.l.split(' – ');
  el.thProgView.innerHTML = '';
  steps.forEach((st, i) => {
    const d = document.createElement('div');
    d.className = 'th-chip';
    d.innerHTML = `<b>${nums[i]}</b><span>${chordText(st.name, st.sym)}</span>`;
    el.thProgView.appendChild(d);
  });
}

function thCycle(dir) {
  const list = [];
  const order = [];
  const names = [];
  for (let k = 0; k < 12; k++) {
    const p = (th.pos + dir * k + 12) % 12;
    order.push(p);
    names.push(`${fmt(majorScale(p)[0].name)}7`);
    list.push(chordMidis(48 + posPc(p), CHORD_BY_ID.dom7, 0));
  }
  el.thCycleInfo.textContent = `${names.join(' → ')} → ${names[0]}. ${dir < 0
    ? 'Cada acorde “cai” no próximo: a raiz desce uma quinta.'
    : 'Subindo de quinta em quinta: o som fica mais brilhante a cada passo.'}`;
  thSeq(list, (k) => {
    el.thCircle.querySelectorAll('.cf.play').forEach((n) => n.classList.remove('play'));
    if (k < 0) return;
    const n = el.thCircle.querySelector(`.cf[data-pos="${order[k]}"][data-minor="0"]`);
    if (n) n.classList.add('play');
  }, 0.9);
}

el.thKey.addEventListener('change', () => { th.pos = Number(el.thKey.value); saveTheory(); refreshTheory(); });
el.thMode.addEventListener('change', () => { th.minor = el.thMode.value === 'minor'; th.prog = 0; saveTheory(); refreshTheory(); });
el.thSeventh.addEventListener('change', () => { th.sev = el.thSeventh.checked; saveTheory(); refreshTheory(); });
el.thProg.addEventListener('change', () => { th.prog = Number(el.thProg.value); refreshTheory(); });
el.thCycleQ.addEventListener('click', () => thCycle(-1));
el.thCycleF.addEventListener('click', () => thCycle(1));

el.thField.addEventListener('click', (e) => {
  const b = e.target.closest('.th-chip');
  if (b) thChord(thNotes(thField()[Number(b.dataset.d)]));
});

el.thCircle.addEventListener('click', (e) => {
  const seg = e.target.closest('.cf');
  if (!seg) return;
  th.pos = Number(seg.dataset.pos);
  th.minor = seg.dataset.minor === '1';
  th.prog = 0;
  saveTheory();
  refreshTheory();
  thChord(thNotes(thField()[0]));
});

el.thScalePlay.addEventListener('click', () => {
  const sc = majorScale(th.pos);
  const rot = th.minor ? 5 : 0;
  const tonic = sc[rot].pc;
  const start = 55 + ((tonic - 7 + 12) % 12);
  const ctx = toneContext();
  if (ctx.state !== 'running') ctx.resume();
  thTimers.forEach(clearTimeout);
  thTimers = [];
  const chips = Array.from(el.thScale.children);
  const t0 = ctx.currentTime + 0.1;
  for (let k = 0; k < 8; k++) {
    const midi = k === 7 ? start + 12 : start + ((sc[(k + rot) % 7].pc - tonic + 12) % 12);
    scheduleTrainNote(midiToFreq(midi), t0 + k * 0.42, 1, 0.22);
    thTimers.push(setTimeout(() => chips.forEach((c, i) => c.classList.toggle('on', i === k % 7)), k * 420 + 100));
  }
  thTimers.push(setTimeout(() => chips.forEach((c) => c.classList.remove('on')), 8 * 420 + 500));
});

el.thProgPlay.addEventListener('click', () => {
  const steps = thProgSteps(PROGS[th.minor ? 'minor' : 'major'][th.prog]);
  const chips = Array.from(el.thProgView.children);
  thSeq(steps.map((s) => s.notes), (k) => chips.forEach((c, i) => c.classList.toggle('on', i === k)));
});

el.thLessons.innerHTML = LESSONS.map((l) => `<details class="lesson"${l.open ? ' open' : ''}><summary>${l.t}</summary>${l.h}</details>`).join('');

function refreshNotation() {
  buildTuningSelect();
  applyTuning();
  buildChordGuide();
  buildLabOptions();
  refreshLab();
  refreshTheory();
  updateTrainModeUi();
  if (train.options.length) newTrainQuestion();
}

buildChordGuide();

/* ---------------- abas ---------------- */

function setView(view) {
  el.tunerView.hidden = view !== 'tuner';
  el.metroView.hidden = view !== 'metro';
  el.trainView.hidden = view !== 'train';
  document.body.dataset.view = view;
  el.chordsView.hidden = view !== 'chords';
  el.shapesView.hidden = view !== 'shapes';
  el.thView.hidden = view !== 'theory';
  el.segButtons.forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });

  if (view !== 'metro') stopMetronome();
  if (view !== 'tuner') {
    if (state.listening) stopListening();
    stopTone();
  }
  if (view === 'train' && train.options.length === 0) newTrainQuestion();
  if (view === 'chords') refreshLab();
  if (view === 'shapes') refreshShapes();
  if (view === 'theory') refreshTheory();
  setTimeout(() => {
    const act = document.querySelector('.seg-btn.active');
    if (act && act.scrollIntoView) act.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, 0);
}

el.segButtons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

/* ---------------- PWA ---------------- */

function showToast(msg, action, label) {
  el.toastMsg.textContent = msg;
  el.toastBtn.hidden = !action;
  if (action) {
    el.toastBtn.textContent = label;
    el.toastBtn.onclick = action;
  } else {
    setTimeout(() => { el.toast.hidden = true; }, 4000);
  }
  el.toast.hidden = false;
}

// Atualização automática: o app procura versão nova ao abrir, ao voltar para o app, ao ficar
// online e a cada hora. A versão nova é aplicada sozinha quando ninguém está usando o app
// (logo ao abrir ou quando ele vai para segundo plano); no meio do uso, aparece o aviso.
let swReg = null;
let waitingWorker = null;
let userAsked = false;
let reloadPending = false;
let reloading = false;
let touched = false;
window.addEventListener('pointerdown', () => { touched = true; }, { once: true });
const appIdle = () => !state.listening && !metro.playing && !state.tone;

function applyUpdate(auto = false) {
  userAsked = true;
  if (waitingWorker) waitingWorker.postMessage('SKIP_WAITING');
  if (auto) el.toast.hidden = true;
}

function offerUpdate(worker) {
  waitingWorker = worker;
  if (document.hidden || (performance.now() < 8000 && !touched && appIdle())) {
    applyUpdate(true);
    return;
  }
  showToast('Nova versão disponível.', () => applyUpdate(), 'Atualizar');
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const hadController = !!navigator.serviceWorker.controller;
      swReg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      if (swReg.waiting && hadController) offerUpdate(swReg.waiting);
      swReg.addEventListener('updatefound', () => {
        const w = swReg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state !== 'installed') return;
          if (hadController) offerUpdate(w);
          else showToast('Pronto para uso offline.');
        });
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        if (document.hidden || userAsked) {
          reloading = true;
          location.reload();
        } else {
          reloadPending = true;
        }
      });

      const check = () => { if (navigator.onLine) swReg.update().catch(() => {}); };
      setInterval(check, 60 * 60 * 1000);
      window.addEventListener('online', check);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (waitingWorker) applyUpdate(true);
        } else if (reloadPending && !reloading) {
          reloading = true;
          location.reload();
        } else {
          check();
        }
      });
      // pede ao navegador para não apagar os dados do app (útil no Safari)
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    } catch (e) { /* sem service worker: o app segue online */ }
  });
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  el.installBtn.hidden = false;
});

el.installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  el.installBtn.hidden = true;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
});

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone =
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
if (isIos && !standalone && !cfg.iosTipDismissed) el.iosTip.hidden = false;
el.iosTipClose.addEventListener('click', () => {
  el.iosTip.hidden = true;
  cfg.iosTipDismissed = true;
  saveCfg();
});

/* ---------------- init ---------------- */

el.notationSelect.value = cfg.solfege ? 'solfege' : 'abc';
el.notationSelect.addEventListener('change', () => {
  cfg.solfege = el.notationSelect.value === 'solfege';
  saveCfg();
  refreshNotation();
});
A4_LIST.forEach((v) => el.a4Select.add(new Option(`${v} Hz`, String(v))));
el.a4Select.value = String(A4);
el.a4Select.addEventListener('change', () => {
  cfg.a4 = Number(el.a4Select.value);
  saveCfg();
  setReference(cfg.a4);
  stopTone();
  applyTuning();
});

applyTuning();
buildTuningSelect();
buildTicks();
buildMetroOptions();
buildLabOptions();
setBpm(cfg.bpm || 90);
setMeter(METERS.includes(cfg.meter) ? cfg.meter : '4/4');
setSubdiv([1, 2, 3, 4].includes(cfg.subdiv) ? cfg.subdiv : 1);
resetDisplay('Toque em ativar e toque uma corda');
