import {Component, effect, inject, input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {SpinnerComponent} from '@core/spinner/spinner.component';
import {PlayerTrophyLogStoreService} from '../../api/player-trophy-log-store.service';
import {PlayerTrophyCardComponent} from '../../ui/player-trophy-card/player-trophy-card.component';

@Component({
  selector: 'tq-player-trophy-log',
  imports: [RouterLink, SpinnerComponent, PlayerTrophyCardComponent],
  providers: [PlayerTrophyLogStoreService],
  templateUrl: './player-trophy-log.component.html',
  styleUrls: ['../../styles/player-profile-list.scss', './player-trophy-log.component.scss'],
})
export class PlayerTrophyLogComponent {
  private readonly store = inject(PlayerTrophyLogStoreService);
  readonly playerId = input.required<string | null>();
  readonly trophies = this.store.trophies;
  readonly groups = this.store.groups;

  constructor() {
    effect(() => this.trophies.setPlayerId(this.playerId()));
  }
}
