import { TestBed } from '@angular/core/testing';
import { TemplateRegistryService } from './template-registry.service';
import { TemplateId } from '../models/resume.model';
import { INITIAL_RESUME_DATA } from '../models/initial-resume.data';

describe('TemplateRegistryService', () => {
  let registry: TemplateRegistryService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TemplateRegistryService]
    });
    registry = TestBed.inject(TemplateRegistryService);
  });

  it('should list all available templates with metadata and defaultPrimaryColor', () => {
    expect(registry.metadataList.length).toBe(6);
    const ids = registry.metadataList.map(m => m.id);
    expect(ids).toContain('basic_resume');
    expect(ids).toContain('meridian_cv');
    expect(ids).toContain('horizon_executive');
    expect(ids).toContain('nova_editorial');
    expect(ids).toContain('vanguard_swiss');
    expect(ids).toContain('nordic_bento');

    expect(registry.getDefaultColor('basic_resume')).toBe('#0f172a');
    expect(registry.getDefaultColor('meridian_cv')).toBe('#0f172a');
    expect(registry.getDefaultColor('horizon_executive')).toBe('#0f172a');
    expect(registry.getDefaultColor('nova_editorial')).toBe('#0f172a');
    expect(registry.getDefaultColor('vanguard_swiss')).toBe('#0f172a');
    expect(registry.getDefaultColor('nordic_bento')).toBe('#0f172a');
  });

  it('should render Typst code with interactive nav-links for every template', () => {
    const templates: TemplateId[] = [
      'basic_resume',
      'meridian_cv',
      'horizon_executive',
      'nova_editorial',
      'vanguard_swiss',
      'nordic_bento'
    ];

    templates.forEach(id => {
      const code = registry.render(id, INITIAL_RESUME_DATA);
      expect(code).toBeTruthy();
      expect(typeof code).toBe('string');
      expect(code.length).toBeGreaterThan(100);
      expect(code).toContain('nav:section:');
    });
  });

  it('should render clean PDF code without nav-links using renderForPdf', () => {
    const pdfCode = registry.renderForPdf('basic_resume', INITIAL_RESUME_DATA);
    expect(pdfCode).toBeTruthy();
    expect(pdfCode).not.toContain('nav:section:');
    expect(pdfCode).not.toContain('nav:entry:');
  });
});
