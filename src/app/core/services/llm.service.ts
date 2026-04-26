// LLM Service - OpenAI API integration
import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { PromptsService } from './prompts.service';
import { CacheService } from './cache.service';
import { MetricsService } from './metrics.service';

interface LlmError {
  error: string;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class LlmService {
  private readonly http = inject(HttpClient);
  private readonly prompts = inject(PromptsService);
  private readonly cache = inject(CacheService);
  private readonly metrics = inject(MetricsService);

  private _isLoading = signal(false);
  private _error = signal<string | null>(null);

  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  private apiKey = '';
  private model = 'gpt-4o-mini';

  configure(apiKey: string, model: string = 'gpt-4o-mini'): void {
    this.apiKey = apiKey;
    this.model = model;
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async analyzeText(
    promptKey: 'classification' | 'sentiment',
    text: string
  ): Promise<unknown> {
    if (!this.isConfigured()) {
      // Return mock data in demo mode
      return this.getMockResponse(promptKey);
    }

    const prompt = this.prompts.getPrompt(promptKey);
    const promptVersion = this.prompts.getVersion(promptKey);
    const cacheKey = this.cache.generateKey(`${promptKey}:${text}`, promptVersion);

    // Check cache
    if (this.cache.has(cacheKey)) {
      this.metrics.recordMetric(0, 0, true, true);
      return this.cache.get(cacheKey);
    }

    this._isLoading.set(true);
    this._error.set(null);

    const startTime = performance.now();

    try {
      const fullPrompt = `${prompt}\n\nFeedback: "${text}"`;

      const response = await firstValueFrom(
        this.http
          .post<{ choices: { message: { content: string } }[] }>(
            'https://api.openai.com/v1/chat/completions',
            {
              model: this.model,
              messages: [{ role: 'user', content: fullPrompt }],
              temperature: 0.1,
              max_tokens: 500,
            },
            {
              headers: new HttpHeaders({
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.apiKey}`,
              }),
            }
          )
          .pipe(timeout(30000))
      );

      const endTime = performance.now();
      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error('No response content from API');
      }

      const result = this.prompts.validateOutput(promptKey, content);

      if (!result) {
        throw new Error('Invalid response format');
      }

      const tokenCount = this.estimateTokens(fullPrompt + content);
      this.metrics.recordMetric(endTime - startTime, tokenCount, false, true);

      // Cache the result
      this.cache.set(cacheKey, result);

      return result;
    } catch (err) {
      const endTime = performance.now();
      this.metrics.recordError();
      
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      this._error.set(errorMessage);

      // Return mock fallback
      return this.getMockResponse(promptKey);
    } finally {
      this._isLoading.set(false);
    }
  }

  async analyzeBatch(
    promptKey: 'pain_points' | 'recommendations' | 'summary',
    texts: string[]
  ): Promise<unknown> {
    if (!this.isConfigured()) {
      return this.getMockBatchResponse(promptKey, texts.length);
    }

    const prompt = this.prompts.getPrompt(promptKey);
    const promptVersion = this.prompts.getVersion(promptKey);
    const combinedText = texts.join('\n---\n');
    const cacheKey = this.cache.generateKey(`${promptKey}:batch:${combinedText.substring(0, 100)}`, promptVersion);

    if (this.cache.has(cacheKey)) {
      this.metrics.recordMetric(0, 0, true, true);
      return this.cache.get(cacheKey);
    }

    this._isLoading.set(true);
    this._error.set(null);

    const startTime = performance.now();

    try {
      const fullPrompt = `${prompt}\n\nFeedbacks:\n${texts.map((t, i) => `${i + 1}. "${t}"`).join('\n')}`;

      const response = await firstValueFrom(
        this.http
          .post<{ choices: { message: { content: string } }[] }>(
            'https://api.openai.com/v1/chat/completions',
            {
              model: this.model,
              messages: [{ role: 'user', content: fullPrompt }],
              temperature: 0.2,
              max_tokens: 1000,
            },
            {
              headers: new HttpHeaders({
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.apiKey}`,
              }),
            }
          )
          .pipe(timeout(45000))
      );

      const endTime = performance.now();
      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error('No response content from API');
      }

      const result = this.prompts.validateOutput(promptKey, content);

      if (!result) {
        throw new Error('Invalid response format');
      }

      const tokenCount = this.estimateTokens(fullPrompt + content);
      this.metrics.recordMetric(endTime - startTime, tokenCount, false, true);

      this.cache.set(cacheKey, result);

      return result;
    } catch (err) {
      const endTime = performance.now();
      this.metrics.recordError();
      
      this._error.set(err instanceof Error ? err.message : 'Unknown error');
      return this.getMockBatchResponse(promptKey, texts.length);
    } finally {
      this._isLoading.set(false);
    }
  }

  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }

  private getMockResponse(promptKey: string): unknown {
    if (promptKey === 'classification') {
      return {
        category: 'feature_request',
        confidence: 0.85,
        reason: 'User is requesting a new feature',
      };
    }
    return {
      sentiment: 'neutral',
      score: 0.5,
      reason: 'Mixed feedback',
    };
  }

  private getMockBatchResponse(promptKey: string, count: number): unknown {
    if (promptKey === 'pain_points') {
      return {
        pain_points: [
          { topic: 'Login issues', frequency: Math.min(count, 5), evidence: 'Multiple login complaints' },
          { topic: 'Performance', frequency: Math.min(Math.floor(count / 2), 3), evidence: 'Speed concerns' },
          { topic: 'Missing features', frequency: Math.min(Math.floor(count / 3), 2), evidence: 'Feature requests' },
        ],
      };
    }
    if (promptKey === 'recommendations') {
      return {
        recommendations: [
          { action: 'Fix login flow', priority: 'high', justification: 'Most frequent issue' },
          { action: 'Optimize performance', priority: 'medium', justification: 'Performance complaints' },
          { action: 'Add SSO', priority: 'medium', justification: 'Enterprise requirement' },
        ],
      };
    }
    return {
      summary: `Analyzed ${count} feedback items. Key themes include login issues, performance concerns, and feature requests. Recommendations include fixing the login flow and adding enterprise features.`,
    };
  }
}