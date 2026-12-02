import {
  Component,
  ChangeDetectionStrategy,
  inject,
  viewChild,
  ElementRef,
  afterNextRender,
  OnDestroy,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import Sortable from 'sortablejs';
import { ResumeStore } from '../../services/resume-store.service';
import { FormInputComponent } from '../ui/form-input.component';
import { SectionTitleComponent } from '../ui/section-title.component';
import { FormAccordionItemComponent } from '../ui/form-accordion-item.component';

@Component({
  selector: 'app-work-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="work">
        <button type="button" class="btn-nuxt-primary" (click)="onAddWork()">
          + Add Position
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (job of store.work(); track job.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="job.id">
            <app-form-accordion-item
              [title]="job.name || job.position || 'New Position'"
              [isOpen]="openItemId() === job.id"
              (isOpenChange)="onToggleItem(job.id!, $event)"
              (delete)="store.removeWork(job.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Job Title"
                  placeholder="e.g. Senior Frontend Engineer"
                  [value]="job.position || ''"
                  (valueChange)="store.updateWork(job.id!, { position: $event })"
                />

                <app-form-input
                  label="Company / Employer"
                  placeholder="e.g. Google, Stripe, Acme Corp"
                  [value]="job.name || ''"
                  (valueChange)="store.updateWork(job.id!, { name: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Start Date"
                    placeholder="e.g. Oct 2022"
                    [value]="job.startDate || ''"
                    (valueChange)="store.updateWork(job.id!, { startDate: $event })"
                  />

                  <app-form-input
                    label="End Date"
                    placeholder="e.g. Present, or Nov 2024"
                    [value]="job.endDate || ''"
                    (valueChange)="store.updateWork(job.id!, { endDate: $event })"
                  />
                </div>

                <div class="form-row-grid">
                  <app-form-input
                    label="Location"
                    placeholder="e.g. San Francisco, CA (Remote)"
                    [value]="job.location || ''"
                    (valueChange)="store.updateWork(job.id!, { location: $event })"
                  />

                  <app-form-input
                    label="Company URL"
                    kind="url"
                    placeholder="https://company.com"
                    [value]="job.url || ''"
                    (valueChange)="store.updateWork(job.id!, { url: $event })"
                  />
                </div>

                <app-form-input
                  label="Key Achievements & Responsibilities"
                  kind="bullets"
                  [rows]="5"
                  placeholder="• Architected micro-frontend platform saving 200ms TTFB\n• Mentored 4 engineers and drove TypeScript adoption"
                  helpText="One bullet point per line."
                  [bulletsValue]="job.highlights || []"
                  (bulletsValueChange)="store.updateWork(job.id!, { highlights: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class WorkFormComponent implements OnDestroy {
  readonly store = inject(ResumeStore);
  readonly sortableList = viewChild<ElementRef<HTMLElement>>('sortableList');
  readonly openItemId = signal<string | null>(null);

  private sortableInstance: Sortable | null = null;

  constructor() {
    // Open the first item by default if available
    const initialList = this.store.work();
    if (initialList.length > 0 && initialList[0].id) {
      this.openItemId.set(initialList[0].id);
    }

    afterNextRender(() => {
      this.initSortable();
    });
  }

  ngOnDestroy(): void {
    if (this.sortableInstance) {
      this.sortableInstance.destroy();
      this.sortableInstance = null;
    }
  }

  onToggleItem(id: string, isOpen: boolean): void {
    this.openItemId.set(isOpen ? id : null);
  }

  onAddWork(): void {
    this.store.addWork();
    // Open newly added item
    const latest = this.store.work()[this.store.work().length - 1];
    if (latest?.id) {
      this.openItemId.set(latest.id);
    }
  }

  formatDates(start?: string, end?: string): string {
    if (!start && !end) return '';
    if (start && !end) return start;
    if (!start && end) return end;
    return `${start} – ${end}`;
  }

  private initSortable(): void {
    const el = this.sortableList()?.nativeElement;
    if (!el || this.sortableInstance) return;

    this.sortableInstance = new Sortable(el, {
      animation: 200,
      handle: '.accordion-drag-handle',
      forceFallback: true,
      fallbackOnBody: true,
      fallbackTolerance: 2,
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      onEnd: (evt) => {
        const oldIdx = evt.oldIndex;
        const newIdx = evt.newIndex;
        if (oldIdx !== undefined && newIdx !== undefined && oldIdx !== newIdx) {
          this.store.reorderCollectionItems('work', oldIdx, newIdx);
        }
      }
    });
  }
}
