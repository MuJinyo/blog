import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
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
  const dependencies = join(original, 'web', 'node_modules');
  await symlink(dependencies, join(web, 'node_modules'), 'dir');
  execFileSync(
    join(dependencies, '.bin', 'vite'),
    ['build', '--base=/rimi/', '--outDir', bundle],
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
    filter: (path) => basename(path) !== 'welcome-design-reference.png',
  });
} finally {
  await rm(scratch, { recursive: true, force: true });
}
