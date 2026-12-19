// Base compartilhada do Jubal: notas e grafia correta, os 19 tipos de acorde, notação (C D E ou
// Dó Ré Mi), instrumentos de som e pequenas ferramentas de interface usadas pelas abas
// Acordes, Estudo e Treino.

/* ---------------- notas e grafia ---------------- */

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const SOLFEGE = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
const ACC = { '-2': '♭♭', '-1': '♭', '0': '', '1': '♯', '2': '♯♯' };

export const ROOT_OPTIONS = [
  'C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'B♭', 'B',
].map((name) => {
  const letter = name[0];
  const base = LETTER_PC[LETTERS.indexOf(letter)];
  const acc = name[1] === '♯' ? 1 : name[1] === '♭' ? -1 : 0;
  return { name, letter, pc: (base + acc + 12) % 12 };
});

export const rootByName = (name) => ROOT_OPTIONS.find((r) => r.name === name) || ROOT_OPTIONS[0];
export const ptName = (name) => SOLFEGE[name[0]] + name.slice(1);
export const mod12 = (n) => ((n % 12) + 12) % 12;

// Notação escolhida pela pessoa: cifra (C D E) ou solfejo (Dó Ré Mi).
let solfege = false;
export const setSolfege = (on) => { solfege = !!on; };
export const isSolfege = () => solfege;
export const fmt = (name) => (solfege ? ptName(name) : name);
export const fmtChord = (name, sym = '') => fmt(name) + (solfege && sym ? ' ' : '') + sym;

// Escreve a nota certa (Mi♭ e não Ré♯ num acorde de Dó menor, por exemplo):
// a letra vem do grau (step) e o acidente completa o número de semitons.
export function spell(root, semi, step) {
  const pc = mod12(root.pc + semi);
  const letter = LETTERS[(LETTERS.indexOf(root.letter) + step) % 7];
  const natural = LETTER_PC[LETTERS.indexOf(letter)];
  let diff = mod12(pc - natural);
  if (diff > 6) diff -= 12;
  return { name: letter + (ACC[String(diff)] ?? ''), letter, pc };
}

const INTERVAL_NAMES = {
  '0-0': 'fundamental', '1-1': '2ª menor', '2-1': '2ª maior', '3-2': '3ª menor', '4-2': '3ª maior',
  '5-3': '4ª justa', '6-3': '4ª aumentada', '6-4': '5ª diminuta', '7-4': '5ª justa', '8-4': '5ª aumentada',
  '8-5': '6ª menor', '9-5': '6ª maior', '9-6': '7ª diminuta', '10-6': '7ª menor', '11-6': '7ª maior',
  '13-1': '9ª menor', '14-1': '9ª maior',
};
export const intervalName = (semi, step) => INTERVAL_NAMES[`${semi}-${step}`] || `${semi} semitons`;

export const DEGREE_NAMES = {
  '1': 'fundamental', '2': 'segunda', '♭3': 'terça menor', '3': 'terça maior', '4': 'quarta justa',
  '♭5': 'quinta diminuta', '5': 'quinta justa', '♯5': 'quinta aumentada', '6': 'sexta maior',
  '♭♭7': 'sétima diminuta', '♭7': 'sétima menor', '7': 'sétima maior', '9': 'nona maior', '♭9': 'nona menor',
};

/* ---------------- os 19 tipos de acorde (+2 usados só no campo harmônico menor) ---------------- */

const BASE = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14 };

