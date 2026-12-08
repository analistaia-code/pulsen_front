import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  LicitacionesService,
  Licitacion,
  LicitacionAlerta
} from '../../services/licitaciones.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-licitaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './licitaciones.html',
  styleUrl: './licitaciones.scss'
})
export class LicitacionesComponent implements OnInit, OnDestroy {
  licitaciones: Licitacion[] = [];
  usuarios: Array<{ id: number; nombre_completo: string }> = [];
  alertas: LicitacionAlerta[] = [];

  cargando = false;
  totalRegistros = 0;
  paginaActual = 1;
  totalPaginas = 1;

  // Filtros del buscador
  filtros = {
    q: '',
    estatus: '',
    tipo: '',
    entidad: '',
    desde: '',
    hasta: ''
  };

  private busquedaSubject = new Subject<string>();
  private busquedaSub?: Subscription;

  // Control de modales
  mostrarModalAlta = false;
  mostrarModalConvertir = false;
  mostrarModalAlertas = false;
  guardando = false;

  // Formulario Alta de Licitación
  nuevaLicitacion = this.obtenerModeloVacio();
  archivoSeleccionado: File | null = null;

  // Formulario Convertir a Pendiente
  licitacionSeleccionada: Licitacion | null = null;
  formConvertir = {
    asignado_a: 0,
    prioridad: 'ALTA',
    fecha_limite: '',
    notas_extra: ''
  };

  // Formulario Nueva Alerta WhatsApp
  nuevaAlerta = {
    palabra_clave: '',
    entidad_federativa: ''
  };

  constructor(
    public licitacionesService: LicitacionesService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.buscar();
    this.cargarUsuarios();
    this.cargarAlertas();

    // Búsqueda reactiva al teclear (espera 350ms tras dejar de escribir)
    this.busquedaSub = this.busquedaSubject
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe(() => {
        this.paginaActual = 1;
        this.buscar();
      });
  }

  ngOnDestroy(): void {
    this.busquedaSub?.unsubscribe();
  }

  onBuscarTecleando(): void {
    this.busquedaSubject.next(this.filtros.q);
  }

  buscar(): void {
      this.cargando = true;

      // Enviar únicamente los filtros que tienen valor para evitar errores de query params vacíos
      const paramsLimpios: any = {
        page: this.paginaActual,
        limit: 15
      };

      if (this.filtros.q?.trim()) paramsLimpios.q = this.filtros.q.trim();
      if (this.filtros.estatus) paramsLimpios.estatus = this.filtros.estatus;
      if (this.filtros.tipo) paramsLimpios.tipo = this.filtros.tipo;
      if (this.filtros.entidad?.trim()) paramsLimpios.entidad = this.filtros.entidad.trim();
      if (this.filtros.desde) paramsLimpios.desde = this.filtros.desde;
      if (this.filtros.hasta) paramsLimpios.hasta = this.filtros.hasta;

      this.licitacionesService.listar(paramsLimpios).subscribe({
        next: (res: any) => {
          if (Array.isArray(res)) {
            this.licitaciones = res;
            this.totalRegistros = res.length;
            this.totalPaginas = 1;
          } else {
            this.licitaciones = res?.data || [];
            this.totalRegistros = res?.total ?? this.licitaciones.length;
            this.totalPaginas = res?.totalPages || 1;
          }
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          console.error('Error al cargar licitaciones:', err);
        }
      });
    }

  limpiarFiltros(): void {
    this.filtros = { q: '', estatus: '', tipo: '', entidad: '', desde: '', hasta: '' };
    this.paginaActual = 1;
    this.buscar();
  }

  cambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina < 1 || nuevaPagina > this.totalPaginas) return;
    this.paginaActual = nuevaPagina;
    this.buscar();
  }

