import {
  Component,
  inject,
  signal,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ResumeStore } from './services/resume-store.service';
import { TemplateRegistryService } from './services/template-registry.service';
import { TypstCompilerService } from './services/typst-compiler.service';
import { HeaderComponent } from './components/header/header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    HeaderComponent
  ],
  template: `
    <div class="studio-layout">
      <app-header
        [isGeneratingPdf]="isGeneratingPdf()"
        (downloadPdf)="onDownloadPdf()">
      </app-header>

      <router-outlet></router-outlet>
    </div>
  `,
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly store = inject(ResumeStore);
  readonly registry = inject(TemplateRegistryService);
  readonly compiler = inject(TypstCompilerService);

  readonly isGeneratingPdf = signal<boolean>(false);

  async onDownloadPdf(): Promise<void> {
    this.isGeneratingPdf.set(true);
    const activeTemplate = this.store.selectedTemplateId();
    const data = this.store.resumeData();
    const order = this.store.visibleSections().map(s => s.id);
    const config = this.store.templateConfig();
    const pdfCode = this.registry.renderForPdf(activeTemplate, data, order, config);

    try {
      const name = (this.store.basics().name || 'Resume').replace(/\s+/g, '_');
      await this.compiler.downloadPdf(pdfCode, `${name}_Resume.pdf`);
    } catch (e: any) {
      alert('Failed to generate PDF: ' + (e?.message || e));
    } finally {
      this.isGeneratingPdf.set(false);
    }
  }
}
