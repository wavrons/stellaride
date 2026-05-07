import { execSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';

const VERCEL_SCOPE = 'alninos-projects';
const MARKER_PATH = resolve(process.cwd(), '.vercel/dev-deploy-success.json');

function ensureCleanGitTree() {
  try {
    execSync('git rev-parse --is-inside-work-tree', { stdio: 'ignore' });
  } catch {
    console.error('Git repository not detected. Deploy gating requires git metadata.');
    process.exit(1);
  }

  const status = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' });
  if (status.status !== 0) {
    console.error('Unable to inspect git status.');
    process.exit(status.status ?? 1);
  }

  if (status.stdout.trim()) {
    console.error('Working tree is not clean. Commit or stash changes before deploy.');
    process.exit(1);
  }
}

function getCurrentCommitSha() {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    console.error('Unable to read current commit SHA.');
    process.exit(1);
  }
}

function readMarker() {
  if (!existsSync(MARKER_PATH)) {
    console.error('No successful dev deploy marker found for this build. Run `npm run deploy:dev` first.');
    process.exit(1);
  }

  try {
    return JSON.parse(readFileSync(MARKER_PATH, 'utf8'));
  } catch {
    console.error('Dev deploy marker is invalid. Re-run `npm run deploy:dev`.');
    process.exit(1);
  }
}

function assertMarkerMatchesCommit(marker, commitSha) {
  if (!marker || marker.consumedByProd) {
    console.error('Dev deploy marker is already consumed. Re-run `npm run deploy:dev` before prod deploy.');
    process.exit(1);
  }

  if (marker.commitSha !== commitSha) {
    console.error(
      [
        'Dev deploy marker commit does not match current commit.',
        `Marker: ${marker.commitSha ?? 'unknown'}`,
        `Current: ${commitSha}`,
        'Run `npm run deploy:dev` for this exact build before prod.',
      ].join('\n'),
    );
    process.exit(1);
  }
}

function runVercelProdDeploy() {
  const result = spawnSync('npx', ['vercel', '--prod', '--scope', VERCEL_SCOPE], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function markConsumed(marker) {
  mkdirSync(dirname(MARKER_PATH), { recursive: true });
  const payload = {
    ...marker,
    consumedByProd: true,
    prodDeploySucceededAt: new Date().toISOString(),
  };
  writeFileSync(MARKER_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

ensureCleanGitTree();
const commitSha = getCurrentCommitSha();
const marker = readMarker();
assertMarkerMatchesCommit(marker, commitSha);
runVercelProdDeploy();
markConsumed(marker);
console.log(`Prod deploy completed for commit ${commitSha}. Dev marker consumed.`);
