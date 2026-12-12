import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const pages = [
  'index.html', 'tracking.html', 'login.html', 'admin.html', 'health.html',
  'docs/api.html', 'docs/swagger/index.html',
];
const files = [
  '_headers', 'styles.css', 'storage/Beian.png', 'docs/openapi.yaml',
  'docs/swagger/swagger-initializer.js', 'docs/swagger/swagger-ui.css',
  'docs/swagger/swagger-ui-bundle.js', 'docs/swagger/swagger-ui-standalone-preset.js',
  'docs/swagger/favicon-16x16.png', 'docs/swagger/favicon-32x32.png',
];

// Only the generated browser bundles and explicitly public files belong on Pages.
for (const directory of ['assets', 'assets/chunks']) {
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.js')) files.push(`${directory}/${entry.name}`);
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(join(output, 'assets/chunks'), { recursive: true });
await mkdir(join(output, 'storage'));
await mkdir(join(output, 'docs/swagger'), { recursive: true });
const versions = new Map();
await Promise.all(files.map(async (file) => {
  const target = join(output, file);
  await copyFile(join(root, file), target);
  if (file.endsWith('.css') || file.endsWith('.js')) {
    versions.set(file, createHash('sha256').update(await readFile(target)).digest('hex').slice(0, 16));
  }
}));

const map = 'storage/campus-care-map.json';
await writeFile(join(output, map), JSON.stringify(JSON.parse(await readFile(join(root, map), 'utf8'))));

for (const page of pages) {
  const html = await readFile(join(root, page), 'utf8');
  const versioned = html.replace(/(src|href)="([^"]+\.(?:js|css))"/g, (_, attr, url) => {
    const file = new URL(url, `https://local.invalid/${page}`).pathname.slice(1);
    const version = versions.get(file);
    if (!version) throw new Error(`Missing browser asset in ${page}: ${url}`);
    return `${attr}="${url}?v=${version}"`;
  });
  await writeFile(join(output, page), versioned);
}

console.log(`Pages: ${pages.length} pages, ${files.length + 1} supporting files`);
