export interface Movimiento {
  movimientoId: number;
  fecha: string;
  valor: number;
  saldo: number;
  numeroCuenta: string;
  tipoCuenta: string;
  tipoMovimiento: 'debito' | 'credito';
  saldoInicial: number;
  estado: boolean;
  nombreCliente: string;
}
