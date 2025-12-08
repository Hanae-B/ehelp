import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { SignupComponent } from './pages/signup/signup.component';
import { OverviewComponent } from './pages/overview/overview.component';
import { TicketsComponent } from './pages/tickets/tickets.component';
import { CreationticketComponent } from './pages/creationticket/creationticket.component';

// Guards Firebase mis à jour
import { AuthGuard, LoginGuard, EmailVerifiedGuard } from './services/auth-guard.service';
import { RoleGuard } from './services/role-guard.service';

export const routes: Routes = [
  {
    path: 'email-verification',
    loadComponent: () => import('./components/email-verification/email-verification.component').then(m => m.EmailVerificationComponent),
    canActivate: [AuthGuard],
    title: 'eHelp - Email Verification'
  },

  // Pages publiques
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [LoginGuard],
    title: 'eHelp - Login'
  },
  {
    path: 'signup',
    component: SignupComponent,
    canActivate: [LoginGuard],
    title: 'eHelp - Sign Up'
  },

  // Pages protégées - Accessibles à tous les rôles authentifiés
  {
    path: 'overview',
    component: OverviewComponent,
    canActivate: [AuthGuard, EmailVerifiedGuard],
    title: 'eHelp - Overview'
    // Pas de restriction de rôle - tous peuvent voir mais avec permissions différentes
  },
  {
    path: 'tickets',
    component: TicketsComponent,
    canActivate: [AuthGuard, EmailVerifiedGuard],
    title: 'eHelp - Tickets'
    // Pas de restriction de rôle - tous peuvent voir mais avec permissions différentes
  },
  {
    path: 'creationticket',
    component: CreationticketComponent,
    canActivate: [AuthGuard, EmailVerifiedGuard, RoleGuard],
    data: { permissions: ['canCreateTickets'] }, // Seuls admin et user peuvent créer
    title: 'eHelp - Create Ticket'
  },

  // Routes de profil - Accessibles à tous
  {
    path: 'profile',
    loadComponent: () => import('./components/profile/profile.component').then(m => m.ProfileComponent),
    canActivate: [AuthGuard, EmailVerifiedGuard],
    title: 'eHelp - Profile'
  },
  {
    path: 'settings',
    loadComponent: () => import('./components/settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [AuthGuard, EmailVerifiedGuard],
    title: 'eHelp - Settings'
  },
  {
    path: 'account',
    loadComponent: () => import('./components/account/account.component').then(m => m.AccountComponent),
    canActivate: [AuthGuard, EmailVerifiedGuard],
    title: 'eHelp - Account'
  },

  // Routes futures pour fonctionnalités spécifiques (si nécessaire)
  // {
  //   path: 'archive',
  //   loadComponent: () => import('./components/archive/archive.component').then(m => m.ArchiveComponent),
  //   canActivate: [AuthGuard, EmailVerifiedGuard, RoleGuard],
  //   data: { roles: ['admin'] }, // Seul l'admin peut accéder aux archives
  //   title: 'eHelp - Archive'
  // },

  // Route help-support
  {
    path: 'help-support',
    loadComponent: () => import('./components/help-support/help-support.component').then(m => m.HelpSupportComponent),
    canActivate: [AuthGuard, EmailVerifiedGuard],
    title: 'eHelp - Help & Support'
  },

  // Debug route
  {
    path: 'debug',
    loadComponent: () => import('./components/auth-debug/auth-debug.component').then(m => m.AuthDebugComponent),
    title: 'eHelp - Debug'
  },

  // Redirection par défaut
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },

  // Route wildcard
  {
    path: '**',
    redirectTo: '/overview' 
  }
];