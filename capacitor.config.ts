import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'earth.lucent.app',
  appName: 'Lucent',
  webDir: 'dist/lucent-angular/browser',
  backgroundColor: '#000000',
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
