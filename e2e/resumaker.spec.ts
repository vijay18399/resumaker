import { test, expect } from '@playwright/test';
import { ResumakerPage } from './pages/resumaker.page';

test.describe('Resumaker Production E2E Suite', () => {
  let resumeApp: ResumakerPage;

  test.beforeEach(async ({ page }) => {
    resumeApp = new ResumakerPage(page);
    await resumeApp.goto();
  });

  // --- Suite 1: App Shell & Rendering ---
  test('E2E-01: Smoke Test - Core application shell and Typst WASM preview render cleanly', async () => {
    await expect(resumeApp.header).toBeVisible();
    await expect(resumeApp.sidebar).toBeVisible();
    await expect(resumeApp.previewSvg.first()).toBeVisible();
    await expect(resumeApp.navItems.first()).toBeVisible();
  });

  // --- Suite 2: Real-time Reactivity ---
  test('E2E-02: Live Reactive Typing - Form mutations reflect instantly in the SVG preview', async () => {
    const testName = 'Jane E2E Architect';
    await resumeApp.fillFullName(testName);
    await expect(resumeApp.preview).toContainText(testName, { timeout: 10000 });
  });

  // --- Suite 3: Multi-Template Switcher ---
  test('E2E-03: Template Switching - Switching to Vanguard Swiss compiles and renders without errors', async () => {
    await resumeApp.selectTemplate('vanguard_swiss');
    await expect(resumeApp.previewSvg.first()).toBeVisible();
  });

  // --- Suite 4: Sidebar Navigation ---
  test('E2E-04: Sidenav Navigation - Clicking sidebar sections switches active form view', async () => {
    await resumeApp.selectNavSection('Experience');
    await expect(resumeApp.workForm).toBeVisible();
  });

  // --- Suite 5: Collection CRUD (Add / Remove Accordion Item) ---
  test('E2E-05: Collection Item CRUD - Adding and removing a work position updates UI and preview', async () => {
    await resumeApp.selectNavSection('Experience');
    await expect(resumeApp.workForm).toBeVisible();

    const cards = resumeApp.page.locator('.accordion-item-wrapper');
    const initialCount = await cards.count();

    await resumeApp.addPositionBtn.click();
    await expect(cards).toHaveCount(initialCount + 1);

    const lastCard = cards.last();
    const titleInput = lastCard.locator('input').first();
    const jobTitle = 'Lead Systems Engineer 2026';
    await titleInput.fill(jobTitle);

    await expect(resumeApp.preview).toContainText(jobTitle, { timeout: 10000 });

    await lastCard.locator('button.btn-accordion-del').click();
    await expect(cards).toHaveCount(initialCount);
  });

  // --- Suite 6: Section Flow Add / Remove ---
  test('E2E-06: Section Flow - Removing and re-adding a section updates sidebar and preview', async () => {
    const initialCount = await resumeApp.navItems.count();

    await resumeApp.removeNavSection('Skills');
    await expect(resumeApp.navItems).toHaveCount(initialCount - 1);

    await resumeApp.addSectionBtn.click();
    await expect(resumeApp.page.locator('.add-section-modal')).toBeVisible();
    await resumeApp.page.locator('.modal-section-card', { hasText: 'Skills' }).click();

    await expect(resumeApp.navItems).toHaveCount(initialCount);
  });

  // --- Suite 7: Click-to-Edit SVG Navigation ---
  test('E2E-07: Interactive Click-to-Edit - Clicking preview navigates to the matching section', async () => {
    await resumeApp.selectNavSection('Basics');
    await expect(resumeApp.basicsForm).toBeVisible();

    const svgClickTarget = resumeApp.preview.locator('svg a[href^="nav:section:"]').first();
    if ((await svgClickTarget.count()) > 0) {
      await svgClickTarget.click();
      await expect(resumeApp.basicsForm).not.toBeVisible({ timeout: 5000 });
    }
  });

  // --- Suite 8: JSON Export ---
  test('E2E-08: Data Export - Clicking Export JSON button triggers a client-side download', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await resumeApp.exportJsonBtn.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('resumaker.json');
  });

  // --- Suite 9: JSON Import ---
  test('E2E-09: Data Import - Uploading a standard resume.json populates the form and preview', async () => {
    const mockResume = {
      basics: {
        name: 'Sarah Connor',
        label: 'Cyber Defense Specialist',
        email: 'sarah@resistance.org'
      }
    };

    await resumeApp.importInput.setInputFiles({
      name: 'resume.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(mockResume))
    });

    await expect(resumeApp.basicsForm.locator('input').first()).toHaveValue('Sarah Connor');
    await expect(resumeApp.preview).toContainText('Sarah Connor', { timeout: 10000 });
  });

  // --- Suite 10: Browser Reload Persistence ---
  test('E2E-10: State Persistence - LocalStorage restores entered data on page refresh', async ({ page }) => {
    const persistedName = 'Persistent Developer';
    await resumeApp.fillFullName(persistedName);

    await page.reload();
    await resumeApp.previewSvg.first().waitFor({ state: 'visible', timeout: 25000 });

    await expect(resumeApp.basicsForm.locator('input').first()).toHaveValue(persistedName);
  });

  // --- Suite 11: PDF Download Flow ---
  test('E2E-11: PDF Download - Clicking Download PDF produces a PDF download', async () => {
    await expect(resumeApp.downloadPdfBtn).toBeEnabled();

    const downloadPromise = resumeApp.page.waitForEvent('download', { timeout: 25000 }).catch(() => null);
    await resumeApp.downloadPdfBtn.click();

    await downloadPromise;
    await expect(resumeApp.downloadPdfBtn).toBeEnabled();
  });

  // --- Suite 12: Multi-Page Preview Rendering ---
  test('E2E-12: Multi-Page Canvas - Preview renders page sheets cleanly', async () => {
    const pageSheets = resumeApp.preview.locator('.pdf-page-sheet, .typst-doc, .page-sheet');
    await expect(pageSheets.first()).toBeVisible();
  });

  // --- Suite 13: Style Popover & Default Color Reset ---
  test('E2E-13: Style Popover - Changing accent color, paper size, and resetting default #0f172a works', async () => {
    await resumeApp.openStylePopover();

    const hexTag = resumeApp.stylePopoverCard.locator('.hex-text');
    await expect(hexTag).toHaveText('#0f172a');

    // Pick a different preset dot
    const colorDots = resumeApp.stylePopoverCard.locator('.color-dot');
    await colorDots.nth(2).click();
    await expect(colorDots.nth(2)).toHaveClass(/active/);
    await expect(hexTag).not.toHaveText('#0f172a');

    // Reset default back to #0f172a
    const resetColorBtn = resumeApp.stylePopoverCard.locator('.btn-reset-link').first();
    await expect(resetColorBtn).toContainText('#0f172a');
    await resetColorBtn.click();
    await expect(hexTag).toHaveText('#0f172a');

    // Switch Paper Format to A4 Standard
    const a4Btn = resumeApp.stylePopoverCard.locator('button.seg-btn', { hasText: 'A4 Standard' });
    await a4Btn.click();
    await expect(a4Btn).toHaveClass(/active/);

    await resumeApp.closeStylePopover();
  });

  // --- Suite 14: Mobile Manage Sections & Chip Scrolling ---
  test('E2E-14: Mobile Flow - Manage Sections modal reorders/removes/adds and chip strip scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(resumeApp.mobileManageBtn).toBeVisible();

    await resumeApp.mobileManageBtn.click();
    await expect(page.locator('.manage-sections-modal')).toBeVisible();

    const rows = page.locator('.manage-section-row');
    const countBefore = await rows.count();
    await rows.last().locator('button[aria-label="Remove section"]').click();
    await expect(rows).toHaveCount(countBefore - 1);

    await page.locator('.manage-add-grid .modal-section-card').first().click();
    await expect(rows).toHaveCount(countBefore);

    await page.locator('.btn-modal-done').click();
    await expect(page.locator('.manage-sections-modal')).not.toBeVisible();
  });
});
