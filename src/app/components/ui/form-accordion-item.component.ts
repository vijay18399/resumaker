import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  model
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-form-accordion-item',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="accordion-item" [class.is-expanded]="isOpen()">
      <!-- Accordion Header Bar -->
      <div class="accordion-header" (click)="toggleOpen()">
        <!-- Drag Handle -->
        <span class="accordion-drag-handle" title="Drag to reorder" (click)="$event.stopPropagation()">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <circle cx="8.5" cy="6" r="1.5"/>
            <circle cx="15.5" cy="6" r="1.5"/>
            <circle cx="8.5" cy="12" r="1.5"/>
            <circle cx="15.5" cy="12" r="1.5"/>
            <circle cx="8.5" cy="18" r="1.5"/>
            <circle cx="15.5" cy="18" r="1.5"/>
          </svg>
        </span>

        <!-- Title -->
        <div class="accordion-info">
          <span class="accordion-title">{{ title() || defaultTitle() }}</span>
        </div>

        <!-- Actions Cluster -->
        <div class="accordion-actions" (click)="$event.stopPropagation()">
          <button
            type="button"
            class="btn-accordion-del"
            (click)="delete.emit()"
            title="Delete entry">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>

          <button
            type="button"
            class="btn-accordion-chevron"
            (click)="toggleOpen()"
            [title]="isOpen() ? 'Collapse' : 'Expand'">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              class="chevron-svg"
              [class.rotated]="isOpen()">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Accordion Body (Form Inputs) -->
      @if (isOpen()) {
        <div class="accordion-body">
          <ng-content></ng-content>
        </div>
      }
    </div>
  `,
  styles: [`
    @use '../../../styles/variables' as *;

    :host {
      display: block;
      width: 100%;
      margin-bottom: 10px;
    }

    .accordion-item {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;

      &:hover {
        border-color: #cbd5e1;
      }

      &.is-expanded {
        border-color: #cbd5e1;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
    }

    .accordion-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      min-height: 44px;
      background: #ffffff;
      cursor: pointer;
      user-select: none;
      transition: background 0.15s ease;

      &:hover {
        background: #f8fafc;

        .accordion-drag-handle {
          opacity: 0.8;
          color: $color-text-main;
        }
      }

      .accordion-drag-handle {
        width: 18px;
        height: 22px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #94a3b8;
        cursor: grab;
        opacity: 0.5;
        flex-shrink: 0;
        transition: all 0.15s ease;

        &:active {
          cursor: grabbing;
        }

        svg {
          width: 14px;
          height: 14px;
          fill: currentColor !important;
          circle {
            fill: currentColor !important;
          }
        }
      }

      .accordion-info {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 0;

        .accordion-title {
          font-size: 13.5px;
          font-weight: 600;
          color: #0f172a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .accordion-subtitle {
          font-size: 13px;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;

          &::before {
            content: '•';
            margin-right: 8px;
            color: #cbd5e1;
          }
        }
      }

      .accordion-dates {
        font-size: 11.5px;
        font-weight: 500;
        color: #64748b;
        background: #f1f5f9;
        padding: 3px 8px;
        border-radius: 4px;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .accordion-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;

        .btn-accordion-del {
          width: 28px;
          height: 28px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: none;
          border-radius: 6px;
          color: #94a3b8;
          cursor: pointer;
          transition: all 0.15s ease;

          svg {
            width: 14px;
            height: 14px;
          }

          &:hover {
            background: #fef2f2;
            color: #ef4444;
          }
        }

        .btn-accordion-chevron {
          width: 28px;
          height: 28px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: none;
          border-radius: 6px;
          color: #64748b;
          cursor: pointer;
          transition: all 0.15s ease;

          .chevron-svg {
            width: 14px;
            height: 14px;
            transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);

            &.rotated {
              transform: rotate(180deg);
            }
          }

          &:hover {
            background: #f1f5f9;
            color: #0f172a;
          }
        }
      }
    }

    .accordion-body {
      padding: 16px 18px 20px;
      border-top: 1px solid #f1f5f9;
      background: #ffffff;
      animation: expandBody 0.18s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes expandBody {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `]
})
export class FormAccordionItemComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly dateRange = input<string>('');
  readonly defaultTitle = input<string>('New Item');

  readonly isOpen = model<boolean>(false);
  readonly delete = output<void>();

  toggleOpen(): void {
    this.isOpen.update(v => !v);
  }
}
