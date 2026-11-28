import {inject, Service} from '@angular/core';
import {paginatedList} from './paginated-list';
import {PlayerProfileApiService} from './player-profile-api.service';

@Service()
export class PlayerActivityStoreService {
  private readonly api = inject(PlayerProfileApiService);

  readonly suites = paginatedList((playerId, page, size) => this.api.suites(playerId, page, size));
}
