import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'earth.lucent.app',
  appName: 'lucent',
  webDir: 'dist/lucent-angular/browser',
  backgroundColor: '#000000',
  android: {
    // Many radio stations publish HTTP streams. The shell is served as https://localhost.
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
