import {
  Component,
  inject,
  computed,
  signal,
  effect,
  viewChild,
  ElementRef,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ResumeStore } from '../../services/resume-store.service';
import { TemplateRegistryService } from '../../services/template-registry.service';
import { TypstCompilerService } from '../../services/typst-compiler.service';
import { TemplateId } from '../../models/resume.model';
import { FormSection } from '../../models/section-nav.config';
import { JsonResumeAdapter } from '../../services/json-resume-adapter';

// Child components
import { SidebarComponent } from '../sidebar/sidebar.component';
import { PreviewComponent } from '../preview/preview.component';

// Section Forms
import { BasicsFormComponent } from '../forms/basics-form.component';
import { SummaryFormComponent } from '../forms/summary-form.component';
import { WorkFormComponent } from '../forms/work-form.component';
import { ProjectsFormComponent } from '../forms/projects-form.component';
import { SkillsFormComponent } from '../forms/skills-form.component';
import { EducationFormComponent } from '../forms/education-form.component';
import { CertificatesFormComponent } from '../forms/certificates-form.component';
import { AwardsFormComponent } from '../forms/awards-form.component';
import { LanguagesFormComponent } from '../forms/languages-form.component';
import { InterestsFormComponent } from '../forms/interests-form.component';
import { VolunteerFormComponent } from '../forms/volunteer-form.component';
import { ReferencesFormComponent } from '../forms/references-form.component';

@Component({
  selector: 'app-builder-studio',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    PreviewComponent,
    BasicsFormComponent,
    SummaryFormComponent,
    WorkFormComponent,
    ProjectsFormComponent,
    SkillsFormComponent,
    EducationFormComponent,
    CertificatesFormComponent,
    AwardsFormComponent,
    LanguagesFormComponent,
    InterestsFormComponent,
    VolunteerFormComponent,
    ReferencesFormComponent
  ],
  templateUrl: './builder-studio.component.html',
  styleUrls: ['./builder-studio.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BuilderStudioComponent {
  readonly store = inject(ResumeStore);
  readonly registry = inject(TemplateRegistryService);
  readonly compiler = inject(TypstCompilerService);
  readonly sanitizer = inject(DomSanitizer);

  // Template metadata for UI picker
  readonly templates = this.registry.metadataList;

  // Rendered Safe SVG HTML pages (array of pages)
  readonly renderedPages = signal<SafeHtml[]>([]);

  // Mobile preview modal state (FAB toggle)
  readonly isMobilePreviewOpen = signal<boolean>(false);

  // Fullscreen Preview Mode (expands preview to 100% so user sees only the resume)
  readonly isPreviewExpanded = signal<boolean>(false);

  // Scrollable container for forms
  readonly formScrollable = viewChild<ElementRef<HTMLElement>>('formScrollable');

  // Active Typst code string
  readonly generatedCode = computed(() => {
    const activeTemplate = this.store.selectedTemplateId();
    const data = this.store.resumeData();
    // Only render active/enabled sections in the current order
    const order = this.store.visibleSections().map(s => s.id);
    const config = this.store.templateConfig();
    return this.registry.render(activeTemplate, data, order, config);
  });

  private debounceTimer: any = null;

  constructor() {
    // Reset scroll position when switching active form section
    effect(() => {
      this.store.activeSection();
      const scrollEl = this.formScrollable()?.nativeElement;
      if (scrollEl) {
        scrollEl.scrollTo({ top: 0, behavior: 'instant' });
      }
    });

    // Reactive compile trigger whenever resume data, template or WASM readiness changes
    effect(() => {
      const isReady = this.compiler.isReady();
      const code = this.generatedCode();

      if (isReady && code) {
        this.scheduleCompile(code);
      }
    });
  }

  scheduleCompile(code: string): void {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.compile(code);
    }, 120);
  }

  async compile(code: string): Promise<void> {
    try {
      const pageSvgs = await this.compiler.compileToPages(code);
      const safePages = pageSvgs.map(pageSvg => 
        this.sanitizer.bypassSecurityTrustHtml(pageSvg)
      );

      this.renderedPages.set(safePages);
    } catch (err) {
      console.error('Compilation failed', err);
    }
  }

  onTemplateChange(newId: string): void {
    this.store.setTemplate(newId as TemplateId);
  }

  onExportJson(): void {
    try {
      const activeTemplate = this.store.selectedTemplateId();
      const standardJsonResume = JsonResumeAdapter.toJsonResume(this.store.resumeData(), activeTemplate);
      const jsonStr = JSON.stringify(standardJsonResume, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resumaker.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Failed to export JSON: ' + (err?.message || err));
    }
  }

  onImportJsonFile(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);

        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid JSON format.');
        }

        const normalized = JsonResumeAdapter.toResumakerData(parsed);
        this.store.loadData(normalized);
      } catch (err: any) {
        alert('Failed to import JSON data: ' + (err?.message || err));
      }
    };
    reader.readAsText(file);
  }

  // --- Interactive Preview & Navigation ---
  onPreviewClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (!target) return;

    // Close mobile preview modal on mobile if an interactive link was tapped
    const linkEl = target.closest('a');
    if (linkEl) {
      this.isMobilePreviewOpen.set(false);
    }
    if (linkEl) {
      const href = linkEl.getAttribute('href') || linkEl.getAttribute('xlink:href') || '';
      if (href.startsWith('nav:section:')) {
        const secId = href.replace('nav:section:', '');
        const targetSection = secId === 'experience' ? 'work' : secId;
        if (this.isValidSection(targetSection)) {
          this.store.setActiveSection(targetSection as FormSection);
          event.preventDefault();
          event.stopPropagation();
          return;
        }
      }
      if (href.startsWith('nav:entry:')) {
        const parts = href.replace('nav:entry:', '').split(':');
        let secId = parts[0];
        if (secId === 'experience') secId = 'work';
        const itemId = parts[1];
        if (secId && itemId && this.isValidSection(secId)) {
          this.scrollToSubItem(secId as FormSection, itemId);
          event.preventDefault();
          event.stopPropagation();
          return;
        }
      }
    }

    // 2. Exact data-section attribute if embedded in SVG/HTML container
    const sectionAttr = target.closest('[data-section]')?.getAttribute('data-section');
    if (sectionAttr && this.isValidSection(sectionAttr)) {
      this.store.setActiveSection(sectionAttr as FormSection);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
  }

  private isValidSection(id: string): id is FormSection {
    return this.store.sectionList.some(s => s.id === id);
  }

  scrollToSubItem(sectionId: any, itemId: string): void {
    this.store.setActiveSection(sectionId, itemId);
    setTimeout(() => {
      const el = document.getElementById(itemId);
      const container = this.formScrollable()?.nativeElement;
      if (el && container) {
        const containerRect = container.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const relativeTop = elRect.top - containerRect.top + container.scrollTop;
        const targetScrollTop = Math.max(0, relativeTop - 12);
        container.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
      }
    }, 60);
  }
}
