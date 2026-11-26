import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { HttpStatusResponse, ProbeResult, StatusProbe } from '../models/http.model';
import { CreatedProductResponse, Product } from '../models/product.model';
import { httpErrorMessage } from '../utils/http-error';

type ProbeResponse = Product | CreatedProductResponse | HttpStatusResponse;

const api = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class StatusService {
  private readonly http = inject(HttpClient);

  readonly probes: readonly StatusProbe[] = [
    { code: 200, label: 'OK', method: 'GET', url: `${api}/products/1`, meaning: 'Here are your products', uiAction: 'Show the data' },
    { code: 201, label: 'Created', method: 'POST', url: `${api}/products/add`, body: { title: 'Linen overshirt' }, meaning: 'New item added', uiAction: 'Show success, update the list' },
    { code: 400, label: 'Bad Request', method: 'GET', url: `${api}/http/400`, meaning: 'We do not understand your request', uiAction: 'Show a validation message' },
    { code: 401, label: 'Unauthorized', method: 'GET', url: `${api}/http/401`, meaning: 'Please sign in', uiAction: 'Clear the token and go to login (signs you out)' },
    { code: 403, label: 'Forbidden', method: 'GET', url: `${api}/http/403`, meaning: 'You do not have access', uiAction: 'Show "no permission"' },
    { code: 404, label: 'Not Found', method: 'GET', url: `${api}/products/99999`, meaning: 'That item is not in our collection', uiAction: 'Show a "not found" state' },
    { code: 500, label: 'Server Error', method: 'GET', url: `${api}/http/500`, meaning: 'Something went wrong at the store', uiAction: 'Global "try again" message' },
    // ".invalid" is a reserved domain that never resolves, which produces status 0.
    { code: 0, label: 'No response', method: 'GET', url: 'https://offline.invalid/ping', meaning: 'Store unreachable', uiAction: 'Global "try again" message' },
  ];

  run(probe: StatusProbe): Observable<ProbeResult> {
    return this.http
      .request<ProbeResponse>(probe.method, probe.url, { body: probe.body, observe: 'response' })
      .pipe(
        map((response): ProbeResult => ({
          probe,
          receivedStatus: response.status,
          passed: response.status === probe.code,
          message: 'Response received successfully.',
        })),
        catchError((error: HttpErrorResponse) =>
          of<ProbeResult>({
            probe,
            receivedStatus: error.status,
            passed: error.status === probe.code,
            message: httpErrorMessage(error),
          }),
        ),
      );
  }
}
