import {computed, effect, signal, untracked} from '@angular/core';
import {HttpResourceRef} from '@angular/common/http';
import {Pagination} from '@core/models/pagination';

const pageSize = () => 20;

export function paginatedList<T>(
  load: (playerId: () => string | null, page: () => number, size: () => number) =>
    HttpResourceRef<Pagination<T> | undefined>,
) {
  const playerId = signal<string | null>(null);
  const page = signal(0);
  const items = signal<T[]>([]);
  const total = signal(0);
  const resource = load(playerId, page, pageSize);
  let acceptedPage = -1;

  effect(() => {
    if (!resource.hasValue()) return;
    const response = resource.value();
    if (!response || response.page !== page() || response.page === acceptedPage) {
      return;
    }
    acceptedPage = response.page;
    total.set(response.total);
    items.update(current => response.page === 0 ? response.content : [...current, ...response.content]);
  });

  return {
    resource,
    items: items.asReadonly(),
    hasMore: computed(() => items().length < total()),
    loadMore() {
      if (resource.isLoading()) return;
      if (resource.error()) {
        resource.reload();
      } else if (items().length < total()) {
        page.update(value => value + 1);
      }
    },
    setPlayerId(id: string | null) {
      if (untracked(playerId) === id) return;
      playerId.set(id);
      page.set(0);
      items.set([]);
      total.set(0);
      acceptedPage = -1;
    },
  };
}
