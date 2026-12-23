// Keeps Android cloud builds inside the free build machine's memory (16 Dec 2026: the Gradle daemon was killed
// once Reanimated and Skia were added). Caps the Java heap and the number of parallel compile workers.
// 23 Dec 2026: killed again in the Google Play build, with code shrinking (R8) and Skia's compile running at the same
// moment. So: one heavy step at a time, and a small ceiling for Kotlin's own helper (it otherwise takes the same 4 GB).
// eslint-disable-next-line @typescript-eslint/no-require-imports -- config plugins are plain CommonJS, run by Expo at build time
const { withGradleProperties } = require('expo/config-plugins');

const SETTINGS = {
  'org.gradle.jvmargs': '-Xmx4g -XX:MaxMetaspaceSize=1g -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8',
  'org.gradle.workers.max': '1',
  'org.gradle.parallel': 'false',
  'kotlin.daemon.jvmargs': '-Xmx1536m',
};

module.exports = function withLeanGradle(config) {
  return withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(SETTINGS)) {
      cfg.modResults = cfg.modResults.filter((item) => !(item.type === 'property' && item.key === key));
      cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
};
