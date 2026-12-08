import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Licitacion {
  id: number;
  numero_procedimiento: string;
  titulo: string;
  dependencia: string;
  entidad_federativa: string;
  tipo_contratacion: 'LICITACION_PUBLICA' | 'INVITACION_A_3' | 'ADJUDICACION_DIRECTA' | 'OTRO';
  caracter: 'NACIONAL' | 'INTERNACIONAL';
  fecha_publicacion?: string;
  fecha_junta_aclaraciones?: string;
  fecha_apertura?: string;
  fecha_fallo?: string;
  estatus: 'VIGENTE' | 'EN_PREPARACION' | 'PRESENTADA' | 'ADJUDICADA' | 'NO_ADJUDICADA' | 'DESCARTADA';
  url_origen?: string;
  archivo_bases?: string;
  resumen?: string;
  registrado_por_nombre?: string;
  created_at?: string;
}

export interface LicitacionAlerta {
  id: number;
  palabra_clave: string;
  entidad_federativa?: string;
  activa: number;
}

export interface RespuestaPaginada<T> {
  total: number;
  page: number;
  totalPages: number;
  data: T[];
}

@Injectable({
  providedIn: 'root'
})
export class LicitacionesService {
  private apiUrl = `${environment.apiUrl}/licitaciones`;
  public uploadsUrl = environment.apiUrl.replace(/\/api\/?$/, '/uploads_pendientes');

  constructor(private http: HttpClient) {}

  listar(filtros: {
    q?: string;
    estatus?: string;
    tipo?: string;
    entidad?: string;
    desde?: string;
    hasta?: string;
    page?: number;
    limit?: number;
  }): Observable<RespuestaPaginada<Licitacion>> {
    let params = new HttpParams();
    Object.entries(filtros).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    });
    return this.http.get<RespuestaPaginada<Licitacion>>(this.apiUrl, { params });
  }

  crear(datos: FormData): Observable<{ message: string; id: number }> {
    return this.http.post<{ message: string; id: number }>(this.apiUrl, datos);
  }

  actualizar(id: number, datos: Partial<Licitacion> | FormData): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/${id}`, datos);
  }

  convertirAPendiente(
    licitacionId: number,
    payload: { asignado_a: number; prioridad: string; fecha_limite?: string; notas_extra?: string }
  ): Observable<{ message: string; pendienteId: number }> {
    return this.http.post<{ message: string; pendienteId: number }>(
      `${this.apiUrl}/${licitacionId}/convertir-pendiente`,
      payload
    );
  }

  // Alertas de WhatsApp por palabra clave
  listarAlertas(): Observable<LicitacionAlerta[]> {
    return this.http.get<LicitacionAlerta[]>(`${this.apiUrl}/alertas/mis-alertas`);
  }

  crearAlerta(palabra_clave: string, entidad_federativa?: string): Observable<{ id: number; message: string }> {
    return this.http.post<{ id: number; message: string }>(`${this.apiUrl}/alertas`, {
      palabra_clave,
      entidad_federativa
    });
  }

  eliminarAlerta(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/alertas/${id}`);
  }


  sincronizarAhora(): Observable<{ message: string; encontradas: number; nuevas: number }> {
    return this.http.post<{ message: string; encontradas: number; nuevas: number }>(
      `${this.apiUrl}/sincronizar`,
      {}
    );
  }
  
}