import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/** Adds the bearer token to every request to our API. It is never sent to other hosts. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();

  if (!token || !req.url.startsWith(`${environment.apiUrl}/`)) {
    return next(req);
  }

  // Requests are immutable, so change a clone.
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
