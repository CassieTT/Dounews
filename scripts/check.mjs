import { readFile, access } from 'node:fs/promises';
import { resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { articles } from '../dist/data.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const errors = [];
const localFiles = new Set();
const categories = new Set(['ai', 'brand', 'ip', 'commerce']);
const ids = new Set();

function inspect(value) {
  if (typeof value === 'string' && /^\/?(?:images|icons|fonts)\//.test(value)) localFiles.add(value);
  else if (Array.isArray(value)) value.forEach(inspect);
  else if (value && typeof value === 'object') Object.values(value).forEach(inspect);
}

if (!Array.isArray(articles) || !articles.length) throw new Error('No articles exported');
for (const article of articles) {
  for (const key of ['id', 'title', 'date', 'category']) {
    if (typeof article[key] !== 'string' || !article[key].trim()) errors.push(`Invalid ${key}: ${article.id}`);
  }
  if (ids.has(article.id)) errors.push(`Duplicate ID: ${article.id}`);
  ids.add(article.id);
  if (!categories.has(article.category)) errors.push(`Unknown category: ${article.id}`);
  if (!Array.isArray(article.content) || !article.content.length) errors.push(`Empty content: ${article.id}`);
  inspect(article);
}

const visited = new Set();
async function scan(file) {
  if (visited.has(file)) return;
  visited.add(file);
  const source = await readFile(file, 'utf8');
  if (file.endsWith('.js')) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.error || result.status !== 0) errors.push(`Invalid JavaScript: ${relative(root, file)} ${result.error?.message || result.stderr}`);
  }
  const refs = [...source.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^\s)'"<>]+)|(?:from\s*|import\s*)["'](\.[^"']+)["']/g)];
  for (const match of refs) {
    const ref = match[1] || match[2] || match[3];
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(ref) || ref.includes('${')) continue;
    const bare = ref.split(/[?#]/)[0];
    if (!bare) continue;
    const target = bare.startsWith('/') ? resolve(root, '.' + bare) : resolve(dirname(file), bare);
    const rel = relative(root, target);
    if (rel === '..' || rel.startsWith('..' + sep)) { errors.push(`Path outside dist: ${ref}`); continue; }
    try {
      await access(target);
      if (/\.(?:js|css|html)$/.test(target)) await scan(target);
    } catch { errors.push(`Missing resource: ${ref} in ${relative(root, file)}`); }
  }
}

await scan(resolve(root, 'index.html'));
// Icons in templates are selected dynamically; verify every declared icon filename.
const components = await readFile(resolve(root, 'components.js'), 'utf8');
for (const match of components.matchAll(/["']([^"'/]+\.svg)["']/g)) localFiles.add('icons/' + match[1]);
for (const ref of localFiles) {
  const target = resolve(root, '.' + (ref.startsWith('/') ? ref : '/' + ref).split(/[?#]/)[0]);
  if (relative(root, target).startsWith('..' + sep)) { errors.push(`Path outside dist: ${ref}`); continue; }
  try { await access(target); } catch { errors.push(`Missing local asset: ${ref}`); }
}

if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`PASS: ${articles.length} articles, ${ids.size} unique IDs, ${localFiles.size} local assets; module graph and static references valid. Remote authenticated media and visual behavior require browser QA.`);
