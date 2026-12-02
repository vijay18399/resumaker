import {
  Component,
  ChangeDetectionStrategy,
  input,
  inject,
  computed,
  signal,
  ElementRef,
  viewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ResumeStore } from '../../services/resume-store.service';
import { FormSection } from '../../models/section-nav.config';
import { CANONICAL_SECTION_TITLES } from '../../models/template-config.model';

@Component({
  selector: 'app-section-title',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="section-header-row">
      <div class="section-title-wrapper" [class.is-editing]="isEditing()">
        @if (section() === 'basics') {
          <div class="inline-title-display is-static">
            <h2 class="title-text">{{ currentTitle() }}</h2>
          </div>
        } @else if (isEditing()) {
          <input
            #titleInput
            type="text"
            class="inline-title-input"
            [ngModel]="currentTitle()"
            (ngModelChange)="onTitleChange($event)"
            (blur)="stopEditing()"
            (keydown.enter)="stopEditing()"
            (keydown.escape)="stopEditing()"
            placeholder="Section Title"
          />
        } @else {
          <div class="inline-title-display" (click)="startEditing()" title="Click to edit section title">
            <h2 class="title-text">{{ currentTitle() }}</h2>
            <span class="edit-hint-icon" title="Edit title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </span>
          </div>
        }
      </div>

      <div class="section-header-actions">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    @use '../../../styles/variables' as *;

    :host {
      display: block;
      width: 100%;
      margin-bottom: 24px;
    }

    .section-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      width: 100%;
    }

    .section-title-wrapper {
      flex: 1;
      min-width: 0;

      .inline-title-display {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: text;
        padding: 6px 10px;
        margin-left: -10px;
        border-radius: 8px;
        transition: background 0.15s ease;
        max-width: 100%;

        &:hover:not(.is-static) {
          background: #f1f5f9;

          .edit-hint-icon {
            opacity: 1;
            color: $color-primary;
          }
        }

        &.is-static {
          cursor: default;
        }

        .title-text {
          font-size: 24px;
          font-weight: 700;
          color: $color-text-main;
          line-height: 1.2;
          letter-spacing: -0.025em;
          margin: 0;
          user-select: none;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .edit-hint-icon {
          display: inline-flex;
          align-items: center;
          opacity: 0;
          color: $color-text-dim;
          transition: all 0.15s ease;
          flex-shrink: 0;

          svg {
            width: 16px;
            height: 16px;
          }
        }
      }

      .inline-title-input {
        width: 100%;
        max-width: 440px;
        font-size: 24px;
        font-weight: 700;
        color: $color-text-main;
        line-height: 1.2;
        letter-spacing: -0.025em;
        padding: 5px 10px;
        margin-left: -10px;
        border: 1.5px solid $color-primary;
        border-radius: 8px;
        background: #ffffff;
        outline: none;
        box-shadow: 0 0 0 3px rgba(255, 56, 92, 0.15);
        font-family: inherit;
      }
    }

    .section-header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    @media (max-width: 600px) {
      .section-header-row {
        gap: 10px;
      }

      .section-title-wrapper {
        .inline-title-display {
          .title-text {
            font-size: 20px;
          }
        }

        .inline-title-input {
          font-size: 19px;
        }
      }
    }
  `]
})
export class SectionTitleComponent {
  private readonly store = inject(ResumeStore);
  readonly section = input.required<FormSection>();

  readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');
  readonly isEditing = signal<boolean>(false);

  readonly currentTitle = computed(() => {
    const sec = this.section();
    const customTitles = this.store.templateConfig().sectionTitles || {};
    return customTitles[sec] || CANONICAL_SECTION_TITLES[sec] || sec;
  });

  startEditing(): void {
    this.isEditing.set(true);
    setTimeout(() => {
      const el = this.titleInput()?.nativeElement;
      if (el) {
        el.focus();
        el.select();
      }
    }, 0);
  }

  stopEditing(): void {
    this.isEditing.set(false);
  }

  onTitleChange(newTitle: string): void {
    this.store.updateSectionTitle(this.section(), newTitle);
  }
}
