import {Component, effect, inject, input} from '@angular/core';
import {SpinnerComponent} from '@core/spinner/spinner.component';
import {PlayerActivityStoreService} from '../../api/player-activity-store.service';
import {PlayerSuiteCardComponent} from '../../ui/player-suite-card/player-suite-card.component';

@Component({
  selector: 'tq-player-activity',
  imports: [SpinnerComponent, PlayerSuiteCardComponent],
  providers: [PlayerActivityStoreService],
  templateUrl: './player-activity.component.html',
  styleUrl: '../../styles/player-profile-list.scss',
})
export class PlayerActivityComponent {
  private readonly store = inject(PlayerActivityStoreService);
  readonly playerId = input.required<string | null>();
  readonly suites = this.store.suites;

  constructor() {
    effect(() => this.suites.setPlayerId(this.playerId()));
  }
}
