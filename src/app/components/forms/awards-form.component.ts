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
  selector: 'app-awards-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="awards">
        <button type="button" class="btn-nuxt-primary" (click)="onAddAward()">
          + Add Award
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (award of store.awards(); track award.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="award.id">
            <app-form-accordion-item
              [title]="award.title || 'New Award'"
              [isOpen]="openItemId() === award.id"
              (isOpenChange)="onToggleItem(award.id!, $event)"
              (delete)="store.removeAward(award.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Award Title"
                  placeholder="e.g. 1st Place - Global AI Hackathon, Employee of the Year"
                  [value]="award.title || ''"
                  (valueChange)="store.updateAward(award.id!, { title: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Awarder / Organization"
                    placeholder="e.g. TechCrunch, Microsoft, IEEE"
                    [value]="award.awarder || ''"
                    (valueChange)="store.updateAward(award.id!, { awarder: $event })"
                  />

                  <app-form-input
                    label="Date Received"
                    placeholder="e.g. May 2024"
                    [value]="award.date || ''"
                    (valueChange)="store.updateAward(award.id!, { date: $event })"
                  />
                </div>

                <app-form-input
                  label="Summary / Impact"
                  kind="textarea"
                  [rows]="3"
                  placeholder="Recognized out of 500+ global teams for creating an automated accessibility audit tool."
                  [value]="award.summary || ''"
                  (valueChange)="store.updateAward(award.id!, { summary: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class AwardsFormComponent implements OnDestroy {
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

  onAddAward(): void {
    this.store.addAward();
    const latest = this.store.awards()[this.store.awards().length - 1];
    if (latest?.id) {
      this.openItemId.set(latest.id);
    }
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
          this.store.reorderCollectionItems('awards', oldIdx, newIdx);
        }
      }
    });
  }
}
