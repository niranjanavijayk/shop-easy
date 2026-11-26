import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AuthService } from './core/services/auth.service';
import { ConfirmDialog } from './shared/components/confirm-dialog/confirm-dialog';
import { Header } from './shared/components/header/header';
import { LoadingBar } from './shared/components/loading-bar/loading-bar';
import { Toasts } from './shared/components/toasts/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, LoadingBar, Toasts, ConfirmDialog],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
}
