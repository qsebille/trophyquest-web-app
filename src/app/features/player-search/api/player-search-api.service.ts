import {inject, Service} from '@angular/core';
import {environment} from '@environment';
import {HttpClient, HttpParams, httpResource} from '@angular/common/http';
import {PlayerImportResponse} from './dto/player-import-response';
import {PlayerSearchItem} from './dto/player-search-item';
import {Pagination} from '@core/models/pagination';
import {BackgroundImageResponse} from '@core/background/models/background-image-response.model';

@Service()
export class PlayerSearchApiService {
  private readonly http = inject(HttpClient);
  private readonly importUrl = `${environment.apiUrl}/player/imports`;
  private readonly apiUrl = `${environment.apiUrl}/player/search`;

  players(query: () => string,
          page: () => number,
          size: () => number,
          refreshVersion: () => number) {
    return httpResource<Pagination<PlayerSearchItem>>(() => {
      refreshVersion();
      let params = new HttpParams();
      params = params.set('page', page());
      params = params.set('size', size());
      params = params.set('query', query());
      return {
        url: this.apiUrl,
        params,
      }
    });
  }

  addPlayer(onlineId: string) {
    return this.http.post<PlayerImportResponse>(this.importUrl, {onlineId});
  }

  importStatus(requestId: () => string | null) {
    return httpResource<PlayerImportResponse>(() => {
      const id = requestId();
      return id ? `${this.importUrl}/${id}` : undefined;
    });
  }

  background() {
    return httpResource<BackgroundImageResponse>(() => {
      return {url: `${this.apiUrl}/background`,}
    });
  }
}
