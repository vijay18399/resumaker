import { Routes } from '@angular/router';
import { BuilderStudioComponent } from './components/builder-studio/builder-studio.component';

export const routes: Routes = [
  {
    path: '',
    component: BuilderStudioComponent,
    title: 'Resumaker — Modern Resume Builder'
  },
  {
    path: '**',
    redirectTo: ''
  }
];
