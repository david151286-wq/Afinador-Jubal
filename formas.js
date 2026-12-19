// Formas de acorde para violão e guitarra (busca automática de digitações) e desenhos de violão e
// teclado em SVG. As formas são calculadas pelo app na afinação padrão (E A D G B E).
export const GUITAR = [40, 45, 50, 55, 59, 64]; // E A D G B E (6ª à 1ª corda)

// Procura digitações tocáveis: todas as notas do acorde (a quinta pode faltar em acordes de 4+ notas),
// baixo = fundamental (ou a nota da inversão), cordas tocadas seguidas, no máximo 4 dedos (com pestana).
export function findShapes(rootPc, type, inv = 0) {
  const pcOf = (p) => (rootPc + p.semi) % 12;
  const partByPc = new Map(type.parts.map((p, i) => [pcOf(p), i]));
  const required = new Set(
    type.parts.filter((p) => !(type.parts.length >= 4 && p.label === '5')).map(pcOf)
  );
  const bassPc = pcOf(type.parts[Math.min(inv, type.parts.length - 1)]);
  const found = new Map();

  for (let base = 0; base <= 12; base++) {
    const lo = base;
    const hi = base === 0 ? 4 : base + 3;
    const opts = GUITAR.map((open) => {
      const o = [-1];
      for (let f = lo; f <= hi; f++) if (partByPc.has((open + f) % 12)) o.push(f);
      return o;
    });
    const cur = new Array(6);
    const evaluate = () => {
      const idx = [];
      cur.forEach((f, i) => { if (f >= 0) idx.push(i); });
      if (idx.length < 4) return;
      const a = idx[0];
      if (idx[idx.length - 1] - a + 1 !== idx.length) return;
      const pcs = new Set(idx.map((i) => (GUITAR[i] + cur[i]) % 12));
      for (const r of required) if (!pcs.has(r)) return;
      if ((GUITAR[a] + cur[a]) % 12 !== bassPc) return;

      const fretted = idx.filter((i) => cur[i] > 0);
      const m = fretted.length ? Math.min(...fretted.map((i) => cur[i])) : 0;
      let barre = null;
      let fingers = fretted.length;
      if (fretted.length > 4) {
        const atMin = fretted.filter((i) => cur[i] === m);
        if (atMin.length < 2) return;
        const s = atMin[0];
        const e = atMin[atMin.length - 1];
        for (let i = s; i <= e; i++) if (cur[i] < m) return;
        barre = { fret: m, from: s, to: e };
        fingers = 1 + fretted.filter((i) => !(i >= s && i <= e && cur[i] === m)).length;
        if (fingers > 4) return;
      }
      const maxF = Math.max(...cur);
      const baseFret = maxF <= 4 ? 1 : m;
      const opens = idx.filter((i) => cur[i] === 0).length;
      const span = fretted.length ? maxF - m : 0;
      const score = span * 2 + (6 - idx.length) * 1.2 - opens * 0.4 + fingers * 0.5 + baseFret * 0.12 +
        (pcs.size < partByPc.size ? 0.5 : 0);
      const key = cur.join(',');
      if (found.has(key)) return;
      found.set(key, {
        frets: cur.slice(), barre, baseFret, score,
        parts: cur.map((f, i) => (f < 0 ? -1 : partByPc.get((GUITAR[i] + f) % 12))),
      });
    };
    const rec = (i) => {
      if (i === 6) { evaluate(); return; }
      for (const f of opts[i]) { cur[i] = f; rec(i + 1); }
    };
    rec(0);
  }

  const picked = [];
  [...found.values()].sort((x, y) => x.score - y.score).forEach((c) => {
    if (picked.length < 6 && picked.every((p) => Math.abs(p.baseFret - c.baseFret) >= 3)) picked.push(c);
  });
  return picked.sort((x, y) => x.baseFret - y.baseFret);
}

