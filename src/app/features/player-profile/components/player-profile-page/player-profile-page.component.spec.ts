import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';
import {MAT_TABS_CONFIG} from '@angular/material/tabs';
import {environment} from '@environment';
import {BackgroundService, DEFAULT_BACKGROUND_URL} from '@core/background/background.service';
import {PlayerProfilePageComponent} from './player-profile-page.component';
import {PlayerSummaryResponse} from '@shared/api/dto/player-summary-response';
import {PlayerSuiteItem} from '../../api/dto/player-suite-item';
import {PlayerTrophyItem} from '../../api/dto/player-trophy-item';

const pageSize = 20;
const totalWithNextPage = pageSize + 1;

const summary: PlayerSummaryResponse = {
  playerId: 'player-1', pseudo: 'Lofrings', avatarUrl: null, nbPlayedSuites: totalWithNextPage,
  nbEarnedBronzeTrophies: 2, nbEarnedSilverTrophies: 3,
  nbEarnedGoldTrophies: 4, nbEarnedPlatinumTrophies: 1,
};
const suite = (id: number): PlayerSuiteItem => ({
  suiteId: `suite-${id}`, gameId: 1001, title: `Suite ${id}`, platforms: ['PS5'], imageUrl: null,
  nbBronzeTrophies: 10, nbSilverTrophies: 5, nbGoldTrophies: 2, nbPlatinumTrophies: 1,
  nbEarnedBronzeTrophies: 2, nbEarnedSilverTrophies: 1,
  nbEarnedGoldTrophies: 0, nbEarnedPlatinumTrophies: 0, lastPlayedAt: '2026-11-10T12:00:00Z',
});
const trophy = (id: number): PlayerTrophyItem => ({
  trophyId: `trophy-${id}`, suiteId: 'suite-0', gameId: 1001, suiteTitle: 'Suite 0',
  rank: id, title: `Trophy ${id}`, description: 'An earned trophy', color: 'bronze',
  iconUrl: null, earnedAt: '2026-11-10T12:00:00Z',
});

