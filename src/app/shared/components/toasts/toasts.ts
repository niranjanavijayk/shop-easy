import { Component, inject } from '@angular/core';

import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toasts',
  templateUrl: './toasts.html',
})
export class Toasts {
  protected readonly toast = inject(ToastService);
}
