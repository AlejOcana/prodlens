// Prompts Service - Prompt version management
import { Injectable } from '@angular/core';
import { z } from 'zod';

// Schema definitions for validation
const ClassificationSchema = z.object({
  category: z.enum(['bug', 'feature_request', 'ux_ui', 'performance', 'pricing', 'documentation', 'support', 'other']),
  confidence: z.number().min(0).max(1),
  reason: z.string().max(200),
});

const SentimentSchema = z.object({
  sentiment: z.enum(['positive', 'neutral', 'negative']),
  score: z.number().min(0).max(1),
  reason: z.string().max(200),
});

const PainPointSchema = z.object({
  topic: z.string().max(100),
  frequency: z.number().min(1),
  evidence: z.string().max(300),
});

const PainPointsSchema = z.object({
  pain_points: z.array(PainPointSchema).max(5),
});

const RecommendationSchema = z.object({
  action: z.string().max(150),
  priority: z.enum(['high', 'medium', 'low']),
  justification: z.string().max(200),
});

const RecommendationsSchema = z.object({
  recommendations: z.array(RecommendationSchema).max(3),
});

const SummarySchema = z.object({
  summary: z.string().min(50).max(300),
});

export type PromptKey = 'classification' | 'sentiment' | 'pain_points' | 'recommendations' | 'summary';
export type PromptSchema = z.ZodSchema<unknown>;

const PROMPTS_V1 = {
  classification: {
    version: 1,
    name: 'Classification Prompt',
    prompt: `You are a product feedback classifier. Classify the following feedback into ONE of these categories:
- bug: User reports an error or malfunction
- feature_request: User suggests something new
- ux_ui: User mentions design, navigation, or visual experience
- performance: User mentions slowness or load times
- pricing: User mentions price or value
- documentation: User mentions missing or incorrect docs
- support: User mentions support experience
- other: Doesn't fit any category above

Respond ONLY with valid JSON:
{
  "category": "...",
  "confidence": 0.0-1.0,
  "reason": "..."
}`,
    schema: ClassificationSchema,
  },

  sentiment: {
    version: 1,
    name: 'Sentiment Analysis Prompt',
    prompt: `Analyze the sentiment of the following feedback.

Respond ONLY with valid JSON:
{
  "sentiment": "positive" | "neutral" | "negative",
  "score": 0.0-1.0,
  "reason": "..."
}`,
    schema: SentimentSchema,
  },

  pain_points: {
    version: 1,
    name: 'Pain Points Extraction Prompt',
    prompt: `From the following user feedbacks, extract the main topics (maximum 5).

Each topic must have:
- Brief description of the problem
- Frequency (how many users mention it)
- Direct quote as evidence

Respond ONLY with valid JSON:
{
  "pain_points": [
    {"topic": "...", "frequency": N, "evidence": "..."}
  ]
}`,
    schema: PainPointsSchema,
  },

  recommendations: {
    version: 1,
    name: 'Recommendations Prompt',
    prompt: `Based on the following pain points and categories, generate product recommendations.

Each recommendation must have:
- Suggested action
- Priority (high/medium/low)
- Justification based on data

Respond ONLY with valid JSON:
{
  "recommendations": [
    {"action": "...", "priority": "...", "justification": "..."}
  ]
}`,
    schema: RecommendationsSchema,
  },

  summary: {
    version: 1,
    name: 'Summary Prompt',
    prompt: `Generate a concise executive summary of the user feedback (100-150 words).

The summary must include:
- Overall sentiment
- Main topics
- Recommended actions

NO empty adjectives. Facts only.
Respond ONLY with valid JSON:
{
  "summary": "..."
}`,
    schema: SummarySchema,
  },
};

@Injectable({
  providedIn: 'root',
})
export class PromptsService {
  private readonly prompts = PROMPTS_V1;
  private readonly currentVersion = 1;

  getPrompt(key: PromptKey): string {
    return this.prompts[key].prompt;
  }

  getSchema(key: PromptKey): PromptSchema {
    return this.prompts[key].schema;
  }

  getVersion(key: PromptKey): number {
    return this.prompts[key].version;
  }

  getAllVersions(): Record<PromptKey, number> {
    return {
      classification: this.prompts.classification.version,
      sentiment: this.prompts.sentiment.version,
      pain_points: this.prompts.pain_points.version,
      recommendations: this.prompts.recommendations.version,
      summary: this.prompts.summary.version,
    };
  }

  validateOutput(key: PromptKey, output: string): unknown {
    try {
      const parsed = JSON.parse(output);
      return this.prompts[key].schema.parse(parsed);
    } catch {
      return null;
    }
  }

  isValidOutput(key: PromptKey, output: string): boolean {
    return this.validateOutput(key, output) !== null;
  }
}