import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';

import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      const request = this.confirm.request();

      if (request && !element.open) {
        element.showModal();
      } else if (!request && element.open) {
        element.close();
      }
    });
  }

  /** The Escape key counts as "Cancel". */
  protected onEscape(event: Event): void {
    event.preventDefault();
    this.confirm.respond(false);
  }
}
