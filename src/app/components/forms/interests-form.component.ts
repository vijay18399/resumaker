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
  selector: 'app-interests-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="interests">
        <button type="button" class="btn-nuxt-primary" (click)="onAddInterest()">
          + Add Interest
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (int of store.interests(); track int.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="int.id">
            <app-form-accordion-item
              [title]="int.name || 'New Interest'"
              [isOpen]="openItemId() === int.id"
              (isOpenChange)="onToggleItem(int.id!, $event)"
              (delete)="store.removeInterest(int.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Area of Interest"
                  placeholder="e.g. Open Source, Marathon Running, Chess"
                  [value]="int.name || ''"
                  (valueChange)="store.updateInterest(int.id!, { name: $event })"
                />

                <app-form-input
                  label="Keywords / Focus Areas"
                  kind="tags"
                  placeholder="e.g. Speedrunning, Tactical analysis, Rust"
                  [tagsValue]="int.keywords || []"
                  (tagsValueChange)="store.updateInterest(int.id!, { keywords: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class InterestsFormComponent implements OnDestroy {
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

  onAddInterest(): void {
    this.store.addInterest();
    const latest = this.store.interests()[this.store.interests().length - 1];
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
          this.store.reorderCollectionItems('interests', oldIdx, newIdx);
        }
      }
    });
  }
}
