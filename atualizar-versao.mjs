#!/usr/bin/env node
// Atualiza a versão do cache no sw.js a partir do conteúdo dos arquivos do app.
// Rode antes de publicar:  node atualizar-versao.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const swPath = join(dir, 'sw.js');
const sw = readFileSync(swPath, 'utf8');

const block = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
if (!block) throw new Error('Lista ASSETS não encontrada no sw.js');
const files = [...new Set([...block[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1] || 'index.html'))].sort();

const hash = createHash('sha1');
for (const f of files) {
  const p = join(dir, f);
  if (!existsSync(p)) continue;
  hash.update(f);
  hash.update(readFileSync(p));
}
const version = `jubal-${hash.digest('hex').slice(0, 8)}`;
const next = sw.replace(/const CACHE = '[^']*';/, `const CACHE = '${version}';`);
if (next !== sw) writeFileSync(swPath, next);
console.log(next !== sw ? `Versão atualizada: ${version}` : `Já está na versão ${version}`);
