import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RoleGuard } from './core/guards/role.guard';
import { AuthGuard } from './core/guards/auth.guard';
import { GuestGuard } from './core/guards/guest.guard';

const routes: Routes = [
  // PUBLIC PAGES
  {
    path: '',
    loadChildren: () =>
      import('./pages/public-pages/public-pages.module')
        .then(m => m.PublicPagesModule)
  },

  // AUTH (only guests)
  {
    path: 'auth',
    canActivate: [GuestGuard],
    loadChildren: () =>
      import('./features/auth/auth.module')
        .then(m => m.AuthModule)
  },

  // ADMIN
  {
    path: 'admin',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMIN'] },
    loadChildren: () =>
      import('./features/admin/admin.module')
        .then(m => m.AdminModule)
  },

  // JOB SEEKER
  {
    path: 'job-seeker',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['JOB_SEEKER'] },
    loadChildren: () =>
      import('./features/job-seeker/job-seeker.module')
        .then(m => m.JobSeekerModule)
  },

  // EMPLOYER
  {
    path: 'employer',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['EMPLOYER'] },
    loadChildren: () =>
      import('./features/employer/employer.module')
        .then(m => m.EmployerModule)
  },

  // FALLBACK
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
