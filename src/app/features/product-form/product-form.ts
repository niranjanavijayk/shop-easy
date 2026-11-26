import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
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

import {
  Product,
  ProductFormValue,
  UpdatedProductResponse,
} from '../../core/models/product.model';
import { LOADING, ViewState } from '../../core/models/view-state.model';
import { ListStateService } from '../../core/services/list-state.service';
import { ProductStore } from '../../core/services/product-store.service';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { errorState, httpErrorMessage } from '../../core/utils/http-error';
import { StateMessage } from '../../shared/components/state-message/state-message';

function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

function greaterThanZero(control: AbstractControl<number | null>): ValidationErrors | null {
  const value = control.value;
  return value !== null && value <= 0 ? { greaterThanZero: true } : null;
}

type FieldName = 'title' | 'price' | 'category' | 'imageUrl';

/** One component for both "add" and "edit". The presence of an id decides the mode. */
@Component({
  selector: 'app-product-form-page',
  imports: [ReactiveFormsModule, RouterLink, StateMessage],
  templateUrl: './product-form.html',
})
export class ProductFormPage {
  private readonly productService = inject(ProductService);
  private readonly store = inject(ProductStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly listState = inject(ListStateService);

  /** Present on /products/:id/edit, undefined on /products/new. */
  readonly id = input<string>();
  protected readonly isEdit = computed(() => this.id() !== undefined);

  protected readonly saving = signal(false);
  protected readonly saveError = signal('');

  protected readonly form = this.fb.group({
    title: ['', notBlank],
    price: this.fb.control<number | null>(null, [Validators.required, greaterThanZero]),
    category: ['', Validators.required],
    description: [''],
    imageUrl: ['', Validators.pattern(/^\s*https?:\/\/\S+\s*$/)],
  });

  private readonly reload$ = new Subject<void>();
  private readonly reloadCategories$ = new Subject<void>();
  private readonly state = toSignal(
    combineLatest([toObservable(this.id), this.reload$.pipe(startWith(undefined))]).pipe(
      switchMap(([id]) => this.load(id)),
      tap((state) => {
        if (state.status === 'ready' && state.data) {
          this.form.patchValue(state.data);
        }
      }),
    ),
    { initialValue: LOADING },
  );

  /** undefined = loading, null = failed */
  protected readonly categories = toSignal(
    this.reloadCategories$.pipe(
      startWith(undefined),
      switchMap(() => this.productService.getCategories().pipe(catchError(() => of(null)))),
    ),
  );

  protected readonly isLoading = computed(() => this.state().status === 'loading');
  protected readonly isNotFound = computed(() => {
    const state = this.state();
    return state.status === 'error' && state.code === 404;
  });
  protected readonly loadError = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });

  protected showError(field: FieldName): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected retry(): void {
    this.reload$.next();
  }

  protected retryCategories(): void {
    this.reloadCategories$.next();
  }

  protected submit(): void {
    const { title, price, category, description, imageUrl } = this.form.getRawValue();
    if (this.form.invalid || price === null) {
      this.form.markAllAsTouched();
      return;
    }

    const body: ProductFormValue = {
      title: title.trim(),
      price,
      category,
      description: description.trim(),
    };
    // Optional: when empty, an existing product keeps its current images.
    const url = imageUrl.trim();
    if (url) {
      body.thumbnail = url;
      body.images = [url];
    }

    this.saving.set(true);
    this.saveError.set('');

    this.save(body)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (message) => {
          this.toast.success(message);
          // A new product appears at the top of the first page.
          const queryParams = this.isEdit() ? this.listState.params : {};
          void this.router.navigate(['/products'], { queryParams });
        },
        error: (error: unknown) => this.saveError.set(httpErrorMessage(error)),
      });
  }

  /** Sends POST or PUT, records the response, and returns the success message. */
  private save(body: ProductFormValue): Observable<string> {
    if (!this.isEdit()) {
      return this.productService.addProduct(body).pipe(
        tap((response) => this.store.recordCreated({ ...body, ...response })),
        map(() => 'Product added'),
      );
    }

    const id = Number(this.id());
    const request$: Observable<UpdatedProductResponse> = this.store.findCreated(id)
      ? of({ id })
      : this.productService.updateProduct(id, body);

    return request$.pipe(
      tap((response) => this.store.recordUpdated(id, { ...body, ...response })),
      map(() => 'Product updated'),
    );
  }

  private load(rawId: string | undefined): Observable<ViewState<Product | null>> {
    if (rawId === undefined) {
      return of<ViewState<Product | null>>({ status: 'ready', data: null });
    }

    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0 || this.store.isDeleted(id)) {
      return of<ViewState<Product | null>>({ status: 'error', code: 404, message: 'Product not found' });
    }

    const local = this.store.findCreated(id);
    if (local) {
      return of<ViewState<Product | null>>({ status: 'ready', data: local });
    }

    return this.productService.getProduct(id).pipe(
      map((product): ViewState<Product | null> => ({
        status: 'ready',
        data: this.store.apply(product),
      })),
      catchError((error: unknown) => of(errorState(error))),
      startWith(LOADING),
    );
  }
}
