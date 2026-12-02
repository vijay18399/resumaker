import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  inject,
  computed,
  ElementRef,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SafeHtml } from '@angular/platform-browser';
import { TemplateMetadata } from '../../models/resume.model';
import { ResumeStore } from '../../services/resume-store.service';
import {
  COLOR_PRESETS,
  TEMPLATE_DEFAULT_COLORS,
  PaperSize,
  DocumentDensity
} from '../../models/template-config.model';

@Component({
  selector: 'app-preview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./preview.component.scss'],
  template: `
    <div class="preview-pane">
      <!-- Preview Toolbar with Template Selector, Style Popover & Fullscreen Toggle -->
      <div class="preview-toolbar">
        <div class="toolbar-left">
          <!-- Template Dropdown Selector -->
          <div class="template-selector-wrap">
            <svg class="template-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <select
              class="theme-dropdown-select"
              [ngModel]="selectedTemplateId()"
              (ngModelChange)="templateChange.emit($event)">
              @for (tmpl of templates(); track tmpl.id) {
                <option [value]="tmpl.id">{{ tmpl.name }}</option>
              }
            </select>
          </div>

          <!-- Style Toggle Button & Popover -->
          <div class="style-popover-container">
            <button
              type="button"
              class="btn-style-popover"
              id="btn-open-style"
              [class.active]="isStyleOpen()"
              (click)="toggleStylePopover($event)"
              title="Customize Accent Color, Paper Size, & Density">
              <span class="swatch-indicator" [style.background-color]="currentColor()"></span>
              <span class="style-label">Style</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="chevron-icon">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            <!-- Clean, Compact Popover (~290px) -->
            @if (isStyleOpen()) {
              <div class="style-popover-card" (click)="$event.stopPropagation()">
                <!-- Popover Header -->
                <div class="popover-header">
                  <span class="popover-title">Template Styling</span>
                  <button type="button" class="btn-popover-close" (click)="isStyleOpen.set(false)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                </div>

                <!-- 1. Accent Color -->
                <div class="popover-section">
                  <div class="section-row-header">
                    <label class="section-label">Accent Color</label>
                    <button
                      type="button"
                      class="btn-reset-link"
                      (click)="resetColorToTemplateDefault()">
                      Reset default ({{ templateDefaultColor() }})
                    </button>
                  </div>

                  <div class="color-palette-row">
                    @for (preset of colorPresets; track preset.hex) {
                      <button
                        type="button"
                        class="color-dot"
                        [style.background-color]="preset.hex"
                        [class.active]="currentColor().toLowerCase() === preset.hex.toLowerCase()"
                        (click)="setAccentColor(preset.hex)"
                        [title]="preset.name">
                        @if (currentColor().toLowerCase() === preset.hex.toLowerCase()) {
                          <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" class="dot-check">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        }
                      </button>
                    }

                    <!-- Native Picker -->
                    <label class="custom-color-picker-label" title="Pick custom color">
                      <input
                        type="color"
                        class="native-picker"
                        [value]="currentColor()"
                        (change)="onCustomColorChange($event)"
                      />
                      <span class="picker-plus">+</span>
                    </label>
                  </div>
                  <div class="color-hex-row">
                    <span class="hex-text">{{ currentColor() }}</span>
                  </div>
                </div>

                <!-- 2. Paper Size Toggle -->
                <div class="popover-section">
                  <label class="section-label">Paper Format</label>
                  <div class="segmented-control">
                    <button
                      type="button"
                      class="seg-btn"
                      [class.active]="currentPaperSize() === 'us-letter'"
                      (click)="setPaperSize('us-letter')">
                      US Letter
                    </button>
                    <button
                      type="button"
                      class="seg-btn"
                      [class.active]="currentPaperSize() === 'a4'"
                      (click)="setPaperSize('a4')">
                      A4 Standard
                    </button>
                  </div>
                </div>

                <!-- 3. Document Density Toggle -->
                <div class="popover-section">
                  <label class="section-label">Layout Density</label>
                  <div class="segmented-control">
                    <button
                      type="button"
                      class="seg-btn"
                      [class.active]="currentDensity() === 'compact'"
                      (click)="setDensity('compact')">
                      Compact
                    </button>
                    <button
                      type="button"
                      class="seg-btn"
                      [class.active]="currentDensity() === 'normal'"
                      (click)="setDensity('normal')">
                      Normal
                    </button>
                    <button
                      type="button"
                      class="seg-btn"
                      [class.active]="currentDensity() === 'relaxed'"
                      (click)="setDensity('relaxed')">
                      Relaxed
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>

        <div class="toolbar-actions">
          <!-- Expand / Collapse Fullscreen Preview Toggle Button -->
          <button type="button" class="btn-preview-action expand-toggle" (click)="toggleExpand.emit()" [title]="isExpanded() ? 'Show Editor' : 'Fullscreen Resume Preview'">
            @if (!isExpanded()) {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="15 3 21 3 21 9"></polyline>
                <polyline points="9 21 3 21 3 15"></polyline>
                <line x1="21" y1="3" x2="14" y2="10"></line>
                <line x1="3" y1="21" x2="10" y2="14"></line>
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="4 14 10 14 10 20"></polyline>
                <polyline points="20 10 14 10 14 4"></polyline>
                <line x1="14" y1="10" x2="21" y2="3"></line>
                <line x1="3" y1="21" x2="10" y2="14"></line>
              </svg>
            }
            <span class="action-label">{{ isExpanded() ? 'Exit Fullscreen' : 'Fullscreen' }}</span>
          </button>
        </div>
      </div>

      <!-- Live PDF / SVG Pages Display -->
      <div class="preview-canvas-container" (click)="canvasClick.emit($event)">
        @for (pageHtml of renderedPages(); track $index) {
          <div class="page-wrapper">
            @if ($index > 0) {
              <div class="page-break-divider">
                <span>Page {{ $index + 1 }}</span>
              </div>
            }
            <div class="pdf-page-sheet" [innerHTML]="pageHtml"></div>
          </div>
        }
      </div>
    </div>
  `
})
export class PreviewComponent {
  private readonly elementRef = inject(ElementRef);
  readonly store = inject(ResumeStore);

