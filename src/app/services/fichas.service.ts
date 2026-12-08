import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FichasService {
  private apiUrl = `${environment.apiUrl}/fichas-tecnicas`;
  public baseUrl = environment.apiUrl.replace(/\/api\/?$/, '');

  constructor(private http: HttpClient) {}

  listar(q = ''): Observable<any[]> {
    let params = new HttpParams();
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<any[]>(this.apiUrl, { params });
  }

  obtenerPorId(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  eliminar(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  generarConIA(formData: FormData): Observable<{ message: string; id: number; ficha: any }> {
    return this.http.post<{ message: string; id: number; ficha: any }>(`${this.apiUrl}/generar`, formData);
  }

  descargarWord(ficha: any): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/exportar-docx`, { ficha }, { responseType: 'blob' });
  }
}