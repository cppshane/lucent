import { Capacitor } from '@capacitor/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, concat, map, of, reduce } from 'rxjs';
import { environment } from '../environments/environment';
import { pickRadioUrlPayload, toGlobeRadioPoint, type GlobeRadioPoint } from './radio.models';

/** Descriptive client id for Radio Browser (they request a speaking User-Agent). */
export const RADIO_BROWSER_USER_AGENT = 'LucentEarth/1.0';

/** Maximum number of stations per Radio Browser search page. */
export const RADIO_BROWSER_MAX_STATIONS_PER_REQUEST = 1000;

export function isSecureStream(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

@Injectable({ providedIn: 'root' })
export class RadioBrowserService {
  private readonly http = inject(HttpClient);
  private readonly secureOnly = Capacitor.isNativePlatform();

  private headers(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'User-Agent': RADIO_BROWSER_USER_AGENT,
    });
  }

  private searchBodyForPage(limit: number, offset: number) {
    return {
      has_geo_info: true,
      hidebroken: true,
      limit,
      offset,
      order: 'votes',
      reverse: true,
    };
  }

  private mapSearchPayload(payload: unknown): GlobeRadioPoint[] {
    if (!Array.isArray(payload)) return [];
    return payload
      .filter((r) => !this.secureOnly || isSecureStream(r?.url_resolved || r?.url))
      .map((r) => toGlobeRadioPoint(r))
      .filter((p): p is GlobeRadioPoint => p !== null);
  }

  /**
   * Geo-located stations (votes-desc). Calls Radio Browser directly from the browser
   * (dev: `proxy.conf.json` → de1). No LucentApi hop — target count is
   * `environment.radioStationSearchLimit`. The API returns at most
   * {@link RADIO_BROWSER_MAX_STATIONS_PER_REQUEST} per call; larger totals use sequential
   * pages with `limit` and `offset` in the JSON body.
   */
  searchStationsWithGeo(): Observable<GlobeRadioPoint[]> {
    const desired = Math.max(0, Math.floor(environment.radioStationSearchLimit));
    if (desired === 0) return of([]);

    const url = `${environment.radioBrowserBaseUrl}/json/stations/search`;
    const cap = RADIO_BROWSER_MAX_STATIONS_PER_REQUEST;
    const hdr = this.headers();

    const pageRequests: Observable<GlobeRadioPoint[]>[] = [];
    for (let skip = 0; skip < desired; skip += cap) {
      const pageLimit = Math.min(cap, desired - skip);
      const body = this.searchBodyForPage(pageLimit, skip);
      pageRequests.push(
        this.http.post<unknown>(url, body, { headers: hdr }).pipe(
          map((payload) => this.mapSearchPayload(payload)),
          catchError((err) => {
            console.error('Radio Browser search failed:', err);
            return of([] as GlobeRadioPoint[]);
          }),
        ),
      );
    }

    if (pageRequests.length === 1) {
      return pageRequests[0]!.pipe(map((list) => list.slice(0, desired)));
    }

    return concat(...pageRequests).pipe(
      reduce((acc, page) => {
        for (const p of page) {
          if (!acc.seen.has(p.stationuuid)) {
            acc.seen.add(p.stationuuid);
            acc.list.push(p);
          }
        }
        return acc;
      }, { list: [] as GlobeRadioPoint[], seen: new Set<string>() }),
      map(({ list }) => list.slice(0, desired)),
    );
  }

  /** Call when the user selects a station (popularity / click tracking). */
  notifyStationClick(stationuuid: string): Observable<string | null> {
    const url = `${environment.radioBrowserBaseUrl}/json/url/${encodeURIComponent(stationuuid)}`;
    return this.http.post<unknown>(url, {}, { headers: this.headers() }).pipe(
      map((body) => pickRadioUrlPayload(body)),
      map((url) => this.secureOnly && !isSecureStream(url) ? null : url),
      catchError((err) => {
        console.error('Radio Browser url notify failed:', err);
        return of(null);
      }),
    );
  }
}
