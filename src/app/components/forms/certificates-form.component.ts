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
  selector: 'app-certificates-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent, FormAccordionItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="certificates">
        <button type="button" class="btn-nuxt-primary" (click)="onAddCertification()">
          + Add Certificate
        </button>
      </app-section-title>

      <!-- Accordion Collection List with Drag and Drop -->
      <div class="accordion-collection-list" #sortableList>
        @for (cert of store.certificates(); track cert.id; let idx = $index) {
          <div class="accordion-item-wrapper" [attr.data-id]="cert.id">
            <app-form-accordion-item
              [title]="cert.name || 'New Certificate'"
              [isOpen]="openItemId() === cert.id"
              (isOpenChange)="onToggleItem(cert.id!, $event)"
              (delete)="store.removeCertification(cert.id!)">

              <div class="form-vertical-flow">
                <app-form-input
                  label="Certificate / License Name"
                  placeholder="e.g. AWS Certified Solutions Architect, PMP"
                  [value]="cert.name || ''"
                  (valueChange)="store.updateCertification(cert.id!, { name: $event })"
                />

                <app-form-input
                  label="Issuing Organization"
                  placeholder="e.g. Amazon Web Services, PMI, Google Cloud"
                  [value]="cert.issuer || ''"
                  (valueChange)="store.updateCertification(cert.id!, { issuer: $event })"
                />

                <div class="form-row-grid">
                  <app-form-input
                    label="Issue Date"
                    placeholder="e.g. Sep 2023"
                    [value]="cert.date || ''"
                    (valueChange)="store.updateCertification(cert.id!, { date: $event })"
                  />

                  <app-form-input
                    label="Credential URL"
                    kind="url"
                    placeholder="https://credly.com/your-badge"
                    [value]="cert.url || ''"
                    (valueChange)="store.updateCertification(cert.id!, { url: $event })"
                  />
                </div>
              </div>

            </app-form-accordion-item>
          </div>
        }
      </div>
    </div>
  `
})
export class CertificatesFormComponent implements OnDestroy {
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

  onAddCertification(): void {
    this.store.addCertification();
    const latest = this.store.certificates()[this.store.certificates().length - 1];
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
          this.store.reorderCollectionItems('certificates', oldIdx, newIdx);
        }
      }
    });
  }
}
