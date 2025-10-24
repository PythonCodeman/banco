import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CuentasService } from './cuentas.service';
import { API_BASE } from './api.constants';
import { ServiceResponse } from './http-helpers';

describe('CuentasService', () => {
  let service: CuentasService;
  let httpMock: HttpTestingController;
  const baseUrl = `${API_BASE}/cuentas`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CuentasService]
    });
    service = TestBed.inject(CuentasService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('list()', () => {
    it('should return all cuentas without filter', () => {
      const mockCuentas = [
  { numeroCuenta: '001', tipoCuenta: 'ahorros' as const, saldoActual: 1000, saldoInicial: 1000, clienteId: 1, estado: true, nombreCliente: 'John Doe' },
  { numeroCuenta: '002', tipoCuenta: 'corriente' as const, saldoActual: 2000, saldoInicial: 2000, clienteId: 1, estado: true, nombreCliente: 'John Doe' }
      ];
      const mockResponse: ServiceResponse<any[]> = {
        success: true,
        message: 'Success',
        data: mockCuentas,
        statusCode: 200
      };

      service.list().subscribe(cuentas => {
        expect(cuentas.length).toBe(2);
        expect(cuentas[0].numeroCuenta).toBe('001');
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should filter cuentas by clienteId', () => {
      const mockCuentas = [
  { numeroCuenta: '001', clienteId: 5, tipoCuenta: 'ahorros', saldoInicial: 1000, saldoActual: 1000, estado: true, nombreCliente: 'John Doe' }
      ];
      const mockResponse: ServiceResponse<any[]> = {
        success: true,
        message: 'Success',
        data: mockCuentas,
        statusCode: 200
      };

      service.list({ clienteId: 5 }).subscribe(cuentas => {
        expect(cuentas.length).toBe(1);
        expect(cuentas[0].clienteId).toBe(5);
      });

      const req = httpMock.expectOne(req => req.url === baseUrl);
      expect(req.request.params.get('clienteId')).toBe('5');
      req.flush(mockResponse);
    });
  });

  describe('create()', () => {
    it('should create a new cuenta', () => {
      const newCuenta = {
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 1000,
        clienteId: 1
      };
  const createdCuenta = { ...newCuenta, saldoActual: 1000, estado: true, nombreCliente: 'John Doe' };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Created',
        data: createdCuenta,
        statusCode: 201
      };

      service.create(newCuenta).subscribe(cuenta => {
    expect(cuenta.numeroCuenta).toBe('001');
        expect(cuenta.numeroCuenta).toBe('001');
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(newCuenta);
      req.flush(mockResponse);
    });
  });

  describe('update()', () => {
    it('should update a cuenta', () => {
      const updatedCuenta = { numeroCuenta: '12345', tipoCuenta: 'corriente', saldoInicial: 1000, estado: true };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Updated',
  data: { ...updatedCuenta },
        statusCode: 200
      };

      service.update('12345', updatedCuenta).subscribe(cuenta => {
        expect(cuenta.tipoCuenta).toBe('corriente');
      });

      const req = httpMock.expectOne(`${baseUrl}/12345`);
      expect(req.request.method).toBe('PUT');
      req.flush(mockResponse);
    });
  });

  describe('delete()', () => {
    it('should delete a cuenta', () => {
      const mockResponse: ServiceResponse<void> = {
        success: true,
        message: 'Deleted',
        data: undefined as any,
        statusCode: 200
      };

      service.delete('12345').subscribe(() => {
        expect(true).toBe(true);
      });

      const req = httpMock.expectOne(`${baseUrl}/12345`);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });
});
