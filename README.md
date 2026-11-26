# ShopEasy — Product Catalogue

A fashion-styled product catalogue built with **Angular 21** on the public [DummyJSON](https://dummyjson.com) REST API. Users sign in, browse with search, category filter, sorting and paging, view a product, and add, edit or delete products.

Task: *HTTP & API Integration*, one-day frontend assignment.

## Contents

- [Demo](#demo)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Screenshots](#screenshots)
- [Requirements covered](#requirements-covered)
- [HTTP status handling](#http-status-handling)
- [API endpoints used](#api-endpoints-used)
- [Architecture](#architecture)
- [Testing](#testing)
- [Design decisions and limitations](#design-decisions-and-limitations)
- [What I would do differently](#what-i-would-do-differently)


## Demo

- **Demo video** (silent, with on-screen captions and a live request log): [Watch the demo](https://drive.google.com/file/d/16MZ56wyBG22eW4Dv0xVCwO63qKlV4eds/view?usp=sharing)
- **Repository:** https://github.com/niranjanavijayk/shop-easy

The video walks through: login (wrong and correct password), paging, debounced search, category filter, product detail, the 404 page, add / edit / delete, the API status lab (200, 201, 400, 401, 403, 404, 500 and 0), the route guard, and logout.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Angular 21: standalone components, `inject()`, signals, `@if` / `@for`, zoneless |
| Data | `HttpClient`, functional interceptors, RxJS |
| Forms | Reactive forms |
| Styling | SCSS with BEM naming, shared variables and mixins (no UI library) |
| Fonts | Cormorant Garamond (headings), Jost (body) |
| Tests | Vitest with `HttpTestingController` |

## Getting started

**Prerequisites:** Node.js 20.19+, 22.12+ or 24, and npm. An internet connection is needed for the API, images and fonts.

```bash
npm install
npm start                      # http://localhost:4200
npm test -- --watch=false      # unit tests
npm run build                  # production build
```

**Test account** (published by DummyJSON): username `emilys`, password `emilyspass`.

## Screenshots

| Login error (400) | Product list |
| --- | --- |
| ![Login error](docs/screenshots/01-login-error.png) | ![Product list](docs/screenshots/02-product-list.png) |

| Product detail | Product not found (404) |
| --- | --- |
| ![Product detail](docs/screenshots/03-product-detail.png) | ![Not found](docs/screenshots/04-not-found.png) |

| Add product form | Server error (500) |
| --- | --- |
| ![Product form](docs/screenshots/05-product-form.png) | ![Server error](docs/screenshots/06-server-error.png) |

**Authorization header in the Network tab**

![Network tab](docs/screenshots/07-network-auth-header.png)

## Requirements covered

### Must have

| ID | Requirement | Implementation |
| --- | --- | --- |
| R1 | Login | Reactive form, both fields required, button disabled while sending, token in `localStorage`, "Invalid username or password" under the form on 400, user name from `GET /auth/me`, Logout |
| R2 | Product list | Thumbnail, title, price, rating; Previous / Next with "Page X of Y"; search with 400 ms debounce; category dropdown; loading, error and empty states |
| R3 | Product detail | `/products/:id` with images, description, price, stock, brand, category; "Product not found" page with back link |
| R4 | Add, edit, delete | One form component for add and edit with validation; delete confirmation; list updated from the response; success message |
| R5 | Services and types | HTTP only in services, interfaces for requests and responses, no `any`, base URL in `src/environments/environment.ts` |
| R6 | Interceptors | Bearer token added with `req.clone()`; 401 clears the token and opens login; 0 and 5xx show "Server problem, try again" |

### Bonus

| Item | Implementation |
| --- | --- |
| Route guard | `authGuard` on product and status pages, `guestGuard` on login |
| `switchMap` search | A newer request cancels the older one |
| Global loading bar | `loadingInterceptor` and `LoadingService` |
| State in the URL | `q`, `category`, `page` and `sort` survive refresh and the back button |
| Unit tests | `ProductService` and both HTTP behaviour interceptors |

### Additional

- API status lab (`/status-lab`) that triggers 200, 201, 400, 401, 403, 404, 500 and 0
- `PATCH` quick price update, so all five HTTP methods from the session are used
- Sorting, image gallery, reviews, delivery and returns tabs
- Skeleton loaders, toast messages, accessible confirm dialog, responsive layout

## HTTP status handling

| Status | Meaning | What the app does |
| --- | --- | --- |
| 200 | OK | Shows the data |
| 201 | Created | Shows "Product added" and updates the list |
| 400 | Bad Request | Login: "Invalid username or password". Elsewhere: asks the user to check the details |
| 401 | Unauthorized | Clears the token and opens the login page with a "session ended" notice |
| 403 | Forbidden | Shows a "no permission" message |
| 404 | Not Found | Shows the "Product not found" page; unknown routes show "Page not found" |
| 500 / 5xx | Server Error | Shows "Server problem, try again" |
| 0 | No response (network / CORS) | Shows "Server problem, try again" |

## API endpoints used

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | Sign in |
| GET | `/auth/me` | Current user |
| GET | `/products?limit&skip&select` | Paged list |
| GET | `/products/search?q` | Search |
| GET | `/products/categories` | Category dropdown |
| GET | `/products/category/{slug}` | Filter by category, home page tiles |
| GET | `/products/{id}` | Detail |
| POST | `/products/add` | Create |
| PUT | `/products/{id}` | Update |
| PATCH | `/products/{id}` | Quick price update |
| DELETE | `/products/{id}` | Delete |
| GET | `/http/{code}` | Status lab |

## Architecture

```text
Component  ->  Service (HttpClient)  ->  Interceptors  ->  DummyJSON
(customer)     (waiter)                  (manager)         (kitchen)
```

```text
src/
├── environments/environment.ts     base URL, page size, debounce time
├── app/
│   ├── core/
│   │   ├── models/                 request, response and view-state types
│   │   ├── services/               auth, products, local store, UI services
│   │   ├── interceptors/           loading, auth, error
│   │   ├── guards/                 auth and guest guards
│   │   └── utils/                  error messages, URL query parsing
│   ├── shared/components/          header, product card, dialog, toasts, states
│   ├── features/                   login, product-list, product-detail,
│   │                               product-form, status-lab, not-found
│   ├── app.config.ts
│   └── app.routes.ts
└── styles/                         abstracts (variables, mixins), base,
                                    components, pages
```

**Interceptor order:** `loading -> auth -> error`.

**List data flow:** URL query parameters → `distinctUntilChanged` → `switchMap` to the service → `loading` / `error` / `ready` state → signals → template.

## Testing

```bash
npm test -- --watch=false
```

The tests check query parameters and endpoints, all write methods, 404 propagation, token attachment, the 401 redirect and the 500 message.

## Design decisions and limitations

- **Fake writes.** DummyJSON does not save `POST`, `PUT`, `PATCH` or `DELETE`. `ProductStore` keeps the responses in memory and applies them to the screen. A browser reload clears them.
- **Locally added products** do not exist on the server, so editing or deleting them updates the screen without an API call.
- **Page count** is based on the server total. A newly added product is shown additionally at the top of page 1.
- **Search and category** are mutually exclusive because the search endpoint has no category filter.
- **Edited products** are filtered out of a category they leave, but are not inserted into the category they move to until it is returned by the server.
- **Token scope.** The `Authorization` header is sent only to the API base URL, so it cannot leak to another host.
- **Token storage.** `localStorage` follows the brief. A production app should prefer secure, HTTP-only cookies.
- **Fashion focus.** The "Featured" view sorts by category in reverse order so womenswear appears first; the catalogue itself contains other product types too.
- **SCSS** is used in place of plain CSS to support BEM and reusable mixins.

## What I would do differently

- Add token refresh using the refresh token.
- Add component tests and end-to-end tests.
- Self-host fonts and add optimised image sizes.
- Move list state into a dedicated store if the app grows.
