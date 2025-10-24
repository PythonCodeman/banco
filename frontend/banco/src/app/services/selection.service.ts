import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Cliente } from '../models/cliente.model';
import { Cuenta } from '../models/cuenta.model';

@Injectable({ providedIn: 'root' })
export class SelectionService {
  private selectedClienteSubject = new BehaviorSubject<Cliente | null>(null);
  private selectedCuentaSubject = new BehaviorSubject<Cuenta | null>(null);

  readonly selectedCliente$ = this.selectedClienteSubject.asObservable();
  readonly selectedCuenta$ = this.selectedCuentaSubject.asObservable();

  selectCliente(c: Cliente | null) {
    this.selectedClienteSubject.next(c);
    // when client changes, clear selected cuenta to avoid confusion
    this.selectedCuentaSubject.next(null);
  }

  selectCuenta(c: Cuenta | null) {
    this.selectedCuentaSubject.next(c);
  }

  // synchronous getters for current selection (convenience for components)
  getSelectedCliente(): Cliente | null {
    return this.selectedClienteSubject.getValue();
  }

  getSelectedCuenta(): Cuenta | null {
    return this.selectedCuentaSubject.getValue();
  }

  clearAll() {
    this.selectedClienteSubject.next(null);
    this.selectedCuentaSubject.next(null);
  }
}
