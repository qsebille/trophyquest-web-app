import {Component, effect, inject, input} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {MatTabsModule} from '@angular/material/tabs';
import {BackgroundService} from '@core/background/background.service';
import {SpinnerComponent} from '@core/spinner/spinner.component';
import {PlayerProfileApiService} from '../../api/player-profile-api.service';
import {PlayerSummaryComponent} from '../../ui/player-summary/player-summary.component';
import {PlayerActivityComponent} from '../player-activity/player-activity.component';
import {PlayerTrophyLogComponent} from '../player-trophy-log/player-trophy-log.component';

@Component({
  imports: [MatTabsModule, SpinnerComponent, PlayerSummaryComponent, PlayerActivityComponent, PlayerTrophyLogComponent],
  providers: [PlayerProfileApiService],
  templateUrl: './player-profile-page.component.html',
  styleUrl: './player-profile-page.component.scss',
})
export class PlayerProfilePageComponent {
  private readonly api = inject(PlayerProfileApiService);
  private readonly background = inject(BackgroundService);
  readonly playerId = input<string | null>(null);
  readonly summary = this.api.summary(this.playerId);
  readonly backgroundImage = this.api.background(this.playerId);

  constructor() {
    effect(() => {
      this.background.setBackground(this.backgroundImage.hasValue() ? this.backgroundImage.value() : null);
    });
  }

  get playerNotFound(): boolean {
    const error = this.summary.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  }
}
