import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { ResumeStore } from './services/resume-store.service';
import { TemplateRegistryService } from './services/template-registry.service';
import { TypstCompilerService } from './services/typst-compiler.service';

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let store: ResumeStore;
  let registry: TemplateRegistryService;
  let compiler: TypstCompilerService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        ResumeStore,
        TemplateRegistryService,
        TypstCompilerService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(ResumeStore);
    registry = TestBed.inject(TemplateRegistryService);
    compiler = TestBed.inject(TypstCompilerService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create the root app shell', () => {
    expect(component).toBeTruthy();
    expect(component.isGeneratingPdf()).toBeFalse();
  });

  it('should pass only visibleSections order when generating PDF', async () => {
    store.removeSectionFromFlow('projects');
    const renderSpy = spyOn(registry, 'renderForPdf').and.returnValue('typst pdf code');
    const downloadSpy = spyOn(compiler, 'downloadPdf').and.resolveTo();

    await component.onDownloadPdf();

    const passedOrder = renderSpy.calls.mostRecent().args[2];
    expect(passedOrder).toBeDefined();
    expect(passedOrder).not.toContain('projects');
    expect(passedOrder).toContain('basics');
    expect(downloadSpy).toHaveBeenCalled();
    expect(component.isGeneratingPdf()).toBeFalse();
  });

  it('should handle onDownloadPdf success and reset loading flag', async () => {
    spyOn(registry, 'renderForPdf').and.returnValue('typst pdf code');
    spyOn(compiler, 'downloadPdf').and.resolveTo();

    await component.onDownloadPdf();

    expect(component.isGeneratingPdf()).toBeFalse();
  });

  it('should handle onDownloadPdf errors gracefully', async () => {
    spyOn(registry, 'renderForPdf').and.returnValue('typst pdf code');
    spyOn(compiler, 'downloadPdf').and.rejectWith(new Error('PDF error'));
    spyOn(window, 'alert');

    await component.onDownloadPdf();

    expect(window.alert).toHaveBeenCalled();
    expect(component.isGeneratingPdf()).toBeFalse();
  });
});
