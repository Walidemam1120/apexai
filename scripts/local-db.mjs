#!/usr/bin/env node
/**
 * Optional convenience: boots a real PostgreSQL server bundled as npm binaries
 * (package: embedded-postgres) so the app runs with zero system setup.
 * Data lives in .localdb/ inside the project. Stop it with: npm run db:local:stop
 *
 * If you already have PostgreSQL installed, skip this script entirely and point
 * DATABASE_URL at your own server.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const nativeDir = path.join(root, 'node_modules/@embedded-postgres/linux-x64/native');
const bin = path.join(nativeDir, 'bin');
const dataDir = path.join(root, '.localdb/data');
const sockDir = path.join(root, '.localdb/sock');
const logFile = path.join(root, '.localdb/postgres.log');
const port = process.env.LOCAL_DB_PORT || '55432';

if (!existsSync(path.join(bin, 'initdb'))) {
  console.error('embedded-postgres binaries not found. Run npm install first, or use your own PostgreSQL.');
  process.exit(1);
}

const env = { ...process.env, LD_LIBRARY_PATH: path.join(nativeDir, 'lib') };
const action = process.argv[2] || 'start';

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { env, encoding: 'utf8', ...opts });
  if (res.status !== 0) {
    console.error(res.stdout || '', res.stderr || '');
    process.exit(res.status || 1);
  }
  return res.stdout || '';
}

if (action === 'stop') {
  run(path.join(bin, 'pg_ctl'), ['-D', dataDir, 'stop', '-m', 'fast']);
  console.log('local postgres stopped');
  process.exit(0);
}

mkdirSync(sockDir, { recursive: true });

if (!existsSync(path.join(dataDir, 'PG_VERSION'))) {
  mkdirSync(dataDir, { recursive: true });
  run(path.join(bin, 'initdb'), ['-D', dataDir, '-U', 'apexai', '--auth=trust', '-E', 'UTF8']);
}

const started = spawnSync(path.join(bin, 'pg_ctl'), [
  '-D', dataDir, '-l', logFile, '-o', `-p ${port} -k ${sockDir} -c listen_addresses=127.0.0.1`, 'start',
], { env, encoding: 'utf8' });

if (started.status !== 0 && !(started.stdout + started.stderr).includes('already running')) {
  console.error(started.stdout || '', started.stderr || '');
  process.exit(1);
}

// Create the app database if it does not exist yet.
const exists = spawnSync(path.join(bin, 'postgres'), ['--version']);
void exists;
const check = spawnSync('psql', [
  '-h', '127.0.0.1', '-p', port, '-U', 'apexai', '-d', 'postgres', '-tAc',
  "SELECT 1 FROM pg_database WHERE datname='apexai'",
], { env, encoding: 'utf8' });
if ((check.stdout || '').trim() !== '1') {
  const created = spawnSync('psql', ['-h', '127.0.0.1', '-p', port, '-U', 'apexai', '-d', 'postgres', '-c', 'CREATE DATABASE apexai'], { env, encoding: 'utf8' });
  if (created.status !== 0) { console.error(created.stderr); process.exit(1); }
}
writeFileSync(path.join(root, '.localdb/README.txt'), `Local Postgres on port ${port}, data in .localdb/data\n`);
console.log(`local postgres ready on 127.0.0.1:${port} (db: apexai, user: apexai)`);
