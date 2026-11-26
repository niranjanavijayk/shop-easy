import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  {
    path: 'login',
    title: 'Sign in | ShopEasy',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'products',
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        title: 'Shop | ShopEasy',
        loadComponent: () =>
          import('./features/product-list/product-list').then((m) => m.ProductListPage),
      },
      // "new" must stay above ":id", otherwise "new" is read as a product id.
      {
        path: 'new',
        title: 'Add product | ShopEasy',
        loadComponent: () =>
          import('./features/product-form/product-form').then((m) => m.ProductFormPage),
      },
      {
        path: ':id',
        title: 'Product | ShopEasy',
        loadComponent: () =>
          import('./features/product-detail/product-detail').then((m) => m.ProductDetailPage),
      },
      {
        path: ':id/edit',
        title: 'Edit product | ShopEasy',
        loadComponent: () =>
          import('./features/product-form/product-form').then((m) => m.ProductFormPage),
      },
    ],
  },
  {
    path: 'status-lab',
    title: 'API status lab | ShopEasy',
    canActivate: [authGuard],
    loadComponent: () => import('./features/status-lab/status-lab').then((m) => m.StatusLabPage),
  },
  {
    path: '**',
    title: 'Page not found | ShopEasy',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
