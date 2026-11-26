import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProductSummary } from '../../../core/models/product.model';
import { categoryLabel } from '../../../core/utils/product-query';
import { StarRating } from '../star-rating/star-rating';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, RouterLink, StarRating],
  templateUrl: './product-card.html',
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();
  readonly deleting = input(false);
  readonly remove = output<ProductSummary>();

  protected readonly category = computed(() => categoryLabel(this.product().category));
}
