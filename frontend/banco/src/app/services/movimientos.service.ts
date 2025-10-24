import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { unwrapServiceResponse, ServiceResponse } from './http-helpers';
import { Movimiento } from '../models/movimiento.model';
import { API_BASE } from './api.constants';

@Injectable({
  providedIn: 'root'
})
export class MovimientosService {
  private base = `${API_BASE}/movimientos`;

  constructor(private http: HttpClient) {}

  list(params?: { numeroCuenta?: string; fechaDesde?: string; fechaHasta?: string }): Observable<Movimiento[]> {
    let httpParams = new HttpParams();
    if (params?.numeroCuenta) httpParams = httpParams.set('numeroCuenta', params.numeroCuenta);
    if (params?.fechaDesde) httpParams = httpParams.set('fechaDesde', params.fechaDesde);
    if (params?.fechaHasta) httpParams = httpParams.set('fechaHasta', params.fechaHasta);
    return this.http.get<ServiceResponse<Movimiento[]>>(this.base, { params: httpParams })
      .pipe(unwrapServiceResponse<Movimiento[]>());
  }

  get(id: number): Observable<any> {
    return this.http.get<ServiceResponse<any>>(`${this.base}/${id}`)
      .pipe(unwrapServiceResponse<any>());
  }

  create(data: any): Observable<any> {
    return this.http.post<ServiceResponse<any>>(this.base, data)
      .pipe(unwrapServiceResponse<any>());
  }

  update(id: number, data: any): Observable<any> {
    return this.http.put<ServiceResponse<any>>(`${this.base}/${id}`, data)
      .pipe(unwrapServiceResponse<any>());
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ServiceResponse<void>>(`${this.base}/${id}`)
      .pipe(unwrapServiceResponse<void>());
  }
}
