import {cp, readFile, rm, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';

let revision = process.env.GITHUB_SHA;
if (!revision) {
  try {
    revision = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch {
    revision = 'local';
  }
}
await rm('dist', {recursive: true, force: true});
await cp('public', 'dist', {recursive: true});
await build({
  entryPoints: ['src/main.jsx'], bundle: true, minify: true, target: ['es2022'],
  define: {__BLINK_REVISION__: JSON.stringify(revision)},
  loader: {'.png': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl'}, outfile: 'dist/app.js',
});
for (const entry of ['index.html', 'scenario-overview/index.html']) {
  const index = await readFile(`public/${entry}`, 'utf8');
  const versionedIndex = index.replace(
    /((?:href|src)="\.\/[^"?]+\.(?:css|js))(?:\?[^"]*)?"/g,
    `$1?v=${encodeURIComponent(revision)}"`,
  );
  await writeFile(`dist/${entry}`, versionedIndex);
}
await writeFile('dist/version.json', JSON.stringify({commit: revision}, null, 2) + '\n');
