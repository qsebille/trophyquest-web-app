import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {provideRouter, Router, withComponentInputBinding} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';
import {GameSearchPageComponent} from './game-search-page.component';

describe('GameSearchPageComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {path: 'game-search', component: GameSearchPageComponent},
          {path: 'other', children: []},
        ], withComponentInputBinding()),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  async function respond(query: string | null, title: string) {
    const request = http.expectOne(req => req.url.endsWith('/game/search'));
    expect(request.request.params.get('query')).toBe(query);
    expect(request.request.params.get('page')).toBe('0');
    request.flush({
      page: 0, total: 1, size: 20, content: [
        {gameId: '1', title, coverUrl: null},
      ]
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('.title')?.textContent).toBe(title);
  }

  async function open(url: string) {
    await harness.navigateByUrl(url, GameSearchPageComponent);
    http.expectOne(req => req.url.endsWith('/game/search/background')).flush({url: null});
    return harness.routeNativeElement!.querySelector('input')!;
  }

  it('retries the same search after a server error', async () => {
    await open('/game-search?query=ray');
    http.expectOne(req => req.url.endsWith('/game/search'))
      .flush(null, {status: 500, statusText: 'Internal Server Error'});
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    page.querySelector('button')!.click();
    harness.detectChanges();
    await respond('ray', 'Rayman');
    expect(page.querySelector('[role="alert"]')).toBeNull();
  });

  it('loads games on entry and searches on input without Enter', async () => {
    const input = await open('/game-search');
    await respond(null, 'Astro Bot');
    input.value = 'ray';
    input.dispatchEvent(new Event('input'));
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/game-search?query=ray'));
    await harness.fixture.whenStable();
    harness.detectChanges();
    await respond('ray', 'Rayman');
  });

  it('restores a linked query and starts fresh on an unfiltered visit', async () => {
    expect((await open('/game-search?query=ray')).value).toBe('ray');
    await respond('ray', 'Rayman');
    await harness.navigateByUrl('/other');
    expect((await open('/game-search')).value).toBe('');
    expect(harness.routeNativeElement?.querySelector('.title')).toBeNull();
    await respond(null, 'Astro Bot');
  });
});
