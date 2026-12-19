// Área de Estudo do Jubal: formação de acordes, campo harmônico, ciclo de quintas e quartas,
// escalas, intervalos e um passo a passo para tirar música de ouvido.
// O áudio vem do app.js (play / silence), para não duplicar o sintetizador.

import {
  h, s, chips, playBtn, callout, fretboard, mod12, rootByName, ROOT_OPTIONS, TYPE_BY_ID, spell,
  ptName, fmt, fmtChord, TIMBRES, isPlucked, normTimbre,
} from './base.js';
import { LESSONS } from './licoes.js';

/* ---------------- campo harmônico ---------------- */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ROMAN_SUFFIX = {
  major: '', minor: '', dim: '°', aug: '+', maj7: '7M', dom7: '7', min7: '7', m7b5: 'ø', dim7: '°7',
  mmaj7: '7M', maj7s5: '7M(♯5)',
};
const LOWER_CASE = new Set(['minor', 'min7', 'm7b5', 'dim', 'dim7', 'mmaj7']);
const TRIAD_BY = { '4,7': 'major', '3,7': 'minor', '3,6': 'dim', '4,8': 'aug' };
const TETRAD_BY = {
  '4,7,11': 'maj7', '4,7,10': 'dom7', '3,7,10': 'min7', '3,6,10': 'm7b5',
  '3,6,9': 'dim7', '3,7,11': 'mmaj7', '4,8,11': 'maj7s5',
};

const FUNCTIONS = {
  T: { name: 'Tônica', color: 'var(--accent)', text: 'repouso, "casa"' },
  SD: { name: 'Subdominante', color: '#ffb454', text: 'afasta da casa, abre' },
  D: { name: 'Dominante', color: '#ff7a9c', text: 'tensão, pede para voltar' },
};

const MODES = {
  major: { name: 'Maior', semis: [0, 2, 4, 5, 7, 9, 11], fn: ['T', 'SD', 'T', 'SD', 'D', 'T', 'D'] },
  minor: { name: 'Menor natural', semis: [0, 2, 3, 5, 7, 8, 10], fn: ['T', 'SD', 'T', 'SD', 'D', 'SD', 'D'] },
  harm: { name: 'Menor harmônica', semis: [0, 2, 3, 5, 7, 8, 11], fn: ['T', 'SD', 'T', 'SD', 'D', 'SD', 'D'] },
};

// progressões: cada item é [grau (0 a 6), 'V' para forçar o dominante maior]
const PROGRESSIONS = {
  major: [
    { desc: 'A base do rock, do forró, do sertanejo e dos hinos: casa, abertura, tensão e volta à casa.', steps: [[0], [3], [4], [0]] },
    { desc: 'A "progressão do pop": está em milhares de músicas atuais.', steps: [[0], [4], [5], [3]] },
    { desc: 'A mesma família, começando pelo vi: o clima fica mais emotivo.', steps: [[5], [3], [0], [4]] },
    { desc: 'Clássica do samba-canção e dos anos 50: cada raiz cai uma quinta (menos o primeiro passo).', steps: [[0], [5], [1], [4]] },
    { desc: 'Clima de balada romântica dos anos 50 e de MPB antiga.', steps: [[0], [5], [3], [4]] },
    { desc: 'O movimento mais importante do jazz e da bossa nova: cada acorde cai uma quinta no seguinte.', steps: [[1], [4], [0]] },
    { desc: 'O ciclo das quartas dentro do tom: cada raiz cai uma quinta (ou sobe uma quarta) até voltar ao começo.', steps: [[5], [1], [4], [0], [3], [6], [2], [5]] },
  ],
  minor: [
    { desc: 'O menor "natural": sombrio e suave, comum em baladas e folk.', steps: [[0], [3], [4], [0]] },
    { desc: 'Muito usada no pop, no rock e na música eletrônica. Soa épica.', steps: [[0], [5], [2], [6]] },
    { desc: 'Com o V maior (dominante), a volta à tônica fica bem mais forte. Comum no samba e no tango.', steps: [[0], [3], [4, 'dom7'], [0]] },
    { desc: 'O ii–V–I do tom menor: base da bossa nova e do jazz.', steps: [[1], [4, 'dom7'], [0]] },
    { desc: 'Rock clássico: vai e volta sem nunca "resolver".', steps: [[0], [6], [5], [6]] },
    { desc: 'Cadência andaluza (flamenco): desce por graus e termina no V maior.', steps: [[0], [6], [5], [4, 'V']] },
    { desc: 'O ciclo das quartas no tom menor, como em "Autumn Leaves".', steps: [[0], [3], [6], [2], [5], [1], [4, 'dom7'], [0]] },
  ],
  harm: [
    { desc: 'Com o V maior, a volta ao i fica muito mais forte.', steps: [[0], [3], [4], [0]] },
    { desc: 'ii°, V e i: a cadência menor mais usada na harmonia tradicional.', steps: [[1], [4], [0]] },
    { desc: 'Cadência andaluza adaptada: o VII vira diminuto no campo harmônico.', steps: [[0], [6], [5], [4]] },
  ],
};

