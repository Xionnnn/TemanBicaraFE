const { withProjectBuildGradle } = require('expo/config-plugins');

const marker = '// TemanBicara bundled TTS repository';

module.exports = function withBundledTts(config) {
  return withProjectBuildGradle(config, mod => {
    if (mod.modResults.language !== 'groovy') throw new Error('Bundled TTS requires the Expo Groovy Android template.');
    if (!mod.modResults.contents.includes(marker)) {
      mod.modResults.contents += `
${marker}
allprojects {
  repositories {
    maven { url new File(rootDir, '../modules/teman-bicara-tts/vendor/maven') }
  }
}
`;
    }
    return mod;
  });
};
