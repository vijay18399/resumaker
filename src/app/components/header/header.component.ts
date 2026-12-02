import {
  Component,
  ChangeDetectionStrategy,
  input,
  output
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./header.component.scss'],
  template: `
    <header class="app-header">
      <!-- Brand Logo -->
      <a routerLink="/" class="brand" title="Resumaker Home">
        <img class="brand-logo" src="favicon.svg" alt="Resumaker Logo" width="24" height="24" />
        <div class="brand-title">
          resu<span class="brand-highlight">maker</span>
        </div>
      </a>

      <!-- Header Actions -->
      <div class="header-actions">
        <!-- Download PDF Primary CTA -->
        <button
          class="btn-download"
          (click)="downloadPdf.emit()"
          [disabled]="isGeneratingPdf()"
          [title]="isGeneratingPdf() ? 'Rendering resume PDF...' : 'Download Print-Ready PDF'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="download-icon">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <span class="download-text">{{ isGeneratingPdf() ? 'Generating...' : 'Download PDF' }}</span>
        </button>
      </div>
    </header>
  `
})
export class HeaderComponent {
  readonly isGeneratingPdf = input<boolean>(false);
  readonly downloadPdf = output<void>();
}
