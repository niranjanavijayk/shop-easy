import { Injectable } from '@angular/core';
import { Params } from '@angular/router';

/** Remembers the last list filters so "back to shop" returns to the same view. */
@Injectable({ providedIn: 'root' })
export class ListStateService {
  params: Params = {};
}
