import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { SERVER_PROBLEM_MESSAGE, httpErrorMessage, isServerProblem } from '../utils/http-error';

/** Handles errors that mean the same thing on every screen. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  // inject() only works here, not later inside catchError.
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        auth.logout();
        void router.navigate(['/login'], { queryParams: { reason: 'expired' } });
      } else if (error.status === 403) {
        toast.error(httpErrorMessage(error));
      } else if (isServerProblem(error.status)) {
        toast.error(SERVER_PROBLEM_MESSAGE);
      }
      // Re-throw so the calling screen can leave its loading state.
      return throwError(() => error);
    }),
  );
};
