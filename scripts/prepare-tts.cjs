const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const artifacts = require('./tts-artifacts.json');

const root = path.resolve(__dirname, '..');
const moduleRoot = path.join(root, 'modules/teman-bicara-tts');
const assets = path.join(moduleRoot, 'android/src/main/assets/teman-bicara-tts');
const maven = path.join(moduleRoot, 'vendor/maven/com/temanbicara/vendor/sherpa-onnx/2.0.3');
const aar = path.join(maven, 'sherpa-onnx-2.0.3.aar');
const manifestPath = path.join(moduleRoot, 'vendor/prepared.json');
const licenses = fs.readdirSync(path.join(moduleRoot, 'licenses'));
const checksum = file => new Promise((resolve, reject) => {
  const hash = createHash('sha256');
  fs.createReadStream(file).on('error', reject).on('data', data => hash.update(data)).on('end', () => resolve(hash.digest('hex')));
});

async function check() {
  const prepared = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (prepared.model !== artifacts.model.sha256 || prepared.runtime !== artifacts.runtime.sha256) throw new Error('Outdated TTS artifacts.');
  if (await checksum(aar) !== artifacts.runtime.sha256) throw new Error('Runtime checksum mismatch.');
  for (const name of artifacts.model.files) {
    if (!prepared.files[name] || await checksum(path.join(assets, name)) !== prepared.files[name]) throw new Error(`Model checksum mismatch: ${name}`);
  }
  for (const name of licenses) {
    if (await checksum(path.join(assets, name)) !== await checksum(path.join(moduleRoot, 'licenses', name))) throw new Error(`License missing or outdated: ${name}`);
  }
}

async function download(artifact, file) {
  if (fs.existsSync(file) && await checksum(file) === artifact.sha256) return;
  console.log(`Downloading ${path.basename(file)} ...`);
  const response = await fetch(artifact.url, { signal: AbortSignal.timeout(10 * 60 * 1000) });
  if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
  const temporary = `${file}.partial`;
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(temporary));
  if (await checksum(temporary) !== artifact.sha256) throw new Error(`Download checksum mismatch: ${file}`);
  fs.renameSync(temporary, file);
}

async function main() {
  try { await check(); console.log('Bundled TTS runtime, model and licenses verified.'); return; }
  catch (error) {
    if (process.argv.includes('--check')) throw new Error(`Bundled TTS is not ready. Run npm run tts:prepare. ${error.message}`);
  }
  const cache = path.join(root, '.cache/tts');
  fs.mkdirSync(cache, { recursive: true });
  fs.mkdirSync(maven, { recursive: true });
  fs.mkdirSync(assets, { recursive: true });
  const archive = path.join(cache, 'supertonic-3-int8.tar.bz2');
  await download(artifacts.runtime, aar);
  await download(artifacts.model, archive);
  const members = artifacts.model.files.map(name => `${artifacts.model.directory}/${name}`);
  const extract = spawnSync('tar', ['-xjf', archive, '-C', cache, ...members], { encoding: 'utf8' });
  if (extract.error || extract.status !== 0) throw new Error(`tar with bzip2 support is required: ${extract.error?.message ?? extract.stderr}`);
  const files = {};
  for (const name of artifacts.model.files) {
    const from = path.join(cache, artifacts.model.directory, name);
    const to = path.join(assets, name);
    fs.copyFileSync(from, to);
    files[name] = await checksum(to);
  }
  for (const name of licenses) {
    fs.copyFileSync(path.join(moduleRoot, 'licenses', name), path.join(assets, name));
  }
  fs.writeFileSync(path.join(maven, 'sherpa-onnx-2.0.3.pom'), `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion><groupId>com.temanbicara.vendor</groupId><artifactId>sherpa-onnx</artifactId><version>2.0.3</version><packaging>aar</packaging></project>\n`);
  fs.writeFileSync(manifestPath, JSON.stringify({ runtime: artifacts.runtime.sha256, model: artifacts.model.sha256, files }, null, 2) + '\n');
  await check();
  console.log('Bundled TTS ready. These assets ship inside the Android build; the app does not download a voice.');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
