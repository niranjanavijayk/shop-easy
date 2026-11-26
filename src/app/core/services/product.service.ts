import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  Category,
  CreatedProductResponse,
  DeletedProductResponse,
  LookbookItem,
  NewProductRequest,
  PatchProductRequest,
  Product,
  ProductListResponse,
  ProductQuery,
  SortKey,
  UpdateProductRequest,
  UpdatedProductResponse,
} from '../models/product.model';

const LIST_FIELDS = 'title,price,thumbnail,rating,category,brand,stock';

const SORT_PARAMS: Record<Exclude<SortKey, 'featured'>, { sortBy: string; order: string }> = {
  'price-asc': { sortBy: 'price', order: 'asc' },
  'price-desc': { sortBy: 'price', order: 'desc' },
  rating: { sortBy: 'rating', order: 'desc' },
  title: { sortBy: 'title', order: 'asc' },
};

const LOOKBOOK: readonly { slug: string; label: string }[] = [
  { slug: 'womens-dresses', label: 'Dresses' },
  { slug: 'womens-bags', label: 'Bags' },
  { slug: 'mens-shirts', label: 'Shirts' },
];

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly productsUrl = `${environment.apiUrl}/products`;
  private lookbook$?: Observable<LookbookItem[]>;

  /** Chooses the list, search or category endpoint from the query. */
  getProducts(query: ProductQuery): Observable<ProductListResponse> {
    let url = this.productsUrl;
    let params = new HttpParams()
      .set('limit', environment.pageSize)
      .set('skip', (query.page - 1) * environment.pageSize)
      .set('select', LIST_FIELDS);

    if (query.q) {
      url = `${this.productsUrl}/search`;
      params = params.set('q', query.q);
    } else if (query.category) {
      url = `${this.productsUrl}/category/${encodeURIComponent(query.category)}`;
    }

    if (query.sort !== 'featured') {
      const { sortBy, order } = SORT_PARAMS[query.sort];
      params = params.set('sortBy', sortBy).set('order', order);
    } else if (!query.q && !query.category) {
      // Reverse category order puts the womenswear categories on the first pages.
      params = params.set('sortBy', 'category').set('order', 'desc');
    }

    return this.http.get<ProductListResponse>(url, { params });
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.productsUrl}/${id}`);
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.productsUrl}/categories`);
  }

  /** One picture per featured category, loaded in parallel and cached. */
  getLookbook(): Observable<LookbookItem[]> {
    this.lookbook$ ??= forkJoin(
      LOOKBOOK.map(({ slug, label }) => {
        const params = new HttpParams().set('limit', 1).set('select', 'thumbnail');
        return this.http
          .get<ProductListResponse>(`${this.productsUrl}/category/${slug}`, { params })
          .pipe(
            map((res): LookbookItem => ({ slug, label, image: res.products[0]?.thumbnail ?? '' })),
            // Decoration only: a failed tile must not break the shop page.
            catchError(() => of<LookbookItem>({ slug, label, image: '' })),
          );
      }),
    ).pipe(shareReplay({ bufferSize: 1, refCount: false }));

    return this.lookbook$;
  }

  addProduct(body: NewProductRequest): Observable<CreatedProductResponse> {
    return this.http.post<CreatedProductResponse>(`${this.productsUrl}/add`, body);
  }

  updateProduct(id: number, body: UpdateProductRequest): Observable<UpdatedProductResponse> {
    return this.http.put<UpdatedProductResponse>(`${this.productsUrl}/${id}`, body);
  }

  patchProduct(id: number, body: PatchProductRequest): Observable<UpdatedProductResponse> {
    return this.http.patch<UpdatedProductResponse>(`${this.productsUrl}/${id}`, body);
  }

  deleteProduct(id: number): Observable<DeletedProductResponse> {
    return this.http.delete<DeletedProductResponse>(`${this.productsUrl}/${id}`);
  }
}
