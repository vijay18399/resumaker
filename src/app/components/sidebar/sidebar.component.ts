import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  inject,
  signal,
  viewChild,
  ElementRef,
  afterNextRender,
  OnDestroy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import Sortable from 'sortablejs';
import { FormSection, NavSectionItem } from '../../services/resume-store.service';
export type { NavSectionItem };

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./sidebar.component.scss'],
  template: `
    <nav class="form-sidenav">
      <!-- Scrollable Sections Area -->
      <div class="sidenav-scrollable"
        #chipsScroller
        (wheel)="onChipsWheel($event)"
        (pointerdown)="onChipsPointerDown($event)"
        (click)="onChipsClickCapture($event)">
        <div class="sidenav-header">
          <span class="sidenav-title">Sections</span>
        </div>

        <div class="sidenav-list" #sortableList>
          @for (sec of sections(); track sec.id; let idx = $index) {
            <div class="nav-item"
              [attr.data-id]="sec.id"
              [class.active]="activeSection() === sec.id"
              [class.is-hidden]="hiddenSections()[sec.id]"
              [class.is-locked]="sec.id === 'basics'"
              (click)="onChipClick(sec.id)">

              <!-- 6-dot drag handle for reorderable items, lock icon for Basics -->
              @if (sec.id !== 'basics') {
                <span class="drag-handle" title="Drag to reorder section" (click)="$event.stopPropagation()">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="8.5" cy="6" r="1.5"/>
                    <circle cx="15.5" cy="6" r="1.5"/>
                    <circle cx="8.5" cy="12" r="1.5"/>
                    <circle cx="15.5" cy="12" r="1.5"/>
                    <circle cx="8.5" cy="18" r="1.5"/>
                    <circle cx="15.5" cy="18" r="1.5"/>
                  </svg>
                </span>
              } @else {
                <span class="lock-handle" title="Required section (fixed at top)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="5" y="11" width="14" height="10" rx="2"/>
                    <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
                  </svg>
                </span>
              }
              
              <span class="nav-label">{{ sec.label }}</span>

              <!-- Actions (Remove from flow) -->
              <div class="item-controls" (click)="$event.stopPropagation()">
                @if (sec.id !== 'basics') {
                  <button type="button" class="btn-ctrl remove"
                    (click)="removeSection.emit(sec.id)"
                    title="Remove from flow">
                    ✕
                  </button>
                }
              </div>
            </div>
          }
        </div>

        <!-- Add Section Button (Desktop) -->
        @if (availableSections().length > 0) {
          <div class="add-section-wrapper">
            <button type="button" class="btn-add-section" (click)="openAddModal()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="plus-icon">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span>Add Section</span>
            </button>
          </div>
        }
      </div>

      <!-- Pinned Mobile Manage Sections Trigger (hidden on desktop) -->
      <div class="mobile-manage-wrapper">
        <button
          type="button"
          class="btn-mobile-manage"
          (click)="openManageModal()"
          title="Reorder, remove, or add sections">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="manage-icon">
            <line x1="4" y1="21" x2="4" y2="14"></line>
            <line x1="4" y1="10" x2="4" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12" y2="3"></line>
            <line x1="20" y1="21" x2="20" y2="16"></line>
            <line x1="20" y1="12" x2="20" y2="3"></line>
            <line x1="1" y1="14" x2="7" y2="14"></line>
            <line x1="9" y1="8" x2="15" y2="8"></line>
            <line x1="17" y1="16" x2="23" y2="16"></line>
          </svg>
          <span>Manage</span>
        </button>
      </div>

      <!-- Fixed Sidebar Footer Actions (Import / Export JSON) -->
      <div class="sidebar-io-actions">
        <label class="btn-sidebar-io" title="Import Resume Data from JSON">
          <input
            type="file"
            accept=".json,application/json"
            (change)="onFileSelected($event)"
            style="display: none;"
          />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          <span>Import</span>
        </label>

        <button
          type="button"
          class="btn-sidebar-io"
          (click)="exportJson.emit()"
          title="Export JSON Resume">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>Export</span>
        </button>
      </div>

      <!-- Resumake-Style Add Section Modal Dialog -->
      @if (isAddModalOpen()) {
        <div class="modal-backdrop" (click)="closeAddModal()">
          <div class="add-section-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2 class="modal-title">Add a section</h2>
              <button type="button" class="btn-modal-close" (click)="closeAddModal()" title="Close">
                ✕
              </button>
            </div>
            <p class="modal-subtitle">Choose a section to include in your resume.</p>

            <div class="modal-section-grid">
              @for (item of availableSections(); track item.id) {
                <button type="button" class="modal-section-card" (click)="onSelectSection(item.id)">
                  <div class="card-icon" [innerHTML]="sanitizeIcon(item.iconSvg)"></div>
                  <div class="card-text">
                    <span class="card-title">{{ item.label }}</span>
                    @if (item.description) {
                      <span class="card-desc">{{ item.description }}</span>
                    }
                  </div>
                  <span class="card-add-badge">+ Add</span>
                </button>
              }
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-modal-cancel" (click)="closeAddModal()">
                Cancel
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Mobile Manage Sections Modal (Reorder, Remove, Add & JSON I/O) -->
      @if (isManageModalOpen()) {
        <div class="modal-backdrop" (click)="closeManageModal()">
          <div class="add-section-modal manage-sections-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2 class="modal-title">Manage Sections</h2>
              <button type="button" class="btn-modal-close" (click)="closeManageModal()" title="Close">
                ✕
              </button>
            </div>
            <p class="modal-subtitle">Reorder, remove, or add sections to your resume.</p>

            <div class="manage-modal-body">
              <div class="manage-group-label">Active Sections</div>
              <div class="manage-section-list">
                @for (sec of sections(); track sec.id; let idx = $index) {
                  <div class="manage-section-row" [class.is-active]="activeSection() === sec.id">
                    <button
                      type="button"
                      class="manage-row-select"
                      (click)="onJumpToSection(sec.id)">
                      <span class="manage-row-name">{{ sec.label }}</span>
                      @if (sec.id === 'basics') {
                        <span class="manage-required-badge">Required</span>
                      }
                    </button>

                    @if (sec.id !== 'basics') {
                      <div class="manage-row-actions">
                        <button
                          type="button"
                          class="btn-manage-action"
                          [disabled]="idx <= 1"
                          (click)="moveSection.emit({ id: sec.id, direction: 'up' })"
                          title="Move section up"
                          aria-label="Move section up">
                          ↑
                        </button>
                        <button
                          type="button"
                          class="btn-manage-action"
                          [disabled]="idx === sections().length - 1"
                          (click)="moveSection.emit({ id: sec.id, direction: 'down' })"
                          title="Move section down"
                          aria-label="Move section down">
                          ↓
                        </button>
                        <button
                          type="button"
                          class="btn-manage-action btn-remove"
                          (click)="removeSection.emit(sec.id)"
                          title="Remove section"
                          aria-label="Remove section">
                          ✕
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>

              @if (availableSections().length > 0) {
                <div class="manage-group-label manage-add-heading">Add Section</div>
                <div class="modal-section-grid manage-add-grid">
                  @for (item of availableSections(); track item.id) {
                    <button type="button" class="modal-section-card" (click)="addSection.emit(item.id)">
                      <div class="card-icon" [innerHTML]="sanitizeIcon(item.iconSvg)"></div>
                      <div class="card-text">
                        <span class="card-title">{{ item.label }}</span>
                        @if (item.description) {
                          <span class="card-desc">{{ item.description }}</span>
                        }
                      </div>
                      <span class="card-add-badge">+ Add</span>
                    </button>
                  }
                </div>
              }
            </div>

            <div class="modal-footer manage-modal-footer">
              <div class="manage-io-group">
                <label class="btn-modal-io" title="Import Resume Data from JSON">
                  <input
                    type="file"
                    accept=".json,application/json"
                    (change)="onFileSelected($event); closeManageModal()"
                    style="display: none;"
                  />
                  <span>Import JSON</span>
                </label>
                <button
                  type="button"
                  class="btn-modal-io"
                  (click)="exportJson.emit(); closeManageModal()">
                  <span>Export JSON</span>
                </button>
              </div>
              <button type="button" class="btn-modal-done" (click)="closeManageModal()">
                Done
              </button>
            </div>
          </div>
        </div>
      }
    </nav>
  `
})
export class SidebarComponent implements OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);

  readonly sections = input.required<NavSectionItem[]>();
  readonly availableSections = input<NavSectionItem[]>([]);
  readonly activeSection = input.required<FormSection>();
  readonly hiddenSections = input.required<Record<string, boolean | undefined>>();

  readonly selectSection = output<FormSection>();
  readonly moveSection = output<{ id: FormSection; direction: 'up' | 'down' }>();
  readonly reorderSection = output<{ fromIndex: number; toIndex: number }>();
  readonly addSection = output<FormSection>();
  readonly removeSection = output<FormSection>();
  readonly importJson = output<File>();
  readonly exportJson = output<void>();

  readonly isAddModalOpen = signal<boolean>(false);
  readonly isManageModalOpen = signal<boolean>(false);
  readonly sortableList = viewChild<ElementRef<HTMLElement>>('sortableList');
  readonly chipsScroller = viewChild<ElementRef<HTMLElement>>('chipsScroller');

  private sortableInstance: Sortable | null = null;
  private readonly iconCache = new Map<string, SafeHtml>();
  private dragStartX = 0;
  private dragStartScrollLeft = 0;
  private isMouseDragging = false;
  private didDragScroll = false;
  private removeDragListeners: (() => void) | null = null;

  constructor() {
    afterNextRender(() => {
      this.initSortable();
    });
  }

  ngOnDestroy(): void {
    this.cleanupMouseDrag();
    if (this.sortableInstance) {
      this.sortableInstance.destroy();
      this.sortableInstance = null;
    }
  }

  private isHorizontalMode(el: HTMLElement): boolean {
    return el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'auto';
  }

  onChipsWheel(event: WheelEvent): void {
    const el = this.chipsScroller()?.nativeElement;
    if (!el || !this.isHorizontalMode(el)) return;
    // Translate vertical wheel scroll into horizontal scroll when strip overflows horizontally
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && event.deltaY !== 0) {
      el.scrollLeft += event.deltaY;
      event.preventDefault();
    }
  }

  onChipsPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const el = this.chipsScroller()?.nativeElement;
    if (!el || !this.isHorizontalMode(el)) return;

    this.cleanupMouseDrag();
    this.isMouseDragging = true;
    this.didDragScroll = false;
    this.dragStartX = event.clientX;
    this.dragStartScrollLeft = el.scrollLeft;

    const onMove = (moveEvent: PointerEvent) => {
      if (!this.isMouseDragging) return;
      const dx = moveEvent.clientX - this.dragStartX;
      if (!this.didDragScroll && Math.abs(dx) > 5) {
        this.didDragScroll = true;
      }
      if (this.didDragScroll) {
        el.scrollLeft = this.dragStartScrollLeft - dx;
      }
    };

    const onUp = () => {
      const dragged = this.didDragScroll;
      this.cleanupMouseDrag();
      if (dragged) {
        this.didDragScroll = true;
        setTimeout(() => {
          this.didDragScroll = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    this.removeDragListeners = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }

  onChipsClickCapture(event: MouseEvent): void {
    if (this.didDragScroll) {
      event.stopPropagation();
      event.preventDefault();
      this.didDragScroll = false;
    }
  }

  onChipClick(id: FormSection): void {
    if (this.didDragScroll) return;
    this.selectSection.emit(id);
    this.scrollChipIntoView(id);
  }

  openAddModal(): void {
    this.isAddModalOpen.set(true);
  }

  closeAddModal(): void {
    this.isAddModalOpen.set(false);
  }

  openManageModal(): void {
    this.isManageModalOpen.set(true);
  }

  closeManageModal(): void {
    this.isManageModalOpen.set(false);
  }

  onJumpToSection(id: FormSection): void {
    this.selectSection.emit(id);
    this.closeManageModal();
    requestAnimationFrame(() => this.scrollChipIntoView(id));
  }

  onSelectSection(id: FormSection): void {
    this.addSection.emit(id);
    this.closeAddModal();
    requestAnimationFrame(() => this.scrollChipIntoView(id));
  }

  private scrollChipIntoView(id: FormSection): void {
    const el = this.chipsScroller()?.nativeElement;
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    const chip = el.querySelector<HTMLElement>(`.nav-item[data-id="${id}"]`);
    chip?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }

  private cleanupMouseDrag(): void {
    this.isMouseDragging = false;
    this.removeDragListeners?.();
    this.removeDragListeners = null;
  }

  private initSortable(): void {
    const el = this.sortableList()?.nativeElement;
    if (!el || this.sortableInstance) return;

    this.sortableInstance = new Sortable(el, {
      animation: 200,
      handle: '.drag-handle',
      filter: '.is-locked',
      preventOnFilter: false,
      forceFallback: true,       // Bypasses browser native DnD image bug where elements turn invisible
      fallbackClass: 'sortable-fallback-drag',
      fallbackOnBody: true,      // Ensures drag preview is never clipped by sidebar overflow
      fallbackTolerance: 2,      // Prevents accidental drags on quick clicks
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      onMove: (evt) => {
        // Do not allow dragging anything above or before the locked Basics section
        return !evt.related.classList.contains('is-locked');
      },
      onEnd: (evt) => {
        const oldIdx = evt.oldIndex;
        const newIdx = evt.newIndex;
        if (oldIdx !== undefined && newIdx !== undefined && oldIdx !== newIdx) {
          // Never allow dropping at index 0 (Basics)
          const targetIndex = Math.max(1, newIdx);
          this.reorderSection.emit({
            fromIndex: oldIdx,
            toIndex: targetIndex
          });
        }
      }
    });
  }

  sanitizeIcon(svg: string): SafeHtml {
    let safe = this.iconCache.get(svg);
    if (!safe) {
      safe = this.sanitizer.bypassSecurityTrustHtml(svg);
      this.iconCache.set(svg, safe);
    }
    return safe;
  }

  onAddSection(id: FormSection): void {
    this.onSelectSection(id);
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (inputEl.files && inputEl.files.length > 0) {
      this.importJson.emit(inputEl.files[0]);
      inputEl.value = ''; // Reset input to allow re-importing same file
    }
  }
}