function degreeChord(root, modeId, d, tetrad) {
  const semis = MODES[modeId].semis;
  const rel = (k) => mod12(semis[(d + k) % 7] - semis[d]);
  const typeId = tetrad
    ? TETRAD_BY[[rel(2), rel(4), rel(6)].join(',')]
    : TRIAD_BY[[rel(2), rel(4)].join(',')];
  const type = TYPE_BY_ID[typeId];
  const note = spell(root, semis[d], d);
  const roman = (LOWER_CASE.has(typeId) ? ROMAN[d].toLowerCase() : ROMAN[d]) + ROMAN_SUFFIX[typeId];
  return chordInfo(note, type, roman, d, MODES[modeId].fn[d]);
}

const dn = (c) => fmtChord(c.rootName, c.type.sym);

function chordInfo(note, type, roman, d, fn) {
  const chordRoot = { letter: note.letter, pc: note.pc, name: note.name };
  return {
    d,
    fn,
    roman,
    type,
    pc: note.pc,
    rootName: note.name,
    name: note.name + type.sym,
    intervals: type.tones.map((t) => t[0]),
    notes: type.tones.map(([semi, step]) => spell(chordRoot, semi, step).name),
  };
}

function dominantOf(chord, tetrad) {
  const type = TYPE_BY_ID[tetrad ? 'dom7' : 'major'];
  const note = { letter: chord.rootName[0], pc: chord.pc, name: chord.rootName };
  return chordInfo(note, type, 'V' + (tetrad ? '7' : ''), chord.d, 'D');
}

/* ---------------- escalas e intervalos ---------------- */

const SCALES = [
  {
    id: 'major', name: 'Maior', semis: [0, 2, 4, 5, 7, 9, 11], steps: [0, 1, 2, 3, 4, 5, 6],
    why: 'Base de quase tudo. O padrão tom, tom, semitom, tom, tom, tom, semitom coloca os semitons entre o 3º e o 4º graus e entre o 7º e o 8º. Esses dois "puxões" de meio tom dão a sensação de lar e de chegada.',
    ear: 'Cante "dó-ré-mi-fá-sol-lá-si-dó": o 7º grau pede para subir ao 8º. É a sensível.',
  },
  {
    id: 'minor', name: 'Menor natural', semis: [0, 2, 3, 5, 7, 8, 10], steps: [0, 1, 2, 3, 4, 5, 6],
    why: 'É a escala maior começando pelo 6º grau (a relativa menor). Mesmas notas, outro ponto de repouso. A terça, a sexta e a sétima ficam menores, o que escurece tudo.',
    ear: 'Soa triste e natural. Sem sensível: o 7º grau está um tom abaixo da tônica e não "puxa" tanto.',
  },
  {
    id: 'harm', name: 'Menor harmônica', semis: [0, 2, 3, 5, 7, 8, 11], steps: [0, 1, 2, 3, 4, 5, 6],
    why: 'É a menor natural com a sétima subida meio tom. Isso recria a sensível e transforma o acorde do V em maior, o que dá força à volta ao i.',
    ear: 'Tem um salto de um tom e meio entre o 6º e o 7º graus, com sabor espanhol/árabe.',
  },
  {
    id: 'pentmaj', name: 'Pentatônica maior', semis: [0, 2, 4, 7, 9], steps: [0, 1, 2, 4, 5],
    why: 'A maior sem o 4º e o 7º graus, as notas que mais "brigam" com os acordes. Sobram só cinco notas que combinam com quase tudo.',
    ear: 'Soa leve, alegre, de música caipira e country. É difícil errar nela.',
  },
  {
    id: 'pentmin', name: 'Pentatônica menor', semis: [0, 3, 5, 7, 10], steps: [0, 2, 3, 4, 6],
    why: 'A menor natural sem o 2º e o 6º graus. É a escala do rock e do blues e a primeira para improvisar.',
    ear: 'Soa crua e cheia de atitude. A maioria dos solos de rock nasce dela.',
  },
  {
    id: 'blues', name: 'Blues', semis: [0, 3, 5, 6, 7, 10], steps: [0, 2, 3, 4, 4, 6],
    why: 'A pentatônica menor mais a "blue note" (♭5). Ela passa por perto da quinta, cria atrito e resolve, e é aí que mora o sentimento do blues.',
    ear: 'Soa chorosa e malandra. Repare como a nota extra pede para continuar.',
  },
  {
    id: 'mixo', name: 'Mixolídio', semis: [0, 2, 4, 5, 7, 9, 10], steps: [0, 1, 2, 3, 4, 5, 6],
    why: 'É a escala maior com a sétima menor. Combina com o acorde de sétima dominante, por isso é a escala de rock, forró e blues maior.',
    ear: 'Soa maior, porém "sem vontade de resolver", mais relaxada.',
  },
  {
    id: 'dorian', name: 'Dórico', semis: [0, 2, 3, 5, 7, 9, 10], steps: [0, 1, 2, 3, 4, 5, 6],
    why: 'É a menor natural com a sexta maior. Fica menor, mas mais aberta e luminosa. É a escala do acorde menor com sétima (m7).',
    ear: 'Soa menor, porém mais leve e jazzística.',
  },
];

