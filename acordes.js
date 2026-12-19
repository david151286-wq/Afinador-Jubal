// Aba Acordes do Jubal: montagem do acorde nota por nota, formas no violão e na guitarra e
// desenho no teclado, tudo com o som do instrumento escolhido (violão, guitarra, piano ou
// teclado elétrico). O áudio vem do app.js (play / silence).

import {
  h, chips, playBtn, callout, fretboard, mod12, rootByName, ROOT_OPTIONS, CHORD_TYPES, TYPE_BY_ID,
  MAIN_TYPES, optLabel, spell, spellType, chordMidis, intervalName, DEGREE_NAMES, INV_NAMES, fmt,
  fmtChord, ptName, TIMBRES, isPlucked, normTimbre,
} from './base.js';
import { findShapes, bestShape, guitarSvg, pianoSvg, GUITAR } from './formas.js';

const SUBS = [
  ['form', 'Formação'],
  ['guitar', 'Violão e guitarra'],
  ['piano', 'Teclado'],
];

// raízes entre Sol3 e Fá♯4: boa região para ouvir acordes
const rootMidiFor = (pc) => 55 + mod12(pc - 7);

export function initChords({ container, prefs, savePrefs, play, silence }) {
  const S = {
    root: rootByName(typeof prefs.chordRoot === 'string' ? prefs.chordRoot : 'C'),
    typeId: MAIN_TYPES.some((t) => t.id === prefs.chordType) ? prefs.chordType : 'major',
    inv: 0,
    sub: SUBS.some(([id]) => id === prefs.chordSub) ? prefs.chordSub : 'form',
    formTimbre: normTimbre(prefs.chordTimbre),
    guitarTimbre: prefs.chordGuitar === 'electric' ? 'electric' : 'pluck',
    keysTimbre: prefs.chordKeys === 'epiano' ? 'epiano' : 'piano',
    shapes: [],
    shapeKey: '',
    shapeIdx: 0,
    built: false,
  };

  let body = null;
  // blocos opcionais vêm como null/false: não viram texto na tela
  const add = (...nodes) => body.append(...nodes.filter(Boolean));
  let tabsEl = null;
  let selects = null;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => timers.splice(0).forEach(clearTimeout);

  const remember = () => {
    prefs.chordRoot = S.root.name;
    prefs.chordType = S.typeId;
    prefs.chordSub = S.sub;
    prefs.chordTimbre = S.formTimbre;
    prefs.chordGuitar = S.guitarTimbre;
    prefs.chordKeys = S.keysTimbre;
    savePrefs();
  };

  const type = () => TYPE_BY_ID[S.typeId];
  const rootMidi = () => rootMidiFor(S.root.pc);
  const names = () => spellType(S.root, type()).map(fmt);
  const currentTimbre = () => (S.sub === 'guitar' ? S.guitarTimbre : S.sub === 'piano' ? S.keysTimbre : S.formTimbre);

  function loadShapes() {
    const key = `${S.root.pc}|${S.typeId}|${S.inv}`;
    if (key !== S.shapeKey) {
      S.shapeKey = key;
      S.shapes = findShapes(S.root.pc, type(), S.inv);
      S.shapeIdx = 0;
    }
  }

  /* ----- som ----- */

  const level = (n) => Math.min(0.62, 2.6 / n);

  function notesFor(midis, timbre, { gap = 0.04, dur = 2.4, lvl } = {}) {
    return midis.map((midi, i) => ({ midi, at: i * gap, duration: dur, level: lvl ?? level(midis.length), timbre }));
  }

  // O que soa: nos instrumentos de cordas, a forma de verdade no braço; nos de teclado, as teclas mostradas.
  function soundMidis(timbre) {
    if (isPlucked(timbre)) {
      const list = findShapes(S.root.pc, type(), S.inv);
      const best = bestShape(list);
      if (best) {
        const m = [];
        best.frets.forEach((f, i) => { if (f >= 0) m.push(GUITAR[i] + f); });
        return m;
      }
    }
    return chordMidis(rootMidi(), type(), S.inv);
  }

  const gapFor = (timbre) => (isPlucked(timbre) ? 0.045 : 0.014);

  function playNote(midi) {
    play([{ midi, at: 0, duration: 1.8, level: 1, timbre: currentTimbre() }]);
  }

  function playChord(timbre, midis = soundMidis(timbre)) {
    clearTimers();
    silence();
    play(notesFor(midis, timbre, { gap: gapFor(timbre) }));
  }

  function playArpeggio(timbre, midis = soundMidis(timbre)) {
    clearTimers();
    silence();
    play(notesFor(midis, timbre, { gap: 0.34, dur: 1.9, lvl: 0.8 }));
  }

  /* ----- seção: formação ----- */

  function renderForm() {
    const t = type();
    const nm = names();
    const bass = nm[Math.min(S.inv, nm.length - 1)];
    const root = S.root;
    const r = rootMidi();
    const sym = fmtChord(root.name, t.sym) + (S.inv > 0 ? `/${bass}` : '');
    const pcMap = new Map();
    t.tones.forEach(([semi, step], i) => pcMap.set(mod12(root.pc + semi), { label: nm[i], root: semi === 0 }));

    const stepEl = h('p', { class: 'step-line', 'aria-live': 'polite' },
      'Toque numa nota para ouvi-la, ou monte o acorde passo a passo.');
    const tiles = t.tones.map(([semi, step], i) =>
      h('button', {
        type: 'button',
        class: 'tile' + (semi === 0 ? ' root' : ''),
        'aria-label': `Ouvir a nota ${nm[i]}, ${DEGREE_NAMES[t.parts[i].label] || t.parts[i].label}`,
        onClick: () => playNote(r + semi),
      },
      h('span', { class: 'tile-note' }, nm[i]),
      h('span', { class: 'tile-deg' }, t.parts[i].label),
      h('span', { class: 'tile-iv' }, intervalName(semi, step))));

    const build = () => {
      clearTimers();
      silence();
      const midis = chordMidis(r, t, 0);
      const events = [];
      midis.forEach((_, k) => {
        midis.slice(0, k + 1).forEach((m, i) => {
          events.push({ midi: m, at: k * 1.15 + i * 0.02, duration: 1.1, level: level(k + 1), timbre: S.formTimbre });
        });
      });
      play(events);
      midis.forEach((_, k) => later(() => {
        tiles.forEach((el, i) => el.classList.toggle('on', i <= k));
        const what = DEGREE_NAMES[t.parts[k].label] || t.parts[k].label;
        stepEl.textContent = k === 0
          ? `1. ${nm[0]}: a fundamental dá o nome ao acorde.`
          : `${k + 1}. + ${nm[k]}: ${what}.`;
      }, k * 1150));
      later(() => tiles.forEach((el) => el.classList.remove('on')), midis.length * 1150 + 900);
    };

    add(
      h('div', { class: 'card hero' },
        h('div', { class: 'chord-head' },
          h('div', { class: 'chord-sym' }, sym),
          h('div', { class: 'chord-name' }, `${ptName(root.name)} ${t.name}`, S.inv > 0 ? ` · ${INV_NAMES[S.inv].toLowerCase()}` : '')),
        h('div', { class: 'formula' },
          h('span', {}, t.formulaList.join(' · ')),
          h('span', { class: 'sep' }, '='),
          h('span', {}, t.parts.map((p) => p.semi).join(' – ') + ' semitons')),
        h('div', { class: 'tiles' }, tiles),
        stepEl,
        soundChips('form'),
        h('div', { class: 'btn-row' },
          playBtn('Ouvir o acorde', () => playChord(S.formTimbre)),
          playBtn('Em arpejo', () => playArpeggio(S.formTimbre))),
        h('button', { type: 'button', class: 'study-btn solid', onClick: build },
          h('span', { class: 'play-ico', 'aria-hidden': 'true' }, '▶'), 'Ouvir a formação, nota por nota')),
      callout('Por que soa assim?', t.why),
      t.ear ? callout('Como reconhecer de ouvido', t.ear, 'ear') : null,
      h('div', { class: 'card' },
        h('h3', {}, 'Onde estão essas notas no braço'),
        h('p', { class: 'small' }, 'A bolinha cheia é a fundamental. Toque em qualquer nota para ouvir e deslize para o lado para ver o braço todo.'),
        fretboard(pcMap, playNote)),
      h('details', { class: 'card details' },
        h('summary', {}, 'Base: tons e semitons'),
        h('p', { class: 'small' },
          'O semitom é a menor distância entre duas notas (uma casa no violão). Dois semitons formam um tom. ' +
          'Todo acorde é medido em semitons a partir da fundamental: 3ª menor = 3, 3ª maior = 4, 5ª justa = 7, 7ª menor = 10, 7ª maior = 11. ' +
          'Decorar essa régua é o que permite descobrir qualquer acorde: você só precisa ouvir quais intervalos aparecem.')));
  }

  /* ----- seção: violão e guitarra ----- */

  function renderGuitar() {
    const t = type();
    loadShapes();
    const nm = names();
    const list = S.shapes;
    const n = list.length;
    const sh = list[S.shapeIdx];
    const sym = fmtChord(S.root.name, t.sym) + (S.inv > 0 ? `/${nm[Math.min(S.inv, nm.length - 1)]}` : '');

    const go = (d) => { S.shapeIdx = (S.shapeIdx + d + n) % n; render(); };
    const shapeMidis = () => {
      const m = [];
      sh.frets.forEach((f, i) => { if (f >= 0) m.push(GUITAR[i] + f); });
      return m;
    };

    const figure = h('div', { class: 'sh-figure' });
    let info = 'Não há uma forma prática no violão para esta combinação. Tente outra posição.';
    if (sh) {
      figure.innerHTML = guitarSvg(sh, t, nm);
      const strings = sh.frets.map((f, i) => `${6 - i}ª ${f < 0 ? 'X' : f}`).join(' · ');
      info = `Forma ${S.shapeIdx + 1} de ${n} · ${sh.baseFret > 1 ? `a partir da casa ${sh.baseFret}` : 'posição aberta'}` +
        `${sh.barre ? ' · com pestana' : ''}. Casas por corda: ${strings}`;
    }

    add(
      h('div', { class: 'card hero' },
        h('div', { class: 'chord-head' },
          h('div', { class: 'chord-sym' }, sym),
          h('div', { class: 'chord-name' }, `${ptName(S.root.name)} ${t.name}`)),
        h('p', { class: 'small' }, `${nm.join(' · ')} · fórmula ${t.formula}`),
        figure,
        h('p', { class: 'small center' }, info),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'study-btn quiet', disabled: n < 2, onClick: () => go(-1) }, '‹ Forma anterior'),
          h('button', { type: 'button', class: 'study-btn quiet', disabled: n < 2, onClick: () => go(1) }, 'Próxima forma ›')),
        soundChips('guitar'),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'study-btn', disabled: !sh, onClick: () => sh && playChord(S.guitarTimbre, shapeMidis()) },
            h('span', { class: 'play-ico', 'aria-hidden': 'true' }, '▶'), 'Ouvir esta forma'),
          h('button', { type: 'button', class: 'study-btn', disabled: !sh, onClick: () => sh && playArpeggio(S.guitarTimbre, shapeMidis()) },
            h('span', { class: 'play-ico', 'aria-hidden': 'true' }, '▶'), 'Em arpejo'))),
      callout('Como ler o desenho',
        'Cada linha vertical é uma corda (a mais grave à esquerda, a 6ª) e cada espaço horizontal é uma casa. A bolinha mostra onde apertar, o "O" é corda solta e o "X" é corda que não toca. A bolinha amarela é a fundamental e o número dentro dela é o grau do acorde.'),
      callout('Violão ou guitarra?',
        'As formas são as mesmas nos dois instrumentos (afinação padrão E A D G B E). O que muda é o som: o violão soa com corpo de caixa acústica, e a guitarra, limpa e com mais sustain. Escolha acima para comparar.', 'ear'));
  }

  /* ----- seção: teclado ----- */

  function renderPiano() {
    const t = type();
    const nm = names();
    const midis = chordMidis(rootMidi(), t, S.inv);
    const sym = fmtChord(S.root.name, t.sym) + (S.inv > 0 ? `/${nm[Math.min(S.inv, nm.length - 1)]}` : '');
    const figure = h('div', { class: 'sh-figure piano' });
    figure.innerHTML = pianoSvg(midis, t, S.root.pc, nm);
    figure.addEventListener('click', (e) => {
      const key = e.target.closest('.pk');
      if (key) playNote(Number(key.dataset.midi));
    });

    add(
      h('div', { class: 'card hero' },
        h('div', { class: 'chord-head' },
          h('div', { class: 'chord-sym' }, sym),
          h('div', { class: 'chord-name' }, `${ptName(S.root.name)} ${t.name}`)),
        h('p', { class: 'small' }, `${nm.join(' · ')} · fórmula ${t.formula}`),
        figure,
        h('p', { class: 'small center' }, 'As teclas coloridas são as notas do acorde (amarela = fundamental). Toque numa tecla para ouvi-la.'),
        soundChips('piano'),
        h('div', { class: 'btn-row' },
          playBtn('Ouvir o acorde', () => playChord(S.keysTimbre, midis)),
          playBtn('Em arpejo', () => playArpeggio(S.keysTimbre, midis)))),
      callout('Como ler o teclado',
        'Cada acorde ocupa teclas brancas e pretas ao mesmo tempo. A distância entre as teclas é o que define o tipo: de uma tecla para a vizinha, qualquer cor, é um semitom. Conte os semitons a partir da fundamental e você acha qualquer acorde.'),
      S.inv > 0
        ? callout('Inversão', `Na ${INV_NAMES[S.inv].toLowerCase()} a nota mais grave deixa de ser a fundamental: aqui o baixo é ${nm[Math.min(S.inv, nm.length - 1)]}. O acorde é o mesmo, mas soa mais leve e abre caminho para o próximo acorde.`, 'ear')
        : null);
  }

  /* ----- peças comuns ----- */

  function soundChips(which) {
    const options = which === 'guitar'
      ? TIMBRES.filter(([id]) => isPlucked(id))
      : which === 'piano'
        ? TIMBRES.filter(([id]) => !isPlucked(id))
        : TIMBRES;
    const current = which === 'guitar' ? S.guitarTimbre : which === 'piano' ? S.keysTimbre : S.formTimbre;
    return h('div', { class: 'sound-row' },
      h('span', { class: 'sound-label' }, 'Som'),
      chips(options, current, (id) => {
        if (which === 'guitar') S.guitarTimbre = id;
        else if (which === 'piano') S.keysTimbre = id;
        else S.formTimbre = id;
        remember();
        render();
      }, 'scroll'));
  }

  /* ----- esqueleto ----- */

  function fillInversions() {
    const t = type();
    S.inv = Math.min(S.inv, t.parts.length - 1);
    selects.inv.replaceChildren(...INV_NAMES.slice(0, t.parts.length).map((label, i) => h('option', { value: String(i) }, label)));
    selects.inv.value = String(S.inv);
  }

  function fillRoots() {
    selects.root.replaceChildren(...ROOT_OPTIONS.map((r) => h('option', { value: r.name }, fmt(r.name))));
    selects.root.value = S.root.name;
  }

  function fillTypes() {
    selects.type.replaceChildren(...MAIN_TYPES.map((t) => h('option', { value: t.id }, optLabel(t))));
    selects.type.value = S.typeId;
  }

  function build() {
    selects = {
      root: h('select', { 'aria-label': 'Nota raiz' }),
      type: h('select', { 'aria-label': 'Tipo de acorde' }),
      inv: h('select', { 'aria-label': 'Posição do acorde' }),
    };
    fillRoots();
    fillTypes();
    fillInversions();
    selects.root.addEventListener('change', () => { S.root = rootByName(selects.root.value); remember(); render(); });
    selects.type.addEventListener('change', () => { S.typeId = selects.type.value; S.inv = 0; remember(); render(); });
    selects.inv.addEventListener('change', () => { S.inv = Number(selects.inv.value); render(); });

    tabsEl = h('div', { class: 'chips study-tabs scroll', role: 'tablist', 'aria-label': 'Modo de ver o acorde' });
    body = h('div', { class: 'study-body' });

    container.replaceChildren(
      h('div', { class: 'study-top three' },
        h('label', { class: 'mini-pick' }, h('span', {}, 'Nota raiz'), selects.root),
        h('label', { class: 'mini-pick' }, h('span', {}, 'Tipo de acorde'), selects.type),
        h('label', { class: 'mini-pick wide' }, h('span', {}, 'Posição'), selects.inv)),
      tabsEl,
      body);
    S.built = true;
  }

  const RENDERERS = { form: renderForm, guitar: renderGuitar, piano: renderPiano };

  function render() {
    if (!S.built) build();
    clearTimers();
    selects.root.value = S.root.name;
    selects.type.value = S.typeId;
    fillInversions();
    tabsEl.replaceChildren(
      ...SUBS.map(([id, label]) =>
        h('button', {
          type: 'button',
          role: 'tab',
          class: 'chip tab-chip' + (id === S.sub ? ' on' : ''),
          'aria-selected': String(id === S.sub),
          onClick: () => { S.sub = id; remember(); render(); },
        }, label)));
    body.replaceChildren();
    (RENDERERS[S.sub] || renderForm)();
  }

  return {
    enter() { render(); },
    leave() { clearTimers(); silence(); },
    // troca de notação (C D E ↔ Dó Ré Mi): refaz os nomes
    refresh() { if (S.built) { fillRoots(); fillTypes(); render(); } },
  };
}
