import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { ProductQuery } from '../models/product.model';
import { ProductService } from './product.service';

const base = `${environment.apiUrl}/products`;
const query: ProductQuery = { q: '', category: '', page: 1, sort: 'featured' };
const emptyList = { products: [], total: 0, skip: 0, limit: 0 };

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends limit and skip for the requested page', () => {
    service.getProducts({ ...query, page: 3 }).subscribe();

    const request = http.expectOne((req) => req.url === base);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('limit')).toBe('10');
    expect(request.request.params.get('skip')).toBe('20');
    request.flush(emptyList);
  });

  it('uses the search endpoint when there is a search term', () => {
    service.getProducts({ ...query, q: 'shirt' }).subscribe();

    const request = http.expectOne((req) => req.url === `${base}/search`);
    expect(request.request.params.get('q')).toBe('shirt');
    request.flush(emptyList);
  });

  it('uses the category endpoint when a category is chosen', () => {
    service.getProducts({ ...query, category: 'tops' }).subscribe();

    http.expectOne((req) => req.url === `${base}/category/tops`).flush(emptyList);
  });

  it('posts a new product', () => {
    const body = { title: 'Shirt', price: 20, category: 'mens-shirts', description: '' };
    service.addProduct(body).subscribe((created) => expect(created.id).toBe(195));

    const request = http.expectOne(`${base}/add`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({ id: 195, ...body }, { status: 201, statusText: 'Created' });
  });

  it('sends PUT, PATCH and DELETE to the product url', () => {
    service.updateProduct(1, { title: 'A', price: 1, category: 'tops', description: '' }).subscribe();
    http.expectOne({ method: 'PUT', url: `${base}/1` }).flush({ id: 1 });

    service.patchProduct(1, { price: 2 }).subscribe();
    http.expectOne({ method: 'PATCH', url: `${base}/1` }).flush({ id: 1 });

    service.deleteProduct(1).subscribe();
    http.expectOne({ method: 'DELETE', url: `${base}/1` }).flush({ id: 1, isDeleted: true });
  });

  it('passes a 404 on to the caller', () => {
    let status = 0;
    service.getProduct(99999).subscribe({
      error: (error: HttpErrorResponse) => (status = error.status),
    });

    http.expectOne(`${base}/99999`).flush({}, { status: 404, statusText: 'Not Found' });
    expect(status).toBe(404);
  });
});
