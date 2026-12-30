import { access, cp, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const buildDirectory = join(projectRoot, 'dist');

// Only replace generated website files after a successful Vite build.
await access(join(buildDirectory, 'index.html'));
await cp(join(projectRoot, 'CNAME'), join(buildDirectory, 'CNAME'));
await writeFile(join(buildDirectory, '.nojekyll'), '');

for (const directory of ['assets', 'sponsors', 'licenses']) {
  await rm(join(projectRoot, directory), { recursive: true, force: true });
}

for (const entry of await readdir(buildDirectory)) {
  await cp(join(buildDirectory, entry), join(projectRoot, entry), { recursive: true });
}

console.log('Static website ready in the repository root.');
