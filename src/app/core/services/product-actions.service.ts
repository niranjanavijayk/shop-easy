import { Injectable, inject, signal } from '@angular/core';
import { EMPTY, Observable, catchError, filter, finalize, map, of, switchMap, tap } from 'rxjs';

import { Product } from '../models/product.model';
import { httpErrorMessage, isServerProblem, statusOf } from '../utils/http-error';
import { ConfirmService } from './confirm.service';
import { ProductStore } from './product-store.service';
import { ProductService } from './product.service';
import { ToastService } from './toast.service';

/** Delete flow shared by the list page and the detail page. */
@Injectable({ providedIn: 'root' })
export class ProductActions {
  private readonly productService = inject(ProductService);
  private readonly store = inject(ProductStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly deleting = signal<number | null>(null);

  readonly deletingId = this.deleting.asReadonly();

  /** Emits the id after a successful delete. Emits nothing on cancel or failure. */
  remove(product: Pick<Product, 'id' | 'title'>): Observable<number> {
    return this.confirm
      .ask({
        title: 'Delete product?',
        message: `"${product.title}" will be removed from your catalogue.`,
        acceptLabel: 'Delete',
      })
      .pipe(
        filter((accepted) => accepted),
        tap(() => this.deleting.set(product.id)),
        switchMap(() =>
          // Locally created products do not exist on the server.
          this.store.findCreated(product.id)
            ? of(null)
            : this.productService.deleteProduct(product.id),
        ),
        tap(() => {
          this.store.recordDeleted(product.id);
          this.toast.success('Product deleted');
        }),
        map(() => product.id),
        catchError((error: unknown) => {
          if (!isServerProblem(statusOf(error))) {
            this.toast.error(httpErrorMessage(error));
          }
          return EMPTY;
        }),
        finalize(() => this.deleting.set(null)),
      );
  }
}
