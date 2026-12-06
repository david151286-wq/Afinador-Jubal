// Teoria de acordes: fórmulas por graus, grafia correta das notas e posições (inversões).
const BASE = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21 };
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_SEMI = [0, 2, 4, 5, 7, 9, 11];

// [nome, classe de altura, índice da letra]
export const ROOTS = [
  ['C', 0, 0], ['D♭', 1, 1], ['D', 2, 1], ['E♭', 3, 2], ['E', 4, 2], ['F', 5, 3],
  ['F♯', 6, 3], ['G', 7, 4], ['A♭', 8, 5], ['A', 9, 5], ['B♭', 10, 6], ['B', 11, 6],
];

export const DEGREE_NAMES = {
  '1': 'fundamental', '2': 'segunda', '♭3': 'terça menor', '3': 'terça maior', '4': 'quarta justa',
  '♭5': 'quinta diminuta', '5': 'quinta justa', '♯5': 'quinta aumentada', '6': 'sexta maior',
  '♭♭7': 'sétima diminuta', '♭7': 'sétima menor', '7': 'sétima maior', '9': 'nona maior', '♭9': 'nona menor',
};

// [id, nome, símbolo, fórmula, descrição]
const DEFS = [
  ['major', 'Maior', '', '1 3 5', 'O acorde mais comum: fundamental, terça maior e quinta. Soa alegre e estável.'],
  ['minor', 'Menor', 'm', '1 ♭3 5', 'A terça desce meio tom em relação ao maior. Soa mais melancólico, sério ou triste.'],
  ['dim', 'Diminuto', 'dim', '1 ♭3 ♭5', 'Duas terças menores empilhadas. Soa tenso e instável, quase misterioso.'],
  ['aug', 'Aumentado', 'aug', '1 3 ♯5', 'A quinta sobe meio tom. Soa estranho e flutuante, como se não fosse repousar.'],
  ['sus2', 'Sus2', 'sus2', '1 2 5', 'A segunda toma o lugar da terça: som aberto e neutro, nem maior nem menor.'],
  ['sus4', 'Sus4', 'sus4', '1 4 5', 'A quarta ocupa o lugar da terça, então não é maior nem menor: fica suspenso, “no ar”.'],
  ['six', 'Sexta', '6', '1 3 5 6', 'Maior com sexta acrescentada: som doce e resolvido, muito usado em samba e bossa.'],
  ['min6', 'Menor com sexta', 'm6', '1 ♭3 5 6', 'Menor com sexta maior: elegante e levemente misterioso, comum na bossa nova.'],
  ['maj7', 'Sétima maior', 'maj7', '1 3 5 7', 'Acorde maior com uma sétima quase colada na oitava. Dá um brilho sonhador, de bossa e jazz.'],
  ['dom7', 'Sétima', '7', '1 3 5 ♭7', 'Acorde maior com sétima menor: cria tensão que pede para resolver no acorde seguinte. É a cara do blues e do samba.'],
  ['min7', 'Menor com sétima', 'm7', '1 ♭3 5 ♭7', 'O menor com uma sétima em cima: som redondo, de jazz, soul e bossa nova.'],
  ['m7b5', 'Meio-diminuto', 'm7♭5', '1 ♭3 ♭5 ♭7', 'Tríade diminuta com sétima menor. Aparece no campo harmônico menor e prepara a resolução (II–V–I).'],
  ['dim7', 'Diminuto com sétima', 'dim7', '1 ♭3 ♭5 ♭♭7', 'Quatro notas separadas por terças menores: simétrico, muito tenso, pede resolução.'],
  ['add9', 'Add9', 'add9', '1 3 5 9', 'Maior com a nona (a segunda uma oitava acima), sem sétima: brilhante e aberto.'],
  ['dom9', 'Nona', '9', '1 3 5 ♭7 9', 'Sétima com nona: mantém a tensão e ganha cor extra, típico de funk, soul e jazz.'],
  ['maj9', 'Sétima maior com nona', 'maj9', '1 3 5 7 9', 'Sétima maior com nona: macio, luminoso e sofisticado.'],
  ['min9', 'Menor com nona', 'm9', '1 ♭3 5 ♭7 9', 'Menor com sétima e nona: som profundo e aveludado, comum em R&B e jazz.'],
  ['sus47', 'Sétima sus4', '7sus4', '1 4 5 ♭7', 'Quarta no lugar da terça, com sétima menor: suspenso, mas com pegada de blues e funk.'],
  ['dom7b9', 'Sétima com nona menor', '7♭9', '1 3 5 ♭7 ♭9', 'Sétima com nona menor: tensão forte e sombria, resolve num acorde menor.'],
];

function parse(formula) {
  return formula.split(' ').map((tok) => {
    const m = tok.match(/^([♭♯]*)(\d+)$/);
    const deg = Number(m[2]);
    let semi = BASE[deg];
    for (const c of m[1]) semi += c === '♯' ? 1 : -1;
    return { deg, semi, label: tok };
  });
}

export const CHORD_TYPES = DEFS.map(([id, label, sym, formula, desc]) => ({
  id, label, sym, formula, desc, parts: parse(formula),
}));
export const CHORD_BY_ID = Object.fromEntries(CHORD_TYPES.map((t) => [t.id, t]));

const accidental = (n) => (n === 0 ? '' : n > 0 ? '♯'.repeat(n) : '♭'.repeat(-n));

// Nomes das notas com a grafia correta (ex.: C dim7 = C E♭ G♭ B♭♭).
export function spell(rootIdx, type) {
  const [, pc, li] = ROOTS[rootIdx];
  return type.parts.map((p) => {
    const letter = (li + p.deg - 1) % 7;
    const target = (pc + p.semi) % 12;
    const acc = ((target - LETTER_SEMI[letter] + 18) % 12) - 6;
    return LETTERS[letter] + accidental(acc);
  });
}

// Notas MIDI do acorde; inv > 0 sobe as notas mais graves uma oitava.
export function chordMidis(root, type, inv = 0) {
  const m = type.parts.map((p) => root + p.semi);
  const n = Math.min(inv, m.length - 1);
  for (let i = 0; i < n; i++) m[i] += 12;
  return m.sort((a, b) => a - b);
}