const INTERVALS = [
  { semi: 1, name: '2ª menor', ref: 'Tema do filme "Tubarão"', tip: 'Meio tom: o menor passo possível. Soa tenso, como esbarrar numa nota.' },
  { semi: 2, name: '2ª maior', ref: '"Parabéns pra você" (de "pa-ra" para "béns")', tip: 'Um tom, o passo normal de uma escala.' },
  { semi: 3, name: '3ª menor', ref: '"Greensleeves", primeiro salto', tip: 'É a terça do acorde menor: cor triste.' },
  { semi: 4, name: '3ª maior', ref: '"When the Saints Go Marching In"', tip: 'É a terça do acorde maior: cor alegre.' },
  { semi: 5, name: '4ª justa', ref: '"Aqui vem a noiva" (marcha nupcial)', tip: 'Soa firme e aberta, como um "amém" (IV → I).' },
  { semi: 6, name: 'Trítono', ref: 'Tema dos Simpsons ("The Simp-")', tip: 'Meia oitava: o intervalo mais instável. É o coração do acorde de sétima.' },
  { semi: 7, name: '5ª justa', ref: '"Brilha, brilha, estrelinha"', tip: 'O intervalo mais estável depois da oitava. Fundamental e quinta soam "vazios", pois ainda não dizem se é maior ou menor.' },
  { semi: 8, name: '6ª menor', ref: null, tip: 'Inversão da 3ª maior: se a 3ª maior desce, a 6ª menor sobe. Soa doce e nostálgica.' },
  { semi: 9, name: '6ª maior', ref: '"My Bonnie Lies over the Ocean"', tip: 'Inversão da 3ª menor. Soa aberta e esperançosa.' },
  { semi: 10, name: '7ª menor', ref: '"Somewhere" (West Side Story)', tip: 'Inversão da 2ª maior. É a sétima do acorde dominante (7).' },
  { semi: 11, name: '7ª maior', ref: null, tip: 'A um semitom da oitava: soa tensa e pede para resolver para cima.' },
  { semi: 12, name: '8ª justa', ref: '"Over the Rainbow" ("Some-where")', tip: 'A mesma nota, mais aguda. Duas notas que parecem a mesma.' },
];

/* ---------------- círculo das quintas ---------------- */

const CIRCLE_MAJOR = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
const CIRCLE_MINOR = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
const SHARPS_ORDER = ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯', 'B♯'];
const FLATS_ORDER = ['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭', 'F♭'];
// função de cada vizinho no círculo: anel de fora (maiores) e de dentro (menores relativas)
const FN_MAP = {
  major: { out: { '-1': 'SD', 0: 'T', 1: 'D' }, in: { '-1': 'SD', 0: 'T', 1: 'T' } },
  minor: { out: { '-1': 'T', 0: 'T', 1: 'D' }, in: { '-1': 'SD', 0: 'T', 1: 'D' } },
};
const circleIndexOf = (pc, minor) => (mod12(minor ? pc + 3 : pc) * 7) % 12;

const SECTIONS = [
  ['field', 'Campo harmônico'],
  ['circle', 'Ciclo de 5ªs'],
  ['scales', 'Escalas'],
  ['intervals', 'Intervalos'],
  ['ear', 'Tirar de ouvido'],
  ['lessons', 'Lições'],
];

/* ---------------- módulo ---------------- */

