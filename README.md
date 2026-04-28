# ProdLens — AI-Powered Product Feedback Analysis

> A senior-level case study demonstrating responsible LLM integration in real products.

## Overview

ProdLens is an internal tool for product and support teams that analyzes user feedback (reviews, tickets, NPS surveys, support comments) and generates actionable insights with:

- Category classification (bug, feature request, UX/UI, performance, pricing, documentation, support)
- Sentiment analysis with confidence scores
- Pain point extraction with frequency
- Prioritized recommendations based on data
- Cost and latency tracking

## Why This Project Demonstrates Seniority

Unlike generic chatbot demos, this project shows:

1. **Prompt engineering** — Versioned prompts with Zod validation
2. **Output validation** — Structured JSON guaranteed, not raw text
3. **Cost awareness** — Real-time cost estimation per request
4. **UX for AI** — Confidence indicators, uncertainty visible
5. **Fallback strategy** — Mock data when API unavailable
6. **Caching layer** — Reduces redundant API calls

## Tech Stack

- **Angular 21** (standalone components, signals)
- **TypeScript**
- **SCSS** with mixins
- **OpenAI API** (gpt-4o-mini)
- **Zod** for validation

## Quick Start

```bash
cd prodlens
pnpm install
pnpm start
```

Open http://localhost:4200

## Demo Mode

The app runs in demo mode without an API key. To configure OpenAI:

```bash
# Create .env file
echo "OPENAI_API_KEY=sk-your-key" > .env
```

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── models/          # TypeScript interfaces
│   │   └── services/       # LLM, Cache, Prompts, Metrics
│   ├── features/
│   │   ├── dashboard/    # Main dashboard
│   │   ├── analyzer/      # Feedback analysis
│   │   └── results/       # Analysis results
│   ├── shared/
│   │   └── components/    # Reusable UI
│   └── data/
│       └── mock-feedback.json
├── styles/
│   ├── _variables.scss   # Design tokens
│   └── _mixins.scss     # Responsive mixins
```

## Key Decisions

### Why gpt-4o-mini?
- Cost-effective for batch analysis
- Sufficient for classification tasks
- Fast response times

### Why In-Memory Cache?
- Simple for demo purposes
- Easy to understand
- Can upgrade to Redis later

### Why Zod Validation?
- Ensures prompt outputs are parseable
- Catches errors before UI
- Self-documenting schemas

## Metrics Tracked

- Average response time: <5s target
- Cost per analysis: <$0.02
- Cache hit rate: >30% target
- Valid output rate: >95%

## Learning Outcomes

This project demonstrates:

- Designing prompts for structured output
- Building validation layers
- Creating confidence indicators for AI outputs
- Managing API costs
- UX patterns for AI products

## License

MIT