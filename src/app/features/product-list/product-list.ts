import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import {
  Observable,
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';

import { environment } from '../../../environments/environment';
import { ProductListResponse, ProductSummary } from '../../core/models/product.model';
import { LOADING, ViewState } from '../../core/models/view-state.model';
import { ListStateService } from '../../core/services/list-state.service';
import { ProductActions } from '../../core/services/product-actions.service';
import { ProductStore } from '../../core/services/product-store.service';
import { ProductService } from '../../core/services/product.service';
import { errorState } from '../../core/utils/http-error';
import {
  SORT_OPTIONS,
  categoryLabel,
  isSameQuery,
  parseProductQuery,
} from '../../core/utils/product-query';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { StateMessage } from '../../shared/components/state-message/state-message';

@Component({
  selector: 'app-product-list-page',
  imports: [ReactiveFormsModule, RouterLink, ProductCard, StateMessage],
  templateUrl: './product-list.html',
})
export class ProductListPage {
  private readonly productService = inject(ProductService);
  private readonly store = inject(ProductStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly listState = inject(ListStateService);
  protected readonly actions = inject(ProductActions);

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly skeletons = Array.from({ length: environment.pageSize }, (_, index) => index);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  private readonly reload$ = new Subject<void>();

  /** The URL is the single source of truth for search, category, page and sort. */
  private readonly query$ = this.route.queryParamMap.pipe(
    map(parseProductQuery),
    distinctUntilChanged(isSameQuery),
  );
  protected readonly query = toSignal(this.query$, { requireSync: true });

  private readonly state = toSignal(
    combineLatest([this.query$, this.reload$.pipe(startWith(undefined))]).pipe(
      tap(() => (this.listState.params = this.route.snapshot.queryParams)),
      // switchMap cancels the previous request, so a slow old response cannot win.
      switchMap(([query]): Observable<ViewState<ProductListResponse>> =>
        this.productService.getProducts(query).pipe(
          map((data): ViewState<ProductListResponse> => ({ status: 'ready', data })),
          catchError((error: unknown) => of(errorState(error))),
          startWith(LOADING),
        ),
      ),
    ),
    { initialValue: LOADING },
  );

  /** undefined = loading, null = failed */
  protected readonly categories = toSignal(
    this.productService.getCategories().pipe(catchError(() => of(null))),
  );
  protected readonly lookbook = toSignal(this.productService.getLookbook(), { initialValue: [] });

  protected readonly isLoading = computed(() => this.state().status === 'loading');
  protected readonly errorMessage = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });
  private readonly data = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.data : null;
  });
  protected readonly products = computed(() => {
    const data = this.data();
    return data ? this.store.visibleList(data.products, this.query()) : [];
  });
  protected readonly total = computed(
    () => (this.data()?.total ?? 0) + this.store.createdFor(this.query()).length,
  );
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil((this.data()?.total ?? 0) / environment.pageSize)),
  );

  protected readonly heading = computed(() => {
    const { q, category } = this.query();
    if (q) {
      return `Results for “${q}”`;
    }
    return category ? categoryLabel(category) : 'New Arrivals';
  });
  protected readonly showHero = computed(() => {
    const { q, category, page } = this.query();
    return !q && !category && page === 1;
  });

  constructor() {
    // Keep the search box in step with the URL (refresh, back button, header links).
    this.query$
      .pipe(
        map((query) => query.q),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((q) => {
        if (this.searchControl.value.trim() !== q) {
          this.searchControl.setValue(q);
        }
      });

    // One request after the user stops typing, not one per key.
    this.searchControl.valueChanges
      .pipe(
        debounceTime(environment.searchDebounceMs),
        map((value) => value.trim()),
        filter((q) => q !== this.query().q),
        takeUntilDestroyed(),
      )
      .subscribe((q) => this.updateUrl({ q: q || null, category: null, page: null }));
  }

  protected selectCategory(category: string): void {
    // Clearing the box also cancels a search that is still waiting in debounceTime.
    this.searchControl.setValue('');
    this.updateUrl({ category: category || null, q: null, page: null });
  }

  protected selectSort(sort: string): void {
    this.updateUrl({ sort: sort === 'featured' ? null : sort, page: null });
  }

  protected goToPage(page: number): void {
    this.updateUrl({ page: page > 1 ? page : null });
  }

  protected clearFilters(): void {
    this.selectCategory('');
  }

  protected retry(): void {
    this.reload$.next();
  }

  protected remove(product: ProductSummary): void {
    this.actions.remove(product).subscribe();
  }

  private updateUrl(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
