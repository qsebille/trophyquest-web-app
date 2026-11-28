import {computed, inject, Service} from '@angular/core';
import {PlayerTrophyItem} from './dto/player-trophy-item';
import {paginatedList} from './paginated-list';
import {PlayerProfileApiService} from './player-profile-api.service';

interface TrophyGroup {
  id: string;
  suiteId: string;
  suiteTitle: string;
  trophies: PlayerTrophyItem[];
}

@Service()
export class PlayerTrophyLogStoreService {
  private readonly api = inject(PlayerProfileApiService);

  readonly trophies = paginatedList((playerId, page, size) => this.api.trophies(playerId, page, size));

  readonly groups = computed(() => {
    const groups: TrophyGroup[] = [];
    for (const trophy of this.trophies.items()) {
      const lastGroup = groups.at(-1);
      if (lastGroup?.suiteId === trophy.suiteId) {
        lastGroup.trophies.push(trophy);
      } else {
        groups.push({
          id: trophy.trophyId,
          suiteId: trophy.suiteId,
          suiteTitle: trophy.suiteTitle,
          trophies: [trophy],
        });
      }
    }
    return groups;
  });
}
