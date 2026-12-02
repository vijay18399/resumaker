import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { BuilderStudioComponent } from './builder-studio.component';
import { ResumeStore } from '../../services/resume-store.service';
import { TemplateRegistryService } from '../../services/template-registry.service';
import { TypstCompilerService } from '../../services/typst-compiler.service';

describe('BuilderStudioComponent Integration Tests', () => {
  let component: BuilderStudioComponent;
  let fixture: ComponentFixture<BuilderStudioComponent>;
  let store: ResumeStore;
  let compiler: TypstCompilerService;

  const mockDomSanitizer = {
    bypassSecurityTrustHtml: (val: string) => val,
    bypassSecurityTrustResourceUrl: (val: string) => val,
    sanitize: (_ctx: any, val: any) => val
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [BuilderStudioComponent],
      providers: [
        ResumeStore,
        TemplateRegistryService,
        TypstCompilerService,
        { provide: DomSanitizer, useValue: mockDomSanitizer }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BuilderStudioComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(ResumeStore);
    compiler = TestBed.inject(TypstCompilerService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create BuilderStudioComponent with all 6 curated templates', () => {
    expect(component).toBeTruthy();
    expect(component.templates.length).toBe(6);
    expect(component.generatedCode()).toBeTruthy();
    expect(component.renderedPages().length).toBe(0);
  });

  it('should handle template changes and update selectedTemplateId', () => {
    component.onTemplateChange('vanguard_swiss');
    expect(store.selectedTemplateId()).toBe('vanguard_swiss');
    expect(component.generatedCode()).toBeTruthy();
  });

  it('should trigger compile and update renderedPages signal', async () => {
    spyOn(compiler, 'compileToPages').and.resolveTo(['<svg><text>Page 1</text></svg>']);
    await component.compile('test typst code');
    expect(component.renderedPages().length).toBe(1);
  });

  it('should catch error on compile failure gracefully', async () => {
    spyOn(compiler, 'compileToPages').and.rejectWith(new Error('Compile crash'));
    spyOn(console, 'error');
    await component.compile('bad code');
    expect(console.error).toHaveBeenCalled();
  });

  it('should trigger scheduleCompile with debounce timer', (done) => {
    spyOn(component, 'compile');
    component.scheduleCompile('code snippet');
    setTimeout(() => {
      expect(component.compile).toHaveBeenCalledWith('code snippet');
      done();
    }, 150);
  });

  it('should handle onExportJson and initiate file download', () => {
    const createObjectURLSpy = spyOn(URL, 'createObjectURL').and.returnValue('blob:test');
    const revokeObjectURLSpy = spyOn(URL, 'revokeObjectURL');
    const clickSpy = spyOn(HTMLAnchorElement.prototype, 'click');

    component.onExportJson();

    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:test');
  });

  it('should handle onExportJson errors gracefully', () => {
    spyOn(JSON, 'stringify').and.throwError('Serialization fail');
    spyOn(window, 'alert');
    component.onExportJson();
    expect(window.alert).toHaveBeenCalled();
  });

  it('should handle JSON import file parsing', (done) => {
    const rawJson = JSON.stringify({
      basics: {
        name: 'Imported User',
        email: 'imported@example.com'
      }
    });

    const file = new Blob([rawJson], { type: 'application/json' }) as File;
    spyOn(window as any, 'FileReader').and.returnValue({
      readAsText: function () {
        this.onload({ target: { result: rawJson } });
      }
    });

    component.onImportJsonFile(file);

    expect(store.basics().name).toBe('Imported User');
    done();
  });

  it('should alert when importing malformed non-JSON syntax', () => {
    const alertSpy = spyOn(window, 'alert');
    spyOn(window as any, 'FileReader').and.returnValue({
      readAsText: function () {
        this.onload({ target: { result: '{ invalid: json syntax' } });
      }
    });

    component.onImportJsonFile(new Blob(['bad text']) as File);
    expect(alertSpy).toHaveBeenCalledWith(jasmine.stringMatching(/Failed to import JSON data/));
  });

  it('should alert when importing valid JSON that is a primitive', () => {
    const alertSpy = spyOn(window, 'alert');
    spyOn(window as any, 'FileReader').and.returnValue({
      readAsText: function () {
        this.onload({ target: { result: '"just a string"' } });
      }
    });

    component.onImportJsonFile(new Blob(['"just a string"']) as File);
    expect(alertSpy).toHaveBeenCalledWith(jasmine.stringMatching(/Invalid JSON format/));
  });

  it('should alert when importing JSON representing null', () => {
    const alertSpy = spyOn(window, 'alert');
    spyOn(window as any, 'FileReader').and.returnValue({
      readAsText: function () {
        this.onload({ target: { result: 'null' } });
      }
    });

    component.onImportJsonFile(new Blob(['null']) as File);
    expect(alertSpy).toHaveBeenCalledWith(jasmine.stringMatching(/Invalid JSON format/));
  });

  it('should safely import JSON with empty object and corrupted array fields without crashing', () => {
    const corruptedJson = JSON.stringify({
      basics: null,
      work: 'not-an-array',
      skills: 12345,
      education: null
    });

    spyOn(window as any, 'FileReader').and.returnValue({
      readAsText: function () {
        this.onload({ target: { result: corruptedJson } });
      }
    });

    expect(() => {
      component.onImportJsonFile(new Blob([corruptedJson]) as File);
    }).not.toThrow();

    expect(store.work()).toEqual([]);
    expect(store.skills()).toEqual([]);
  });

  it('should handle interactive preview click and set active section', () => {
    const anchor = document.createElement('a');
    anchor.setAttribute('href', 'nav:section:work');
    const evt = new MouseEvent('click', { bubbles: true });
    Object.defineProperty(evt, 'target', { value: anchor, enumerable: true });

    component.onPreviewClick(evt);
    expect(store.activeSection()).toBe('work');

    const entryAnchor = document.createElement('a');
    entryAnchor.setAttribute('href', 'nav:entry:education:e1');
    const entryEvt = new MouseEvent('click', { bubbles: true });
    Object.defineProperty(entryEvt, 'target', { value: entryAnchor, enumerable: true });

    component.onPreviewClick(entryEvt);
    expect(store.activeSection()).toBe('education');
    expect(store.activeSubItemId()).toBe('e1');

    const dataNode = document.createElement('div');
    dataNode.setAttribute('data-section', 'work');
    const dataEvt = new MouseEvent('click', { bubbles: true });
    Object.defineProperty(dataEvt, 'target', { value: dataNode, enumerable: true });
    component.onPreviewClick(dataEvt);
    expect(store.activeSection()).toBe('work');
  });

  it('should scroll on scrollToSubItem', (done) => {
    const div = document.createElement('div');
    div.id = 'target-item-123';
    document.body.appendChild(div);

    component.scrollToSubItem('work', 'target-item-123');
    expect(store.activeSection()).toBe('work');
    expect(store.activeSubItemId()).toBe('target-item-123');

    setTimeout(() => {
      document.body.removeChild(div);
      done();
    }, 70);
  });
});
