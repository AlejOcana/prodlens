// Feedback model - Domain entity

export type FeedbackSource = 'review' | 'ticket' | 'nps' | 'support' | 'other';

export interface UserFeedback {
  id: string;
  content: string;
  source: FeedbackSource;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface FeedbackAnalysis {
  id: string;
  feedbackId: string;
  category: FeedbackCategory;
  categoryConfidence: number;
  sentiment: Sentiment;
  sentimentScore: number;
  rawOutput: string;
  validatedAt: string;
}

export type FeedbackCategory =
  | 'bug'
  | 'feature_request'
  | 'ux_ui'
  | 'performance'
  | 'pricing'
  | 'documentation'
  | 'support'
  | 'other';

export type Sentiment = 'positive' | 'neutral' | 'negative';

export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug: 'Bug Report',
  feature_request: 'Feature Request',
  ux_ui: 'UX/UI',
  performance: 'Performance',
  pricing: 'Pricing',
  documentation: 'Documentation',
  support: 'Support',
  other: 'Other',
};

export const CATEGORY_COLORS: Record<FeedbackCategory, string> = {
  bug: '#ef4444',
  feature_request: '#8b5cf6',
  ux_ui: '#f59e0b',
  performance: '#ec4899',
  pricing: '#14b8a6',
  documentation: '#6366f1',
  support: '#22c55e',
  other: '#64748b',
};

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
};

export const SENTIMENT_COLORS: Record<Sentiment, string> = {
  positive: '#22c55e',
  neutral: '#f59e0b',
  negative: '#ef4444',
};