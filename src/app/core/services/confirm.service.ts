import { Injectable, signal } from '@angular/core';
import { Observable, Subject, defer, take } from 'rxjs';

export interface ConfirmOptions {
  title: string;
  message: string;
  acceptLabel: string;
}

interface ConfirmRequest extends ConfirmOptions {
  answer: Subject<boolean>;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly current = signal<ConfirmRequest | null>(null);

  readonly request = this.current.asReadonly();

  /** Opens the dialog when subscribed and emits the user's choice once. */
  ask(options: ConfirmOptions): Observable<boolean> {
    return defer(() => {
      const answer = new Subject<boolean>();
      this.current.set({ ...options, answer });
      return answer.pipe(take(1));
    });
  }

  respond(accepted: boolean): void {
    const request = this.current();
    this.current.set(null);
    request?.answer.next(accepted);
  }
}
