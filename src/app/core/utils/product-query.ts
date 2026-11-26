import { ParamMap } from '@angular/router';

import { ProductQuery, SortKey } from '../models/product.model';

export const SORT_OPTIONS: readonly { key: SortKey; label: string }[] = [
  { key: 'featured', label: 'Featured' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'rating', label: 'Top rated' },
  { key: 'title', label: 'Name: A to Z' },
];

function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some((option) => option.key === value);
}

/** Reads the list state from the URL and repairs invalid values. */
export function parseProductQuery(params: ParamMap): ProductQuery {
  const page = Number(params.get('page'));
  const sort = params.get('sort');
  const q = (params.get('q') ?? '').trim();

  return {
    q,
    // The API cannot search inside a category, so a search takes priority.
    category: q ? '' : (params.get('category') ?? ''),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    sort: isSortKey(sort) ? sort : 'featured',
  };
}

export function isSameQuery(a: ProductQuery, b: ProductQuery): boolean {
  return a.q === b.q && a.category === b.category && a.page === b.page && a.sort === b.sort;
}

/** Turns "womens-dresses" into "Womens Dresses". */
export function categoryLabel(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