  readonly renderedPages = input.required<SafeHtml[]>();
  readonly templates = input<TemplateMetadata[]>([]);
  readonly selectedTemplateId = input<string>('modern');
  readonly isExpanded = input<boolean>(false);

  readonly templateChange = output<string>();
  readonly canvasClick = output<MouseEvent>();
  readonly toggleExpand = output<void>();

  readonly isStyleOpen = signal<boolean>(false);
  readonly colorPresets = COLOR_PRESETS;

  readonly currentColor = computed(() => this.store.templateConfig().accentColor || this.templateDefaultColor());
  readonly templateDefaultColor = computed(() => {
    const tmplId = this.selectedTemplateId();
    return TEMPLATE_DEFAULT_COLORS[tmplId] || '#0f172a';
  });
  readonly currentPaperSize = computed(() => this.store.templateConfig().paperSize || 'us-letter');
  readonly currentDensity = computed(() => this.store.templateConfig().density || 'normal');

  toggleStylePopover(event: Event): void {
    event.stopPropagation();
    this.isStyleOpen.update(v => !v);
  }

  setAccentColor(hex: string): void {
    this.store.updateTemplateConfig({ accentColor: hex });
  }

  resetColorToTemplateDefault(): void {
    this.setAccentColor(this.templateDefaultColor());
  }

  onCustomColorChange(e: Event): void {
    const hex = (e.target as HTMLInputElement).value;
    if (hex) {
      this.setAccentColor(hex);
    }
  }

  setPaperSize(paperSize: PaperSize): void {
    this.store.updateTemplateConfig({ paperSize });
  }

  setDensity(density: DocumentDensity): void {
    this.store.updateTemplateConfig({ density });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isStyleOpen.set(false);
    }
  }
}
