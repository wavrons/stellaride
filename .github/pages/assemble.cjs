const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');

const excludedNames = new Set([
  '.git', '.github', '.gitignore', '.gitattributes', '.gitmodules', '.gitkeep',
  '.DS_Store', 'node_modules'
]);

function validateEntry(file) {
  const html = fs.readFileSync(file, 'utf8');
  assert(html.includes('<title>Stellaride</title>'), `Unexpected page: ${file}`);
  for (const id of ['route-heading', 'route-home', 'nextTime', 'countdownValue', 'upcomingList']) {
    assert(html.includes(`id="${id}"`), `${file} is missing #${id}`);
  }
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert(scripts.length > 0, `Missing shuttle script: ${file}`);
  for (const [, code] of scripts) new Script(code, { filename: file });
}

function assemble(source, output) {
  // Inspect the entire public tree before copying. Never follow a link, even at the root.
  assert(fs.lstatSync(source).isDirectory(), 'Expected a real site directory');
  const files = [];
  function visit(dir) {
    for (const name of fs.readdirSync(path.join(source, dir))) {
      const file = path.join(dir, name);
      const stat = fs.lstatSync(path.join(source, file));
      if (!stat.isDirectory() && !(stat.isFile() && stat.nlink === 1)) {
        throw new Error(`Refusing link or special file: ${file}`);
      }
      if (excludedNames.has(name)) continue;
      if (name.startsWith('.')) {
        const publicEntry = (name === '.well-known' && stat.isDirectory()) ||
          (name === '.nojekyll' && stat.isFile());
        if (!publicEntry) {
          throw new Error(`Unexpected hidden entry: ${JSON.stringify(file)}. Review it before publishing.`);
        }
      }
      if (stat.isDirectory()) visit(file);
      else files.push(file);
    }
  }
  visit('');

  // Always use a new directory outside the checkout, with no enclosing stellaride/ prefix.
  fs.mkdirSync(output);
  for (const file of files.sort()) {
    const target = path.join(output, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(source, file), target, fs.constants.COPYFILE_EXCL);
  }

  for (const file of ['index.html', 'site/index.html']) validateEntry(path.join(output, file));
  assert(fs.statSync(path.join(output, 'LICENSE')).size > 0, 'Empty LICENSE');
  return files;
}

if (require.main === module) {
  const output = path.join(process.env.RUNNER_TEMP, 'stellaride-pages');
  const files = assemble('stellaride', output);
  console.log(`Pages artifact (${files.length} files)`);
  for (const file of files) {
    console.log(JSON.stringify({ path: file, bytes: fs.statSync(path.join(output, file)).size }));
  }
}

module.exports = { assemble };
