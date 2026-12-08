import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FichasService } from '../../services/fichas.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-fichas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './fichas.html',
  styleUrl: './fichas.scss'
})
export class FichasComponent implements OnInit {
  vistaActiva: 'crear' | 'historial' = 'crear';

  // Formulario nueva ficha
  nombreProducto = '';
  marcaModelo = '';
  descripcion = '';

  archivoEjemplo: File | null = null;
  documentosSoporte: File[] = [];
  fotosSeleccionadas: File[] = [];
  previewsFotos: string[] = [];

  generando = false;
  fichaGenerada: any = null;

  // Historial almacenado
  fichasGuardadas: any[] = [];
  busquedaHistorial = '';
  cargandoHistorial = false;

  constructor(
    public fichasService: FichasService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.cargandoHistorial = true;
    this.fichasService.listar(this.busquedaHistorial).subscribe({
      next: (rows) => {
        this.fichasGuardadas = rows;
        this.cargandoHistorial = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargandoHistorial = false;
        this.cdr.detectChanges();
      }
    });
  }

  abrirFichaGuardada(id: number): void {
    this.fichasService.obtenerPorId(id).subscribe({
      next: (ficha) => {
        this.fichaGenerada = ficha;
        this.vistaActiva = 'crear';
        this.cdr.detectChanges();
      },
      error: () => alert('No se pudo cargar la ficha seleccionada.')
    });
  }

  borrarFicha(id: number): void {
    if (!confirm('¿Eliminar esta ficha técnica almacenada?')) return;
    this.fichasService.eliminar(id).subscribe({
      next: () => {
        if (this.fichaGenerada?.id === id) this.fichaGenerada = null;
        this.cargarHistorial();
      }
    });
  }

  onEjemploSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.archivoEjemplo = input.files?.[0] || null;
    this.cdr.detectChanges();
  }

  onDocumentosYFotosJalados(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const archivos = Array.from(input.files);

    for (const file of archivos) {
      if (file.type.startsWith('image/')) {
        if (this.fotosSeleccionadas.length < 6) {
          this.fotosSeleccionadas.push(file);
          const reader = new FileReader();
          reader.onload = (e) => {
            if (e.target?.result) {
              this.previewsFotos.push(e.target.result as string);
              this.cdr.detectChanges();
            }
          };
          reader.readAsDataURL(file);
        }
      } else {
        if (this.documentosSoporte.length < 4) {
          this.documentosSoporte.push(file);
        }
      }
    }

    input.value = '';
    this.cdr.detectChanges();
  }

  quitarDocumento(index: number): void {
    this.documentosSoporte.splice(index, 1);
  }

  quitarFoto(index: number): void {
    this.fotosSeleccionadas.splice(index, 1);
    this.previewsFotos.splice(index, 1);
  }

  generarFicha(): void {
    if (
      !this.descripcion.trim() &&
      this.fotosSeleccionadas.length === 0 &&
      this.documentosSoporte.length === 0
    ) {
      alert('Jala al menos un documento, fotografía o escribe una descripción del artículo.');
      return;
    }

    this.generando = true;
    const formData = new FormData();
    formData.append('nombre_producto', this.nombreProducto);
    formData.append('marca_modelo', this.marcaModelo);
    formData.append('descripcion', this.descripcion);

    if (this.archivoEjemplo) formData.append('ejemplo', this.archivoEjemplo);
    for (const foto of this.fotosSeleccionadas) formData.append('fotos', foto);
    for (const doc of this.documentosSoporte) formData.append('documentos_soporte', doc);

    this.fichasService.generarConIA(formData).subscribe({
      next: (res) => {
        this.fichaGenerada = res.ficha;
        this.generando = false;
        this.cargarHistorial();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.generando = false;
        this.cdr.detectChanges();
        alert(err.error?.message || 'Ocurrió un error al generar la ficha técnica.');
      }
    });
  }

  exportarWord(): void {
    if (!this.fichaGenerada) return;
    this.fichasService.descargarWord(this.fichaGenerada).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Ficha_${this.fichaGenerada.codigo_referencia || 'Tecnica'}.docx`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('No se pudo descargar el archivo Word.')
    });
  }

  imprimirPDF(): void {
    window.print();
  }
}