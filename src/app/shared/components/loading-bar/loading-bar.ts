import { Component, inject } from '@angular/core';

import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-loading-bar',
  template: `
    @if (loading.isLoading()) {
      <div class="loading-bar" role="progressbar" aria-label="Loading"></div>
    }
  `,
})
export class LoadingBar {
  protected readonly loading = inject(LoadingService);
}
