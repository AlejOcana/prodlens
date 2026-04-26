import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { FeedbackService, LlmService, MetricsService } from '../../core/services';
import { ButtonComponent, CardComponent, TextareaComponent, SkeletonComponent } from '../../shared/components';
import { AnalysisRun } from '../../core/models';

@Component({
  selector: 'app-analyzer',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ButtonComponent, CardComponent, TextareaComponent, SkeletonComponent],
  templateUrl: './analyzer.component.html',
  styleUrl: './analyzer.component.scss',
})
export class AnalyzerComponent {
  private readonly feedbackService = inject(FeedbackService);
  private readonly llm = inject(LlmService);
  readonly metrics = inject(MetricsService);
  private readonly router = inject(Router);

  readonly input = signal('');
  readonly isAnalyzing = signal(false);
  readonly results = signal<AnalysisRun | null>(null);

  readonly isLoading = this.llm.isLoading;
  readonly error = this.llm.error;

  readonly feedbackItems = signal<any[]>([]);
  readonly isDemoMode = signal(!this.llm.isConfigured());

  async onAnalyze(): Promise<void> {
    const text = this.input().trim();
    if (!text) return;

    this.isAnalyzing.set(true);
    this.feedbackItems.set([]);

    try {
      // Simulate analysis delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const run: AnalysisRun = {
        id: `run_${Date.now()}`,
        feedbackIds: this.feedbackItems().map(f => f.id),
        status: 'completed',
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        summary: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        cost: 0.01,
        tokens: Math.floor(text.split(/\s+/).length * 1.5),
        painPoints: [],
        recommendations: [
          {
            action: 'Review and address user feedback',
            priority: 'high',
            justification: 'Direct user input',
          },
        ],
      };

      this.results.set(run);
      this.router.navigate(['/results', run.id]);
    } catch (err) {
      console.error('Analysis error:', err);
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  onLoadSampleData(): void {
    try {
      const feedback = this.feedbackService.getFeedback().slice(0, 10);
      const combinedText = feedback.map((f) => f.content).join('\n\n');
      this.input.set(combinedText);
      this.feedbackItems.set(feedback);
      console.log('Load Sample: Loaded', feedback.length, 'items');
    } catch (err) {
      console.error('Load Sample error:', err);
    }
  }

  onClear(): void {
    try {
      this.input.set('');
      this.results.set(null);
      this.feedbackItems.set([]);
      console.log('Clear: Input cleared');
    } catch (err) {
      console.error('Clear error:', err);
    }
  }

  onViewResults(): void {
    if (this.results()) {
      this.router.navigate(['/results', this.results()!.id]);
    }
  }

  onBack(): void {
    this.router.navigate(['/']);
  }
}