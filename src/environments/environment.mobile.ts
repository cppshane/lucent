export const environment = {
  production: true,
  googleAnalyticsMeasurementId: '',
  /**
   * Absolute, because the Capacitor shell is not served from lucent.earth.
   * Native HTTP (see `nativeHttpInterceptor`) sends this so the WebView origin
   * does not have to be on the API CORS allow-list.
   */
  streamsUrl: 'https://lucent.earth/api/streams',
  radioBrowserBaseUrl: 'https://de1.api.radio-browser.info',
  /** Target station count for the globe; >1000 uses paged Radio Browser requests. */
  radioStationSearchLimit: 1000,
  radioPlaybackMaxSeekBackSeconds: 60,
};