cargarUsuarios(): void {
    // Usa la misma ruta que tu tablero (ej. /auth/usuarios)
    this.http.get<any>(`${environment.apiUrl}/auth/usuarios`).subscribe({
      next: (res) => {
        const lista = Array.isArray(res) ? res : (res.data || res.usuarios || []);
        this.usuarios = lista.filter((u: any) => u.activo === 1 || u.activo === true || u.activo === undefined);
      },
      error: (err) => {
        console.error('No se pudieron cargar los usuarios:', err);
      }
    });
  }

  // --- ALTA DE LICITACIÓN ---
  abrirModalAlta(): void {
    this.nuevaLicitacion = this.obtenerModeloVacio();
    this.archivoSeleccionado = null;
    this.mostrarModalAlta = true;
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.archivoSeleccionado = input.files?.[0] || null;
  }

  guardarLicitacion(): void {
    if (!this.nuevaLicitacion.numero_procedimiento || !this.nuevaLicitacion.titulo || !this.nuevaLicitacion.dependencia) {
      alert('Completa número de procedimiento, título y dependencia.');
      return;
    }

    this.guardando = true;
    const formData = new FormData();
    Object.entries(this.nuevaLicitacion).forEach(([k, v]) => {
      if (v) formData.append(k, v);
    });
    if (this.archivoSeleccionado) {
      formData.append('archivo_bases', this.archivoSeleccionado);
    }

    this.licitacionesService.crear(formData).subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarModalAlta = false;
        this.buscar();
      },
      error: (err) => {
        this.guardando = false;
        alert(err.error?.message || 'Error al registrar licitación.');
      }
    });
  }

  cambiarEstatusRapido(lic: Licitacion, nuevoEstatus: string): void {
    this.licitacionesService.actualizar(lic.id, { estatus: nuevoEstatus as any }).subscribe({
      next: () => {
        lic.estatus = nuevoEstatus as any;
      },
      error: () => alert('No se pudo actualizar el estatus.')
    });
  }

  // --- CONVERTIR A PENDIENTE ---
  abrirModalConvertir(lic: Licitacion): void {
    this.licitacionSeleccionada = lic;
    this.formConvertir = {
      asignado_a: this.usuarios[0]?.id || 0,
      prioridad: 'ALTA',
      fecha_limite: lic.fecha_apertura ? lic.fecha_apertura.slice(0, 16) : '',
      notas_extra: ''
    };
    this.mostrarModalConvertir = true;
  }

  confirmarConversion(): void {
    if (!this.licitacionSeleccionada || !this.formConvertir.asignado_a) {
      alert('Selecciona un responsable para asignar el pendiente.');
      return;
    }

    this.guardando = true;
    this.licitacionesService
      .convertirAPendiente(this.licitacionSeleccionada.id, this.formConvertir)
      .subscribe({
        next: (res) => {
          this.guardando = false;
          this.mostrarModalConvertir = false;
          alert(`✅ Pendiente #${res.pendienteId} creado y notificado por WhatsApp/Correo.`);
          this.buscar();
        },
        error: () => {
          this.guardando = false;
          alert('Error al convertir la licitación en pendiente.');
        }
      });
  }

  // --- ALERTAS WHATSAPP ---
  cargarAlertas(): void {
    this.licitacionesService.listarAlertas().subscribe({
      next: (res) => (this.alertas = res),
      error: () => {}
    });
  }

  agregarAlerta(): void {
    if (!this.nuevaAlerta.palabra_clave.trim()) return;
    this.licitacionesService
      .crearAlerta(this.nuevaAlerta.palabra_clave, this.nuevaAlerta.entidad_federativa)
      .subscribe({
        next: () => {
          this.nuevaAlerta = { palabra_clave: '', entidad_federativa: '' };
          this.cargarAlertas();
        },
        error: () => alert('Error al crear la alerta.')
      });
  }

  borrarAlerta(id: number): void {
    this.licitacionesService.eliminarAlerta(id).subscribe({
      next: () => this.cargarAlertas()
    });
  }

  private obtenerModeloVacio() {
    return {
      numero_procedimiento: '',
      titulo: '',
      dependencia: '',
      entidad_federativa: 'Nacional',
      tipo_contratacion: 'LICITACION_PUBLICA',
      caracter: 'NACIONAL',
      fecha_publicacion: '',
      fecha_junta_aclaraciones: '',
      fecha_apertura: '',
      fecha_fallo: '',
      url_origen: '',
      resumen: ''
    };
  }

  sincronizando = false;


   sincronizarPortales(): void {
    if (this.sincronizando) return;
    this.sincronizando = true;

    this.licitacionesService.sincronizarAhora().subscribe({
      next: (res) => {
        this.sincronizando = false;
        alert(res.message || `Sincronización lista: ${res.nuevas} nuevas licitaciones agregadas.`);
        this.paginaActual = 1;
        this.buscar(); // Recarga toda la tabla mostrando las nuevas arriba
      },
      error: (err) => {
        this.sincronizando = false;
        console.error('Error al sincronizar portales:', err);
        alert(err.error?.message || 'Ocurrió un error al buscar licitaciones en los portales.');
      }
    });
  }

}