export const environment = {
  production: true,
  /**
   * GA4 web stream: Lucent — https://lucent.earth (Stream ID 14352370694).
   */
  googleAnalyticsMeasurementId: 'G-CJJXL1TLPM',
  /**
   * Absolute, because the Capacitor shell is not served from lucent.earth.
   * Native HTTP (see `nativeHttpInterceptor`) sends this so the WebView origin
   * does not have to be on the API CORS allow-list.
   */
  streamsUrl: 'https://lucent.earth/api/streams',
  radioBrowserBaseUrl: 'https://de1.api.radio-browser.info',
  /** Target station count for the globe; >1000 uses paged Radio Browser requests. */
  radioStationSearchLimit: 5000,
  radioPlaybackMaxSeekBackSeconds: 60,
};
