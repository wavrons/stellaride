import { execSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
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

function runVercelPreviewDeploy() {
  const result = spawnSync('npx', ['vercel', '--scope', VERCEL_SCOPE], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function writeSuccessMarker(commitSha) {
  mkdirSync(dirname(MARKER_PATH), { recursive: true });
  writeFileSync(
    MARKER_PATH,
    `${JSON.stringify(
      {
        commitSha,
        devDeploySucceededAt: new Date().toISOString(),
        consumedByProd: false,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
}

ensureCleanGitTree();
const commitSha = getCurrentCommitSha();
runVercelPreviewDeploy();
writeSuccessMarker(commitSha);
console.log(`Dev deploy success recorded for commit ${commitSha}.`);
