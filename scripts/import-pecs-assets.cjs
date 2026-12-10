const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/import-pecs-assets.cjs <source directory>');
const destination = path.join(root, 'assets/pecs');
const colors = ['#E0F2FE', '#FEF3C7', '#FCE7F3', '#DCFCE7', '#F3E8FF', '#D9D9D9'];
const legacyIds = {
  Kebutuhan: 'a0806ad0-8270-479b-8e17-59a1c94e8109',
  Kegiatan: 'a2292faf-d036-4133-aea8-25fa2044ae5b',
  Perasaan: '071dc232-3bff-47a6-a781-9759c987f6f4',
  Orang: '26d71db8-445f-4781-96a4-51436c1359f7',
  Benda: '84c467e7-4079-4172-9058-600b05afc818',
};

// A fixed namespace keeps builtin identities independent of account and import location.
function idFor(key) {
  const bytes = createHash('sha1').update('teman-bicara:pecs:v1:' + key.normalize('NFC')).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
const compare = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const folders = fs.readdirSync(source, { withFileTypes: true }).filter(entry => entry.isDirectory())
  .sort((a, b) => compare(a.name, b.name));
const dictionaries = [], assets = [], names = new Set();
for (const [index, folder] of folders.entries()) {
  const name = folder.name.replace(/^\d+[.\s_-]+/, '').trim();
  if (!name || names.has(name.toLowerCase())) throw new Error(`Invalid or repeated category: ${name}`);
  names.add(name.toLowerCase());
  const dictionaryId = legacyIds[name] ?? idFor('category/' + name);
  const files = fs.readdirSync(path.join(source, folder.name), { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name)).sort((a, b) => compare(a.name, b.name));
  if (!files.length) throw new Error(`Empty category: ${folder.name}`);
  for (const file of files) {
    const relative = `${name}/${file.name}`;
    const label = path.parse(file.name).name.trim();
    if (!label || assets.some(asset => asset.name.toLowerCase() === label.toLowerCase()))
      throw new Error(`Repeated or empty builtin word: ${label}`);
    const bytes = fs.readFileSync(path.join(source, folder.name, file.name));
    fs.mkdirSync(path.join(destination, name), { recursive: true });
    fs.writeFileSync(path.join(destination, relative), bytes);
    assets.push({ id: idFor('asset/' + relative), name: label, path: relative, dictionaryId,
      sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  dictionaries.push({ id: dictionaryId, name, color: colors[index % colors.length],
    imagePath: assets.find(asset => asset.dictionaryId === dictionaryId).path,
    ...(name === 'Kegiatan' ? { legacyName: 'Aktivitas' } : {}) });
}
if (!assets.length) throw new Error('No PECS images found.');
const defaultDictionaryId = idFor('dictionary/asset default');
dictionaries.push({ id: defaultDictionaryId, name: 'asset default', color: '#D9D9D9', imagePath: assets[0].path,
  protected: true });
const version = createHash('sha256').update(JSON.stringify({ dictionaries, assets })).digest('hex').slice(0, 16);
const manifest = { version, defaultDictionaryId, dictionaries, assets };
fs.writeFileSync(path.join(destination, 'catalog.json'), JSON.stringify(manifest, null, 2) + '\n');
const registry = [
  "import type { ImageSourcePropType } from 'react-native';", '',
  '// Generated from assets/pecs/catalog.json by scripts/import-pecs-assets.cjs.',
  'export const BUILTIN_IMAGES: Record<string, ImageSourcePropType> = {',
  ...assets.map(asset => `  ${JSON.stringify(asset.path)}: require(${JSON.stringify('../../assets/pecs/' + asset.path)}),`),
  '};', '',
];
fs.writeFileSync(path.join(root, 'src/catalog/builtinImages.ts'), registry.join('\n'));
const sqlString = value => "'" + value.replace(/'/g, "''") + "'";
const ids = assets.map(asset => `${sqlString(asset.id)}::uuid`).join(',\n    ');
const rows = assets.map(asset => `  (${sqlString(asset.id)}::uuid, ${sqlString(asset.name)}, ${sqlString(asset.name)}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL, 'builtin')`);
const sql = `-- Generated builtin metadata. Run manually against the intended Cold DB; no image bytes or dictionaries are stored here.
BEGIN;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM assets WHERE id IN (
    ${ids}
  ) AND (usersid IS NOT NULL OR source_type IS DISTINCT FROM 'builtin')) THEN
    RAISE EXCEPTION 'A builtin UUID is already owned by another asset; no records were seeded.';
  END IF;
END $$;
INSERT INTO assets (id, asset_name, default_name, created_at, updated_at, usersid, source_type)
VALUES
${rows.join(',\n')}
ON CONFLICT (id) DO NOTHING;
COMMIT;
`;
fs.writeFileSync(path.join(root, 'scripts/cold-db-builtin-assets.sql'), sql);
console.log(`Imported ${assets.length} images, ${dictionaries.length - 1} categories and asset default (version ${version}).`);
