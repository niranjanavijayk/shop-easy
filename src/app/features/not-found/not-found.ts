import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StateMessage } from '../../shared/components/state-message/state-message';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, StateMessage],
  template: `
    <app-state-message code="404" heading="Page not found" text="The page you asked for does not exist.">
      <a class="button" routerLink="/products">Back to shop</a>
    </app-state-message>
  `,
})
export class NotFoundPage {}