export function initStudy({ container, prefs, savePrefs, play, silence, goTo }) {
  const S = {
    root: rootByName(typeof prefs.studyRoot === 'string' ? prefs.studyRoot : 'C'),
    timbre: normTimbre(prefs.studyTimbre),
    section: SECTIONS.some(([id]) => id === prefs.studySection) ? prefs.studySection : 'field',
    mode: 'major',
    tetrads: false,
    scaleId: 'major',
    minorCircle: false,
    built: false,
  };

  let body = null;
  // blocos opcionais vêm como null/false: não viram texto na tela
  const add = (...nodes) => body.append(...nodes.filter(Boolean));
  let tabsEl = null;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => timers.splice(0).forEach(clearTimeout);

  const remember = () => {
    prefs.studyRoot = S.root.name;
    prefs.studyTimbre = S.timbre;
    prefs.studySection = S.section;
    savePrefs();
  };

  /* ----- som ----- */

  const spacing = () => (isPlucked(S.timbre) ? 0.042 : 0.014);
  const rootMidi = (pc) => 52 + mod12(pc - 52);

  // Distribui as notas como num instrumento de verdade.
  // Violão e guitarra: baixo, quinta grave, fundamental e o resto. Teclados: baixo + acorde fechado.
  function voicing(pc, intervals) {
    const r = rootMidi(pc);
    if (!isPlucked(S.timbre)) return [r - 12, ...intervals.map((i) => r + i)];
    const fifth = intervals.find((i) => i >= 6 && i <= 8);
    const rest = intervals.filter((i) => i !== 0 && i !== fifth);
    const notes = [r - 12];
    if (fifth != null) notes.push(r - 12 + fifth);
    notes.push(r, ...rest.map((i) => r + i));
    if (rest.length < 2 && fifth != null) notes.push(r + fifth);
    return notes;
  }

  const chordLevel = (n) => Math.min(0.62, 2.6 / n);

  function chordEvents(pc, intervals, at, duration) {
    const notes = voicing(pc, intervals);
    return notes.map((midi, k) => ({
      midi, at: at + k * spacing(), duration, level: chordLevel(notes.length), timbre: S.timbre,
    }));
  }

  function playChord(pc, intervals) {
    clearTimers();
    silence();
    play(chordEvents(pc, intervals, 0, 2.4));
  }

  function playNote(midi) {
    play([{ midi, at: 0, duration: 1.6, level: 1, timbre: S.timbre }]);
  }

  function playLine(midis, gap, duration, onStep) {
    clearTimers();
    silence();
    play(midis.map((midi, i) => ({ midi, at: i * gap, duration, level: 1, timbre: S.timbre })));
    if (onStep) {
      midis.forEach((_, i) => later(() => onStep(i), i * gap * 1000));
      later(() => onStep(-1), (midis.length * gap + 0.4) * 1000);
    }
  }

  function playSequence(items, beat, onStep) {
    clearTimers();
    silence();
    const events = [];
    items.forEach((it, i) => events.push(...chordEvents(it.pc, it.intervals, i * beat, beat + 0.5)));
    play(events);
    items.forEach((_, i) => later(() => onStep && onStep(i), i * beat * 1000));
    later(() => onStep && onStep(-1), (items.length * beat + 0.5) * 1000);
  }

  /* ----- pedaços de interface ----- */

  const stopBtn = () =>
    h('button', {
      type: 'button',
      class: 'study-btn quiet',
      onClick: () => { clearTimers(); silence(); body.querySelectorAll('.playing').forEach((e) => e.classList.remove('playing')); },
    }, '■ Parar');

  /* ----- seção: campo harmônico ----- */

  function renderField() {
    const root = S.root;
    const chords = Array.from({ length: 7 }, (_, d) => degreeChord(root, S.mode, d, S.tetrads));
    const mode = MODES[S.mode];
    const scaleNames = mode.semis.map((semi, i) => fmt(spell(root, semi, i).name));
    const ex = chords[1];

    const grid = h('div', { class: 'deg-grid' });
    chords.forEach((c) => {
      const fn = FUNCTIONS[c.fn];
      grid.append(h('button', {
        type: 'button',
        class: 'deg',
        'data-deg': String(c.d),
        style: `--fn:${fn.color}`,
        onClick: () => playChord(c.pc, c.intervals),
        'aria-label': `${c.roman}, acorde ${c.name}, função ${fn.name}`,
      },
      h('span', { class: 'deg-roman' }, c.roman),
      h('span', { class: 'deg-name' }, dn(c)),
      h('span', { class: 'deg-notes' }, c.notes.map(fmt).join(' ')),
      h('span', { class: 'deg-fn' }, fn.name)));
    });

    const markStep = (d) => {
      grid.querySelectorAll('.deg').forEach((b) => b.classList.toggle('playing', d != null && Number(b.dataset.deg) === d));
    };

    const progs = PROGRESSIONS[S.mode].map((p) => {
      const items = p.steps.map(([d, force]) => (force === 'dom7' ? dominantOf(chords[d], true) : force ? dominantOf(chords[d], S.tetrads) : chords[d]));
      return h('div', { class: 'prog' },
        h('div', { class: 'prog-text' },
          h('strong', {}, items.map((c) => c.roman).join(' – ')),
          h('span', { class: 'prog-names' }, items.map(dn).join(' – ')),
          h('p', { class: 'small' }, p.desc)),
        playBtn('Ouvir', () => playSequence(items, 1.15, (i) => markStep(i < 0 ? null : items[i].d))));
    });

    add(
      h('p', { class: 'lead' },
        'O campo harmônico é o conjunto de acordes que nasce de uma escala. Em cada nota dela, empilhe terças usando só notas da própria escala (pula uma, pega outra, pula uma, pega outra). Por isso todos os acordes combinam entre si.'),
      chips(Object.entries(MODES).map(([id, m]) => [id, m.name]), S.mode, (id) => { S.mode = id; render(); }, 'scroll'),
      chips([[false, 'Tríades (3 notas)'], [true, 'Tétrades (com 7ª)']], S.tetrads, (v) => { S.tetrads = v; render(); }),
      h('div', { class: 'card' },
        h('h3', {}, `${ptName(root.name)} ${mode.name.toLowerCase()}`),
        h('div', { class: 'scale-row' }, scaleNames.map((n, i) => h('span', { class: 'scale-note' }, h('b', {}, n), h('i', {}, String(i + 1))))),
        h('p', { class: 'small' },
          `Exemplo: sobre o 2º grau (${fmt(ex.rootName)}), pegue ${ex.notes.map(fmt).join(' – ')}. Esse empilhamento forma o acorde ${dn(ex)}.`)),
      grid,
      h('div', { class: 'fn-legend' },
        Object.values(FUNCTIONS).map((f) => h('span', { style: `--fn:${f.color}` }, h('b', {}, f.name), f.text))),
      callout('Por que são só três funções?',
        'Os sete acordes se agrupam por sensação. A tônica é o ponto de repouso. A dominante é a mais tensa e pede para voltar. A subdominante afasta da casa sem tensão forte. ' +
        'Acordes da mesma função podem trocar de lugar: o vi no lugar do I, por exemplo, mantém a sensação de repouso com outra cor.'),
      ...(S.mode === 'minor'
        ? [callout('Atenção ao V', 'No menor natural o acorde do 5º grau é menor (v) e tem pouca tensão. Nas músicas em tom menor, o V quase sempre vira maior, usando a escala harmônica. Compare as duas aqui.', 'ear')]
        : []),
      h('h3', { class: 'sec-title' }, 'Progressões para ouvir'),
      h('div', { class: 'card flush' }, progs));
  }

  /* ----- seção: ciclo das quintas ----- */

  function sector(cx, cy, r1, r2, a1, a2) {
    const p = (r, a) => {
      const rad = ((a - 90) * Math.PI) / 180;
      return [(cx + r * Math.cos(rad)).toFixed(2), (cy + r * Math.sin(rad)).toFixed(2)];
    };
    const [x1, y1] = p(r2, a1);
    const [x2, y2] = p(r2, a2);
    const [x3, y3] = p(r1, a2);
    const [x4, y4] = p(r1, a1);
    return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`;
  }

  function renderCircle() {
    const minor = S.minorCircle;
    const idx = circleIndexOf(S.root.pc, minor);
    const at = (k) => (idx + k + 12) % 12;
    const roleOuter = minor ? { 0: 'III', '-1': 'VI', 1: 'VII' } : { 0: 'I', '-1': 'IV', 1: 'V' };
    const roleInner = minor ? { 0: 'i', '-1': 'iv', 1: 'v' } : { 0: 'vi', '-1': 'ii', 1: 'iii' };
    const roleFor = (i, table) => {
      const d = ((i - idx + 18) % 12) - 6;
      return d >= -1 && d <= 1 ? table[d] : '';
    };

    const svg = s('svg', { class: 'circle', viewBox: '0 0 320 320', role: 'group', 'aria-label': 'Círculo das quintas' });
    const cells = [];
    for (let i = 0; i < 12; i++) {
      const a1 = i * 30 - 15;
      const a2 = i * 30 + 15;
      const mid = (i * 30 - 90) * (Math.PI / 180);
      const fam = ((i - idx + 18) % 12) - 6;
      const near = fam >= -1 && fam <= 1;
      [
        { r1: 104, r2: 154, rt: 129, label: fmt(CIRCLE_MAJOR[i]), table: roleOuter, ring: 'out', name: CIRCLE_MAJOR[i] },
        { r1: 66, r2: 102, rt: 84, label: fmtChord(CIRCLE_MINOR[i], 'm'), table: roleInner, ring: 'in', name: CIRCLE_MINOR[i] },
      ].forEach((c) => {
        const tonic = i === idx && ((c.ring === 'in') === minor);
        const role = roleFor(i, c.table);
        const fnKey = near ? FN_MAP[minor ? 'minor' : 'major'][c.ring][fam] : '';
        const g = s('g', {
          class: `cell ${c.ring}${near ? ' fam' : ''}${tonic ? ' sel' : ''}${fnKey ? ' fn' : ''}`,
          style: fnKey ? `--fn:${FUNCTIONS[fnKey].color}` : null,
          'data-i': String(i),
          'data-ring': c.ring,
          role: 'button',
          tabindex: '0',
          'aria-label': `${c.label}${role ? `, grau ${role}` : ''}`,
        },
        s('path', { d: sector(160, 160, c.r1, c.r2, a1, a2) }),
        s('text', { class: 'cell-name', x: 160 + c.rt * Math.cos(mid), y: 160 + c.rt * Math.sin(mid) + (role ? 2 : 5), 'text-anchor': 'middle' }, c.label),
        role ? s('text', { class: 'cell-role', x: 160 + c.rt * Math.cos(mid), y: 160 + c.rt * Math.sin(mid) + 14, 'text-anchor': 'middle' }, role) : null);
        cells.push(g);
        svg.append(g);
      });
    }

    const sig = idx <= 6 ? { n: idx, list: SHARPS_ORDER.slice(0, idx), kind: 'sustenido' } : { n: 12 - idx, list: FLATS_ORDER.slice(0, 12 - idx), kind: 'bemol' };
    const sigText = sig.n === 0 ? 'sem acidentes' : `${sig.n} ${sig.kind}${sig.n > 1 ? 's' : ''}`;
    const keyName = `${ptName(S.root.name)} ${minor ? 'menor' : 'maior'}`;
    svg.append(
      s('circle', { class: 'hub', cx: 160, cy: 160, r: 62 }),
      s('text', { class: 'hub-key', x: 160, y: 154, 'text-anchor': 'middle' }, keyName),
      s('text', { class: 'hub-sig', x: 160, y: 174, 'text-anchor': 'middle' }, sigText));

    const onPick = (e) => {
      const g = e.target.closest('.cell');
      if (!g) return;
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const i = Number(g.dataset.i);
      const inner = g.dataset.ring === 'in';
      S.minorCircle = inner;
      S.root = rootByName(inner ? CIRCLE_MINOR[i] : CIRCLE_MAJOR[i]);
      remember();
      syncRootSelect();
      render();
      const chord = inner ? TYPE_BY_ID.minor : TYPE_BY_ID.major;
      playChord(S.root.pc, chord.tones.map((t) => t[0]));
    };
    svg.addEventListener('click', onPick);
    svg.addEventListener('keydown', onPick);

    const mj = (k) => fmt(CIRCLE_MAJOR[at(k)]);
    const mn = (k) => fmtChord(CIRCLE_MINOR[at(k)], 'm');
    const names = minor ? { I: mn(0), IV: mn(-1), V: mn(1) } : { I: mj(0), IV: mj(-1), V: mj(1) };
    const family = minor
      ? [mn(0), mn(-1), mn(1), mj(0), mj(-1), mj(1)]
      : [mj(0), mj(-1), mj(1), mn(0), mn(-1), mn(1)];
    const relMinor = fmtChord(CIRCLE_MINOR[idx], 'm');
    const relMajor = fmt(CIRCLE_MAJOR[idx]);

    const markCell = (i) => {
      svg.querySelectorAll('.cell').forEach((c) => c.classList.toggle('playing', i != null && Number(c.dataset.i) === i && c.dataset.ring === 'out'));
    };

    const pc = S.root.pc;
    const tonicType = minor ? TYPE_BY_ID.minor : TYPE_BY_ID.major;
    const cycle = (dir) => {
      // dir = +1: ciclo das quartas (cada acorde uma quarta acima); -1: ciclo das quintas
      const steps = Array.from({ length: 12 }, (_, k) => mod12(pc + (dir > 0 ? 5 : 7) * k));
      const seq = steps.map((p) => ({ pc: p, intervals: [0, 4, 7, 10] }));
      playSequence(seq, 0.8, (i) => markCell(i < 0 ? null : circleIndexOf(seq[i].pc, false)));
    };

    add(
      h('p', { class: 'lead' },
        'Os 12 tons dispostos de quinta em quinta. Cada passo à direita sobe uma quinta justa (7 semitons). Cada passo à esquerda sobe uma quarta (5 semitons). Toque num tom para ouvir e ver o que está ao redor dele.'),
      h('div', { class: 'card circle-card' }, svg,
        h('div', { class: 'legend' },
          h('span', { class: 'lg lg-sel' }, 'tom escolhido'),
          Object.values(FUNCTIONS).map((f) => h('span', { class: 'lg lg-fn', style: `--fn:${f.color}` }, f.name)))),
      h('div', { class: 'card' },
        h('h3', {}, `${keyName} · ${sigText}`),
        sig.n ? h('p', { class: 'small' }, `Armadura: ${sig.list.join(' ')}`) : null,
        h('p', { class: 'small' },
          minor
            ? `Relativa maior: ${relMajor}. Vizinhos: ${names.IV} (iv, uma quarta acima) e ${names.V} (v, uma quinta acima).`
            : `Relativa menor: ${relMinor}. Vizinhos: ${names.IV} (IV, uma quarta acima) e ${names.V} (V, uma quinta acima).`),
        h('div', { class: 'family' }, family.map((n, i) => h('span', { class: 'pill' + (i < 3 ? ' strong' : '') }, n))),
        h('div', { class: 'btn-row wrap' },
          playBtn('Tônica', () => playChord(pc, tonicType.tones.map((t) => t[0]))),
          playBtn(minor ? 'i – iv – V – i' : 'I – IV – V – I', () => {
            const q = (p, t) => ({ pc: mod12(p), intervals: TYPE_BY_ID[t].tones.map((x) => x[0]) });
            const seq = minor ? [q(pc, 'minor'), q(pc + 5, 'minor'), q(pc + 7, 'major'), q(pc, 'minor')] : [q(pc, 'major'), q(pc + 5, 'major'), q(pc + 7, 'major'), q(pc, 'major')];
            playSequence(seq, 1.1);
          }),
          playBtn(minor ? 'iiø – V7 – i7' : 'ii7 – V7 – I7M', () => {
            const q = (p, t) => ({ pc: mod12(p), intervals: TYPE_BY_ID[t].tones.map((x) => x[0]) });
            const seq = minor ? [q(pc + 2, 'm7b5'), q(pc + 7, 'dom7'), q(pc, 'min7')] : [q(pc + 2, 'min7'), q(pc + 7, 'dom7'), q(pc, 'maj7')];
            playSequence(seq, 1.2);
          })),
        h('div', { class: 'btn-row wrap' },
          playBtn('Ciclo das quartas', () => cycle(1)),
          playBtn('Ciclo das quintas', () => cycle(-1)),
          stopBtn())),
      callout('Por que a quinta?',
        'A quinta justa é o intervalo mais consonante depois da oitava. Dois tons vizinhos no círculo dividem 6 das 7 notas e diferem em apenas uma (um acidente a mais ou a menos). Por isso a modulação entre vizinhos soa natural.'),
      callout('Por que também "quartas"?',
        'Andar uma quinta para cima é o mesmo que andar uma quarta para baixo, e vice-versa. O movimento mais forte da harmonia, V → I, desce uma quinta (ou sobe uma quarta). Os acordes de sétima encadeados V7 → I, e depois esse I vira o V7 do próximo, percorrem o círculo no sentido anti-horário: é o ciclo das quartas. Ouça acima.'),
      callout('Como usar isso para tirar de ouvido',
        'Achou o acorde de casa (I)? Os acordes mais prováveis da música são os 6 que estão ao redor dele no círculo: I, IV e V (maiores) e vi, ii e iii (menores). Em vez de procurar entre 24 acordes, teste esses 6.', 'ear'));
  }

  /* ----- seção: escalas ----- */

  function renderScales() {
    const root = S.root;
    const def = SCALES.find((x) => x.id === S.scaleId) || SCALES[0];
    const notes = def.semis.map((semi, i) => ({ ...spell(root, semi, def.steps[i]), semi }));
    const pcMap = new Map();
    notes.forEach((n) => pcMap.set(n.pc, { label: fmt(n.name), root: n.semi === 0 }));
    const base = 60 + mod12(root.pc - 60);
    const ascending = [...def.semis.map((x) => base + x), base + 12];
    const descending = [...ascending].reverse();

    const gaps = def.semis.map((x, i) => (i === def.semis.length - 1 ? 12 : def.semis[i + 1]) - x);
    const label = (g) => (g === 1 ? 'ST' : g === 2 ? 'T' : g === 3 ? 'T+½' : `${g / 2}T`);

    add(
      h('p', { class: 'lead' },
        'Escala é a sequência de notas que uma música usa. Os acordes do campo harmônico saem dela, e a melodia também. Reconhecer a escala ajuda a prever onde a melodia vai.'),
      chips(SCALES.map((x) => [x.id, x.name]), def.id, (id) => { S.scaleId = id; render(); }, 'scroll'),
      h('div', { class: 'card hero' },
        h('h3', {}, `${ptName(root.name)} ${def.name.toLowerCase()}`),
        h('div', { class: 'scale-row' }, notes.map((n) => h('span', { class: 'scale-note' + (n.semi === 0 ? ' root' : '') }, h('b', {}, fmt(n.name))))),
        h('div', { class: 'pattern', 'aria-label': 'Distância entre as notas' },
          gaps.map((g) => h('span', { class: 'gap g' + Math.min(g, 3) }, label(g)))),
        h('p', { class: 'small' }, 'T = um tom (2 semitons) · ST = semitom (1) · T+½ = tom e meio (3)'),
        h('div', { class: 'btn-row' },
          playBtn('Subindo', () => playLine(ascending, 0.34, 0.9)),
          playBtn('Descendo', () => playLine(descending, 0.34, 0.9)))),
      h('div', { class: 'card' },
        h('h3', {}, 'No braço do violão'),
        h('p', { class: 'small' }, 'A bolinha cheia é a tônica. Toque nas notas para ouvir e deslize para o lado para ver o braço todo.'),
        fretboard(pcMap, playNote)),
      callout('Por que é assim?', def.why),
      callout('Como reconhecer de ouvido', def.ear, 'ear'));
  }

  /* ----- seção: intervalos ----- */

  function renderIntervals() {
    const root = S.root;
    const base = 55 + mod12(root.pc - 55);

    add(
      h('p', { class: 'lead' },
        `Intervalo é a distância entre duas notas. Ouvir intervalos é a base de tirar de ouvido: cada um tem uma "cara". Os exemplos partem de ${ptName(root.name)}. Associe cada som a uma música que você conhece.`),
      h('div', { class: 'card flush' },
        INTERVALS.map((iv) => h('div', { class: 'iv' },
          h('div', { class: 'iv-text' },
            h('strong', {}, iv.name, h('em', {}, `${iv.semi} semitons`)),
            iv.ref ? h('span', { class: 'iv-ref' }, iv.ref) : null,
            h('p', { class: 'small' }, iv.tip)),
          h('div', { class: 'iv-btns' },
            playBtn('Subindo', () => playLine([base, base + iv.semi], 0.8, 1.1)),
            playBtn('Juntas', () => { clearTimers(); silence(); play([{ midi: base, at: 0, duration: 1.8, level: 0.7, timbre: S.timbre }, { midi: base + iv.semi, at: 0, duration: 1.8, level: 0.7, timbre: S.timbre }]); }))))),
      callout('Dica: inversões',
        'Se um intervalo for difícil, pense no seu "complemento" até a oitava. 3ª maior + 6ª menor = 12 semitons, 3ª menor + 6ª maior = 12, 2ª maior + 7ª menor = 12. Quem reconhece a 3ª maior descendo já reconhece a 6ª menor subindo.', 'ear'),
      h('div', { class: 'btn-row' },
        h('button', { type: 'button', class: 'study-btn', onClick: () => goTo('train') }, 'Treinar no Treino de ouvido →')));
  }

  /* ----- seção: tirar de ouvido ----- */

  function renderEar() {
    const root = S.root;
    const chords = Array.from({ length: 7 }, (_, d) => degreeChord(root, 'major', d, false));
    const seq = (idxs) => idxs.map((d) => chords[d]);

    const cadences = [
      ['V → I', 'Cadência autêntica: a mais conclusiva, como um ponto final.', [4, 0]],
      ['IV → I', 'Cadência plagal: o "amém" dos hinos.', [3, 0]],
      ['I → V', 'Meia cadência: termina em suspense, como uma vírgula.', [0, 4]],
      ['V → vi', 'Cadência deceptiva: esperava-se o I, mas veio o vi. Surpresa.', [4, 5]],
      ['I – IV – V – I', 'As três funções em sequência.', [0, 3, 4, 0]],
    ];

    const steps = [
      ['Ache a tônica (o "chão")', 'Cante ou assobie junto da música e procure a nota em que ela descansa, geralmente a do final. Bata o pé e pare nessa nota. Se ela parece "em casa", você achou. Esse é o tom, e a nota é o I.'],
      ['Maior ou menor?', 'Com a tônica na mão, toque a terça maior e a terça menor e veja qual combina. Maior soa aberto e claro; menor soa fechado e escuro. Escute abaixo a diferença.'],
      ['Escute o baixo', 'O baixo quase sempre toca a fundamental do acorde. Preste atenção na nota mais grave a cada troca: ela já diz o nome do acorde. Depois decida se é maior ou menor.'],
      ['Pense em graus, não em notas', 'Em vez de "Dó, Fá, Sol", pense I, IV, V. Assim a mesma música serve em qualquer tom, e você reconhece os padrões entre músicas diferentes.'],
      ['Teste só os vizinhos', 'Dentro de um tom, os acordes mais comuns são seis: I, IV, V (maiores) e vi, ii, iii (menores). Procure primeiro entre eles. É o que o Ciclo de 5ªs mostra.'],
      ['Reconheça as cadências', 'Os finais das frases têm padrões. Treine o ouvido para identificá-los: eles te dizem onde a música vai a seguir.'],
      ['Treine pouco, todo dia', 'Dez minutos por dia valem mais que uma hora por semana. Use o Treino de ouvido para fixar intervalos, notas e acordes.'],
    ];

    const majorMinor = () => {
      clearTimers();
      silence();
      const ev = [
        ...chordEvents(root.pc, [0, 4, 7], 0, 1.6),
        ...chordEvents(root.pc, [0, 3, 7], 1.9, 1.6),
      ];
      play(ev);
    };

    add(
      h('p', { class: 'lead' },
        'Tirar música de ouvido não é dom: é um método. Você usa o que já sabe de harmonia para reduzir as possibilidades e só então escutar o detalhe.'),
      h('div', { class: 'steps' },
        steps.map(([title, text], i) => h('div', { class: 'step' },
          h('div', { class: 'step-n' }, String(i + 1)),
          h('div', { class: 'step-body' },
            h('strong', {}, title),
            h('p', {}, text),
            i === 1 ? h('div', { class: 'btn-row' }, playBtn(`${fmt(root.name)} maior → ${fmt(root.name)} menor`, majorMinor)) : null,
            i === 4 ? h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'study-btn', onClick: () => { S.section = 'circle'; remember(); render(); } }, 'Abrir o Ciclo de 5ªs →')) : null,
            i === 6 ? h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'study-btn', onClick: () => goTo('train') }, 'Ir para o Treino →')) : null)))),
      h('h3', { class: 'sec-title' }, `Cadências em ${ptName(root.name)} maior`),
      h('div', { class: 'card flush' },
        cadences.map(([name, desc, idxs]) => {
          const items = seq(idxs);
          return h('div', { class: 'prog' },
            h('div', { class: 'prog-text' },
              h('strong', {}, name),
              h('span', { class: 'prog-names' }, items.map(dn).join(' – ')),
              h('p', { class: 'small' }, desc)),
            playBtn('Ouvir', () => playSequence(items, 1.15)));
        })),
      h('h3', { class: 'sec-title' }, 'Sensação de cada grau'),
      h('div', { class: 'card' },
        h('div', { class: 'feels' },
          [
            ['I', 'Casa, repouso, chegada.'],
            ['ii', 'Prepara, quer ir para o V.'],
            ['iii', 'Sombra suave; faz ponte entre I e vi.'],
            ['IV', 'Abre, passeia, "amém".'],
            ['V', 'Tensão, pede para voltar ao I.'],
            ['vi', 'Melancolia, o "irmão menor" do I.'],
            ['vii°', 'Instável, quer resolver no I.'],
          ].map(([g, t]) => h('div', { class: 'feel' }, h('b', {}, g), h('span', {}, t))))));
  }

  /* ----- seção: lições ----- */

  function renderLessons() {
    add(
      h('p', { class: 'lead' }, 'Lições curtas, na ordem, para entender a lógica por trás de tirar música de ouvido. Abra uma de cada vez.'),
      ...LESSONS.map((l, i) => {
        const box = h('div', { class: 'lesson-body' });
        box.innerHTML = l.h;
        return h('details', { class: 'card details lesson', open: i === 0 }, h('summary', {}, l.t), box);
      }));
  }

  /* ----- esqueleto e navegação ----- */

  let rootSelect = null;
  const syncRootSelect = () => { if (rootSelect) rootSelect.value = S.root.name; };

  function build() {
    rootSelect = h('select', { id: 'study-root', 'aria-label': 'Tom ou nota base' },
      ROOT_OPTIONS.map((r) => h('option', { value: r.name }, `${r.name}  (${ptName(r.name)})`)));
    rootSelect.value = S.root.name;
    rootSelect.addEventListener('change', () => {
      S.root = rootByName(rootSelect.value);
      remember();
      render();
    });

    const timbreSelect = h('select', { id: 'study-timbre', 'aria-label': 'Instrumento dos exemplos' },
      TIMBRES.map(([id, label]) => h('option', { value: id }, label)));
    timbreSelect.value = S.timbre;
    timbreSelect.addEventListener('change', () => {
      S.timbre = normTimbre(timbreSelect.value);
      remember();
    });

    tabsEl = h('div', { class: 'chips study-tabs scroll', role: 'tablist', 'aria-label': 'Assuntos de estudo' });
    body = h('div', { class: 'study-body' });

    container.replaceChildren(
      h('div', { class: 'study-top' },
        h('label', { class: 'mini-pick' }, h('span', {}, 'Tom / nota base'), rootSelect),
        h('label', { class: 'mini-pick' }, h('span', {}, 'Som dos exemplos'), timbreSelect)),
      tabsEl,
      body);
    S.built = true;
  }

  const RENDERERS = {
    field: renderField,
    circle: renderCircle,
    scales: renderScales,
    intervals: renderIntervals,
    ear: renderEar,
    lessons: renderLessons,
  };

  function render() {
    if (!S.built) build();
    clearTimers();
    tabsEl.replaceChildren(
      ...SECTIONS.map(([id, label]) =>
        h('button', {
          type: 'button',
          role: 'tab',
          class: 'chip tab-chip' + (id === S.section ? ' on' : ''),
          'aria-selected': String(id === S.section),
          onClick: () => { S.section = id; remember(); render(); body.scrollIntoView?.({ block: 'nearest' }); },
        }, label)));
    const scrollLeft = body.scrollLeft;
    body.replaceChildren();
    (RENDERERS[S.section] || renderField)();
    body.scrollLeft = scrollLeft;
    const active = tabsEl.querySelector('.on');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  return {
    enter() { render(); },
    leave() { clearTimers(); silence(); },
    // troca de notação (C D E ↔ Dó Ré Mi): refaz os nomes
    refresh() { if (S.built) render(); },
  };
}
