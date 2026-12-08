import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.getToken() || !auth.usuario()) {
    router.navigate(['/login']);
    return false;
  }

  const soloAdmin = route.data?.['soloAdmin'];
  if (soloAdmin && !auth.esAdmin()) {
    router.navigate(['/tablero']);
    return false;
  }

  return true;
};