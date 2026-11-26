import { Injectable, signal } from '@angular/core';

import {
  CreatedProductResponse,
  Product,
  ProductQuery,
  ProductSummary,
} from '../models/product.model';

/**
 * DummyJSON fakes all writes, so this store remembers the responses of
 * add / edit / delete and lays them over the data returned by the server.
 * It lives in memory only: a full page reload clears it.
 */
@Injectable({ providedIn: 'root' })
export class ProductStore {
  private readonly created = signal<Product[]>([]);
  private readonly updated = signal<ReadonlyMap<number, Partial<Product>>>(new Map());
  private readonly deleted = signal<ReadonlySet<number>>(new Set());

  /** A product created in this session exists only in the browser. */
  findCreated(id: number): Product | undefined {
    return this.created().find((product) => product.id === id);
  }

  isDeleted(id: number): boolean {
    return this.deleted().has(id);
  }

  recordCreated(response: CreatedProductResponse): Product {
    // The fake API returns the same id for every new product, so keep ids unique here.
    let id = response.id;
    while (this.findCreated(id) || this.isDeleted(id)) {
      id++;
    }
    // Defaults first, so an image in the response replaces the empty placeholder.
    const product: Product = { rating: 0, thumbnail: '', images: [], ...response, id };
    this.created.update((list) => [product, ...list]);
    return product;
  }

  recordUpdated(id: number, changes: Partial<Product>): void {
    if (this.findCreated(id)) {
      this.created.update((list) =>
        list.map((product) => (product.id === id ? { ...product, ...changes, id } : product)),
      );
      return;
    }
    this.updated.update((map) => new Map(map).set(id, { ...map.get(id), ...changes, id }));
  }

  recordDeleted(id: number): void {
    this.created.update((list) => list.filter((product) => product.id !== id));
    this.deleted.update((set) => new Set(set).add(id));
  }

  apply<T extends ProductSummary>(product: T): T {
    return { ...product, ...this.updated().get(product.id) };
  }

  /** New products that belong on this view (first page only). */
  createdFor(query: ProductQuery): Product[] {
    if (query.page !== 1) {
      return [];
    }
    const term = query.q.toLowerCase();
    return this.created().filter(
      (product) =>
        (!query.category || product.category === query.category) &&
        (!term || product.title.toLowerCase().includes(term)),
    );
  }

  visibleList(serverProducts: ProductSummary[], query: ProductQuery): ProductSummary[] {
    const fromServer = serverProducts
      .filter((product) => !this.isDeleted(product.id))
      .map((product) => this.apply(product))
      .filter((product) => !query.category || product.category === query.category);

    return [...this.createdFor(query), ...fromServer];
  }
}
