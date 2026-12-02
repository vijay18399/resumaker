import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object Model (POM) for Resumaker Main Page
 * Encapsulates selectors, locators, and user interactions cleanly.
 */
export class ResumakerPage {
  readonly page: Page;

  // Header Elements
  readonly header: Locator;
  readonly brandLogo: Locator;
  readonly downloadPdfBtn: Locator;

  // Desktop Preview Toolbar Elements
  readonly templateSelect: Locator;
  readonly stylePopoverBtn: Locator;
  readonly stylePopoverCard: Locator;

  // Sidebar Elements
  readonly sidebar: Locator;
  readonly navItems: Locator;
  readonly importInput: Locator;
  readonly exportJsonBtn: Locator;
  readonly addSectionBtn: Locator;
  readonly mobileManageBtn: Locator;

  // Form Panes
  readonly basicsForm: Locator;
  readonly workForm: Locator;
  readonly addPositionBtn: Locator;

  // Preview Elements
  readonly preview: Locator;
  readonly previewSvg: Locator;

  constructor(page: Page) {
    this.page = page;

    // Header
    this.header = page.locator('app-header');
    this.brandLogo = page.locator('.brand-logo');
    this.downloadPdfBtn = page.locator('button.btn-download');

    // Preview Toolbar (desktop preview)
    this.preview = page.locator('.desktop-preview');
    this.previewSvg = page.locator('.desktop-preview svg');
    this.templateSelect = this.preview.locator('select.theme-dropdown-select');
    this.stylePopoverBtn = this.preview.locator('#btn-open-style');
    this.stylePopoverCard = this.preview.locator('.style-popover-card');

    // Sidebar
    this.sidebar = page.locator('app-sidebar');
    this.navItems = page.locator('app-sidebar .nav-item');
    this.importInput = page.locator('app-sidebar .sidebar-io-actions input[type="file"]');
    this.exportJsonBtn = page.locator('app-sidebar .sidebar-io-actions button[title="Export JSON Resume"]');
    this.addSectionBtn = page.locator('app-sidebar .btn-add-section');
    this.mobileManageBtn = page.locator('app-sidebar .btn-mobile-manage');

    // Forms
    this.basicsForm = page.locator('app-basics-form');
    this.workForm = page.locator('app-work-form');
    this.addPositionBtn = page.locator('button.btn-nuxt-primary', { hasText: 'Add Position' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    await this.previewSvg.first().waitFor({ state: 'visible', timeout: 25000 });
  }

  async openStylePopover(): Promise<void> {
    if (!(await this.stylePopoverCard.isVisible())) {
      await this.stylePopoverBtn.click();
      await expect(this.stylePopoverCard).toBeVisible();
    }
  }

  async closeStylePopover(): Promise<void> {
    if (await this.stylePopoverCard.isVisible()) {
      await this.stylePopoverCard.locator('.btn-popover-close').click();
      await expect(this.stylePopoverCard).not.toBeVisible();
    }
  }

  async selectNavSection(sectionName: string): Promise<void> {
    const item = this.navItems.filter({ hasText: new RegExp(`^${sectionName}$`, 'i') }).first();
    await item.click();
  }

  async removeNavSection(sectionName: string): Promise<void> {
    const item = this.navItems.filter({ hasText: new RegExp(sectionName, 'i') }).first();
    await item.hover();
    await item.locator('button.btn-ctrl.remove').click({ force: true });
  }

  async fillFullName(name: string): Promise<void> {
    const nameInput = this.basicsForm.locator('input').first();
    await nameInput.fill(name);
  }

  async selectTemplate(templateId: string): Promise<void> {
    await this.templateSelect.selectOption(templateId);
    await this.previewSvg.first().waitFor({ state: 'visible', timeout: 20000 });
  }
}
