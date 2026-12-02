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
  selector: 'app-education-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="education">
        <button type="button" class="btn-nuxt-primary" (click)="onAddEducation()">
          + Add Degree
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (edu of store.education(); track edu.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="edu.id">
            <app-form-accordion-item
              [title]="edu.institution || edu.studyType || 'New Degree'"
              [isOpen]="openItemId() === edu.id"
              (isOpenChange)="onToggleItem(edu.id!, $event)"
              (delete)="store.removeEducation(edu.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Institution / University"
                  placeholder="e.g. Stanford University, MIT"
                  [value]="edu.institution || ''"
                  (valueChange)="store.updateEducation(edu.id!, { institution: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Degree / Study Type"
                    placeholder="e.g. Bachelor of Science, Master of Engineering"
                    [value]="edu.studyType || ''"
                    (valueChange)="store.updateEducation(edu.id!, { studyType: $event })"
                  />

                  <app-form-input
                    label="Field of Study / Major"
                    placeholder="e.g. Computer Science, Economics"
                    [value]="edu.area || ''"
                    (valueChange)="store.updateEducation(edu.id!, { area: $event })"
                  />
                </div>

                <div class="form-row-grid">
                  <app-form-input
                    label="Start Date"
                    placeholder="e.g. 2018"
                    [value]="edu.startDate || ''"
                    (valueChange)="store.updateEducation(edu.id!, { startDate: $event })"
                  />

                  <app-form-input
                    label="End Date"
                    placeholder="e.g. 2022"
                    [value]="edu.endDate || ''"
                    (valueChange)="store.updateEducation(edu.id!, { endDate: $event })"
                  />
                </div>

                <app-form-input
                  label="GPA / Grade Score"
                  placeholder="e.g. 3.9 / 4.0 or Magna Cum Laude"
                  [value]="edu.score || ''"
                  (valueChange)="store.updateEducation(edu.id!, { score: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class EducationFormComponent implements OnDestroy {
  readonly store = inject(ResumeStore);
  readonly sortableList = viewChild<ElementRef<HTMLElement>>('sortableList');
  readonly openItemId = signal<string | null>(null);

  private sortableInstance: Sortable | null = null;

  constructor() {
    const list = this.store.education();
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

  onAddEducation(): void {
    this.store.addEducation();
    const latest = this.store.education()[this.store.education().length - 1];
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
          this.store.reorderCollectionItems('education', oldIdx, newIdx);
        }
      }
    });
  }
}
