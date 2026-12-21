const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { assemble } = require('./assemble.cjs');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stellaride-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = path.join(root, 'stellaride');
  const output = path.join(root, 'output');
  fs.mkdirSync(path.join(source, 'site'), { recursive: true });
  for (const file of ['index.html', 'site/index.html', 'LICENSE']) {
    fs.copyFileSync(path.join('stellaride', file), path.join(source, file));
  }
  return { root, source, output };
}

test('preserves nested assets and pages without publishing metadata or sibling projects', t => {
  const { root, source, output } = fixture(t);
  const assets = {
    '.nojekyll': '',
    '.well-known/security.txt': 'Contact: mailto:example@example.invalid',
    '.well-known/verification/token.txt': 'fixture-token',
    'guides/night/index.html': '<link rel="stylesheet" href="../../assets/css/night.css">',
    'assets/css/night.css': 'body { background-image: url("../images/night sky.svg"); }',
    'assets/images/night sky.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
    'site/data/v1/times.bin': Buffer.from([0, 255, 128, 1])
  };
  for (const [name, contents] of Object.entries(assets)) {
    const file = path.join(source, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  }
  for (const name of ['.git/config', '.github/workflows/private.yml', 'site/.gitignore',
    '.gitattributes', '.gitmodules', 'assets/.gitkeep', '.well-known/.git/config',
    'assets/.DS_Store', 'site/node_modules/pkg/index.js']) {
    const file = path.join(source, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'excluded');
  }
  fs.mkdirSync(path.join(root, 'Way'));
  fs.writeFileSync(path.join(root, 'Way/index.html'), 'excluded');
  const expected = ['index.html', 'site/index.html', 'LICENSE', ...Object.keys(assets)].sort();
  assert.deepEqual(assemble(source, output), expected);
  for (const file of expected) {
    assert.deepEqual(fs.readFileSync(path.join(output, file)), fs.readFileSync(path.join(source, file)));
  }
});

test('rejects unknown hidden names and invalid public entry types before copying', t => {
  for (const [name, directory] of [
    ['.env', false], ['site/.private', true], ['.well-known/.secret', false],
    ['.well-known', false], ['.nojekyll', true], ['assets/.nojekyll.bak', false]
  ]) {
    const { source, output } = fixture(t);
    const file = path.join(source, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (directory) fs.mkdirSync(file);
    else fs.writeFileSync(file, 'must not be published');
    assert.throws(() => assemble(source, output), {
      message: `Unexpected hidden entry: ${JSON.stringify(name)}. Review it before publishing.`
    });
    assert.equal(fs.existsSync(output), false);
  }
});

test('rejects links and special files before creating output', t => {
  const { root, source, output } = fixture(t);
  const alias = path.join(root, 'alias');
  fs.symlinkSync(source, alias);
  assert.throws(() => assemble(alias, output), /real site directory/);
  const unsafe = path.join(source, 'site', 'unsafe');
  for (const create of [
    () => fs.symlinkSync(root, unsafe),
    () => fs.symlinkSync(path.join(source, 'LICENSE'), unsafe),
    () => fs.linkSync(path.join(source, 'LICENSE'), unsafe),
    () => execFileSync('mkfifo', [unsafe])
  ]) {
    create();
    assert.throws(() => assemble(source, output), /Refusing link or special file/);
    assert.equal(fs.existsSync(output), false);
    fs.unlinkSync(unsafe);
  }
});
