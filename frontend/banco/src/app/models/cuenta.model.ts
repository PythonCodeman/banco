export interface Cuenta {
  numeroCuenta: string;
  tipoCuenta: 'ahorros' | 'corriente';
  saldoInicial: number;
  saldoActual: number;
  clienteId: number;
  estado: boolean;
  nombreCliente: string;
}
