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
  selector: 'app-volunteer-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="volunteer">
        <button type="button" class="btn-nuxt-primary" (click)="onAddVolunteer()">
          + Add Volunteer
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (vol of store.volunteer(); track vol.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="vol.id">
            <app-form-accordion-item
              [title]="vol.organization || vol.position || 'New Volunteer Role'"
              [isOpen]="openItemId() === vol.id"
              (isOpenChange)="onToggleItem(vol.id!, $event)"
              (delete)="store.removeVolunteer(vol.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Role / Title"
                  placeholder="e.g. Volunteer Mentor, Event Coordinator"
                  [value]="vol.position || ''"
                  (valueChange)="store.updateVolunteer(vol.id!, { position: $event })"
                />

                <app-form-input
                  label="Organization"
                  placeholder="e.g. Code2040, Red Cross, Local Shelter"
                  [value]="vol.organization || ''"
                  (valueChange)="store.updateVolunteer(vol.id!, { organization: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Start Date"
                    placeholder="e.g. 2021"
                    [value]="vol.startDate || ''"
                    (valueChange)="store.updateVolunteer(vol.id!, { startDate: $event })"
                  />

                  <app-form-input
                    label="End Date"
                    placeholder="e.g. Present"
                    [value]="vol.endDate || ''"
                    (valueChange)="store.updateVolunteer(vol.id!, { endDate: $event })"
                  />
                </div>

                <app-form-input
                  label="Summary / Contributions"
                  kind="textarea"
                  [rows]="3"
                  placeholder="Led weekly coding workshops for underrepresented youth in tech."
                  [value]="vol.summary || ''"
                  (valueChange)="store.updateVolunteer(vol.id!, { summary: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class VolunteerFormComponent implements OnDestroy {
  readonly store = inject(ResumeStore);
  readonly sortableList = viewChild<ElementRef<HTMLElement>>('sortableList');
  readonly openItemId = signal<string | null>(null);

  private sortableInstance: Sortable | null = null;

  constructor() {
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

  onAddVolunteer(): void {
    this.store.addVolunteer();
    const latest = this.store.volunteer()[this.store.volunteer().length - 1];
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
          this.store.reorderCollectionItems('volunteer', oldIdx, newIdx);
        }
      }
    });
  }
}