// [id, nome, símbolo, fórmula, descrição curta, como se lê ("Dó ___"), por quê, de ouvido, extra]
const DEFS = [
  ['major', 'Maior', '', '1 3 5',
    'O acorde mais comum: fundamental, terça maior e quinta. Soa alegre e estável.', 'maior',
    'A terça maior (4 semitons) dá a cor clara, e a quinta justa (7 semitons) dá firmeza: ela vibra numa proporção de 3 para 2 com a fundamental, a mais simples depois da oitava. É o acorde mais estável que existe.',
    'Soa alegre, aberto, "em casa". Quando a música parece pousar, quase sempre é um acorde maior.'],
  ['minor', 'Menor', 'm', '1 ♭3 5',
    'A terça desce meio tom em relação ao maior. Soa mais melancólico, sério ou triste.', 'menor',
    'Só uma coisa muda em relação ao maior: a terça desce meio tom (3 semitons). A quinta continua igual, então o acorde segue estável, mas a cor fica mais escura.',
    'Soa triste, sério, introspectivo. Compare com o maior da mesma fundamental: só a nota do meio muda.'],
  ['dim', 'Diminuto', '°', '1 ♭3 ♭5',
    'Duas terças menores empilhadas. Soa tenso e instável, quase misterioso.', 'diminuto',
    'Duas terças menores empilhadas (3 + 3 = 6 semitons). O trítono entre a fundamental e a quinta tira toda a estabilidade do acorde.',
    'Soa misterioso, "suspenso", trilha de suspense.'],
  ['aug', 'Aumentado', '+', '1 3 ♯5',
    'A quinta sobe meio tom. Soa estranho e flutuante, como se não fosse repousar.', 'aumentado',
    'Duas terças maiores empilhadas (4 + 4): a quinta sobe meio tom. Divide a oitava em três partes iguais, então o acorde não tem para onde "assentar".',
    'Soa estranho e flutuante, como uma porta que ficou aberta.'],
  ['sus2', 'Sus2', 'sus2', '1 2 5',
    'A segunda toma o lugar da terça: som aberto e neutro, nem maior nem menor.', 'sus2',
    'A terça sai e entra a 2ª maior (2 semitons). Sem terça, o acorde não é maior nem menor: fica neutro e aberto.',
    'Soa leve e arejado, comum no pop e no rock.'],
  ['sus4', 'Sus4', 'sus4', '1 4 5',
    'A quarta ocupa o lugar da terça, então não é maior nem menor: fica suspenso, “no ar”.', 'sus4',
    'A terça é trocada pela 4ª justa (5 semitons). A 4ª está "colada" na terça e puxa de volta para ela, por isso o sus4 costuma resolver no maior da mesma fundamental.',
    'Soa suspenso, "no ar", esperando resolver.'],
  ['six', 'Sexta', '6', '1 3 5 6',
    'Maior com sexta acrescentada: som doce e resolvido, muito usado em samba e bossa.', 'com sexta',
    'É o maior com a sexta maior (9 semitons). Soa como um maior "adoçado", sem a tensão de uma sétima.',
    'Soa doce e resolvido, típico de final de música e de samba antigo.'],
  ['min6', 'Menor com sexta', 'm6', '1 ♭3 5 6',
    'Menor com sexta maior: elegante e levemente misterioso, comum na bossa nova.', 'menor com sexta',
    'É o menor com a sexta maior. A sexta maior contra a terça menor cria um contraste elegante, muito usado em bossa nova e tango.',
    'Soa elegante e levemente tenso, com ar de filme antigo.'],
  ['maj7', 'Sétima maior', '7M', '1 3 5 7',
    'Acorde maior com uma sétima quase colada na oitava. Dá um brilho sonhador, de bossa e jazz.', 'com sétima maior',
    'É o maior com a sétima maior (11 semitons), a nota que fica a um semitom da fundamental. Esse pequeno atrito dá brilho e sofisticação, mas sem pedir resolução.',
    'Soa suave, sonhador. É a cara da bossa nova, do jazz e do pop suave.'],
  ['dom7', 'Sétima', '7', '1 3 5 ♭7',
    'Acorde maior com sétima menor: cria tensão que pede para resolver no acorde seguinte. É a cara do blues e do samba.', 'com sétima (dominante)',
    'É o maior com uma sétima menor (10 semitons). A terça maior e a sétima menor formam um trítono, o intervalo mais instável da música. Essa tensão faz o ouvido pedir uma resolução: por isso o 7 costuma ser o V e vai para o I.',
    'Soa tenso, com gosto de blues, "com vontade de ir para outro acorde".'],
  ['min7', 'Menor com sétima', 'm7', '1 ♭3 5 ♭7',
    'O menor com uma sétima em cima: som redondo, de jazz, soul e bossa nova.', 'menor com sétima',
    'É o menor mais a sétima menor (10 semitons). A sétima suaviza o acorde menor e o deixa redondo e estável, por isso aparece tanto em MPB, soul e jazz.',
    'Soa melancólico, mas aveludado, menos "triste" que o menor simples.'],
  ['m7b5', 'Meio-diminuto', 'm7♭5', '1 ♭3 ♭5 ♭7',
    'Tríade diminuta com sétima menor. Aparece no campo harmônico menor e prepara a resolução (II–V–I).', 'meio-diminuto',
    'É o menor com a quinta diminuída (6 semitons) e sétima menor. Aparece naturalmente sobre o 7º grau do campo maior e sobre o 2º do campo menor, quase sempre antes de um V7.',
    'Soa tenso e sombrio, como uma pergunta que será respondida pelo V7.'],
  ['dim7', 'Diminuto com sétima', '°7', '1 ♭3 ♭5 ♭♭7',
    'Quatro notas separadas por terças menores: simétrico, muito tenso, pede resolução.', 'diminuto com sétima',
    'Três terças menores em sequência (0-3-6-9). Como divide a oitava em partes iguais, o acorde é simétrico: qualquer nota dele pode soar como fundamental. Por isso é tão ambíguo e dramático.',
    'Soa dramático e instável. Muito usado como acorde de passagem.'],
  ['add9', 'Add9', 'add9', '1 3 5 9',
    'Maior com a nona (a segunda uma oitava acima), sem sétima: brilhante e aberto.', 'com nona (add9)',
    'É o maior com a nona (a 2ª maior uma oitava acima), sem a sétima. O acorde ganha brilho e espaço sem ficar tenso.',
    'Soa aberto e brilhante, muito comum em baladas.'],
  ['dom9', 'Nona', '9', '1 3 5 ♭7 9',
    'Sétima com nona: mantém a tensão e ganha cor extra, típico de funk, soul e jazz.', 'com nona (dominante)',
    'É o dominante (7) mais a nona. Mantém a tensão do trítono e acrescenta cor.',
    'Soa funkeado e bluesy, cheio de molho.'],
  ['maj9', 'Sétima maior com nona', '7M(9)', '1 3 5 7 9',
    'Sétima maior com nona: macio, luminoso e sofisticado.', 'com sétima maior e nona',
    'É o 7M com a nona por cima. Soma o brilho suave da sétima maior ao espaço da nona: três camadas de cor sobre o maior.',
    'Soa amplo, luminoso e sofisticado, muito usado em bossa nova e soul.'],
  ['min9', 'Menor com nona', 'm9', '1 ♭3 5 ♭7 9',
    'Menor com sétima e nona: som profundo e aveludado, comum em R&B e jazz.', 'menor com nona',
    'É o m7 com a nona por cima. A nona acrescenta um brilho aveludado ao menor com sétima, sem torná-lo tenso.',
    'Soa profundo e sedoso, comum em R&B, neo-soul e jazz.'],
  ['sus47', 'Sétima sus4', '7sus4', '1 4 5 ♭7',
    'Quarta no lugar da terça, com sétima menor: suspenso, mas com pegada de blues e funk.', 'com sétima e sus4',
    'Troca a terça pela 4ª justa e mantém a sétima menor. Sem a terça não há trítono, então a tensão é suave e "suspensa".',
    'Soa suspenso, com pegada de funk e gospel; costuma resolver no 7 normal.'],
  ['dom7b9', 'Sétima com nona menor', '7♭9', '1 3 5 ♭7 ♭9',
    'Sétima com nona menor: tensão forte e sombria, resolve num acorde menor.', 'com sétima e nona menor',
    'É o dominante com a nona menor (13 semitons, uma 2ª menor uma oitava acima). Esse intervalo duro contra a fundamental aumenta a tensão do V7.',
    'Soa sombrio e muito tenso, típico do V7 que resolve num acorde menor (tango, jazz, flamenco).'],
  // usados só no campo harmônico menor
  ['mmaj7', 'Menor com sétima maior', 'm(7M)', '1 ♭3 5 7',
    'Menor com sétima maior.', 'menor com sétima maior', 'Menor com sétima maior.', '', true],
  ['maj7s5', 'Sétima maior com quinta aumentada', '7M(♯5)', '1 3 ♯5 7',
    'Maior com sétima maior e quinta aumentada.', 'com sétima maior e quinta aumentada',
    'Maior com sétima maior e quinta aumentada.', '', true],
];

