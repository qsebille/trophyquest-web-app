import {Service} from '@angular/core';
import {environment} from '@environment';
import {HttpParams, httpResource} from '@angular/common/http';
import {BackgroundImageResponse} from '@core/background/models/background-image-response.model';
import {Pagination} from '@core/models/pagination';
import {GameSearchItem} from '@game-search/api/dto/game-search-item.model';

@Service()
export class GameSearchApiService {
  private readonly apiUrl = `${environment.apiUrl}/game/search`;

  games(query: () => string | null | undefined,
        page: () => number,
        size: () => number) {
    return httpResource<Pagination<GameSearchItem>>(() => {
      const search = query();
      if (search === undefined) {
        return undefined;
      }
      let params = new HttpParams();
      params = params.set('page', page());
      params = params.set('size', size());
      if (search !== null) {
        params = params.set('query', search);
      }
      return {url: this.apiUrl, params};
    });
  }

  background() {
    return httpResource<BackgroundImageResponse>(() => {
      return {url: `${this.apiUrl}/background`};
    });
  }

}
