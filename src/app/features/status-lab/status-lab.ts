import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ProbeResult, StatusProbe } from '../../core/models/http.model';
import { StatusService } from '../../core/services/status.service';

@Component({
  selector: 'app-status-lab-page',
  templateUrl: './status-lab.html',
})
export class StatusLabPage {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly statusService = inject(StatusService);

  protected readonly running = signal<number | null>(null);
  protected readonly results = signal<ReadonlyMap<number, ProbeResult>>(new Map());

  protected run(probe: StatusProbe): void {
    this.running.set(probe.code);
    this.statusService
      .run(probe)
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) =>
        this.results.update((map) => new Map(map).set(probe.code, result)),
      );
  }
}
