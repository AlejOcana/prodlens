import { test, expect } from '@playwright/test';

test.describe('ProdLens - Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display main title', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('ProdLens');
  });

  test('should display subtitle', async ({ page }) => {
    await expect(page.locator('.dashboard-subtitle')).toContainText('AI-powered product feedback analysis');
  });

  test('should display overview stats card', async ({ page }) => {
    await expect(page.locator('.card-title:has-text("Overview")')).toBeVisible();
  });

  test('should display sources card', async ({ page }) => {
    await expect(page.locator('.card-title:has-text("Sources")')).toBeVisible();
  });

  test('should display recent feedback section', async ({ page }) => {
    await expect(page.locator('.card-title:has-text("Recent Feedback")')).toBeVisible();
  });

  test('should have analyze button', async ({ page }) => {
    await expect(page.locator('app-button:has-text("Analyze Feedback")')).toBeVisible();
  });

  test('should have source items', async ({ page }) => {
    const sourceItems = page.locator('.source-item');
    await expect(sourceItems.first()).toBeVisible();
  });

  test('should not allow text selection on source items', async ({ page }) => {
    const sourceItem = page.locator('.source-item').first();
    await expect(sourceItem).toHaveCSS('user-select', 'none');
  });

  test('should not allow text selection on feedback rows', async ({ page }) => {
    const feedbackRow = page.locator('.feedback-table-row').first();
    await expect(feedbackRow).toHaveCSS('user-select', 'none');
  });

  test('should navigate to analyze on button click', async ({ page }) => {
    await page.locator('app-button:has-text("Analyze Feedback")').click();
    await expect(page).toHaveURL('/analyze');
  });
});

test.describe('ProdLens - Analyzer', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/analyze');
  });

  test('should display title', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Analyze Feedback');
  });

  test('should display demo notice', async ({ page }) => {
    await expect(page.locator('.analyzer-demo-notice')).toContainText('demo mode');
  });

  test('should display textarea', async ({ page }) => {
    await expect(page.locator('textarea')).toBeVisible();
  });

  test('should display action buttons', async ({ page }) => {
    await expect(page.locator('app-button:has-text("Load Sample")')).toBeVisible();
    await expect(page.locator('app-button:has-text("Clear")')).toBeVisible();
    await expect(page.locator('app-button:has-text("Analyze")')).toBeVisible();
  });

  test('should have back button', async ({ page }) => {
    await expect(page.locator('app-button:has-text("Back")')).toBeVisible();
  });

  test('should navigate to dashboard on back click', async ({ page }) => {
    await page.locator('app-button:has-text("Back")').click();
    await expect(page).toHaveURL('/');
  });

  test('should populate textarea on Load Sample', async ({ page }) => {
    await page.locator('app-button:has-text("Load Sample")').click();
    await expect(page.locator('textarea')).not.toBeEmpty();
  });

  test('should clear textarea on Clear', async ({ page }) => {
    await page.locator('app-button:has-text("Load Sample")').click();
    await page.locator('app-button:has-text("Clear")').click();
    await expect(page.locator('textarea')).toBeEmpty();
  });

  test('should be disabled when empty', async ({ page }) => {
    const analyzeButton = page.locator('app-button:has-text("Analyze")');
    await expect(analyzeButton).toBeDisabled();
  });

  test('should navigate to results on Analyze', async ({ page }) => {
    await page.locator('app-button:has-text("Load Sample")').click();
    await page.locator('app-button:has-text("Analyze")').click();
    await expect(page).toHaveURL(/\/results\/.+/);
  });

  test('should display metrics section', async ({ page }) => {
    await expect(page.locator('.analyzer-metrics')).toBeVisible();
  });

  test('should show estimated cost', async ({ page }) => {
    await expect(page.locator('.metric-label:has-text("Estimated Cost")')).toBeVisible();
  });

  test('should show cache hit rate', async ({ page }) => {
    await expect(page.locator('.metric-label:has-text("Cache Hit")')).toBeVisible();
  });
});

test.describe('ProdLens - Results', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/results/test-123');
  });

  test('should display title', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Analysis Results');
  });

  test('should display summary section', async ({ page }) => {
    await expect(page.locator('.summary-title, .card-title')).toBeVisible();
  });

  test('should display pain points section', async ({ page }) => {
    await expect(page.locator('.results-section-title:has-text("Pain Points")')).toBeVisible();
  });

  test('should display recommendations section', async ({ page }) => {
    await expect(page.locator('.results-section-title:has-text("Recommended Actions")')).toBeVisible();
  });

  test('should display disclaimer', async ({ page }) => {
    await expect(page.locator('.results-disclaimer')).toContainText('AI-generated');
  });

  test('should have back button', async ({ page }) => {
    await expect(page.locator('app-button:has-text("Back")')).toBeVisible();
  });

  test('should navigate to dashboard on back click', async ({ page }) => {
    await page.locator('app-button:has-text("Back")').click();
    await expect(page).toHaveURL('/');
  });

  test('should show high priority recommendations', async ({ page }) => {
    await expect(page.locator('.recommendation--high, [class*="recommendation--high"]')).toBeVisible();
  });

  test('should show medium priority recommendations', async ({ page }) => {
    await expect(page.locator('.recommendation--medium, [class*="recommendation--medium"]')).toBeVisible();
  });
});

test.describe('ProdLens - Responsive', () => {
  test('should work on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should work on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should work on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
  });
});

test.describe('ProdLens - No Console Errors', () => {
  test('Dashboard should have no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const criticalErrors = errors.filter(e => 
      !e.includes('favicon') && 
      !e.includes('hydration') &&
      !e.includes('DevTools')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('Analyzer should have no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    await page.goto('/analyze');
    await page.waitForLoadState('networkidle');
    
    const criticalErrors = errors.filter(e => 
      !e.includes('favicon') && 
      !e.includes('hydration') &&
      !e.includes('DevTools')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('Results should have no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    await page.goto('/results/test-123');
    await page.waitForLoadState('networkidle');
    
    const criticalErrors = errors.filter(e => 
      !e.includes('favicon') && 
      !e.includes('hydration') &&
      !e.includes('DevTools')
    );
    expect(criticalErrors).toHaveLength(0);
  });
});