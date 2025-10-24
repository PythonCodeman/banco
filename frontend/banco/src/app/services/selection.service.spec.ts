import { TestBed } from '@angular/core/testing';
import { SelectionService } from './selection.service';
import { Cliente } from '../models/cliente.model';
import { Cuenta } from '../models/cuenta.model';

describe('SelectionService', () => {
  let service: SelectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SelectionService]
    });
    service = TestBed.inject(SelectionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('selectCliente()', () => {
    it('should set selected cliente', (done) => {
      const mockCliente: Cliente = {
        clienteId: 1,
        nombre: 'John Doe',
        identificacion: '12345',
        genero: 'M',
        edad: 30,
        direccion: '',
        telefono: '',
        personaEstado: true,
        clienteEstado: true
      };

      service.selectedCliente$.subscribe(cliente => {
        if (cliente) {
          expect(cliente).toEqual(mockCliente);
          done();
        }
      });

      service.selectCliente(mockCliente);
    });

    it('should clear selected cuenta when cliente changes', () => {
      const mockCliente: Cliente = {
        clienteId: 1,
        nombre: 'John Doe',
        identificacion: '12345',
        genero: 'M',
        edad: 30,
        direccion: '',
        telefono: '',
        personaEstado: true,
        clienteEstado: true
      };
      const mockCuenta: Cuenta = {
  // removed cuentaId
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 1000,
        saldoActual: 1000,
        estado: true,
        clienteId: 1,
        nombreCliente: 'John Doe'
      };

        // removed cuentaId
      expect(service.getSelectedCuenta()).toEqual(mockCuenta);
      service.selectCliente(mockCliente);
      expect(service.getSelectedCuenta()).toBeNull();
    });

    it('should handle null cliente', () => {
      service.selectCliente(null);
      expect(service.getSelectedCliente()).toBeNull();
    });
  });

  describe('selectCuenta()', () => {
    it('should set selected cuenta', (done) => {
      const mockCuenta: Cuenta = {
  // removed cuentaId
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 1000,
        saldoActual: 1000,
        estado: true,
        clienteId: 1,
        nombreCliente: 'John Doe'
      };

      service.selectedCuenta$.subscribe(cuenta => {
        if (cuenta) {
          expect(cuenta).toEqual(mockCuenta);
          done();
        }
      });

      service.selectCuenta(mockCuenta);
    });

    it('should handle null cuenta', () => {
      service.selectCuenta(null);
      expect(service.getSelectedCuenta()).toBeNull();
    });
  });

  describe('getSelectedCliente()', () => {
    it('should return current selected cliente synchronously', () => {
      const mockCliente: Cliente = {
        clienteId: 1,
        nombre: 'John Doe',
        identificacion: '12345',
        genero: 'M',
        edad: 30,
        direccion: '',
        telefono: '',
        personaEstado: true,
        clienteEstado: true
      };

      service.selectCliente(mockCliente);
      expect(service.getSelectedCliente()).toEqual(mockCliente);
    });
  });

  describe('getSelectedCuenta()', () => {
    it('should return current selected cuenta synchronously', () => {
      const mockCuenta: Cuenta = {
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 1000,
        saldoActual: 1000,
        estado: true,
        clienteId: 1,
        nombreCliente: 'John Doe'
      };

      service.selectCuenta(mockCuenta);
      expect(service.getSelectedCuenta()).toEqual(mockCuenta);
    });
  });

  describe('clearAll()', () => {
    it('should clear both selected cliente and cuenta', () => {
      const mockCliente: Cliente = {
        clienteId: 1,
        nombre: 'John Doe',
        identificacion: '12345',
        genero: 'M',
        edad: 30,
        direccion: '',
        telefono: '',
        personaEstado: true,
        clienteEstado: true
      };
      const mockCuenta: Cuenta = {
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 1000,
        saldoActual: 1000,
        estado: true,
        clienteId: 1,
        nombreCliente: 'John Doe'
      };

      service.selectCliente(mockCliente);
      service.selectCuenta(mockCuenta);
      
      service.clearAll();
      
      expect(service.getSelectedCliente()).toBeNull();
      expect(service.getSelectedCuenta()).toBeNull();
    });
  });
});
