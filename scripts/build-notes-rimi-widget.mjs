import { execFileSync } from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [source, destination] = process.argv.slice(2);
if (!source || !destination) {
  throw new Error(
    'Usage: pnpm build:rimi-widget <assistant-checkout> <new-output>',
  );
}

const original = resolve(source);
const output = resolve(destination);
const revision = '3c31bacb6288902842357d1e178b313f88d2f498';
const patch = fileURLToPath(
  new URL('./notes-rimi/widget.patch', import.meta.url),
);
const scratch = await mkdtemp(join(tmpdir(), 'notes-rimi-build.'));
const bundle = join(scratch, 'bundle');

try {
  // Export the pinned frontend, leaving the standalone Rimi checkout untouched.
  const archive = execFileSync(
    'git',
    ['-C', original, 'archive', revision, 'web', 'tsconfig.json'],
    {
      maxBuffer: 16 * 1024 * 1024,
    },
  );
  execFileSync('tar', ['-xf', '-', '-C', scratch], { input: archive });
  execFileSync('git', ['apply', patch], { cwd: scratch, stdio: 'inherit' });

  const web = join(scratch, 'web');
  await cp(
    fileURLToPath(new URL('./notes-rimi/NotesLauncher.tsx', import.meta.url)),
    join(web, 'src', 'NotesLauncher.tsx'),
  );
  const dependencies = join(original, 'web', 'node_modules');
  await symlink(dependencies, join(web, 'node_modules'), 'dir');
  execFileSync(
    join(dependencies, '.bin', 'vite'),
    ['build', '--base=/rimi/', '--outDir', bundle, '--manifest'],
    {
      cwd: web,
      env: {
        ...process.env,
        VITE_RIMI_NOTES_EMBED: '1',
        VITE_RIMI_SPEECH_ORIGIN: 'https://101.42.7.217',
      },
      stdio: 'inherit',
    },
  );

  await mkdir(output);
  await cp(bundle, output, {
    recursive: true,
    filter: (path) =>
      !['.vite', 'welcome-design-reference.png'].includes(basename(path)),
  });
  const manifest = JSON.parse(
    await readFile(join(bundle, '.vite', 'manifest.json'), 'utf8'),
  );
  await writeFile(
    join(output, 'launcher-entry.json'),
    `${JSON.stringify({ script: `/rimi/${manifest['index.html'].file}` }, null, 2)}\n`,
  );
} finally {
  await rm(scratch, { recursive: true, force: true });
}