function parseFormula(formula) {
  return formula.split(' ').map((tok) => {
    const m = tok.match(/^([♭♯]*)(\d+)$/);
    const deg = Number(m[2]);
    let semi = BASE[deg];
    for (const c of m[1]) semi += c === '♯' ? 1 : -1;
    return { deg, semi, label: tok };
  });
}

export const CHORD_TYPES = DEFS.map(([id, label, sym, formula, desc, name, why, ear, extra]) => {
  const parts = parseFormula(formula);
  return {
    id, label, sym, formula, desc, name, why, ear, extra: !!extra,
    formulaList: formula.split(' '),
    parts,
    // [semitons, passo da letra] para a grafia correta das notas
    tones: parts.map((p) => [p.semi, (p.deg - 1) % 7]),
    intervals: parts.map((p) => p.semi),
  };
});
export const TYPE_BY_ID = Object.fromEntries(CHORD_TYPES.map((t) => [t.id, t]));
export const MAIN_TYPES = CHORD_TYPES.filter((t) => !t.extra);
export const optLabel = (t) => (t.sym ? `${t.label} · ${t.sym}` : t.label);

export const spellType = (root, type) => type.tones.map(([semi, step]) => spell(root, semi, step).name);

// Notas MIDI do acorde; inv > 0 sobe as notas mais graves uma oitava (posição invertida).
export function chordMidis(rootMidi, type, inv = 0) {
  const m = type.parts.map((p) => rootMidi + p.semi);
  const n = Math.min(inv, m.length - 1);
  for (let i = 0; i < n; i++) m[i] += 12;
  return m.sort((a, b) => a - b);
}

