import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GameSearchStoreService } from './game-search-store.service';

describe('GameSearchStoreService', () => {
  let service: GameSearchStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    service = TestBed.inject(GameSearchStoreService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
