// Feedback Service - Data access layer
import { Injectable } from '@angular/core';
import { UserFeedback, FeedbackSource } from '../models';
import mockData from '../../data/mock-feedback.json';

@Injectable({
  providedIn: 'root',
})
export class FeedbackService {
  private feedbackCache: UserFeedback[] | null = null;

  getFeedback(): UserFeedback[] {
    if (!this.feedbackCache) {
      this.feedbackCache = mockData as UserFeedback[];
    }
    return this.feedbackCache;
  }

  getFeedbackById(id: string): UserFeedback | undefined {
    return this.getFeedback().find((f) => f.id === id);
  }

  getFeedbackByIds(ids: string[]): UserFeedback[] {
    const all = this.getFeedback();
    return ids.map((id) => all.find((f) => f.id === id)).filter((f): f is UserFeedback => !!f);
  }

  getFeedbackBySource(source: FeedbackSource): UserFeedback[] {
    return this.getFeedback().filter((f) => f.source === source);
  }

  getSourceStats(): Record<FeedbackSource, number> {
    const feedback = this.getFeedback();
    return {
      review: feedback.filter((f) => f.source === 'review').length,
      ticket: feedback.filter((f) => f.source === 'ticket').length,
      nps: feedback.filter((f) => f.source === 'nps').length,
      support: feedback.filter((f) => f.source === 'support').length,
      other: feedback.filter((f) => f.source === 'other').length,
    };
  }

  getTotalCount(): number {
    return this.getFeedback().length;
  }
}