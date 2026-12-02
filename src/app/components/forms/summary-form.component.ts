import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResumeStore } from '../../services/resume-store.service';
import { FormInputComponent } from '../ui/form-input.component';
import { SectionTitleComponent } from '../ui/section-title.component';

@Component({
  selector: 'app-summary-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent, SectionTitleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-container">
      <app-section-title section="summary" />

      <div class="nuxt-card">
        <div class="form-vertical-flow">
          <app-form-input
            label="Summary Statement"
            kind="textarea"
            [rows]="8"
            placeholder="High-impact software engineer with 6+ years of experience architecting resilient web platforms..."
            helpText="Keep it punchy: 3–5 sentences highlighting your core domains, technical strengths, and track record."
            [value]="store.basics().summary || ''"
            (valueChange)="store.updateBasics('summary', $event)"
          />
        </div>
      </div>
    </div>
  `
})
export class SummaryFormComponent {
  readonly store = inject(ResumeStore);
}
