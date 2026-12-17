/**
 * The image cannot build without `patches/`, and no test could see it: Docker is
 * not required to check the one thing that broke — `package.json` declares
 * `patchedDependencies`, `bun install --frozen-lockfile` fails when the named
 * patch file is absent, and stage 1 copied only `package.json` and `bun.lock`.
 *
 * This reads the Dockerfile the way the builder does: everything `COPY`ed before
 * the first `bun install` is what that install can see. If a patch is added to
 * `package.json` later, this fails instead of the image.
 */
import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import pkg from '../package.json';

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function copiesBeforeInstall(dockerfile: string): string[] {
  // Continuation lines are joined first: the `bun install` command is split over
  // two physical lines (`RUN --mount=… \` + `    bun install …`), so searching the
  // raw lines for `RUN` finds nothing and the check goes vacuous again.
  const logical = dockerfile.replace(/\\\r?\n/g, ' ').split(/\r?\n/);
  const installAt = logical.findIndex((line) => /^\s*RUN\b.*bun install/.test(line));
  const head = installAt === -1 ? [] : logical.slice(0, installAt);
  return head.filter((line) => line.trim().toUpperCase().startsWith('COPY')).map((l) => l.trim());
}

describe('Docker install stage', () => {
  const patched = Object.values(
    (pkg as { patchedDependencies?: Record<string, string> }).patchedDependencies ?? {}
  );

  it('declares at least one patch, or this check is vacuous', () => {
    expect(patched.length).toBeGreaterThan(0);
  });

  for (const dockerfile of ['Dockerfile', 'Dockerfile.bun']) {
    it(`${dockerfile} copies every patched file's directory before bun install`, () => {
      const copies = copiesBeforeInstall(readFileSync(resolve(APP_DIR, dockerfile), 'utf8'));
      for (const patchPath of patched) {
        // The patch must exist in the repo, and its directory must be in the
        // build context at install time.
        const exists = existsSync(resolve(APP_DIR, patchPath));
        expect({ patchPath, exists }).toEqual({ patchPath, exists: true });

        const dir = dirname(patchPath);
        const copied = copies.some((line) => line.includes(dir));
        expect({ dockerfile, dir, copied }).toEqual({ dockerfile, dir, copied: true });
      }
    });
  }
});
