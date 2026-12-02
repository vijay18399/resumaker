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
  selector: 'app-languages-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="languages">
        <button type="button" class="btn-nuxt-primary" (click)="onAddLanguage()">
          + Add Language
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (lang of store.languages(); track lang.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="lang.id">
            <app-form-accordion-item
              [title]="lang.language || 'New Language'"
              [isOpen]="openItemId() === lang.id"
              (isOpenChange)="onToggleItem(lang.id!, $event)"
              (delete)="store.removeLanguage(lang.id!)">

              <div class="form-row-grid">
                <app-form-input
                  label="Language"
                  placeholder="e.g. English, Spanish, Mandarin"
                  [value]="lang.language || ''"
                  (valueChange)="store.updateLanguage(lang.id!, { language: $event })"
                />

                <app-form-input
                  label="Fluency Level"
                  placeholder="e.g. Native, Fluent, Professional Working, Intermediate"
                  [value]="lang.fluency || ''"
                  (valueChange)="store.updateLanguage(lang.id!, { fluency: $event })"
                />
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class LanguagesFormComponent implements OnDestroy {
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

  onAddLanguage(): void {
    this.store.addLanguage();
    const latest = this.store.languages()[this.store.languages().length - 1];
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
          this.store.reorderCollectionItems('languages', oldIdx, newIdx);
        }
      }
    });
  }
}
