// Analysis model - Domain entity

export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface AnalysisRun {
  id: string;
  feedbackIds: string[];
  status: AnalysisStatus;
  startedAt: string;
  completedAt?: string;
  cost?: number;
  tokens?: number;
  summary?: string;
  painPoints?: PainPoint[];
  recommendations?: Recommendation[];
}

export interface PainPoint {
  topic: string;
  frequency: number;
  evidence: string;
}

export interface Recommendation {
  action: string;
  priority: 'high' | 'medium' | 'low';
  justification: string;
}

export interface AnalysisMetrics {
  id: string;
  runId: string;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  latencyMs: number;
  cacheHit: boolean;
  costCents?: number;
}

export interface FeedbackAnalysisResult {
  feedbackId: string;
  content: string;
  category: string;
  categoryConfidence: number;
  sentiment: string;
  sentimentScore: number;
}

export interface BatchAnalysisResult {
  run: AnalysisRun;
  individual: FeedbackAnalysisResult[];
  metrics: AnalysisMetrics;
}