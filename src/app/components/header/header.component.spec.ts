import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isGeneratingPdf', false);
    fixture.detectChanges();
  });

  it('should create header component', () => {
    expect(component).toBeTruthy();
  });

  it('should emit downloadPdf event when button is clicked', () => {
    spyOn(component.downloadPdf, 'emit');
    const button = fixture.nativeElement.querySelector('.btn-download');
    button.click();
    expect(component.downloadPdf.emit).toHaveBeenCalled();
  });

  it('should disable download button when isGeneratingPdf is true', () => {
    fixture.componentRef.setInput('isGeneratingPdf', true);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.btn-download');
    expect(button.disabled).toBeTrue();
    expect(fixture.nativeElement.querySelector('.download-text').textContent).toContain('Generating...');
  });
});
