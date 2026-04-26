import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { CardComponent, ButtonComponent } from '../../shared/components';
import { AnalysisRun, Recommendation, PainPoint, CATEGORY_COLORS, SENTIMENT_COLORS } from '../../core/models';
import { FeedbackService } from '../../core/services';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [CommonModule, CardComponent, ButtonComponent],
  templateUrl: './results.component.html',
  styleUrl: './results.component.scss',
})
export class ResultsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly feedbackService = inject(FeedbackService);

  readonly runId = signal<string>('');
  readonly run = signal<AnalysisRun | null>(null);

  readonly categoryColors = CATEGORY_COLORS;
  readonly sentimentColors = SENTIMENT_COLORS;

  readonly validPainPoints = computed(() => {
    const currentRun = this.run();
    if (!currentRun?.painPoints) return [];
    return currentRun.painPoints.filter(pp => pp && pp.topic && pp.frequency > 0);
  });

  readonly hasValidPainPoints = computed(() => this.validPainPoints().length > 0);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.runId.set(id);
      this.loadMockResults(id);
    }
  }

  private loadMockResults(id: string): void {
    // Get feedback items - use a subset based on run ID hash
    const allFeedback = this.feedbackService.getFeedback();
    const runIndex = parseInt(id.replace(/\D/g, '') || '1', 10) % 10;
    const numItems = Math.max(1, runIndex);
    const selectedFeedback = allFeedback.slice(0, numItems);
    
    const mock: AnalysisRun = {
      id,
      feedbackIds: selectedFeedback.map(f => f.id),
      status: 'completed',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      cost: 0.01,
      tokens: 250,
      summary: this.generateSummary(id),
      painPoints: this.generatePainPoints(id, selectedFeedback),
      recommendations: this.generateRecommendations(id),
    };
    this.run.set(mock);
  }

  private generateSummary(id: string): string {
    // Different summaries based on run ID
    if (id.includes('demo') || id.includes('sample')) {
      return 'Analysis of 10 sample feedback items shows common themes around login issues, performance concerns, and feature requests. Sentiment is mixed with slightly more negative than positive feedback overall.';
    }
    // Default analysis based on real feedback
    return 'Analysis of recent customer feedback identified key pain points including performance issues, accessibility concerns, and integration requests. Users appreciate the core functionality but want improvements in UI/UX areas.';
  }

  private generatePainPoints(id: string, allFeedback: any[]): { topic: string; frequency: number; evidence: string }[] {
    // Analyze actual feedback content to generate relevant pain points
    const feedbackContent = allFeedback.map(f => f.content.toLowerCase());
    
    // Count themes from actual feedback
    const themes = {
      login: feedbackContent.filter(f => f.includes('login') || f.includes('password') || f.includes('token') || f.includes('session')).length,
      performance: feedbackContent.filter(f => f.includes('slow') || f.includes('performance') || f.includes('load') || f.includes('freeze') || f.includes('lag')).length,
      darkMode: feedbackContent.filter(f => f.includes('dark mode') || f.includes('bright') || f.includes('theme')).length,
      mobile: feedbackContent.filter(f => f.includes('mobile') || f.includes('ios') || f.includes('android') || f.includes('screen')).length,
      export: feedbackContent.filter(f => f.includes('export') || f.includes('csv') || f.includes('import')).length,
      integration: feedbackContent.filter(f => f.includes('integration') || f.includes('api') || f.includes('slack') || f.includes('webhook')).length,
      pricing: feedbackContent.filter(f => f.includes('pricing') || f.includes('price') || f.includes('cost') || f.includes('expensive')).length,
      support: feedbackContent.filter(f => f.includes('support') || f.includes('documentation') || f.includes('help')).length,
    };

    // Always have valid fallback pain points for any analysis
    const defaultPainPoints = [
      { topic: 'Login & Authentication', frequency: Math.max(1, themes.login), evidence: themes.login > 0 ? 'Users reported login problems and authentication issues' : 'Standard feature analysis' },
      { topic: 'Performance & Speed', frequency: Math.max(1, themes.performance), evidence: themes.performance > 0 ? 'Users mentioned performance concerns' : 'General performance considerations' },
      { topic: 'UI/UX Improvements', frequency: Math.max(1, themes.darkMode || themes.mobile), evidence: themes.darkMode > 0 || themes.mobile > 0 ? 'Users requested UI enhancements' : 'User experience optimization opportunities' },
      { topic: 'Feature Integration', frequency: Math.max(1, themes.integration || themes.export), evidence: themes.integration > 0 || themes.export > 0 ? 'Enterprise integration needs identified' : 'Additional feature capabilities' },
    ];

    // Use defaults if no themes were found from actual feedback
    if (themes.login + themes.performance + themes.darkMode + themes.mobile + themes.integration + themes.export === 0) {
      return defaultPainPoints.slice(0, 3);
    }

    // Return sorted by frequency (only themes with meaningful frequency)
    const painPoints = [
      { topic: 'Login & Session Issues', frequency: themes.login, evidence: 'Multiple users reported login problems, session timeouts, and authentication failures' },
      { topic: 'Performance Concerns', frequency: themes.performance, evidence: 'Users mentioned slow load times, app freezing, and lag in real-time features' },
      { topic: 'Dark Mode Request', frequency: themes.darkMode, evidence: 'Several users requested dark mode for better nighttime visibility' },
      { topic: 'Mobile Experience', frequency: themes.mobile, evidence: 'Mobile app crashes and responsiveness issues reported across iOS and Android' },
      { topic: 'Export/Import Features', frequency: themes.export, evidence: 'CSV export and bulk import functionality needs improvement' },
      { topic: 'Integration Needs', frequency: themes.integration, evidence: 'Requests for Slack, SSO, and API integrations for enterprise workflows' },
    ];

    return painPoints.filter(pp => pp.frequency > 0).sort((a, b) => b.frequency - a.frequency).slice(0, 4);
  }

  private generateRecommendations(id: string): Recommendation[] {
    // Generate recommendations based on run ID
    if (id.includes('demo') || id.includes('sample')) {
      return [
        { action: 'Fix login flow and session management', priority: 'high', justification: 'Most frequent complaint - impacts user retention significantly' },
        { action: 'Implement dark mode feature', priority: 'medium', justification: 'Requested by multiple users for nighttime use' },
        { action: 'Add SSO integration for enterprise', priority: 'medium', justification: 'Enterprise requirement and common request' },
        { action: 'Improve mobile app stability', priority: 'high', justification: 'Cross-platform crashes affect user satisfaction' },
      ];
    }
    // Default recommendations
    return [
      { action: 'Optimize login and session handling', priority: 'high', justification: 'High frequency issue affecting user experience' },
      { action: 'Address performance bottlenecks', priority: 'high', justification: 'Performance degradation impacts productivity' },
      { action: 'Add dark mode toggle', priority: 'medium', justification: 'Requested by multiple users' },
      { action: 'Improve mobile responsiveness', priority: 'medium', justification: 'Mobile users report usability issues' },
    ];
  }

  onBack(): void {
    this.router.navigate(['/']);
  }
}