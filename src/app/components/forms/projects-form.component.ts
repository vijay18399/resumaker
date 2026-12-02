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
  selector: 'app-projects-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="projects">
        <button type="button" class="btn-nuxt-primary" (click)="onAddProject()">
          + Add Project
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (proj of store.projects(); track proj.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="proj.id">
            <app-form-accordion-item
              [title]="proj.name || 'New Project'"
              [isOpen]="openItemId() === proj.id"
              (isOpenChange)="onToggleItem(proj.id!, $event)"
              (delete)="store.removeProject(proj.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Project Title"
                  placeholder="e.g. Distributed Task Queue, Neural Search CLI"
                  [value]="proj.name || ''"
                  (valueChange)="store.updateProject(proj.id!, { name: $event })"
                />

                <app-form-input
                  label="Short Description / Tagline"
                  placeholder="e.g. High-throughput distributed task scheduling framework built in Go"
                  [value]="proj.description || ''"
                  (valueChange)="store.updateProject(proj.id!, { description: $event })"
                />

                <app-form-input
                  label="Project URL"
                  kind="url"
                  placeholder="https://myproject.com or https://github.com/..."
                  [value]="proj.url || ''"
                  (valueChange)="store.updateProject(proj.id!, { url: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Start Date"
                    placeholder="e.g. Jan 2024"
                    [value]="proj.startDate || ''"
                    (valueChange)="store.updateProject(proj.id!, { startDate: $event })"
                  />

                  <app-form-input
                    label="End Date"
                    placeholder="e.g. May 2024"
                    [value]="proj.endDate || ''"
                    (valueChange)="store.updateProject(proj.id!, { endDate: $event })"
                  />
                </div>

                <app-form-input
                  label="Technologies & Tools Used"
                  kind="tags"
                  placeholder="e.g. TypeScript, React, Docker, Postgres"
                  [tagsValue]="proj.keywords || []"
                  (tagsValueChange)="store.updateProject(proj.id!, { keywords: $event })"
                />

                <app-form-input
                  label="Key Highlights & Outcomes"
                  kind="bullets"
                  [rows]="4"
                  placeholder="• Starred by 1,200+ developers on GitHub\n• Processed 500k daily events with sub-50ms latency"
                  helpText="One bullet point per line."
                  [bulletsValue]="proj.highlights || []"
                  (bulletsValueChange)="store.updateProject(proj.id!, { highlights: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class ProjectsFormComponent implements OnDestroy {
  readonly store = inject(ResumeStore);
  readonly sortableList = viewChild<ElementRef<HTMLElement>>('sortableList');
  readonly openItemId = signal<string | null>(null);

  private sortableInstance: Sortable | null = null;

  constructor() {
    const list = this.store.projects();
    if (list.length > 0 && list[0].id) {
      this.openItemId.set(list[0].id);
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

  onAddProject(): void {
    this.store.addProject();
    const latest = this.store.projects()[this.store.projects().length - 1];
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
          this.store.reorderCollectionItems('projects', oldIdx, newIdx);
        }
      }
    });
  }
}
