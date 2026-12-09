import { Component, OnInit, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { AREAS_EMPRESA } from '../../constants/areas';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './usuario.html',
  styleUrl: './usuario.scss'
})
export class Usuarios implements OnInit {
  private http = inject(HttpClient);

  areas = AREAS_EMPRESA;
  usuarios = signal<any[]>([]);
  mensaje = signal('');
  esError = signal(false);
  editandoId = signal<number | null>(null);

  form = {
    nombre_completo: '',
    email: '',
    telefono: '',
    password: '',
    rol: 'USUARIO',
    area: 'Proyectos',
    activo: true
  };

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.http.get<any[]>(`${environment.apiUrl}/auth/usuarios`).subscribe({
      next: (res) => this.usuarios.set(res),
      error: () => this.mostrarMensaje('Error al cargar la lista de usuarios.', true)
    });
  }

  guardar() {
    if (!this.form.nombre_completo.trim() || !this.form.email.trim()) {
      this.mostrarMensaje('Nombre y correo son obligatorios.', true);
      return;
    }

    const id = this.editandoId();

    if (id) {
      this.http.put(`${environment.apiUrl}/auth/usuarios/${id}`, this.form).subscribe({
        next: () => {
          this.mostrarMensaje('✅ Persona actualizada correctamente.', false);
          this.cancelarEdicion();
          this.cargar();
        },
        error: (err) => this.mostrarMensaje(err.error?.mensaje || 'Error al actualizar.', true)
      });
    } else {
      if (!this.form.password.trim()) {
        this.mostrarMensaje('La contraseña temporal es obligatoria para nuevos registros.', true);
        return;
      }

      this.http.post(`${environment.apiUrl}/auth/usuarios`, this.form).subscribe({
        next: () => {
          this.mostrarMensaje('✅ Persona registrada correctamente.', false);
          this.limpiarFormulario();
          this.cargar();
        },
        error: (err) => this.mostrarMensaje(err.error?.mensaje || 'Error al registrar.', true)
      });
    }
  }

  seleccionarParaEditar(u: any) {
    this.editandoId.set(u.id);
    this.mensaje.set('');
    this.form = {
      nombre_completo: u.nombre_completo,
      email: u.email,
      telefono: u.telefono || '',
      password: '',
      rol: u.rol,
      area: u.area || 'Proyectos',
      activo: Boolean(u.activo)
    };
  }

  cancelarEdicion() {
    this.editandoId.set(null);
    this.limpiarFormulario();
  }

  toggleActivo(u: any) {
    const payload = {
      nombre_completo: u.nombre_completo,
      email: u.email,
      telefono: u.telefono || '',
      rol: u.rol,
      area: u.area || 'Proyectos',
      activo: !u.activo
    };

    this.http.put(`${environment.apiUrl}/auth/usuarios/${u.id}`, payload).subscribe({
      next: () => {
        this.mostrarMensaje(`Estado de ${u.nombre_completo} actualizado.`, false);
        this.cargar();
      },
      error: (err) => this.mostrarMensaje(err.error?.mensaje || 'Error al cambiar estado.', true)
    });
  }

  eliminar(u: any) {
    if (!confirm(`¿Estás seguro de eliminar permanentemente a "${u.nombre_completo}"?`)) return;

    this.http.delete(`${environment.apiUrl}/auth/usuarios/${u.id}`).subscribe({
      next: () => {
        if (this.editandoId() === u.id) this.cancelarEdicion();
        this.mostrarMensaje('🗑️ Persona eliminada correctamente.', false);
        this.cargar();
      },
      error: (err) => this.mostrarMensaje(err.error?.mensaje || 'No se pudo eliminar el usuario.', true)
    });
  }

  private limpiarFormulario() {
    this.form = {
      nombre_completo: '',
      email: '',
      telefono: '',
      password: '',
      rol: 'USUARIO',
      area: 'Proyectos',
      activo: true
    };
  }

  private mostrarMensaje(texto: string, error: boolean) {
    this.mensaje.set(texto);
    this.esError.set(error);
    setTimeout(() => this.mensaje.set(''), 4500);
  }
}