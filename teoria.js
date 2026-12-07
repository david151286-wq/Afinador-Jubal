// Teoria simples: escala, campo harmônico, funções, ciclo das quintas e lições.
import { ROOTS, CHORD_BY_ID } from './chords.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_SEMI = [0, 2, 4, 5, 7, 9, 11];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

// posição 0..11 no ciclo das quintas (0 = Dó, 1 = Sol, 2 = Ré...)
export const posPc = (pos) => (pos * 7) % 12;

// escala maior com a grafia correta das notas
export function majorScale(pos) {
  const pc = posPc(pos);
  const li = ROOTS.find((r) => r[1] === pc)[2];
  return MAJOR.map((semi, d) => {
    const letter = (li + d) % 7;
    const target = (pc + semi) % 12;
    const acc = ((target - LETTER_SEMI[letter] + 18) % 12) - 6;
    return { name: LETTERS[letter] + (acc > 0 ? '♯'.repeat(acc) : acc < 0 ? '♭'.repeat(-acc) : ''), pc: target };
  });
}

export const signature = (pos) => (pos <= 6 ? { n: pos, kind: '♯' } : { n: 12 - pos, kind: '♭' });

const Q3 = [['major', 'minor', 'minor', 'major', 'major', 'minor', 'dim'], ['minor', 'dim', 'major', 'minor', 'minor', 'major', 'major']];
const Q7 = [['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'm7b5'], ['min7', 'm7b5', 'maj7', 'min7', 'min7', 'maj7', 'dom7']];
const N3 = [['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']];
const N7 = [['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø'], ['i7', 'iiø', 'IIImaj7', 'iv7', 'v7', 'VImaj7', 'VII7']];
// t = tônica (casa), s = subdominante (caminho), d = dominante (tensão)
export const FN = ['t', 's', 't', 's', 'd', 't', 'd'];

export function fieldChords(pos, minor, seventh) {
  const sc = majorScale(pos);
  const rot = minor ? 5 : 0;
  const m = minor ? 1 : 0;
  return Array.from({ length: 7 }, (_, d) => {
    const n = sc[(d + rot) % 7];
    const q = (seventh ? Q7 : Q3)[m][d];
    return { d, name: n.name, pc: n.pc, q, sym: CHORD_BY_ID[q].sym, numeral: (seventh ? N7 : N3)[m][d], fn: FN[d] };
  });
}

// passos: número = grau do campo harmônico (0 = I); [grau, 'tipo'] força um tipo de acorde
export const PROGS = {
  major: [
    { l: 'I – IV – V – I', s: [0, 3, 4, 0], d: 'A base do rock, do forró, do sertanejo e dos hinos: casa, abertura, tensão e volta à casa.' },
    { l: 'I – V – vi – IV', s: [0, 4, 5, 3], d: 'A “progressão do pop”: está em milhares de músicas atuais.' },
    { l: 'vi – IV – I – V', s: [5, 3, 0, 4], d: 'A mesma família, começando pelo vi: o clima fica mais emotivo.' },
    { l: 'I – vi – ii – V', s: [0, 5, 1, 4], d: 'Clássica do samba-canção e dos anos 50. Cada raiz cai uma quinta (menos o primeiro passo).' },
    { l: 'ii – V – I', s: [1, 4, 0], d: 'O movimento mais importante do jazz e da bossa nova: cada acorde cai uma quinta no seguinte.' },
    { n: 'Ciclo diatônico', l: 'vi – ii – V – I – IV – vii° – iii – vi', s: [5, 1, 4, 0, 3, 6, 2, 5], d: 'O ciclo das quartas dentro do tom: cada raiz cai uma quinta (ou sobe uma quarta) até voltar ao começo.' },
  ],
  minor: [
    { l: 'i – iv – v – i', s: [0, 3, 4, 0], d: 'O menor “natural”: sombrio e suave, comum em baladas e folk.' },
    { l: 'i – VI – III – VII', s: [0, 5, 2, 6], d: 'Muito usada no pop, no rock e na música eletrônica. Soa épica.' },
    { l: 'i – iv – V7 – i', s: [0, 3, [4, 'dom7'], 0], d: 'Com o V maior (dominante), a volta à tônica fica bem mais forte. Comum no samba e no tango.' },
    { l: 'ii° – V7 – i', s: [1, [4, 'dom7'], 0], d: 'O ii–V–I do tom menor: base da bossa nova e do jazz.' },
    { l: 'i – VII – VI – VII', s: [0, 6, 5, 6], d: 'Rock clássico: vai e volta sem nunca “resolver”.' },
    { n: 'Ciclo diatônico', l: 'i – iv – VII – III – VI – ii° – V7 – i', s: [0, 3, 6, 2, 5, 1, [4, 'dom7'], 0], d: 'O ciclo das quartas no tom menor, como em “Autumn Leaves”.' },
  ],
};

// ---- desenho do ciclo das quintas (anel de fora = maiores, de dentro = menores relativas) ----
function sector(r1, r2, a1, a2) {
  const p = (r, a) => {
    const t = (a * Math.PI) / 180;
    return [(150 + r * Math.cos(t)).toFixed(1), (150 + r * Math.sin(t)).toFixed(1)];
  };
  const [x1, y1] = p(r2, a1);
  const [x2, y2] = p(r2, a2);
  const [x3, y3] = p(r1, a2);
  const [x4, y4] = p(r1, a1);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`;
}

export function circleSvg(pos, minor, fmt) {
  const MAP = minor
    ? { o: { '-1': 't', 0: 't', 1: 'd' }, i: { '-1': 's', 0: 't', 1: 'd' } }
    : { o: { '-1': 's', 0: 't', 1: 'd' }, i: { '-1': 's', 0: 't', 1: 't' } };
  let s = '<svg viewBox="0 0 300 300" role="img" aria-label="Ciclo das quintas: anel de fora com tons maiores, anel de dentro com os menores">';
  for (let i = 0; i < 12; i++) {
    const c = -90 + i * 30;
    const rel = ((i - pos + 18) % 12) - 6;
    const sc = majorScale(i);
    [false, true].forEach((inner) => {
      const [r1, r2, rl] = inner ? [58, 92, 75] : [96, 138, 117];
      const fn = rel >= -1 && rel <= 1 ? MAP[inner ? 'i' : 'o'][rel] : '';
      const sel = i === pos && inner === minor;
      const name = inner ? `${sc[5].name}m` : sc[0].name;
      const t = (c * Math.PI) / 180;
      s += `<path class="cf${fn ? ` fn-${fn}` : ''}${sel ? ' sel' : ''}" data-pos="${i}" data-minor="${inner ? 1 : 0}" d="${sector(r1, r2, c - 14.6, c + 14.6)}"/>`;
      s += `<text class="cf-t${inner ? ' in' : ''}" x="${(150 + rl * Math.cos(t)).toFixed(1)}" y="${(150 + rl * Math.sin(t) + 4.5).toFixed(1)}">${fmt(name)}</text>`;
    });
  }
  const sg = signature(pos);
  return `${s}<text class="cf-c" x="150" y="152">${sg.n === 0 ? '0' : sg.n + sg.kind}</text><text class="cf-s" x="150" y="168">armadura</text></svg>`;
}

// ---- lições ----
export const LESSONS = [
  { t: '1. A ideia central: tensão e repouso', open: true, h: `
    <p>Toda música tem uma nota-casa, a <b>tônica</b>. É onde a música “descansa”. Os outros acordes criam movimento: uns afastam da casa, outros puxam de volta.</p>
    <p>Tirar de ouvido é descobrir <b>qual é a casa</b> e <b>como a música sai dela e volta</b>. O resto é tentar poucas opções, e não 100 acordes diferentes.</p>` },
  { t: '2. Notas, semitons e a escala maior', h: `
    <p>Entre duas notas vizinhas há <b>1 semitom</b> (uma casa no violão). Dois semitons formam um <b>tom</b>.</p>
    <p>A escala maior segue sempre a mesma receita: <b>tom, tom, semitom, tom, tom, tom, semitom</b>. Em Dó maior dá Dó Ré Mi Fá Sol Lá Si, sem sustenidos nem bemóis. Cada nota é um <b>grau</b>, de 1 a 7.</p>
    <p>A escala menor natural é a receita <b>tom, semitom, tom, tom, semitom, tom, tom</b>. Use “Ouvir a escala” acima e compare maior e menor.</p>` },
  { t: '3. Campo harmônico: os acordes da família', h: `
    <p>Se você monta um acorde em cada grau da escala, nascem <b>7 acordes que combinam entre si</b>. É o campo harmônico.</p>
    <p>No tom maior: <b>I maior, ii menor, iii menor, IV maior, V maior, vi menor, vii diminuto</b>. Letra maiúscula = maior, minúscula = menor.</p>
    <p>Quase toda música simples usa só esses. Ao tirar uma música, você escolhe entre 6 ou 7 candidatos, não entre todos os acordes que existem.</p>` },
  { t: '4. Três funções: casa, caminho e tensão', h: `
    <p><b>Tônica (verde)</b>: I, vi, iii. É o repouso, a sensação de “cheguei”.</p>
    <p><b>Subdominante (azul)</b>: IV, ii. Afasta da casa; soa aberto e leve.</p>
    <p><b>Dominante (laranja)</b>: V, vii°. É a tensão: o ouvido pede para voltar à tônica.</p>
    <p>O caminho mais comum é <b>casa → caminho → tensão → casa</b>. Em Dó maior: C → F → G → C. Cada acorde da música cumpre uma dessas funções, e isso ajuda a adivinhar o próximo.</p>` },
  { t: '5. Ciclo das quintas e das quartas', h: `
    <p>Coloque as 12 notas em círculo, <b>de quinta em quinta</b>: Dó, Sol, Ré, Lá... Você ganha um mapa.</p>
    <p>No sentido <b>horário</b> sobe-se uma quinta (Dó → Sol). No <b>anti-horário</b> sobe-se uma quarta (Dó → Fá). É o mesmo círculo lido em sentidos opostos: por isso “ciclo das quintas” e “ciclo das quartas”.</p>
    <p><b>Os vizinhos são a família.</b> Escolha um tom: ele e seus dois vizinhos (IV à esquerda, V à direita) são os acordes maiores do campo. Os menores relativos, no anel de dentro, completam: ii, vi e iii. Veja as cores no círculo acima.</p>
    <p>A armadura (quantidade de ♯ ou ♭) aumenta um por passo: Sol tem 1♯, Ré tem 2♯. Para o outro lado: Fá tem 1♭, Si♭ tem 2♭.</p>
    <p><b>A música gosta de “cair de quinta”</b>: V → I, ii → V, vi → ii. A raiz desce uma quinta (ou sobe uma quarta). Quando ouvir um acorde de tensão, espere o acorde seguinte ser o vizinho dele no ciclo.</p>` },
  { t: '6. Relativa menor: o “primo triste”', h: `
    <p>Todo tom maior tem um menor com <b>as mesmas notas</b>: ele começa no grau vi. Dó maior e Lá menor usam as mesmas 7 notas.</p>
    <p>Se a música soa triste mas só usa C, Dm, Em, F, G e Am, o centro provavelmente é <b>Lá menor</b> e não Dó. Descubra onde ela descansa: se é no Am, é menor.</p>
    <p>No menor, o V costuma virar maior (E7 em Lá menor) para a volta à tônica ficar mais forte.</p>` },
  { t: '7. Cada grau tem um “rosto”', h: `
    <ul>
      <li><b>I</b>: casa, descanso total.</li>
      <li><b>ii</b>: suave, preparando alguma coisa.</li>
      <li><b>iii</b>: meio sombrio e indefinido.</li>
      <li><b>IV</b>: aberto, esperançoso (o “amém” das igrejas).</li>
      <li><b>V</b>: tensão, como uma pergunta no ar.</li>
      <li><b>vi</b>: triste, emotivo.</li>
      <li><b>vii°</b>: instável, nervoso.</li>
    </ul>
    <p>Toque nos acordes do campo harmônico acima e tente sentir o rosto de cada um.</p>` },
  { t: '8. Passo a passo para tirar de ouvido', h: `
    <ol>
      <li><b>Ouça a música inteira</b> duas ou três vezes, sem pegar o instrumento. Bata o ritmo no joelho.</li>
      <li><b>Ache a tônica</b>: cantarole a nota onde a música descansa (quase sempre o último acorde). Confira no Afinador.</li>
      <li><b>Maior ou menor?</b> Alegre e claro ou sombrio? Isso define a tonalidade (e a relativa).</li>
      <li><b>Ache o baixo</b> de cada acorde: é quase sempre a raiz. Descubra qual é a nota mais grave e quanto ela sobe ou desce.</li>
      <li><b>Confira no campo harmônico</b>: em Dó maior os candidatos são C, Dm, Em, F, G, Am e Bdim. Se aparecer um acorde fora da lista, é um “empréstimo” ou um dominante que prepara o próximo.</li>
      <li><b>Use o ciclo</b>: depois de um acorde de tensão (V, V7), espere a casa. Depois do vi, espere ii ou IV.</li>
      <li><b>Teste e ajuste</b>: toque junto. Se soar “azedo”, troque por um vizinho do campo e escute de novo.</li>
    </ol>` },
  { t: '9. Como treinar (use as outras abas)', h: `
    <ul>
      <li><b>Treino &gt; Intervalo e Nota</b>: ensina o ouvido a medir distâncias entre notas.</li>
      <li><b>Treino &gt; Acorde, Desafio e Formação</b>: reconhece maior, menor, sétima e outros.</li>
      <li><b>Acordes e Formas</b>: veja e ouça como cada acorde é montado no violão e no teclado.</li>
      <li><b>Aqui, em Progressões</b>: ouça os caminhos mais comuns em vários tons, até reconhecer o “desenho”.</li>
    </ul>` },
];