export function guitarSvg(shape, type, names) {
  const X0 = 32, DX = 27, Y0 = 40, DY = 26, ROWS = 4;
  const x = (i) => X0 + i * DX;
  let s = `<svg viewBox="0 0 200 196" role="img" aria-label="Diagrama de violão: ${names.join(', ')}">`;
  for (let i = 0; i < 6; i++) s += `<line class="fb-str" x1="${x(i)}" y1="${Y0}" x2="${x(i)}" y2="${Y0 + ROWS * DY}"/>`;
  for (let j = 0; j <= ROWS; j++) {
    const nut = j === 0 && shape.baseFret === 1;
    s += `<line class="${nut ? 'fb-nut' : 'fb-fret'}" x1="${X0}" y1="${Y0 + j * DY}" x2="${x(5)}" y2="${Y0 + j * DY}"/>`;
  }
  if (shape.baseFret > 1) s += `<text class="fb-lbl" x="4" y="${Y0 + DY / 2 + 4}">${shape.baseFret}ª</text>`;
  if (shape.barre) {
    const y = Y0 + (shape.barre.fret - shape.baseFret) * DY + DY / 2;
    s += `<rect class="fb-barre" x="${x(shape.barre.from) - 11}" y="${y - 11}" width="${(shape.barre.to - shape.barre.from) * DX + 22}" height="22" rx="11"/>`;
  }
  shape.frets.forEach((f, i) => {
    const px = x(i);
    if (f < 0) {
      s += `<path class="fb-mute" d="M${px - 5} 19 L${px + 5} 29 M${px + 5} 19 L${px - 5} 29"/>`;
      return;
    }
    if (f === 0) s += `<circle class="fb-open" cx="${px}" cy="24" r="6"/>`;
    else {
      const py = Y0 + (f - shape.baseFret) * DY + DY / 2;
      const root = shape.parts[i] === 0;
      s += `<circle class="fb-dot${root ? ' root' : ''}" cx="${px}" cy="${py}" r="11"/>`;
      s += `<text class="fb-deg" x="${px}" y="${py + 4}">${type.parts[shape.parts[i]].label}</text>`;
    }
    s += `<text class="fb-name" x="${px}" y="${Y0 + ROWS * DY + 18}">${names[shape.parts[i]]}</text>`;
    s += `<text class="fb-lbl fb-c" x="${px}" y="${Y0 + ROWS * DY + 32}">${type.parts[shape.parts[i]].label}</text>`;
  });
  return s + '</svg>';
}

export function pianoSvg(midis, type, rootPc, names) {
  const W = 22, H = 110, BW = 14, BH = 66;
  const lo = Math.floor(Math.min(...midis) / 12) * 12;
  const hi = Math.floor(Math.max(...midis) / 12) * 12 + 11;
  const partByPc = new Map(type.parts.map((p, i) => [(rootPc + p.semi) % 12, i]));
  const on = new Set(midis);
  const WHITE = [0, 2, 4, 5, 7, 9, 11];
  const wx = {};
  let n = 0;
  for (let m = lo; m <= hi; m++) if (WHITE.includes(m % 12)) { wx[m] = n * W; n++; }

  let whites = '';
  let blacks = '';
  for (let m = lo; m <= hi; m++) {
    const pc = m % 12;
    const lit = on.has(m);
    const part = partByPc.get(pc);
    const cls = `${lit ? ' on' : ''}${lit && part === 0 ? ' root' : ''}`;
    if (WHITE.includes(pc)) {
      whites += `<rect class="pk pk-w${cls}" data-midi="${m}" x="${wx[m]}" y="0" width="${W}" height="${H}" rx="3"/>`;
      const cx = wx[m] + W / 2;
      if (lit) {
        whites += `<text class="pk-t d" x="${cx}" y="${H - 26}">${type.parts[part].label}</text>`;
        whites += `<text class="pk-t" x="${cx}" y="${H - 10}">${names[part]}</text>`;
      } else if (pc === 0) {
        whites += `<text class="pk-t d o" x="${cx}" y="${H - 5}">C${Math.floor(m / 12) - 1}</text>`;
      }
    } else {
      const bx = wx[m - 1] + W - BW / 2;
      blacks += `<rect class="pk pk-b${cls}" data-midi="${m}" x="${bx}" y="0" width="${BW}" height="${BH}" rx="2"/>`;
      if (lit) {
        blacks += `<text class="pk-t d pk-b-t" x="${bx + BW / 2}" y="${BH - 24}">${type.parts[part].label}</text>`;
        blacks += `<text class="pk-t pk-b-t" x="${bx + BW / 2}" y="${BH - 9}">${names[part]}</text>`;
      }
    }
  }
  return `<svg viewBox="0 0 ${n * W} ${H}" role="img" aria-label="Teclado: ${names.join(', ')}">${whites}${blacks}</svg>`;
}

// A forma mais confortável (menor pontuação): é a que o som usa por padrão.
export function bestShape(list) {
  return list.reduce((best, c) => (!best || c.score < best.score ? c : best), null);
}
