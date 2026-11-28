import {Component, DestroyRef, effect, inject, input, signal} from '@angular/core';
import {Router} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {debounceTime, distinctUntilChanged, Subject} from 'rxjs';
import {PlayerSearchStoreService} from '../../api/player-search-store.service';
import {PlayerSearchCardComponent} from '../../ui/player-search-card/player-search-card.component';
import {PlayerImportFormComponent} from '../../ui/player-import-form/player-import-form.component';
import {AuthService} from '@core/auth/services/auth.service';
import {BackgroundService} from '@core/background/background.service';

@Component({
  imports: [PlayerSearchCardComponent, PlayerImportFormComponent],
  providers: [PlayerSearchStoreService],
  selector: 'tq-player-search',
  styleUrl: './player-search-page.component.scss',
  templateUrl: './player-search-page.component.html',
})
export class PlayerSearchPageComponent {
  private readonly store = inject(PlayerSearchStoreService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchQueryChanges = new Subject<string>();
  private readonly backgroundService = inject(BackgroundService);

  readonly query = input('', {
    alias: 'query',
    transform: (query: string | null | undefined) => query ?? '',
  });

  readonly isAuthenticated = inject(AuthService).isAuthenticated;
  readonly showImport = signal(false);
  readonly importBusy = this.store.importBusy;
  readonly importResult = this.store.importResult;
  readonly importError = this.store.importError;

  readonly players = this.store.players;
  readonly loadedPlayers = this.store.loadedPlayers;
  readonly size = this.store.size;

  constructor() {
    effect(() => this.store.setQuery(this.query()));
    effect(() => {
      if (!this.isAuthenticated()) {
        this.showImport.set(false);
        this.store.resetImport();
      }
    });
    effect(() => {
      if (this.store.background.hasValue()) {
        this.backgroundService.setBackground(this.store.background.value())
      }
    });

    this.searchQueryChanges.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(query => {
      this.router.navigate([], {
        queryParams: {query: query || null},
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      this.store.setQuery(query);
    });
  }

  addPlayer(onlineId: string) {
    if (this.isAuthenticated()) this.store.addPlayer(onlineId);
  }

  changeSearchQuery(query: string) {
    this.searchQueryChanges.next(query);
  }

  loadMore() {
    this.store.loadMore();
  }
}
