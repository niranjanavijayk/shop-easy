import { Component, input } from '@angular/core';

/** Shared block for error, empty and not-found states. Buttons are passed in as content. */
@Component({
  selector: 'app-state-message',
  template: `
    <section class="state" [attr.role]="isError() ? 'alert' : 'status'">
      @if (code()) {
        <p class="state__code">{{ code() }}</p>
      }
      <h2 class="state__title">{{ heading() }}</h2>
      <p class="state__text">{{ text() }}</p>
      <div class="state__actions"><ng-content /></div>
    </section>
  `,
})
export class StateMessage {
  readonly heading = input.required<string>();
  readonly text = input('');
  readonly code = input('');
  readonly isError = input(false);
}
