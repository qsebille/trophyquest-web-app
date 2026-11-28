import {HttpErrorResponse} from '@angular/common/http';
import {computed, DestroyRef, effect, inject, Service, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Subject, takeUntil} from 'rxjs';
import {PlayerImportResponse} from './dto/player-import-response';
import {PlayerSearchApiService} from './player-search-api.service';
import {PlayerSearchItem} from './dto/player-search-item';

@Service()
export class PlayerSearchStoreService {
  private readonly api = inject(PlayerSearchApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cancelSubmission = new Subject<void>();
  private readonly submitting = signal(false);
  private readonly importRequestId = signal<string | null>(null);
  private readonly importStatus = this.api.importStatus(this.importRequestId);
  private readonly _importResult = signal<PlayerImportResponse | null>(null);
  private readonly _importError = signal<string | null>(null);

  readonly importBusy = computed(() => this.submitting() || this.importRequestId() !== null);
  readonly importResult = this._importResult.asReadonly();
  readonly importError = this._importError.asReadonly();

  private readonly _size = signal<number>(20);
  private readonly query = signal('');
  private readonly page = signal<number>(0);
  private readonly refreshVersion = signal(0);
  private readonly _loadedPlayers = signal<PlayerSearchItem[]>([]);

  readonly players = this.api.players(this.query, this.page, this._size, this.refreshVersion);
  readonly loadedPlayers = this._loadedPlayers.asReadonly();
  readonly size = this._size.asReadonly();

  readonly background = this.api.background();

  constructor() {
    effect(() => {
      if (!this.players.hasValue()) return;
      const response = this.players.value();
      if (!response || response.page !== this.page()) {
        return;
      }

      this._loadedPlayers.update(current =>
        response.page === 0 ? response.content : [...current, ...response.content],
      );
    });

    effect(onCleanup => {
      if (!this.importRequestId() || this.importStatus.isLoading()) return;

      if (this.importStatus.error()) {
        this.importRequestId.set(null);
        this._importError.set('Could not check the import. Retry to check again.');
      } else if (this.importStatus.hasValue()) {
        const result = this.importStatus.value();
        if (result.status === 'PENDING') {
          const timeout = setTimeout(() => this.importStatus.reload(), 3000);
          onCleanup(() => clearTimeout(timeout));
        } else {
          this.applyImportResult(result);
        }
      }
    });
  }

  addPlayer(onlineId: string) {
    if (this.importBusy()) return;

    this._importError.set(null);
    this._importResult.set(null);
    this.submitting.set(true);
    this.api.addPlayer(onlineId).pipe(
      takeUntil(this.cancelSubmission),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: result => {
        this.submitting.set(false);
        this.applyImportResult(result);
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this._importError.set(error.status === 400
          ? 'Enter a valid PSN Online ID.'
          : 'Could not request the import. Please retry.');
      },
    });
  }

  resetImport() {
    this.cancelSubmission.next();
    this.submitting.set(false);
    this.importRequestId.set(null);
    this._importResult.set(null);
    this._importError.set(null);
  }

  private applyImportResult(result: PlayerImportResponse) {
    if (result.status === 'PENDING') {
      this.importRequestId.set(result.requestId);
      return;
    }

    this.importRequestId.set(null);
    this._importResult.set(result);
    switch (result.status) {
      case 'SUCCEEDED':
        this.page.set(0);
        this.refreshVersion.update(version => version + 1);
        break;
      case 'PROFILE_UNAVAILABLE':
        this._importError.set('PSN could not find or share this profile. Check the Online ID and profile visibility, then retry.');
        break;
      case 'PRIVATE_TROPHIES':
        this._importError.set('This player’s trophies are private. Make them visible in PlayStation privacy settings, then retry.');
        break;
      case 'UNAVAILABLE':
        this._importError.set('Player imports are unavailable in this environment.');
        break;
      case 'FAILED':
        this._importError.set('The import could not finish. Please retry.');
        break;
    }
  }

  setQuery(query: string) {
    if (this.query() !== query) {
      this.query.set(query);
      this.page.set(0);
    }
  }

  loadMore() {
    if (!this.players.isLoading()) {
      this.page.update(page => page + 1);
    }
  }
}
