import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface UsuarioSesion {
  id: number;
  nombre_completo: string;
  email: string;
  rol: 'ADMIN' | 'USUARIO';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  usuario = signal<UsuarioSesion | null>(this.leerUsuarioGuardado());
  esAdmin = computed(() => this.usuario()?.rol === 'ADMIN');

  constructor(private http: HttpClient, private router: Router) {}

  private leerUsuarioGuardado(): UsuarioSesion | null {
    const raw = localStorage.getItem('pendientes_user');
    return raw ? JSON.parse(raw) : null;
  }

  getToken(): string | null {
    return localStorage.getItem('pendientes_token');
  }

  login(email: string, password: string) {
    return this.http.post<any>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      tap((res) => {
        localStorage.setItem('pendientes_token', res.token);
        localStorage.setItem('pendientes_user', JSON.stringify(res.usuario));
        this.usuario.set(res.usuario);
      })
    );
  }


  actualizarUsuario(id: number, datos: any) {
    return this.http.put(`${environment.apiUrl}/auth/usuarios/${id}`, datos);
  }

  eliminarUsuario(id: number) {
    return this.http.delete(`${environment.apiUrl}/auth/usuarios/${id}`);
  }

  logout() {
    localStorage.removeItem('pendientes_token');
    localStorage.removeItem('pendientes_user');
    this.usuario.set(null);
    this.router.navigate(['/login']);
  }
}