import { detectPitch, freqToNote, centsBetween, midiToFreq, setReference } from './pitch.js';
import { renderGuitar, renderElectric, renderPiano, renderEPiano } from './synth.js';
import { initStudy } from './estudo.js';
import { initChords } from './acordes.js';
import {
  ROOT_OPTIONS, rootByName, TYPE_BY_ID, MAIN_TYPES, CHORD_TYPES, optLabel, spellType, chordMidis, fmt,
  setSolfege, normTimbre, isPlucked, DEGREE_NAMES,
} from './base.js';

/* ---------------- afinações ---------------- */

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

function noteName(midi, flats = false) {
  const names = flats ? FLAT_NAMES : SHARP_NAMES;
  return names[((midi % 12) + 12) % 12];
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
].map((t) => ({ ...t, notes: t.midis.map((m) => noteName(m)).join(' ') }));

const PREFS_KEY = 'afina-ritmo-prefs';

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return p && typeof p === 'object' ? p : {};
  } catch (e) {
    return {};
  }
}

const prefs = loadPrefs();

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (e) {
    /* armazenamento bloqueado: as preferências valem só nesta sessão */
  }
}

const VIEWS = ['tuner', 'metro', 'train', 'chords', 'study'];
let currentView = 'tuner';

const REF_MIN = 415;
const REF_MAX = 466;
const REF_DEFAULT = 440;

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
  refDown: document.getElementById('ref-down'),
  refUp: document.getElementById('ref-up'),
  refValue: document.getElementById('ref-value'),
  timbreSelect: document.getElementById('timbre-select'),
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
  studyView: document.getElementById('study-view'),
  chordsView: document.getElementById('chords-view'),
  trainPrompt: document.getElementById('train-prompt'),
  notationSelect: document.getElementById('notation-select'),
  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toast-msg'),
  toastBtn: document.getElementById('toast-btn'),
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
  live: document.getElementById('live-region'),
};

