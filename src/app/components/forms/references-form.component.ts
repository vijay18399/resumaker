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
  selector: 'app-references-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="references">
        <button type="button" class="btn-nuxt-primary" (click)="onAddReference()">
          + Add Reference
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (ref of store.references(); track ref.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="ref.id">
            <app-form-accordion-item
              [title]="ref.name || 'New Reference'"
              [isOpen]="openItemId() === ref.id"
              (isOpenChange)="onToggleItem(ref.id!, $event)"
              (delete)="store.removeReference(ref.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Referee Name"
                  placeholder="e.g. Dr. Jane Smith"
                  [value]="ref.name || ''"
                  (valueChange)="store.updateReference(ref.id!, { name: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Relationship / Role"
                    placeholder="e.g. Former Engineering Manager, Research Advisor"
                    [value]="ref.relationship || ''"
                    (valueChange)="store.updateReference(ref.id!, { relationship: $event })"
                  />

                  <app-form-input
                    label="Company / Organization"
                    placeholder="e.g. Acme Tech, Stanford University"
                    [value]="ref.organization || ''"
                    (valueChange)="store.updateReference(ref.id!, { organization: $event })"
                  />
                </div>

                <app-form-input
                  label="Reference Endorsement"
                  kind="textarea"
                  [rows]="3"
                  placeholder="One of the sharpest engineers I have managed. Available upon request."
                  [value]="ref.reference || ''"
                  (valueChange)="store.updateReference(ref.id!, { reference: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class ReferencesFormComponent implements OnDestroy {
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

  onAddReference(): void {
    this.store.addReference();
    const latest = this.store.references()[this.store.references().length - 1];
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
          this.store.reorderCollectionItems('references', oldIdx, newIdx);
        }
      }
    });
  }
}