export const INV_NAMES = ['Posição fundamental', '1ª inversão', '2ª inversão', '3ª inversão'];

/* ---------------- sons (instrumentos) ---------------- */

export const TIMBRES = [
  ['pluck', 'Violão'],
  ['electric', 'Guitarra'],
  ['piano', 'Piano'],
  ['epiano', 'Teclado elétrico'],
];
export const isPlucked = (timbre) => timbre === 'pluck' || timbre === 'electric';
export const normTimbre = (t) => (TIMBRES.some(([id]) => id === t) ? t : 'pluck');

/* ---------------- interface ---------------- */

const SVG_NS = 'http://www.w3.org/2000/svg';

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function s(tag, props = {}, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const chips = (items, current, onPick, extra = '') =>
  h('div', { class: 'chips ' + extra, role: 'group' },
    items.map(([id, label]) =>
      h('button', {
        type: 'button',
        class: 'chip' + (id === current ? ' on' : ''),
        'aria-pressed': String(id === current),
        onClick: () => onPick(id),
      }, label)));

export const playBtn = (label, onClick, cls = '') =>
  h('button', { type: 'button', class: 'study-btn ' + cls, onClick },
    h('span', { class: 'play-ico', 'aria-hidden': 'true' }, '▶'), label);

export const callout = (title, text, cls = '') =>
  h('div', { class: 'callout ' + cls }, h('strong', {}, title), h('p', {}, text));

// Braço do violão com as notas destacadas. pcMap: classe de altura -> { label, root }.
export const OPEN_STRINGS = [64, 59, 55, 50, 45, 40]; // do Mi agudo ao Mi grave

export function fretboard(pcMap, onPlay) {
  const W = 460;
  const x0 = 34;
  const frets = 12;
  const dx = (W - x0 - 10) / frets;
  const ys = [20, 44, 68, 92, 116, 140];
  const svg = s('svg', { class: 'fretboard', viewBox: `0 0 ${W} 164`, role: 'img', 'aria-label': 'Braço do violão com as notas destacadas' });

  svg.append(s('rect', { class: 'fb-nut', x: x0 - 3, y: ys[0] - 4, width: 5, height: ys[5] - ys[0] + 8, rx: 1.5 }));
  for (let f = 1; f <= frets; f++) {
    svg.append(s('line', { class: 'fb-fret', x1: x0 + f * dx, y1: ys[0] - 4, x2: x0 + f * dx, y2: ys[5] + 4 }));
  }
  ys.forEach((y, i) => svg.append(s('line', { class: 'fb-string', x1: x0, y1: y, x2: W - 10, y2: y, 'stroke-width': 1 + i * 0.35 })));

  [3, 5, 7, 9].forEach((f) => svg.append(s('circle', { class: 'fb-mark', cx: x0 + (f - 0.5) * dx, cy: (ys[2] + ys[3]) / 2, r: 4 })));
  svg.append(s('circle', { class: 'fb-mark', cx: x0 + 11.5 * dx, cy: (ys[1] + ys[2]) / 2, r: 4 }));
  svg.append(s('circle', { class: 'fb-mark', cx: x0 + 11.5 * dx, cy: (ys[3] + ys[4]) / 2, r: 4 }));
  [0, 3, 5, 7, 9, 12].forEach((f) => {
    const x = f === 0 ? x0 - 15 : x0 + (f - 0.5) * dx;
    svg.append(s('text', { class: 'fb-num', x, y: 160, 'text-anchor': 'middle' }, String(f)));
  });

  OPEN_STRINGS.forEach((open, i) => {
    for (let f = 0; f <= frets; f++) {
      const entry = pcMap.get(mod12(open + f));
      if (!entry) continue;
      const cx = f === 0 ? x0 - 15 : x0 + (f - 0.5) * dx;
      svg.append(s('g', {
        class: 'fnote' + (entry.root ? ' root' : ''),
        'data-midi': String(open + f),
        role: 'button',
        tabindex: '0',
        'aria-label': `${entry.label}, corda ${i + 1}, casa ${f}`,
      },
      s('circle', { cx, cy: ys[i], r: 10.5 }),
      s('text', { x: cx, y: ys[i] + 3.6, 'text-anchor': 'middle' }, entry.label)));
    }
  });

  const onPick = (e) => {
    const g = e.target.closest('.fnote');
    if (!g) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onPlay(Number(g.dataset.midi));
  };
  svg.addEventListener('click', onPick);
  svg.addEventListener('keydown', onPick);
  return h('div', { class: 'fretwrap' }, svg);
}
