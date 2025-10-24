// Backend response structure
export interface BackendReporteResponse {
  cliente: {
    nombre: string;
    identificacion: string;
  };
  reporte: BackendReporteCuenta[];
}

export interface BackendReporteCuenta {
  numeroCuenta: string;
  tipoCuenta: string;
  saldoInicial: number;
  estado: boolean;
  saldoActual: number;
  movimientos: BackendReporteMovimiento[];
  totalCreditos: number;
  totalDebitos: number;
}

export interface BackendReporteMovimiento {
  fecha: string;
  tipoMovimiento: 'debito' | 'credito';
  valor: number;
  saldo: number;
}

// Frontend display structure (transformed from backend)
export interface ReporteCuenta {
  numeroCuenta: string;
  tipoCuenta: string;
  saldoInicial: number;
  totalDebitos: number;
  totalCreditos: number;
  cambioNeto: number; // totalCreditos + totalDebitos (débitos vienen negativos)
  saldoFinal: number;
  movimientos: ReporteMovimiento[];
}

export interface ReporteMovimiento {
  fecha: string;
  tipoMovimiento: 'debito' | 'credito';
  valor: number;
  saldo: number;
}

export interface EstadoCuentaReporte {
  clienteId: number;
  nombreCliente: string;
  identificacion: string;
  fechaDesde: string;
  fechaHasta: string;
  cuentas: ReporteCuenta[];
}

