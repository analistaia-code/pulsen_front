import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth.service';
import { AREAS_EMPRESA } from '../../constants/areas';

@Component({
  selector: 'app-tablero',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tablero.html',
  styleUrl: './tablero.scss'
})
export class Tablero implements OnInit {
  private http = inject(HttpClient);
  auth = inject(AuthService);
  baseUrl = environment.baseUrl;
  areas = AREAS_EMPRESA;

  pendientes = signal<any[]>([]);
  usuarios = signal<any[]>([]);
  filtroArea = signal<string>('TODAS');
  filtroPersonaId = signal<string>('');
  filtroEstatus = signal<string>('');
  busqueda = signal<string>('');
  mensaje = signal<{ tipo: 'ok' | 'err'; texto: string } | null>(null);

  // Modal Nuevo Pendiente
  modalCrearAbierto = signal(false);
  archivosCrear = signal<File[]>([]);
  nuevoForm = {
    titulo: '',
    descripcion: '',
    prioridad: 'MEDIA',
    area: 'Proyectos',
    fecha_limite: '',
    asignado_a: ''
  };

  // Panel Detalle / Seguimiento / Edición
  detalleAbierto = signal<any | null>(null);
  modoEdicionAdmin = signal(false);
  editForm = {
    titulo: '',
    descripcion: '',
    prioridad: 'MEDIA',
    area: 'Proyectos',
    fecha_limite: '',
    asignado_a: 0,
    estatus: 'PENDIENTE'
  };
  nuevoComentario = '';
  tipoDocumentoSubida = 'EVIDENCIA';
  archivosSubirDetalle = signal<File[]>([]);

  // Lista filtrada por área + búsqueda de texto
  pendientesFiltrados = computed(() => {
    const areaSel = this.filtroArea();
    const term = this.busqueda().trim().toLowerCase();
    let lista = this.pendientes();

    if (areaSel && areaSel !== 'TODAS') {
      lista = lista.filter((p) => (p.area || 'Proyectos') === areaSel);
    }

    if (!term) return lista;

    return lista.filter((p) =>
      p.titulo?.toLowerCase().includes(term) ||
      p.descripcion?.toLowerCase().includes(term) ||
      p.asignado_nombre?.toLowerCase().includes(term) ||
      p.area?.toLowerCase().includes(term) ||
      p.prioridad?.toLowerCase().includes(term) ||
      p.estatus?.toLowerCase().includes(term)
    );
  });

  // KPIs calculados sobre los pendientes visibles en el área actual
  contadores = computed(() => {
    const areaSel = this.filtroArea();
    const base = areaSel === 'TODAS'
      ? this.pendientes()
      : this.pendientes().filter((p) => (p.area || 'Proyectos') === areaSel);

    return {
      pendientes: base.filter((p) => p.estatus === 'PENDIENTE' || p.estatus === 'EN_PROCESO').length,
      validados: base.filter((p) => p.estatus === 'VALIDADO_USUARIO').length,
      cerrados: base.filter((p) => p.estatus === 'CERRADO').length
    };
  });

  // Contadores por cada pestaña de área
  conteoPorArea = computed(() => {
    const lista = this.pendientes();
    const mapa: Record<string, number> = { TODAS: lista.length };
    for (const a of this.areas) {
      mapa[a] = lista.filter((p) => (p.area || 'Proyectos') === a).length;
    }
    return mapa;
  });

  ngOnInit() {
    if (this.auth.esAdmin()) {
      this.http.get<any[]>(`${environment.apiUrl}/auth/usuarios`).subscribe((u) => this.usuarios.set(u));
    }
    this.cargarPendientes();
  }

  cargarPendientes() {
    const params: any = {};
    if (this.filtroPersonaId()) params.usuario_id = this.filtroPersonaId();
    if (this.filtroEstatus()) params.estatus = this.filtroEstatus();

    this.http.get<any[]>(`${environment.apiUrl}/pendientes`, { params }).subscribe({
      next: (res) => this.pendientes.set(res)
    });
  }

  abrirModalCrear() {
    const usuarioActual: any = this.auth.usuario();
    const areaInicial = this.filtroArea() !== 'TODAS'
      ? this.filtroArea()
      : (usuarioActual?.area || 'Proyectos');

    this.nuevoForm = {
      titulo: '',
      descripcion: '',
      prioridad: 'MEDIA',
      area: areaInicial,
      fecha_limite: '',
      asignado_a: String(usuarioActual?.id || '')
    };
    this.archivosCrear.set([]);
    this.modalCrearAbierto.set(true);
  }

  // Cuando el Admin elige una persona, hereda su área automáticamente
  onCambioResponsableCrear(usuarioId: string) {
    this.nuevoForm.asignado_a = usuarioId;
    const persona = this.usuarios().find((u) => String(u.id) === String(usuarioId));
    if (persona?.area) {
      this.nuevoForm.area = persona.area;
    }
  }

  onCambioResponsableEditar(usuarioId: number) {
    this.editForm.asignado_a = usuarioId;
    const persona = this.usuarios().find((u) => Number(u.id) === Number(usuarioId));
    if (persona?.area) {
      this.editForm.area = persona.area;
    }
  }