describe('PlayerProfilePageComponent', () => {
  let fixture: ComponentFixture<PlayerProfilePageComponent>;
  let http: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/player/profile`;

  const render = async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    TestBed.tick();
  };
  const listRequest = (player: string, list: string, page: number) => http.expectOne(request =>
    request.url === `${baseUrl}/${player}/${list}` && request.params.get('page') === `${page}`
    && request.params.get('size') === String(pageSize));
  const activePanel = (): HTMLElement => fixture.nativeElement.querySelector(
    '[role="tabpanel"][aria-hidden="false"]');
  const activeTab = (): HTMLElement => fixture.nativeElement.querySelector(
    '[role="tab"][aria-selected="true"]');
  const button = (): HTMLButtonElement | null => activePanel().querySelector('button.profile-action');
  const cardCount = (type: 'suite' | 'trophy') =>
    activePanel().querySelectorAll(`tq-player-${type}-card`).length;
  const cardTitles = (selector: string) => Array.from(activePanel().querySelectorAll(selector),
    card => card.textContent?.trim());
  const selectTab = async (label: 'Activity' | 'Trophy Log') => {
    const tab = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>)
      .find(item => item.textContent?.trim() === label);
    tab!.click();
    await render();
    expect(activeTab().textContent?.trim()).toBe(label);
  };

  async function initialLoad(suiteTotal = totalWithNextPage) {
    fixture.componentRef.setInput('playerId', 'player-1');
    await render();
    http.expectOne(`${baseUrl}/player-1`).flush(summary);
    http.expectOne(`${baseUrl}/player-1/background`).flush({url: 'player-1-background.png'});
    await render();
    listRequest('player-1', 'suites', 0).flush({
      content: Array.from({length: Math.min(pageSize, suiteTotal)}, (_, i) => suite(i)),
      total: suiteTotal,
      page: 0,
      size: pageSize
    });
    await render();
  }

  async function openTrophyLog(trophyTotal = totalWithNextPage, player = 'player-1') {
    await selectTab('Trophy Log');
    listRequest(player, 'trophies', 0).flush({
      content: Array.from({length: Math.min(pageSize, trophyTotal)}, (_, i) => trophy(i)),
      total: trophyTotal,
      page: 0,
      size: pageSize
    });
    await render();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlayerProfilePageComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        {provide: MAT_TABS_CONFIG, useValue: {animationDuration: '0ms'}},
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlayerProfilePageComponent);
  });

  afterEach(() => http.verify());

  it('shows the summary and Activity by default and loads Trophy Log on first open', async () => {
    await initialLoad();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Lofrings');
    expect(fixture.nativeElement.querySelector('.player-avatar').getAttribute('src')).toBe('/assets/icons/user.svg');
    expect(activeTab().textContent?.trim()).toBe('Activity');
    expect(cardCount('suite')).toBe(pageSize);
    expect(cardCount('trophy')).toBe(0);
    http.expectNone(request => request.url === `${baseUrl}/player-1/trophies`);
    expect(TestBed.inject(BackgroundService).image()).toEqual({url: 'player-1-background.png'});

    await openTrophyLog();
    expect(cardCount('suite')).toBe(0);
    expect(cardCount('trophy')).toBe(pageSize);
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Lofrings');
    await selectTab('Activity');
    expect(cardCount('suite')).toBe(pageSize);
    await selectTab('Trophy Log');
    expect(cardCount('trophy')).toBe(pageSize);
  });

  it('preserves suites and their in-flight pagination when switching tabs', async () => {
    await initialLoad();
    button()!.click();
    await render();
    expect(button()!.disabled).toBe(true);
    button()!.click();
    const request = listRequest('player-1', 'suites', 1);
    await openTrophyLog();
    expect(request.cancelled).toBe(false);
    request.flush({content: [suite(pageSize)], total: totalWithNextPage, page: 1, size: pageSize});
    await render();
    expect(cardCount('trophy')).toBe(pageSize);
    expect(button()).not.toBeNull();

    await selectTab('Activity');
    expect(cardTitles('.suite-title')).toEqual(Array.from({length: totalWithNextPage}, (_, i) => `Suite ${i}`));
    expect(button()).toBeNull();
  });

  it('appends trophies in server order and keeps the final page on return', async () => {
    await initialLoad();
    await openTrophyLog();
    button()!.click();
    await render();
    listRequest('player-1', 'trophies', 1).flush({content: [trophy(pageSize)], total: totalWithNextPage, page: 1, size: pageSize});
    await render();
    expect(cardTitles('.trophy-group-title')).toEqual(['Suite 0']);
    expect(cardTitles('.trophy-card h3')).toEqual(Array.from({length: totalWithNextPage}, (_, i) => `Trophy ${i}`));
    expect(button()).toBeNull();

    await selectTab('Activity');
    expect(cardCount('suite')).toBe(pageSize);
    expect(button()).not.toBeNull();
    await selectTab('Trophy Log');
    expect(cardCount('trophy')).toBe(totalWithNextPage);
    expect(button()).toBeNull();
  });

  it('groups only adjacent trophies of the same suite and links each group to its suite', async () => {
    await initialLoad();
    await selectTab('Trophy Log');
    const suiteIds = [0, 0, 1, 1, ...Array.from({length: pageSize - 4}, () => 0)];
    listRequest('player-1', 'trophies', 0).flush({
      content: suiteIds.map((suiteId, index) => ({
        ...trophy(index), suiteId: `suite-${suiteId}`, suiteTitle: `Suite ${suiteId}`,
      })),
      total: totalWithNextPage,
      page: 0,
      size: pageSize,
    });
    await render();
    expect(cardTitles('.trophy-group-title')).toEqual(['Suite 0', 'Suite 1', 'Suite 0']);
    expect(cardTitles('.trophy-card h3')).toEqual(suiteIds.map((_, index) => `Trophy ${index}`));

    button()!.click();
    await render();
    listRequest('player-1', 'trophies', 1).flush({
      content: [{...trophy(pageSize), suiteId: 'suite-2'}],
      total: totalWithNextPage,
      page: 1,
      size: pageSize,
    });
    await render();
    expect(cardTitles('.trophy-group-title')).toEqual(['Suite 0', 'Suite 1', 'Suite 0', 'Suite 0']);
    expect(Array.from(activePanel().querySelectorAll('.trophy-group'), group =>
      group.querySelectorAll('.trophy-card').length,
    )).toEqual([2, 2, pageSize - 4, 1]);
    expect(Array.from(activePanel().querySelectorAll('.trophy-group-title a'), link => link.getAttribute('href')))
      .toEqual([0, 1, 0, 2].map(suiteId => `/suite/suite-${suiteId}?playerId=player-1`));
    expect(activePanel().querySelector('.trophy-card a')).toBeNull();
  });

  for (const {tab, list, type, lastItem} of [
    {tab: 'Activity', list: 'suites', type: 'suite', lastItem: suite(pageSize)},
    {tab: 'Trophy Log', list: 'trophies', type: 'trophy', lastItem: trophy(pageSize)},
  ] as const) {
    it(`retains loaded ${list} after an error and retries the same page`, async () => {
      await initialLoad();
      if (tab === 'Trophy Log') await openTrophyLog();
      button()!.click();
      await render();
      listRequest('player-1', list, 1).flush('Unavailable', {status: 503, statusText: 'Unavailable'});
      await render();
      expect(cardCount(type)).toBe(pageSize);
      expect(activePanel().querySelector('[role="alert"]')?.textContent).toContain(`Failed to load ${list}`);
      expect(button()?.textContent).toContain('Retry');
      button()!.click();
      await render();
      listRequest('player-1', list, 1).flush({content: [lastItem], total: totalWithNextPage, page: 1, size: pageSize});
      await render();
      expect(cardCount(type)).toBe(totalWithNextPage);
      expect(activePanel().querySelector('[role="alert"]')).toBeNull();
    });
  }

  it('shows empty states without load more buttons', async () => {
    await initialLoad(0);
    expect(activePanel().textContent).toContain('No played suites yet.');
    expect(button()).toBeNull();
    await openTrophyLog(0);
    expect(activePanel().textContent).toContain('No earned trophies yet.');
    expect(button()).toBeNull();
  });

  it('resets the active tab and both lists when navigating to another player', async () => {
    await initialLoad();
    button()!.click();
    await render();
    const oldSuites = listRequest('player-1', 'suites', 1);
    await openTrophyLog();
    button()!.click();
    await render();
    const oldTrophies = listRequest('player-1', 'trophies', 1);

    fixture.componentRef.setInput('playerId', 'player-2');
    await render();
    expect(oldSuites.cancelled).toBe(true);
    expect(oldTrophies.cancelled).toBe(true);
    expect(TestBed.inject(BackgroundService).image()).toEqual({url: DEFAULT_BACKGROUND_URL});
    http.expectOne(`${baseUrl}/player-2/background`).flush({url: 'player-2-background.png'});
    http.expectOne(`${baseUrl}/player-2`).flush({...summary, playerId: 'player-2', pseudo: 'Another player'});
    await render();
    listRequest('player-2', 'suites', 0).flush({content: [suite(20)], total: 1, page: 0, size: pageSize});
    await render();
    expect(activeTab().textContent?.trim()).toBe('Activity');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Another player');
    expect(TestBed.inject(BackgroundService).image()).toEqual({url: 'player-2-background.png'});
    expect(cardTitles('.suite-title')).toEqual(['Suite 20']);
    expect(button()).toBeNull();
    http.expectNone(request => request.url === `${baseUrl}/player-2/trophies`);

    await openTrophyLog(0, 'player-2');
    expect(cardCount('trophy')).toBe(0);
  });

  it('shows a not found message for an unknown player', async () => {
    fixture.componentRef.setInput('playerId', 'missing');
    await render();
    http.expectOne(`${baseUrl}/missing/background`).flush('Missing', {status: 404, statusText: 'Not Found'});
    http.expectOne(`${baseUrl}/missing`).flush('Missing', {status: 404, statusText: 'Not Found'});
    await render();
    expect(fixture.nativeElement.textContent).toContain('Player not found.');
    expect(fixture.nativeElement.querySelectorAll('.profile-section')).toHaveLength(0);
  });
  it('uses the default background if the latest game has no image or the request fails', async () => {
    await initialLoad();
    const background = TestBed.inject(BackgroundService);
    expect(background.image().url).toBe('player-1-background.png');

    // A refresh can return no image; an old background must not remain visible.
    const backgroundImage = fixture.componentInstance.backgroundImage;
    backgroundImage.reload();
    await render();
    http.expectOne(`${baseUrl}/player-1/background`).flush({url: ''});
    await render();
    expect(background.image()).toEqual({url: DEFAULT_BACKGROUND_URL});

    background.setBackground({url: 'previous-page.png'});
    backgroundImage.reload();
    await render();
    http.expectOne(`${baseUrl}/player-1/background`).flush('Unavailable', {status: 503, statusText: 'Unavailable'});
    await render();
    expect(background.image()).toEqual({url: DEFAULT_BACKGROUND_URL});
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Lofrings');
  });

});
