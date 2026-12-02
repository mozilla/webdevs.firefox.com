/**
 * Runs a VRT command inside the container.
 *
 * Every `pnpm vrt*` script goes through here, so the browsers and their
 * font stack are the image's rather than the host's. Running the underlying
 * scripts directly on a host works and is useful for debugging, but the
 * pixels will not match a baseline accepted from the container.
 *
 * The repository is bind-mounted rather than copied in, so an edit-run loop
 * does not rebuild the image. `node_modules` is mounted too: the image and
 * the host are the same platform here — Docker Desktop runs an arm64 Linux
 * VM on an Apple Silicon machine — but a native module built for macOS
 * would not load in the container, so the install is redone into a volume
 * that shadows the host's copy.
 *
 * That volume and the cache beside it are **named**, and the anonymous
 * volume they replaced was the run's largest fixed cost. Docker seeds an
 * anonymous volume from the image, and the image has nothing at a path
 * that only exists inside the bind mount, so it arrived empty every
 * `docker run` — every run reinstalled the whole tree from the registry,
 * and the pinned pnpm was downloaded again, before a single screenshot
 * was taken. Measured at 11.6s per run against 0.6s once the volumes
 * persist.
 *
 * `pnpm install --frozen-lockfile` still runs each time, so a persisted
 * volume cannot drift from the lockfile — it reconciles or it fails. If
 * one is ever wedged, `docker volume rm` it and the next run rebuilds it.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { argv, env, exit, stdout } from 'node:process';

import { repoRoot } from './config.ts';

const DOCKERFILE = 'tests/visual/Dockerfile';
const IMAGE_NAME = 'webdevs-firefox-vrt';

/**
 * Tagged with a hash of the Dockerfile, so editing it means a new image.
 *
 * A fixed tag was only built when missing, so bumping the Playwright base
 * image alongside `@playwright/test` kept running the old image — whose
 * browser builds the new client cannot find. The Dockerfile copies nothing
 * in, so it is the image's whole input and hashing it alone is enough.
 */
const IMAGE = `${IMAGE_NAME}:${createHash('sha256')
  .update(await readFile(path.join(repoRoot, DOCKERFILE)))
  .digest('hex')
  .slice(0, 12)}`;

/** Survives `docker run --rm`, so the install is paid once. */
const MODULES_VOLUME = 'webdevs-firefox-vrt-node-modules';
/** pnpm's store, and the pinned pnpm itself via the image's `PNPM_HOME`. */
const CACHE_VOLUME = 'webdevs-firefox-vrt-cache';
/** Inside {@link CACHE_VOLUME}, so a cold install has the tarballs. */
const STORE_DIRECTORY = '/root/.cache/pnpm-store';

const run = (
  command: string,
  arguments_: string[],
  /* `inherit` for the real work, so Docker's own progress is the run's
     progress. `ignore` for anything asked only for its exit code. */
  stdio: 'inherit' | 'ignore' = 'inherit',
): Promise<number> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, arguments_, {
      cwd: repoRoot,
      stdio,
      env,
    });
    child.on('error', reject);
    child.on('close', (code) => {
      resolve(code ?? 1);
    });
  });

/**
 * `run`, for the one binary everything here needs.
 *
 * `spawn` reports a missing executable as an `error` event, so without
 * this a machine with no Docker gets an unhandled ENOENT stack trace
 * naming `spawn docker` — which is the one fact it does explain, buried
 * under ten frames that explain nothing.
 */
const docker = async (
  arguments_: string[],
  stdio?: 'inherit' | 'ignore',
): Promise<number> => {
  try {
    return await run('docker', arguments_, stdio);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    stdout.write(
      '[vrt] docker is not on PATH — the suite only runs in the container\n',
    );
    return exit(1);
  }
};

/** Whether the image exists locally. Asked for the exit code alone — left
    on `inherit` it printed the image's whole JSON before every run, or the
    daemon's "No such image" before every build. */
const hasImage = async (): Promise<boolean> =>
  (await docker(['image', 'inspect', IMAGE], 'ignore')) === 0;

const command = argv.slice(2);

/**
 * Removes the images older Dockerfiles built. Each is a few gigabytes of
 * browsers, and nothing would otherwise collect them. Best effort: an
 * image a container still holds is left for next time.
 */
const removeStaleImages = async (): Promise<void> => {
  const listed = await new Promise<string>((resolve, reject) => {
    const child = spawn(
      'docker',
      ['image', 'ls', IMAGE_NAME, '--format', '{{.Repository}}:{{.Tag}}'],
      { stdio: ['ignore', 'pipe', 'ignore'] },
    );
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.on('error', reject);
    child.on('close', () => {
      resolve(output);
    });
  });
  const stale = listed
    .split('\n')
    .filter((image) => image !== '' && image !== IMAGE);
  if (stale.length > 0) await docker(['image', 'rm', ...stale], 'ignore');
};

if (!(await hasImage())) {
  stdout.write(`[vrt] building ${IMAGE} — the Dockerfile is new or changed\n`);
  const built = await docker([
    'build',
    '-f',
    DOCKERFILE,
    '-t',
    IMAGE,
    'tests/visual',
  ]);
  if (built !== 0) exit(built);
  await removeStaleImages();
}

/*
 * The install puts the Node pinned in `devEngines.runtime` at
 * `node_modules/.bin/node`, and `PATH` puts it ahead of the image's own,
 * which follows Playwright's choice of version rather than ours. Without
 * that, the command runs on the image's Node, and `npx` refuses to start
 * when the two differ: npm reads `devEngines` too, but treats
 * `onFail: 'download'` as a failure rather than fetching anything.
 */
const install = `pnpm install --frozen-lockfile --store-dir ${STORE_DIRECTORY} && export PATH="/work/node_modules/.bin:$PATH"`;

/*
 * `--ipc=host` because Chromium's default 64MB /dev/shm makes it crash on
 * large pages, which a `fullPage` capture of the prose specimen certainly
 * is. `--init` so a browser that outlives the run is reaped rather than
 * left as a zombie holding the container open.
 */
const code = await docker([
  'run',
  '--rm',
  '--init',
  '--ipc=host',
  '-v',
  `${repoRoot}:/work`,
  '-v',
  `${MODULES_VOLUME}:/work/node_modules`,
  '-v',
  `${CACHE_VOLUME}:/root/.cache`,
  '-w',
  '/work',
  ...(env['VRT_TIER'] === undefined
    ? []
    : ['-e', `VRT_TIER=${env['VRT_TIER']}`]),
  ...(command[0] === 'shell' ? ['-it'] : []),
  IMAGE,
  'bash',
  '-lc',
  command[0] === 'shell'
    ? `${install} && exec bash`
    : `${install} && ${command.join(' ')}`,
]);

exit(code);
