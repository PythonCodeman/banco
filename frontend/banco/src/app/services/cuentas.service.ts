import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { unwrapServiceResponse, ServiceResponse } from './http-helpers';
import { Cuenta } from '../models/cuenta.model';
import { API_BASE } from './api.constants';

@Injectable({
  providedIn: 'root'
})
export class CuentasService {
  private base = `${API_BASE}/cuentas`;

  constructor(private http: HttpClient) {}

  list(params?: { clienteId?: number }): Observable<Cuenta[]> {
    let httpParams = new HttpParams();
    if (params?.clienteId) {
      httpParams = httpParams.set('clienteId', `${params.clienteId}`);
    }
    return this.http.get<ServiceResponse<Cuenta[]>>(this.base, { params: httpParams })
      .pipe(unwrapServiceResponse<Cuenta[]>());
  }

  get(numeroCuenta: string): Observable<any> {
    return this.http.get<ServiceResponse<any>>(`${this.base}/${numeroCuenta}`)
      .pipe(unwrapServiceResponse<any>());
  }

  create(data: any): Observable<any> {
    return this.http.post<ServiceResponse<any>>(this.base, data)
      .pipe(unwrapServiceResponse<any>());
  }

  update(numeroCuenta: string, data: any): Observable<any> {
    return this.http.put<ServiceResponse<any>>(`${this.base}/${numeroCuenta}`, data)
      .pipe(unwrapServiceResponse<any>());
  }

  delete(numeroCuenta: string): Observable<void> {
    return this.http.delete<ServiceResponse<void>>(`${this.base}/${numeroCuenta}`)
      .pipe(unwrapServiceResponse<void>());
  }
}