  onFilesCrear(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) this.archivosCrear.set(Array.from(input.files));
  }

  guardarNuevoPendiente() {
    const fd = new FormData();
    fd.append('titulo', this.nuevoForm.titulo);
    fd.append('descripcion', this.nuevoForm.descripcion);
    fd.append('prioridad', this.nuevoForm.prioridad);
    fd.append('area', this.nuevoForm.area);
    if (this.nuevoForm.fecha_limite) fd.append('fecha_limite', this.nuevoForm.fecha_limite);
    if (this.auth.esAdmin() && this.nuevoForm.asignado_a) fd.append('asignado_a', this.nuevoForm.asignado_a);

    for (const file of this.archivosCrear()) {
      fd.append('documentos', file);
    }

    this.http.post(`${environment.apiUrl}/pendientes`, fd).subscribe({
      next: () => {
        this.modalCrearAbierto.set(false);
        this.notificar('ok', 'Pendiente creado correctamente.');
        this.cargarPendientes();
      },
      error: (err) => this.notificar('err', err.error?.mensaje || 'Error al crear pendiente.')
    });
  }

  abrirDetalle(id: number) {
    this.modoEdicionAdmin.set(false);
    this.archivosSubirDetalle.set([]);
    this.nuevoComentario = '';
    this.http.get<any>(`${environment.apiUrl}/pendientes/${id}`).subscribe({
      next: (res) => {
        this.detalleAbierto.set(res);
        const p = res.pendiente;
        this.editForm = {
          titulo: p.titulo,
          descripcion: p.descripcion || '',
          prioridad: p.prioridad,
          area: p.area || 'Proyectos',
          fecha_limite: p.fecha_limite ? p.fecha_limite.slice(0, 10) : '',
          asignado_a: p.asignado_a,
          estatus: p.estatus
        };
      }
    });
  }

  guardarEdicionAdmin() {
    const id = this.detalleAbierto()?.pendiente.id;
    this.http.put(`${environment.apiUrl}/pendientes/${id}`, this.editForm).subscribe({
      next: () => {
        this.modoEdicionAdmin.set(false);
        this.notificar('ok', 'Pendiente actualizado.');
        this.abrirDetalle(id);
        this.cargarPendientes();
      }
    });
  }

  onFilesDetalle(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) this.archivosSubirDetalle.set(Array.from(input.files));
  }

  subirArchivosEnDetalle() {
    const id = this.detalleAbierto()?.pendiente.id;
    if (!id || this.archivosSubirDetalle().length === 0) return;

    const fd = new FormData();
    fd.append('tipo_documento', this.tipoDocumentoSubida);
    for (const file of this.archivosSubirDetalle()) {
      fd.append('documentos', file);
    }

    this.http.post(`${environment.apiUrl}/pendientes/${id}/documentos`, fd).subscribe({
      next: () => {
        this.archivosSubirDetalle.set([]);
        this.notificar('ok', 'Documentos cargados.');
        this.abrirDetalle(id);
        this.cargarPendientes();
      }
    });
  }

  enviarComentario() {
    const id = this.detalleAbierto()?.pendiente.id;
    if (!id || !this.nuevoComentario.trim()) return;

    this.http.post(`${environment.apiUrl}/pendientes/${id}/comentarios`, { comentario: this.nuevoComentario }).subscribe({
      next: () => {
        this.nuevoComentario = '';
        this.abrirDetalle(id);
        this.cargarPendientes();
      }
    });
  }

  validarTerminado(id: number) {
    this.http.patch(`${environment.apiUrl}/pendientes/${id}/validar`, {}).subscribe({
      next: () => {
        this.notificar('ok', '✅ Pendiente validado como terminado.');
        if (this.detalleAbierto()?.pendiente.id === id) this.abrirDetalle(id);
        this.cargarPendientes();
      }
    });
  }

  cerrarDefinitivo(id: number) {
    this.http.patch(`${environment.apiUrl}/pendientes/${id}/cerrar`, {}).subscribe({
      next: () => {
        this.notificar('ok', '🔒 Pendiente cerrado definitivamente.');
        if (this.detalleAbierto()?.pendiente.id === id) this.abrirDetalle(id);
        this.cargarPendientes();
      }
    });
  }

  eliminarPendiente(id: number) {
    if (!confirm('¿Seguro que deseas eliminar este pendiente y todos sus documentos?')) return;
    this.http.delete(`${environment.apiUrl}/pendientes/${id}`).subscribe({
      next: () => {
        this.detalleAbierto.set(null);
        this.notificar('ok', '🗑️ Pendiente eliminado.');
        this.cargarPendientes();
      }
    });
  }

  exportarExcel() {
    const params: any = {};
    if (this.auth.esAdmin() && this.filtroPersonaId()) {
      params.usuario_id = this.filtroPersonaId();
    }
    if (this.filtroEstatus()) {
      params.estatus = this.filtroEstatus();
    }
    if (this.filtroArea() && this.filtroArea() !== 'TODAS') {
      params.area = this.filtroArea();
    }

    this.http.get(`${environment.apiUrl}/pendientes/exportar/excel`, {
      params,
      responseType: 'blob'
    }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const sufijoArea = this.filtroArea() !== 'TODAS' ? `_${this.filtroArea().replace(/\s+/g, '_')}` : '';
        a.download = this.auth.esAdmin()
          ? `Reporte_Pendientes${sufijoArea}.xlsx`
          : `Mis_Pendientes${sufijoArea}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.notificar('err', 'No se pudo descargar el archivo Excel.')
    });
  }

  private notificar(tipo: 'ok' | 'err', texto: string) {
    this.mensaje.set({ tipo, texto });
    setTimeout(() => this.mensaje.set(null), 4000);
  }
}