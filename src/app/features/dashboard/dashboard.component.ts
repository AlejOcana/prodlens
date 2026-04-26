import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FeedbackService } from '../../core/services';
import { CardComponent, ButtonComponent } from '../../shared/components';
import { CATEGORY_LABELS } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, CardComponent, ButtonComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly feedbackService = inject(FeedbackService);
  private readonly router = inject(Router);

  readonly totalFeedback = this.feedbackService.getTotalCount();
  readonly sourceStats = this.feedbackService.getSourceStats();
  readonly feedback = this.feedbackService.getFeedback();

  readonly recentFeedback = computed(() => {
    return this.feedback.slice(0, 10);
  });

  readonly sourceLabels: Record<string, string> = {
    review: 'Reviews',
    ticket: 'Tickets',
    nps: 'NPS',
    support: 'Support',
    other: 'Other',
  };

  readonly categoryLabels = CATEGORY_LABELS;

  onAnalyzeFeedback(): void {
    this.router.navigate(['/analyze']);
  }

  onViewDetails(id: string): void {
    this.router.navigate(['/results', id]);
  }
}