const state = {
  tuningIndex:
    Number.isInteger(prefs.tuning) && prefs.tuning >= 0 && prefs.tuning < TUNINGS.length ? prefs.tuning : 0,
  a4: Number.isInteger(prefs.a4) && prefs.a4 >= REF_MIN && prefs.a4 <= REF_MAX ? prefs.a4 : REF_DEFAULT,
  transpose:
    Number.isInteger(prefs.transpose) && prefs.transpose >= -6 && prefs.transpose <= 6 ? prefs.transpose : 0, // semitons aplicados sobre a afinação escolhida
  strings: [],
  selected: -1, // -1 = automático (qualquer corda)
  highlight: 0,
  stream: null,
  source: null,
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

setReference(state.a4);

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

// "E A D G B E" -> "Mi Lá Ré Sol Si Mi" quando a notação é Dó Ré Mi
const fmtList = (text) => text.replace(/(^|\s)([A-G][♯♭]?)(?=\s|$)/g, (m, sp, n) => sp + fmt(n));

function buildTuningSelect() {
  el.tuningSelect.innerHTML = '';
  TUNINGS.forEach((t, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${t.name} · ${fmtList(t.notes)}`;
    el.tuningSelect.appendChild(o);
  });
  el.tuningSelect.value = String(state.tuningIndex);
}

el.tuningSelect.addEventListener('change', () => {
  state.tuningIndex = Number(el.tuningSelect.value);
  prefs.tuning = state.tuningIndex;
  savePrefs();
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
  if (currentView === 'tuner') el.modeLabel.textContent = state.strings.map((s) => fmt(s.name)).join(' ');
  updateTransposeUi();
  updateRefUi();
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
  prefs.transpose = next;
  savePrefs();
  state.smoothFreq = 0;
  stopTone();
  applyTuning();
  resetDisplay(state.listening ? 'Aguardando o som…' : 'Toque em ativar e toque uma corda');
}

el.transposeDown.addEventListener('click', () => setTranspose(state.transpose - 1));
el.transposeUp.addEventListener('click', () => setTranspose(state.transpose + 1));
el.transposeValue.addEventListener('click', () => setTranspose(0));

/* ---------------- referência de Lá (A4) ---------------- */

function updateRefUi() {
  const hz = state.a4;
  el.refValue.textContent = `${hz} Hz`;
  el.refValue.classList.toggle('active', hz !== REF_DEFAULT);
  el.refValue.setAttribute(
    'aria-label',
    hz === REF_DEFAULT ? 'Lá 4 em 440 Hz, padrão' : `Lá 4 em ${hz} Hz. Toque para voltar a 440 Hz`
  );
  el.refDown.disabled = hz <= REF_MIN;
  el.refUp.disabled = hz >= REF_MAX;
}

function setReferenceHz(value) {
  const next = Math.max(REF_MIN, Math.min(REF_MAX, Math.round(value)));
  if (next === state.a4) return;
  state.a4 = next;
  prefs.a4 = next;
  savePrefs();
  setReference(next);
  state.smoothFreq = 0;
  stopTone();
  applyTuning();
  resetDisplay(state.listening ? 'Aguardando o som…' : 'Toque em ativar e toque uma corda');
}

el.refDown.addEventListener('click', () => setReferenceHz(state.a4 - 1));
el.refUp.addEventListener('click', () => setReferenceHz(state.a4 + 1));
el.refValue.addEventListener('click', () => setReferenceHz(REF_DEFAULT));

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
    b.innerHTML = `<span class="s-note">${fmt(s.name)}</span><span class="s-hint">${s.label}</span>`;
    b.setAttribute('aria-label', `Ouvir a corda ${s.label}, nota ${fmt(s.name)}${s.octave}`);
    b.title = `Ouvir ${fmt(s.name)}${s.octave}`;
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

let lastAnnounce = '';
function announce(text) {
  if (text === lastAnnounce) return;
  lastAnnounce = text;
  if (el.live) el.live.textContent = text;
}

function resetDisplay(message) {
  setNeedle(0);
  el.note.textContent = '—';
  el.note.classList.add('idle');
  el.octave.textContent = '';
  el.cents.textContent = '';
  el.status.textContent = message;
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
    state.toneCtx = new Ctx();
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
  el.toneBtn.textContent = state.tone ? 'Parar som' : `Ouvir ${fmt(s.name)}${s.octave}`;
  el.toneBtn.classList.toggle('playing', !!state.tone);
  el.toneBtn.setAttribute('aria-label', `Ouvir a nota ${s.name}${s.octave}`);
}

function stopTone() {
  el.strings.querySelectorAll('.string.playing').forEach((b) => b.classList.remove('playing'));
  const tone = state.tone;
  if (!tone) return;
  state.tone = null;
  clearTimeout(tone.timer);
  const ctx = tone.ctx;
  const now = ctx.currentTime;
  tone.gain.gain.cancelScheduledValues(now);
  tone.gain.gain.setValueAtTime(Math.max(tone.gain.gain.value, 0.0001), now);
  tone.gain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
  tone.oscs.forEach((o) => o.stop(now + 0.25));
  setTimeout(() => {
    tone.oscs.forEach((o) => o.disconnect());
    tone.gain.disconnect();
  }, 320);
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
  if (ctx.state === 'suspended') ctx.resume();

  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
  gain.connect(ctx.destination);

  // fundamental + oitava suave: som de corda, mais fácil de ouvir no celular
  const fundamental = ctx.createOscillator();
  fundamental.type = 'sine';
  fundamental.frequency.value = s.freq;

  const harmonic = ctx.createOscillator();
  harmonic.type = 'triangle';
  harmonic.frequency.value = s.freq * 2;
  const harmonicGain = ctx.createGain();
  harmonicGain.gain.value = 0.22;
  harmonic.connect(harmonicGain);
  harmonicGain.connect(gain);

  fundamental.connect(gain);
  fundamental.start(now);
  harmonic.start(now);

  const timer = setTimeout(stopTone, 4000);
  state.tone = { ctx, gain, oscs: [fundamental, harmonic], timer };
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
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    resetDisplay('Microfone indisponível');
    el.hint.textContent =
      'Este navegador não liberou o microfone. Abra o app por https (ou instalado) em um navegador atual.';
    return;
  }
  el.startBtn.disabled = true;
  try {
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

    state.stream = stream;
    state.source = source;
    state.ctx = ctx;
    state.analyser = analyser;
    state.buffer = new Float32Array(analyser.fftSize);
    state.listening = true;

    syncWakeLock();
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
  state.stream = null;
  if (state.source) {
    try { state.source.disconnect(); } catch (e) { /* já desconectado */ }
  }
  state.source = null;
  syncWakeLock();
  state.analyser = null;
  state.buffer = null;
  state.smoothFreq = 0;
  el.startBtn.textContent = 'Ativar microfone';
  el.startBtn.classList.remove('listening');
  el.hint.textContent = 'O som é processado no seu aparelho. Nada é enviado para a internet.';
  resetDisplay('Toque em ativar e toque uma corda');
}

function loop() {
  if (!state.listening) return;
  state.raf = requestAnimationFrame(loop);

  const now = performance.now();
  if (now - state.lastUpdate < 60) return;
  state.lastUpdate = now;

  state.analyser.getFloatTimeDomainData(state.buffer);
  // só procura a partir de um pouco abaixo da corda mais grave: bem menos cálculo no celular
  const lowest = Math.min(...state.strings.map((s) => s.freq));
  const minFreq = Math.max(28, lowest * 0.6);
  const { freq, clarity } = detectPitch(state.buffer, state.ctx.sampleRate, minFreq);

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
  // se a nota mudou de verdade (mais de ~1 semitom), não mistura com a leitura anterior
  const jumped = state.smoothFreq && Math.abs(Math.log2(freq / state.smoothFreq)) > 1 / 12;
  state.smoothFreq = state.smoothFreq && !jumped ? state.smoothFreq * 0.72 + freq * 0.28 : freq;
  const f = state.smoothFreq;

  const showNote = (name, octave) => {
    el.note.textContent = fmt(name);
    el.note.classList.remove('idle');
    el.octave.textContent = octave;
  };
  const showCents = (cents) => {
    el.cents.textContent = `${cents >= 0 ? '+' : '−'}${Math.abs(Math.round(cents))} cents`;
    const abs = Math.abs(cents);
    const inTune = abs <= 5 && clarity > 0.6;
    paintInTune(inTune);
    el.needle.setAttribute('class', 'needle' + (inTune ? '' : abs <= 18 ? ' warm' : ' neutral'));
    el.status.textContent = inTune ? 'No tom' : cents < 0 ? 'Afrouxe a corda' : 'Aperte a corda';
    announce(inTune ? 'No tom' : '');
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

/* ---------------- tela acesa (Wake Lock) ---------------- */

// Mantém a tela ligada enquanto o microfone ou o metrônomo estão em uso.
let wakeSentinel = null;

async function syncWakeLock() {
  if (!('wakeLock' in navigator)) return;
  const want = () => state.listening || metro.playing;
  try {
    if (want() && !wakeSentinel) {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinel.addEventListener('release', () => {
        if (wakeSentinel === sentinel) wakeSentinel = null;
      });
      wakeSentinel = sentinel;
      // parou de ser necessário enquanto esperávamos a resposta
      if (!want()) syncWakeLock();
    } else if (!want() && wakeSentinel) {
      const sentinel = wakeSentinel;
      wakeSentinel = null;
      await sentinel.release();
    }
  } catch (e) {
    /* sem permissão ou bateria baixa: o app segue funcionando, só a tela pode apagar */
  }
}

/* ---------------- metrônomo ---------------- */

const METERS = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '12/8'];
const SUBDIVS = [
  { value: 1, label: 'Sem subdivisão' },
  { value: 2, label: '2 por tempo' },
  { value: 3, label: '3 por tempo' },
  { value: 4, label: '4 por tempo' },
];
// grupos de acento (em tempos) para compassos compostos/irregulares
const METER_ACCENTS = {
  '6/8': [0, 3],
  '7/8': [0, 2, 4],
  '12/8': [0, 3, 6, 9],
};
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
  const bpm = Math.max(40, Math.min(220, Math.round(value)));
  metro.bpm = bpm;
  prefs.bpm = bpm;
  savePrefs();
  el.bpmValue.textContent = String(bpm);
  el.bpmRange.value = String(bpm);
}

function paintBeat(index) {
  Array.from(el.beats.children).forEach((dot, i) => {
    dot.classList.toggle('on', i === index);
  });
}

function scheduleClick(time, level, beatIndex) {
  const ctx = toneContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  // nível 2 = primeiro tempo do compasso, 1 = tempo normal, 0 = subdivisão
  // nível 3 = início de grupo dentro do compasso (ex.: 6/8 acentua o 1 e o 4)
  const freq = level === 2 ? 1568 : level === 3 ? 1318 : level === 1 ? 1046 : 1318;
  const peak = level === 2 ? 0.34 : level === 3 ? 0.27 : level === 1 ? 0.2 : 0.11;

  osc.type = 'sine';
  osc.frequency.value = freq;

  // envelope curto: clique seco, sem estourar o alto-falante
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(peak, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.09);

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
    const groups = METER_ACCENTS[metro.meter];
    const level = onBeat
      ? metro.beat === 0
        ? 2
        : groups && groups.includes(metro.beat)
          ? 3
          : 1
      : 0;
    scheduleClick(metro.nextTime, level, metro.beat);
    metro.nextTime += step;
    metro.sub += 1;
    if (metro.sub >= metro.subdiv) {
      metro.sub = 0;
      metro.beat = (metro.beat + 1) % metro.beats;
    }
  }
}

function startMetronome() {
  const ctx = toneContext();
  if (ctx.state === 'suspended') ctx.resume();
  metro.playing = true;
  metro.beat = 0;
  metro.sub = 0;
  metro.nextTime = ctx.currentTime + 0.08;
  metro.timer = setInterval(metroTick, 25);
  syncWakeLock();
  el.metroBtn.textContent = 'Parar';
  el.metroBtn.classList.add('listening');
  metroTick();
}

function stopMetronome() {
  if (!metro.playing) return;
  metro.playing = false;
  clearInterval(metro.timer);
  syncWakeLock();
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
  prefs.meter = label;
  savePrefs();
  metro.beats = Number(label.split('/')[0]);
  metro.beat = 0;
  metro.sub = 0;
  el.meterSelect.value = label;
  buildBeatDots(metro.beats);
  paintBeat(-1);
}

function setSubdiv(value) {
  metro.subdiv = value;
  prefs.subdiv = value;
  savePrefs();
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

const CHORDS = TYPE_BY_ID;
const ALL_CHORDS = MAIN_TYPES.map((t) => t.id);
const INV_LABELS = ['Fundamental', '1ª inversão', '2ª inversão'];
const TRAIN_ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'].map(rootByName);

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

const qt = (t) => `\u201c${t}\u201d`;
const MODES = {
  interval: { title: 'Qual é o intervalo?', play: 'Ouvir o intervalo', next: 'Próximo intervalo',
    hint: `Toque em ${qt('Ouvir o intervalo')} e escolha uma das opções.` },
  note: { title: 'Qual é a nota?', play: 'Ouvir a nota', next: 'Próxima nota',
    hint: `Toque em ${qt('Ouvir a nota')} e escolha qual é.` },
  chord: { title: 'O acorde é maior ou menor?', play: 'Ouvir o acorde', next: 'Próximo acorde',
    hint: `Toque em ${qt('Ouvir o acorde')} e diga se é maior ou menor.` },
  challenge: { title: 'Que acorde é este?', play: 'Ouvir o acorde', next: 'Continuar',
    hint: `Toque em ${qt('Ouvir o acorde')} e diga qual é. A cada 3 acertos entram acordes mais difíceis.` },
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
  } catch (e) {
    /* dados inválidos: começa do zero */
  }
  return out;
}

const records = loadRecords();

function saveRecords() {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch (e) {
    /* modo privado do navegador pode bloquear; o recorde vale só nesta sessão */
  }
}

const TIMBRE_OPTIONS = ['pluck', 'electric', 'piano', 'epiano', 'pure'];

const train = {
  timbre: TIMBRE_OPTIONS.includes(prefs.timbre) ? prefs.timbre : 'pluck',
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
    train.target = fmt(noteName(train.root));
    train.options = shuffled(SHARP_NAMES.map(fmt));
  } else if (m === 'chord' || m === 'challenge') {
    const pool = m === 'chord' ? CHORD_LEVELS[0] : CHORD_LEVELS[challengeLevel()];
    train.root = randomInt(55, 64);
    train.chordId = pick(pool);
    train.target = CHORDS[train.chordId].label;
    train.options = shuffled(pool.map((id) => CHORDS[id].label));
  } else if (m === 'formation') {
    const pool = FORM_LEVELS[Math.min(FORM_LEVELS.length - 1, Math.floor(train.streak / 3))];
    const root = pick(TRAIN_ROOTS);
    train.chordId = pick(pool);
    const type = CHORDS[train.chordId];
    train.root = rootMidiFor(root.pc);
    train.target = optLabel(type);
    const others = shuffled(pool.filter((id) => id !== train.chordId)).slice(0, 3);
    train.options = shuffled([train.target, ...others.map((id) => optLabel(CHORDS[id]))]);
    train.played = true; // dá para responder lendo as notas; o som vem junto
    el.trainPrompt.innerHTML =
      `${spellType(root, type).map(fmt).join(' · ')}<small>raiz ${fmt(root.name)} · fórmula ${type.formula}</small>`;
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

// Timbre puro: senoidal + oitava suave (bom para comparar alturas).
function schedulePureNote(freq, start, duration) {
  const ctx = toneContext();
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
  gain.gain.setValueAtTime(0.18, start + duration - 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const harm = ctx.createOscillator();
  harm.type = 'triangle';
  harm.frequency.value = freq * 2;
  const harmGain = ctx.createGain();
  harmGain.gain.value = 0.18;
  harm.connect(harmGain);
  harmGain.connect(gain);
  osc.connect(gain);

  osc.start(start);
  harm.start(start);
  osc.stop(start + duration + 0.05);
  harm.stop(start + duration + 0.05);
  osc.onended = () => {
    osc.disconnect();
    harm.disconnect();
    harmGain.disconnect();
    gain.disconnect();
  };
}

// Violão e piano: a nota é calculada em synth.js, guardada em cache e tocada como buffer.
const noteCache = new Map();
const liveNotes = new Set();

function noteBuffer(ctx, kind, freq, duration) {
  const key = `${kind}|${freq.toFixed(2)}|${Math.round(duration * 10)}|${ctx.sampleRate}`;
  let buf = noteCache.get(key);
  if (buf) return buf;
  const seconds = duration + 0.05;
  const render = { pluck: renderGuitar, electric: renderElectric, piano: renderPiano, epiano: renderEPiano }[kind] || renderGuitar;
  const data = render(freq, ctx.sampleRate, seconds);
  buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buf.getChannelData(0).set(data);
  if (noteCache.size > 160) noteCache.clear();
  noteCache.set(key, buf);
  return buf;
}

function scheduleSampleNote(kind, freq, start, duration, level = 1) {
  const ctx = toneContext();
  const peak = 0.4 * level;
  const src = ctx.createBufferSource();
  src.buffer = noteBuffer(ctx, kind, freq, duration);
  const gain = ctx.createGain();
  // a nota toca inteira e só some no fim da duração pedida
  const fade = Math.min(0.15, duration * 0.4);
  gain.gain.setValueAtTime(peak, start);
  gain.gain.setValueAtTime(peak, start + duration - fade);
  gain.gain.linearRampToValueAtTime(0.0001, start + duration);
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
  src.stop(start + duration + 0.02);
  const entry = { src, gain };
  liveNotes.add(entry);
  src.onended = () => {
    liveNotes.delete(entry);
    src.disconnect();
    gain.disconnect();
  };
}

// Corta com suavidade todas as notas de violão/piano que estão tocando ou agendadas.
function silenceAll() {
  const ctx = state.toneCtx;
  if (!ctx) return;
  const now = ctx.currentTime;
  liveNotes.forEach(({ src, gain }) => {
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.06);
      src.stop(now + 0.08);
    } catch (e) {
      /* a nota já terminou */
    }
  });
  liveNotes.clear();
}

// Toca uma lista de notas {midi, at, duration, level, timbre} a partir de agora.
function playScheduled(list) {
  const ctx = toneContext();
  if (ctx.state === 'suspended') ctx.resume();
  const kind = (n) => normTimbre(n.timbre);
  // monta os sons antes de marcar o relógio, para a primeira nota não atrasar
  list.forEach((n) => noteBuffer(ctx, kind(n), midiToFreq(n.midi), n.duration || 1.8));
  const base = ctx.currentTime + 0.06;
  list.forEach((n) =>
    scheduleSampleNote(kind(n), midiToFreq(n.midi), base + n.at, n.duration || 1.8, n.level ?? 1)
  );
}

function scheduleTrainNote(freq, start, duration, timbre = train.timbre, level = 1) {
  if (timbre === 'pure') schedulePureNote(freq, start, duration);
  else scheduleSampleNote(normTimbre(timbre), freq, start, duration, level);
}

// Como cada instrumento "monta" o acorde: cordas abrem o acorde como nas cordas soltas
// (baixo, quinta, fundamental, terça e quinta/sétima); teclados tocam baixo + acorde fechado;
// em inversão o acorde fica fechado para a nota mais grave aparecer bem.
function chordVoicing(type, root, timbre, inv = 0) {
  const iv = type.intervals;
  if (inv > 0) return chordMidis(root, type, inv);
  if (isPlucked(timbre)) {
    const fifth = iv.find((i) => i >= 6 && i <= 8);
    const rest = iv.filter((i) => i !== 0 && i !== fifth);
    const notes = [root - 12];
    if (fifth != null) notes.push(root - 12 + fifth);
    notes.push(root, ...rest.map((i) => root + i));
    if (rest.length < 2 && fifth != null) notes.push(root + fifth);
    return notes;
  }
  if (timbre === 'pure') return iv.map((n) => root + n);
  return [root - 12, ...iv.map((n) => root + n)];
}

const CHORD_SPACING = { pluck: 0.042, electric: 0.036, piano: 0.014, epiano: 0.014, pure: 0.035 };
const voiceLevel = (n, timbre) => (timbre === 'pure' ? 1 : Math.min(0.62, 2.6 / Math.max(1, n)));

function playChord(chordId, root, at, timbre = train.timbre, duration = 1.8, inv = 0) {
  const ctx = toneContext();
  if (ctx.state === 'suspended') ctx.resume();
  const start = at == null ? ctx.currentTime + 0.08 : at;
  const notes = chordVoicing(CHORDS[chordId], root, timbre, inv);
  const spacing = CHORD_SPACING[timbre] || 0.04;
  // leve dedilhado/arpejo: as notas entram uma após a outra, de baixo para cima
  notes.forEach((midi, i) => {
    scheduleTrainNote(midiToFreq(midi), start + i * spacing, duration, timbre, voiceLevel(notes.length, timbre));
  });
}

// Formação: toca a fundamental sozinha e depois acrescenta uma nota por vez.
function playLayers(midis) {
  const ctx = toneContext();
  if (ctx.state === 'suspended') ctx.resume();
  const t0 = ctx.currentTime + 0.1;
  midis.forEach((_, k) => {
    const t = t0 + k * 1.15;
    midis.slice(0, k + 1).forEach((m, i) => {
      scheduleTrainNote(midiToFreq(m), t + i * 0.02, 1.05, train.timbre, voiceLevel(k + 1, train.timbre));
    });
  });
}

function buildChordGuide() {
  el.guideList.innerHTML = '';
  const c = rootByName('C');
  MAIN_TYPES.forEach((chord) => {
    const li = document.createElement('li');
    li.className = 'guide-item';

    const text = document.createElement('div');
    text.className = 'guide-text';
    const title = document.createElement('strong');
    title.textContent = chord.sym ? `${chord.label} (${chord.sym})` : chord.label;
    const notes = document.createElement('span');
    notes.className = 'guide-notes';
    notes.textContent = `${spellType(c, chord).map(fmt).join(' · ')}  |  ${chord.formula}`;
    const desc = document.createElement('p');
    desc.textContent = chord.desc;
    text.append(title, notes, desc);

    const buttons = document.createElement('div');
    buttons.className = 'guide-btns';
    [
      ['pluck', 'Violão'],
      ['piano', 'Piano'],
    ].forEach(([timbre, label]) => {
      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'guide-play';
      play.dataset.chord = chord.id;
      play.dataset.timbre = timbre;
      play.textContent = label;
      play.setAttribute('aria-label', `Ouvir o acorde ${chord.label} no ${label.toLowerCase()}`);
      buttons.appendChild(play);
    });

    li.append(text, buttons);
    el.guideList.appendChild(li);
  });
}

el.guideList.addEventListener('click', (e) => {
  const btn = e.target.closest('.guide-play');
  if (!btn) return;
  playChord(btn.dataset.chord, 60, null, btn.dataset.timbre, 2.6);
});

buildChordGuide();

function playTrainQuestion(together = false) {
  const ctx = toneContext();
  if (ctx.state === 'suspended') ctx.resume();
  if (!train.played) {
    train.played = true;
    el.trainAnswers.querySelectorAll('.train-answer').forEach((b) => {
      b.disabled = false;
    });
  }

  const now = ctx.currentTime + 0.08;
  const m = train.mode;
  if (m === 'note') {
    scheduleTrainNote(midiToFreq(train.root), now, 1.3);
  } else if (m === 'inversion') {
    playChord(train.chordId, train.root, now, train.timbre, 1.8, train.inv);
  } else if (m !== 'interval') {
    playChord(train.chordId, train.root, now);
  } else {
    const low = midiToFreq(train.root);
    const high = midiToFreq(train.root + train.interval.semi);
    if (together) {
      scheduleTrainNote(low, now, 1.6, train.timbre, 0.75);
      scheduleTrainNote(high, now, 1.6, train.timbre, 0.75);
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
    el.trainPrompt.textContent = `Baixo: ${fmt(noteName(bass))}`;
    el.trainPrompt.hidden = false;
  }
  updateTrainScore();
});

el.trainNext.addEventListener('click', () => {
  train.over = false;
  newTrainQuestion();
  playTrainQuestion(false);
});

el.timbreSelect.value = train.timbre;
el.timbreSelect.addEventListener('change', () => {
  train.timbre = TIMBRE_OPTIONS.includes(el.timbreSelect.value) ? el.timbreSelect.value : 'pluck';
  prefs.timbre = train.timbre;
  savePrefs();
});

updateTrainModeUi();

/* ---------------- notação (C D E ou Dó Ré Mi) ---------------- */

function refreshNotation() {
  buildTuningSelect();
  applyTuning();
  buildChordGuide();
  chords.refresh();
  study.refresh();
  updateTrainModeUi();
  if (train.options.length) newTrainQuestion();
}

el.notationSelect.value = prefs.solfege ? 'solfege' : 'abc';
el.notationSelect.addEventListener('change', () => {
  prefs.solfege = el.notationSelect.value === 'solfege';
  setSolfege(prefs.solfege);
  savePrefs();
  refreshNotation();
});

/* ---------------- abas ---------------- */

const AREA_LABEL = {
  metro: 'Tempo firme, ritmo certo',
  chords: 'Montagem e formas dos acordes',
  train: 'Treino de ouvido',
  study: 'Harmonia e tirar de ouvido',
};

function setView(view) {
  if (!VIEWS.includes(view)) view = 'tuner';
  currentView = view;
  document.body.dataset.area = view;
  el.tunerView.hidden = view !== 'tuner';
  el.metroView.hidden = view !== 'metro';
  el.trainView.hidden = view !== 'train';
  el.studyView.hidden = view !== 'study';
  el.chordsView.hidden = view !== 'chords';
  el.segButtons.forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  el.modeLabel.textContent =
    view === 'tuner' ? state.strings.map((s) => fmt(s.name)).join(' ') : AREA_LABEL[view];

  if (view !== 'metro') stopMetronome();
  if (view !== 'tuner') {
    if (state.listening) stopListening();
    stopTone();
  }
  if (view === 'train' && train.options.length === 0) newTrainQuestion();
  if (view === 'study') study.enter();
  else study.leave();
  if (view === 'chords') chords.enter();
  else chords.leave();

  prefs.view = view;
  savePrefs();
}

const chords = initChords({
  container: el.chordsView,
  prefs,
  savePrefs,
  play: playScheduled,
  silence: silenceAll,
});

const study = initStudy({
  container: el.studyView,
  prefs,
  savePrefs,
  play: playScheduled,
  silence: silenceAll,
  goTo: (view) => {
    setView(view);
    window.scrollTo({ top: 0 });
  },
});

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
    } catch (e) {
      /* sem service worker: o app segue online */
    }
  });
}

let deferredPrompt = null;
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  el.installBtn.hidden = true;
});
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
if (isIos && !standalone && !prefs.iosTipDismissed) el.iosTip.hidden = false;
const iosClose = document.getElementById('ios-tip-close');
if (iosClose) {
  iosClose.addEventListener('click', () => {
    el.iosTip.hidden = true;
    prefs.iosTipDismissed = true;
    savePrefs();
  });
}

/* ---------------- init ---------------- */

setSolfege(!!prefs.solfege);

buildTuningSelect();
applyTuning();
buildTicks();
buildMetroOptions();
setBpm(Number.isFinite(prefs.bpm) ? prefs.bpm : 90);
setMeter(METERS.includes(prefs.meter) ? prefs.meter : '4/4');
setSubdiv(SUBDIVS.some((s) => s.value === prefs.subdiv) ? prefs.subdiv : 1);
resetDisplay('Toque em ativar e toque uma corda');
setView(VIEWS.includes(prefs.view) ? prefs.view : 'tuner');
