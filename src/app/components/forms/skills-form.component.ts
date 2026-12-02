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
  selector: 'app-skills-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="skills">
        <button type="button" class="btn-nuxt-primary" (click)="onAddCategory()">
          + Add Category
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (cat of store.skills(); track cat.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="cat.id">
            <app-form-accordion-item
              [title]="cat.name || 'New Category'"
              [isOpen]="openItemId() === cat.id"
              (isOpenChange)="onToggleItem(cat.id!, $event)"
              (delete)="store.removeSkillCategory(cat.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Category Name"
                  placeholder="e.g. Languages, Frameworks, Cloud & DevOps, Databases"
                  [value]="cat.name || ''"
                  (valueChange)="store.updateCategoryName(cat.id!, $event)"
                />

                <app-form-input
                  label="Skills / Keywords"
                  kind="tags"
                  placeholder="Type skill and press Enter (e.g. React, Python, AWS)"
                  helpText="Separate each skill with commas or press enter."
                  [tagsValue]="cat.keywords || []"
                  (tagsValueChange)="store.updateSkillCategory(cat.id!, { keywords: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class SkillsFormComponent implements OnDestroy {
  readonly store = inject(ResumeStore);
  readonly sortableList = viewChild<ElementRef<HTMLElement>>('sortableList');
  readonly openItemId = signal<string | null>(null);

  private sortableInstance: Sortable | null = null;

  constructor() {
    const list = this.store.skills();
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

  onAddCategory(): void {
    this.store.addSkillCategory();
    const latest = this.store.skills()[this.store.skills().length - 1];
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
          this.store.reorderCollectionItems('skills', oldIdx, newIdx);
        }
      }
    });
  }
}
