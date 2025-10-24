import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { unwrapServiceResponse, ServiceResponse } from './http-helpers';
import { Cliente } from '../models/cliente.model';
import { API_BASE } from './api.constants';

@Injectable({
  providedIn: 'root'
})
export class ClientesService {
  private base = `${API_BASE}/clientes`;

  constructor(private http: HttpClient) {}

  list(): Observable<any[]> {
    return this.http.get<ServiceResponse<any[]>>(this.base).pipe(unwrapServiceResponse<any[]>());
  }

  get(id: number): Observable<any> {
    return this.http.get<ServiceResponse<any>>(`${this.base}/${id}`).pipe(unwrapServiceResponse<any>());
  }

  // Accept any payload shape; components/forms should construct the expected object
  create(data: any): Observable<any> {
    return this.http.post<ServiceResponse<any>>(this.base, data).pipe(unwrapServiceResponse<any>());
  }

  

  update(id: number, data: any): Observable<any> {
    return this.http.put<ServiceResponse<any>>(`${this.base}/${id}`, data).pipe(unwrapServiceResponse<any>());
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ServiceResponse<void>>(`${this.base}/${id}`).pipe(unwrapServiceResponse<void>());
  }

  // Authenticate a cliente by id and MD5-hashed password
  authenticate(clienteId: number, passwordHash: string): Observable<any> {
    const url = `${this.base}/Authenticate`;
    return this.http
      .post<ServiceResponse<any>>(url, { Id: clienteId, Password: passwordHash })
      .pipe(unwrapServiceResponse<any>());
  }
}
