import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');
const scripts = ['deploy/build.sh', 'deploy/run.sh'];

test('déploiement : version Node épinglée en LF et compatible avec engines.node', () => {
  const versionFile = read('.node-version');
  assert.match(versionFile, /^[0-9]+\.[0-9]+\.[0-9]+\n$/);
  const version = versionFile.trim().split('.').map(Number);
  const { engines } = JSON.parse(read('package.json'));
  const minimum = /^>=(\d+)$/.exec(engines.node);
  assert.ok(minimum, 'Update the constraint check if engines.node gains a more complex range');
  assert.ok(Number(minimum[1]) >= 24);
  assert.ok(version[0]! >= Number(minimum[1]), `${versionFile.trim()} must satisfy ${engines.node}`);
});

test('déploiement : scripts de rak présents et sans CR', () => {
  const manifest = read('rak.toml');
  for (const script of scripts) {
    assert.ok(manifest.includes(`./${script}`), `${script} is not used by rak.toml`);
    assert.ok(read(script).startsWith('#!/bin/sh\n'));
    assert.ok(!read(script).includes('\r'));
  }
});

test('déploiement : syntaxe des scripts valide quand Bash est disponible', t => {
  const available = spawnSync('bash', ['--version'], { encoding: 'utf8', cwd: root });
  const code = (available.error as NodeJS.ErrnoException | undefined)?.code;
  if (code === 'ENOENT' || code === 'EACCES' || code === 'EPERM') {
    t.skip(`bash is unavailable in this environment (${code})`);
    return;
  }
  assert.ifError(available.error);
  assert.equal(available.status, 0, available.stderr);
  for (const script of scripts) {
    const result = spawnSync('bash', ['-n', script], { encoding: 'utf8', cwd: root });
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${script}: ${result.stderr}`);
  }
});
