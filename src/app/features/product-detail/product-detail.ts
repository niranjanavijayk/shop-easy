import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  Observable,
  Subject,
  catchError,
  combineLatest,
  finalize,
  map,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';

import { Product, UpdatedProductResponse } from '../../core/models/product.model';
import { LOADING, ViewState } from '../../core/models/view-state.model';
import { ListStateService } from '../../core/services/list-state.service';
import { ProductActions } from '../../core/services/product-actions.service';
import { ProductStore } from '../../core/services/product-store.service';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import {
  errorState,
  httpErrorMessage,
  isServerProblem,
  statusOf,
} from '../../core/utils/http-error';
import { categoryLabel } from '../../core/utils/product-query';
import { StarRating } from '../../shared/components/star-rating/star-rating';
import { StateMessage } from '../../shared/components/state-message/state-message';

type DetailTab = 'description' | 'delivery' | 'returns';

const NOT_FOUND: ViewState<never> = { status: 'error', code: 404, message: 'Product not found' };

@Component({
  selector: 'app-product-detail-page',
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink, StarRating, StateMessage],
  templateUrl: './product-detail.html',
})
export class ProductDetailPage {
  private readonly productService = inject(ProductService);
  private readonly store = inject(ProductStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  protected readonly listState = inject(ListStateService);
  protected readonly actions = inject(ProductActions);

  /** The ":id" route parameter. */
  readonly id = input.required<string>();

  private readonly reload$ = new Subject<void>();
  private readonly state = toSignal(
    combineLatest([toObservable(this.id), this.reload$.pipe(startWith(undefined))]).pipe(
      tap(() => this.priceForm.reset()),
      switchMap(([id]) => this.load(Number(id))),
    ),
    { initialValue: LOADING },
  );

  protected readonly isLoading = computed(() => this.state().status === 'loading');
  protected readonly isNotFound = computed(() => {
    const state = this.state();
    return state.status === 'error' && state.code === 404;
  });
  protected readonly errorMessage = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly product = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? this.store.apply(state.data) : null;
  });
  protected readonly category = computed(() => categoryLabel(this.product()?.category ?? ''));
  protected readonly gallery = computed(() => {
    const product = this.product();
    if (!product) {
      return [];
    }
    return product.images?.length ? product.images : [product.thumbnail].filter(Boolean);
  });
  protected readonly selectedImage = linkedSignal(() => this.gallery()[0] ?? '');

  protected readonly tab = signal<DetailTab>('description');
  protected readonly tabs: readonly { key: DetailTab; label: string }[] = [
    { key: 'description', label: 'Description' },
    { key: 'delivery', label: 'Delivery' },
    { key: 'returns', label: 'Returns & warranty' },
  ];

  protected readonly savingPrice = signal(false);
  protected readonly priceForm = this.fb.group({
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
  });

  protected retry(): void {
    this.reload$.next();
  }

  /** PATCH changes one field only. */
  protected savePrice(product: Product): void {
    const price = this.priceForm.controls.price.value;
    if (this.priceForm.invalid || price === null) {
      this.priceForm.markAllAsTouched();
      return;
    }

    this.savingPrice.set(true);
    const request$: Observable<UpdatedProductResponse> = this.store.findCreated(product.id)
      ? of({ id: product.id, price })
      : this.productService.patchProduct(product.id, { price });

    request$
      .pipe(
        finalize(() => this.savingPrice.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          const changes = { price: response.price ?? price };
          this.store.recordUpdated(product.id, changes);
          // A locally created product is read from this page's state, so refresh it.
          if (this.store.findCreated(product.id)) {
            this.reload$.next();
          }
          this.priceForm.reset();
          this.toast.success('Price updated');
        },
        error: (error: unknown) => {
          if (!isServerProblem(statusOf(error))) {
            this.toast.error(httpErrorMessage(error));
          }
        },
      });
  }

  protected remove(product: Product): void {
    this.actions
      .remove(product)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        void this.router.navigate(['/products'], { queryParams: this.listState.params });
      });
  }

  private load(id: number): Observable<ViewState<Product>> {
    if (!Number.isInteger(id) || id <= 0 || this.store.isDeleted(id)) {
      return of(NOT_FOUND);
    }

    const local = this.store.findCreated(id);
    if (local) {
      return of<ViewState<Product>>({ status: 'ready', data: local });
    }

    return this.productService.getProduct(id).pipe(
      map((data): ViewState<Product> => ({ status: 'ready', data })),
      catchError((error: unknown) => of(errorState(error))),
      startWith(LOADING),
    );
  }
}
