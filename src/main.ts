import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { initGoogleAnalytics } from './google-analytics';

initGoogleAnalytics();
void initNativeShell();

/** Light status-bar icons on the black globe. No-op in a normal browser. */
async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#000000' });
  } catch (err) {
    console.error('Status bar setup failed:', err);
  }
}

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
