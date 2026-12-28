// Every file the app uses has to be on the offline list, and everything on the list has to exist.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const root = new URL('..', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8'), walk = d => fs.readdirSync(new URL(d + '/', root), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const src = read('sw.js'), lists = new Function(src.slice(src.indexOf('const APP'), src.indexOf('const fresh')) + ';return APP.concat(PICTURES)')();
test('the offline list matches the files', () => {
  for (const f of lists) assert.ok(f === './' || fs.existsSync(new URL(f, root)), f + ' is listed but missing');
  for (const f of ['css', 'js', 'fonts', 'data', 'img'].flatMap(walk)) assert.ok(lists.includes(f), f + ' would not work offline');
});
test('the page only loads files that exist', () => { for (const [, f] of read('index.html').matchAll(/(?:src|href)="(?!https?:|#|data:|mailto:)([^"]+)"/g)) assert.ok(fs.existsSync(new URL(f.split('#')[0], root)), f); });
