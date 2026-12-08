import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-errores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './errores.html',
  styleUrl: './errores.scss'
})
export class Errores implements OnInit {
  private http = inject(HttpClient);
  baseUrl = environment.baseUrl;

  usuarios = signal<any[]>([]);
  errores = signal<any[]>([]);
  mensaje = signal('');
  editandoId = signal<number | null>(null);

  filtroPersona = signal('');
  filtroTipo = signal('');
  filtroEstatus = signal('');
  archivoSeleccionado: File | null = null;

  form = {
    usuario_id: '',
    tipo_error: 'DOCUMENTAL',
    severidad: 'MODERADO',
    fecha_incidencia: new Date().toISOString().slice(0, 10),
    titulo: '',
    descripcion: '',
    accion_correctiva: '',
    estatus: 'ABIERTO'
  };

  resumen = computed(() => {
    const list = this.errores();
    return {
      documentales: list.filter((e) => e.tipo_error === 'DOCUMENTAL').length,
      practicos: list.filter((e) => e.tipo_error === 'PRACTICO').length,
      abiertos: list.filter((e) => e.estatus !== 'RESUELTO').length
    };
  });

  ngOnInit() {
    this.http.get<any[]>(`${environment.apiUrl}/auth/usuarios`).subscribe((u) => this.usuarios.set(u));
    this.cargarErrores();
  }

  cargarErrores() {
    const params: any = {};
    if (this.filtroPersona()) params.usuario_id = this.filtroPersona();
    if (this.filtroTipo()) params.tipo_error = this.filtroTipo();
    if (this.filtroEstatus()) params.estatus = this.filtroEstatus();

    this.http.get<any[]>(`${environment.apiUrl}/errores`, { params }).subscribe((res) => this.errores.set(res));
  }

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    this.archivoSeleccionado = input.files?.[0] || null;
  }

  guardar() {
    const fd = new FormData();
    Object.entries(this.form).forEach(([k, v]) => fd.append(k, String(v ?? '')));
    if (this.archivoSeleccionado) fd.append('evidencia', this.archivoSeleccionado);

    const id = this.editandoId();

    if (id) {
      this.http.patch(`${environment.apiUrl}/errores/${id}`, fd).subscribe({
        next: () => {
          this.mostrarMensaje('✅ Incidencia actualizada correctamente.');
          this.cancelarEdicion();
          this.cargarErrores();
        },
        error: () => this.mostrarMensaje('❌ Error al actualizar la incidencia.')
      });
    } else {
      this.http.post(`${environment.apiUrl}/errores`, fd).subscribe({
        next: () => {
          this.mostrarMensaje('✅ Incidencia registrada.');
          this.limpiarFormulario();
          this.cargarErrores();
        },
        error: () => this.mostrarMensaje('❌ Error al registrar la incidencia.')
      });
    }
  }

  seleccionarParaEditar(e: any) {
    this.editandoId.set(e.id);
    this.archivoSeleccionado = null;
    this.form = {
      usuario_id: String(e.usuario_id),
      tipo_error: e.tipo_error || 'DOCUMENTAL',
      severidad: e.severidad || 'MODERADO',
      fecha_incidencia: e.fecha_incidencia ? String(e.fecha_incidencia).slice(0, 10) : new Date().toISOString().slice(0, 10),
      titulo: e.titulo || '',
      descripcion: e.descripcion || '',
      accion_correctiva: e.accion_correctiva || '',
      estatus: e.estatus || 'ABIERTO'
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion() {
    this.editandoId.set(null);
    this.limpiarFormulario();
  }

  cambiarEstatus(id: number, estatus: string) {
    this.http.patch(`${environment.apiUrl}/errores/${id}`, { estatus }).subscribe(() => this.cargarErrores());
  }

  eliminar(id: number) {
    if (!confirm('¿Eliminar este registro de la bitácora?')) return;
    this.http.delete(`${environment.apiUrl}/errores/${id}`).subscribe(() => {
      if (this.editandoId() === id) this.cancelarEdicion();
      this.cargarErrores();
    });
  }

  exportarExcel() {
    const params: any = {};
    if (this.filtroPersona()) params.usuario_id = this.filtroPersona();
    if (this.filtroTipo()) params.tipo_error = this.filtroTipo();
    if (this.filtroEstatus()) params.estatus = this.filtroEstatus();

    this.http.get(`${environment.apiUrl}/errores/exportar/excel`, {
      params,
      responseType: 'blob'
    }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Bitacora_Errores.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.mostrarMensaje('❌ No se pudo descargar el reporte Excel.')
    });
  }

  private limpiarFormulario() {
    this.form = {
      usuario_id: '',
      tipo_error: 'DOCUMENTAL',
      severidad: 'MODERADO',
      fecha_incidencia: new Date().toISOString().slice(0, 10),
      titulo: '',
      descripcion: '',
      accion_correctiva: '',
      estatus: 'ABIERTO'
    };
    this.archivoSeleccionado = null;
  }

  private mostrarMensaje(texto: string) {
    this.mensaje.set(texto);
    setTimeout(() => this.mensaje.set(''), 3500);
  }
}