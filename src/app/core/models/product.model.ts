export interface ProductReview {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

/** Response of GET /products/{id}. Optional fields are missing on newly added products. */
export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  rating: number;
  thumbnail: string;
  images: string[];
  stock?: number;
  brand?: string;
  discountPercentage?: number;
  availabilityStatus?: string;
  shippingInformation?: string;
  returnPolicy?: string;
  warrantyInformation?: string;
  reviews?: ProductReview[];
}

/** The trimmed shape used by the list (see the `select` query parameter). */
export type ProductSummary = Pick<
  Product,
  'id' | 'title' | 'price' | 'rating' | 'thumbnail' | 'category' | 'brand' | 'stock'
>;

/** Response of GET /products, /products/search and /products/category/{slug} */
export interface ProductListResponse {
  products: ProductSummary[];
  total: number;
  skip: number;
  limit: number;
}

/** One item of GET /products/categories */
export interface Category {
  slug: string;
  name: string;
  url: string;
}

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'title';

/** Everything that decides which list request is sent. Mirrors the URL query parameters. */
export interface ProductQuery {
  q: string;
  category: string;
  page: number;
  sort: SortKey;
}

/** The fields edited in the add / edit form. */
export interface ProductFormValue {
  title: string;
  price: number;
  category: string;
  description: string;
  /** Sent only when an image URL is entered. */
  thumbnail?: string;
  images?: string[];
}

/** Body of POST /products/add */
export type NewProductRequest = ProductFormValue;

/** Body of PUT /products/{id} */
export type UpdateProductRequest = ProductFormValue;

/** Body of PATCH /products/{id} */
export type PatchProductRequest = Partial<ProductFormValue>;

/** Response of POST /products/add */
export type CreatedProductResponse = NewProductRequest & { id: number };

/** Response of PUT and PATCH /products/{id} */
export type UpdatedProductResponse = Partial<Product> & { id: number };

/** Response of DELETE /products/{id} */
export type DeletedProductResponse = Product & { isDeleted: boolean; deletedOn: string };

/** A fashion category tile on the shop page. */
export interface LookbookItem {
  slug: string;
  label: string;
  image: string;
}
