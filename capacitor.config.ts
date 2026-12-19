import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.egeza.app',
  appName: 'Egeza',
  webDir: 'dist-native',
  android: { backgroundColor: '#FAF9F6' },
  plugins: {
    SplashScreen: { launchShowDuration: 1200, backgroundColor: '#00BCD4', showSpinner: false },
    StatusBar: { style: 'LIGHT', backgroundColor: '#FAF9F6', overlaysWebView: false },
  },
};
export default config;
