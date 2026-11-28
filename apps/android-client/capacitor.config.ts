import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bsolutionrd.nora',
  appName: 'Nora',
  webDir: 'www',
  server: {
    cleartext: true,
  },
  android: {
    backgroundColor: '#0C0C0C',
  },
};

export default config;
