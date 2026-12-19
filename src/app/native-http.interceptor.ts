import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { from, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

/**
 * On Android and iOS, send absolute HTTP calls through Capacitor's native client.
 * The WebView origin (`https://localhost` / `capacitor://localhost`) is not allowed
 * by LucentApi CORS, and `XMLHttpRequest` cannot set the User-Agent Radio Browser wants.
 * Relative URLs (bundled globe textures) stay on the WebView.
 */
export const nativeHttpInterceptor: HttpInterceptorFn = (req, next) => {
  if (!Capacitor.isNativePlatform() || !/^https?:\/\//i.test(req.url)) {
    return next(req);
  }

  const headers: Record<string, string> = {};
  for (const key of req.headers.keys()) {
    const value = req.headers.get(key);
    if (value != null) headers[key] = value;
  }

  return from(
    CapacitorHttp.request({
      url: req.urlWithParams,
      method: req.method,
      headers,
      data: req.body ?? undefined,
      responseType: 'json',
    }),
  ).pipe(
    switchMap((res) => {
      if (res.status >= 400) {
        return throwError(
          () =>
            new HttpErrorResponse({
              error: res.data,
              status: res.status,
              statusText: '',
              url: res.url,
            }),
        );
      }
      return from([
        new HttpResponse({
          body: res.data,
          status: res.status,
          url: res.url,
        }),
      ]);
    }),
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) return throwError(() => err);
      return throwError(
        () =>
          new HttpErrorResponse({
            error: err,
            status: 0,
            statusText: '',
            url: req.urlWithParams,
          }),
      );
    }),
  );
};
