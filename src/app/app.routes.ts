import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/login/login').then((m) => m.Login) },
  {
    path: 'tablero',
    canActivate: [authGuard],
    loadComponent: () => import('./features/tablero/tablero').then((m) => m.Tablero)
  },
  {
    path: 'usuarios',
    canActivate: [authGuard],
    data: { soloAdmin: true },
    loadComponent: () => import('./features/usuario/usuario').then((m) => m.Usuarios)
  },
  {
    path: 'errores',
    canActivate: [authGuard],
    data: { soloAdmin: true },
    loadComponent: () => import('./features/errores/errores').then((m) => m.Errores)
  },
  {
    path: 'licitaciones',
    canActivate: [authGuard],
    data: { soloAdmin: true },
    loadComponent: () => import('./features/licitaciones/licitaciones').then((m) => m.LicitacionesComponent)
  },
  {
  path: 'fichas',
  canActivate: [authGuard],
  loadComponent:() => import('./features/fichas/fichas').then((m) => m.FichasComponent)
  },  
  { path: '', redirectTo: 'tablero', pathMatch: 'full' },
  { path: '**', redirectTo: 'tablero' }
];