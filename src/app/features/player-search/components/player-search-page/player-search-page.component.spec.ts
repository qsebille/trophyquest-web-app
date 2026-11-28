import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {AuthService} from '@core/auth/services/auth.service';
import {environment} from '@environment';
import {PlayerSearchPageComponent} from './player-search-page.component';

describe('PlayerSearchPageComponent', () => {
  const searchUrl = `${environment.apiUrl}/player/search`;
  const importUrl = `${environment.apiUrl}/player/imports`;
  let fixture: ComponentFixture<PlayerSearchPageComponent>;
  let http: HttpTestingController;
  let authenticated: ReturnType<typeof signal<boolean>>;
  let element: HTMLElement;

  function flushPlayers() {
    http.expectOne(`${searchUrl}?page=0&size=20&query=`).flush({page: 0, size: 20, total: 0, content: []});
  }

  beforeEach(async () => {
    authenticated = signal(false);
    TestBed.configureTestingModule({
      imports: [PlayerSearchPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {provide: AuthService, useValue: {isAuthenticated: authenticated, isAdmin: signal(false)}},
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlayerSearchPageComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(`${searchUrl}/background`).flush({url: ''});
    flushPlayers();
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('keeps search visible for visitors and lets a signed-in user open the form', () => {
    expect(element.querySelector('.search-input')).not.toBeNull();
    expect(element.querySelector('.add-player-button')).toBeNull();

    authenticated.set(true);
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.add-player-button')!.click();
    fixture.detectChanges();
    expect(element.querySelector('tq-player-import-form')?.hasAttribute('hidden')).toBe(false);
  });

  it('reports private trophies and lets the user retry and open the imported profile', async () => {
    authenticated.set(true);
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.add-player-button')!.click();
    fixture.detectChanges();

    const input = element.querySelector<HTMLInputElement>('#player-online-id')!;
    const form = input.form!;
    form.requestSubmit();
    http.expectNone(importUrl);

    input.value = 'PlayerOne';
    input.dispatchEvent(new Event('input'));
    form.requestSubmit();
    form.requestSubmit();
    const submission = http.expectOne({method: 'POST', url: importUrl});
    expect(submission.request.body).toEqual({onlineId: 'PlayerOne'});
    submission.flush({requestId: 'first', status: 'PENDING', playerId: null});
    fixture.detectChanges();
    http.expectOne(`${importUrl}/first`).flush({requestId: 'first', status: 'PRIVATE_TROPHIES', playerId: null});
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('trophies are private');

    const retry = form.querySelector<HTMLButtonElement>('button')!;
    expect(retry.textContent?.trim()).toBe('Retry');
    retry.click();
    http.expectOne({method: 'POST', url: importUrl}).flush({requestId: 'second', status: 'PENDING', playerId: null});
    fixture.detectChanges();

    http.expectOne(`${importUrl}/second`).flush({requestId: 'second', status: 'PENDING', playerId: null});
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 3100));
    fixture.detectChanges();

    http.expectOne(`${importUrl}/second`).flush({requestId: 'second', status: 'SUCCEEDED', playerId: 'player-1'});
    await fixture.whenStable();
    fixture.detectChanges();
    flushPlayers();
    expect(form.querySelector('a')?.getAttribute('href')).toBe('/player/player-1');
    expect(element.querySelector('.search-input')).not.toBeNull();
  });
});
