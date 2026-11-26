import { HttpErrorResponse } from '@angular/common/http';

import { ViewState } from '../models/view-state.model';

export const SERVER_PROBLEM_MESSAGE = 'Server problem, try again';

/** HTTP status of a failed call, or -1 when the error did not come from HttpClient. */
export function statusOf(error: unknown): number {
  return error instanceof HttpErrorResponse ? error.status : -1;
}

/** 0 (unreachable) and 5xx are announced globally by the error interceptor. */
export function isServerProblem(status: number): boolean {
  return status === 0 || status >= 500;
}

/** Plain-language message for every status code covered in the session. */
export function httpErrorMessage(error: unknown): string {
  const status = statusOf(error);

  if (isServerProblem(status)) {
    return SERVER_PROBLEM_MESSAGE;
  }

  switch (status) {
    case 400:
      return 'The request was not accepted. Please check the details and try again.';
    case 401:
      return 'Your session has ended. Please sign in again.';
    case 403:
      return 'You do not have permission to do this.';
    case 404:
      return 'We could not find what you asked for.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export function errorState(error: unknown): ViewState<never> {
  return { status: 'error', code: statusOf(error), message: httpErrorMessage(error) };
}
