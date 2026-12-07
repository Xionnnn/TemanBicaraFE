const fs = require('node:fs');
const path = require('node:path');

const source = path.join(__dirname, '../assets/branding/teman-bicara-logo.svg');
const target = path.join(__dirname, '../src/components/TemanBicaraLogo.tsx');
const svg = fs.readFileSync(source, 'utf8');
const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1];
const shape = svg.match(/<path\s+fill="([^"]+)"\s+fill-rule="evenodd"\s+d="([^"]+)"\s*\/>/);
if (!viewBox || !shape || svg.includes('<image') || (svg.match(/<path\b/g) || []).length !== 1)
  throw new Error('Expected the single-path vector logo with an evenodd fill.');

fs.writeFileSync(target, `// Generated from assets/branding/teman-bicara-logo.svg by scripts/generate-logo.cjs.
import Svg, { Path } from 'react-native-svg';

export function TemanBicaraLogo({ size = 80, decorative = false }: { size?: number; decorative?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox=${JSON.stringify(viewBox)} preserveAspectRatio="xMidYMid meet"
      accessible={!decorative} accessibilityRole="image"
      accessibilityLabel={decorative ? undefined : 'Logo Teman Bicara'}
      accessibilityElementsHidden={decorative} importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}>
      <Path fill=${JSON.stringify(shape[1])} fillRule="evenodd" d=${JSON.stringify(shape[2])} />
    </Svg>
  );
}
`);
