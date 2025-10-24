import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { unwrapServiceResponse, ServiceResponse } from './http-helpers';
import { EstadoCuentaReporte, BackendReporteResponse } from '../models/reporte.model';
import { API_BASE } from './api.constants';

@Injectable({
  providedIn: 'root'
})
export class ReportesService {
  private base = `${API_BASE}/reportes`;

  constructor(private http: HttpClient) {}

  /**
   * Get estado de cuenta report for a cliente within a date range
   * Transforms backend response to frontend display structure
   */
  getEstadoCuenta(clienteId: number, fechaDesde: string, fechaHasta: string): Observable<EstadoCuentaReporte> {
    const params = {
      clienteId: clienteId.toString(),
      fechaDesde,
      fechaHasta
    };
    return this.http.get<ServiceResponse<BackendReporteResponse>>(this.base, { params })
      .pipe(
        unwrapServiceResponse<BackendReporteResponse>(),
        map(backendData => this.transformBackendResponse(backendData, clienteId, fechaDesde, fechaHasta))
      );
  }

  /**
   * Transform backend response to frontend structure
   */
  private transformBackendResponse(
    backendData: BackendReporteResponse,
    clienteId: number,
    fechaDesde: string,
    fechaHasta: string
  ): EstadoCuentaReporte {
    // Transform cuentas with per-cuenta resumen (including cambioNeto)
    const cuentas = backendData.reporte.map(cuenta => ({
      numeroCuenta: cuenta.numeroCuenta,
      tipoCuenta: cuenta.tipoCuenta,
      saldoInicial: cuenta.saldoInicial,
      totalDebitos: cuenta.totalDebitos,
      totalCreditos: cuenta.totalCreditos,
      cambioNeto: cuenta.totalCreditos + cuenta.totalDebitos,
      saldoFinal: cuenta.saldoActual, // Backend uses saldoActual
      movimientos: cuenta.movimientos.map(mov => ({
        fecha: mov.fecha,
        tipoMovimiento: mov.tipoMovimiento,
        valor: mov.valor,
        saldo: mov.saldo
      }))
    }));

    return {
      clienteId,
      nombreCliente: backendData.cliente.nombre,
      identificacion: backendData.cliente.identificacion,
      fechaDesde,
      fechaHasta,
      cuentas
    };
  }

  /**
   * Get PDF report as base64 string
   */
  getEstadoCuentaPDF(clienteId: number, fechaDesde: string, fechaHasta: string): Observable<string> {
    const params = {
      clienteId: clienteId.toString(),
      fechaDesde,
      fechaHasta
    };
    return this.http.get<ServiceResponse<string>>(`${this.base}/pdf`, { params })
      .pipe(unwrapServiceResponse<string>());
  }
}
