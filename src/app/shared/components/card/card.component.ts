import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss',
})
export class CardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() padding: 'none' | 'sm' | 'md' | 'lg' = 'md';
  @Input() hoverable = false;

  getCardClasses(): string {
    const classes: string[] = [];
    if (this.padding && this.padding !== 'md') {
      classes.push(`card-padding-${this.padding}`);
    }
    if (this.hoverable) {
      classes.push('card-hoverable');
    }
    return classes.join(' ');
  }
}