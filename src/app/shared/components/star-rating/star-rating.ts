import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  imports: [DecimalPipe],
  template: `
    @if (rating() > 0) {
      <span class="stars" role="img" [attr.aria-label]="'Rated ' + rating() + ' out of 5'">
        <span class="stars__track" aria-hidden="true">
          ★★★★★
          <span class="stars__fill" [style.width.%]="percent()">★★★★★</span>
        </span>
        <span class="stars__value" aria-hidden="true">{{ rating() | number: '1.1-1' }}</span>
      </span>
    } @else {
      <span class="stars stars--empty">Not rated yet</span>
    }
  `,
})
export class StarRating {
  readonly rating = input.required<number>();
  protected readonly percent = computed(() => Math.min(100, (this.rating() / 5) * 100));
}
