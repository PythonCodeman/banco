import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { MovimientosService } from './movimientos.service';
import { API_BASE } from './api.constants';
import { ServiceResponse } from './http-helpers';

describe('MovimientosService', () => {
  let service: MovimientosService;
  let httpMock: HttpTestingController;
  const baseUrl = `${API_BASE}/movimientos`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [MovimientosService]
    });
    service = TestBed.inject(MovimientosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('list()', () => {
    it('should return all movimientos without filter', () => {
      const mockMovimientos = [
        { movimientoId: 1, numeroCuenta: '001', tipoMovimiento: 'debito' as const, valor: -100, fecha: '2024-01-01', saldo: 900, tipoCuenta: 'ahorros', saldoInicial: 1000, estado: true, nombreCliente: 'John Doe' },
        { movimientoId: 2, numeroCuenta: '001', tipoMovimiento: 'credito' as const, valor: 200, fecha: '2024-01-02', saldo: 1100, tipoCuenta: 'ahorros', saldoInicial: 1000, estado: true, nombreCliente: 'John Doe' }
      ];
      const mockResponse: ServiceResponse<any[]> = {
        success: true,
        message: 'Success',
        data: mockMovimientos,
        statusCode: 200
      };

      service.list().subscribe(movimientos => {
        expect(movimientos.length).toBe(2);
        expect(movimientos[0].tipoMovimiento).toBe('debito');
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should filter movimientos by numeroCuenta', () => {
      const mockMovimientos = [
        { movimientoId: 1, numeroCuenta: '001', tipoMovimiento: 'debito', valor: -100, fecha: '2024-01-01', saldo: 900, tipoCuenta: 'ahorros', saldoInicial: 1000, estado: true, nombreCliente: 'John Doe' }
      ];
      const mockResponse: ServiceResponse<any[]> = {
        success: true,
        message: 'Success',
        data: mockMovimientos,
        statusCode: 200
      };

      service.list({ numeroCuenta: '001' }).subscribe(movimientos => {
        expect(movimientos.length).toBe(1);
        expect(movimientos[0].numeroCuenta).toBe('001');
      });

      const req = httpMock.expectOne(req => req.url === baseUrl);
      expect(req.request.params.get('numeroCuenta')).toBe('001');
      req.flush(mockResponse);
    });
  });

  describe('create()', () => {
    it('should create a debito movimiento with negative valor', () => {
      const newMovimiento = {
        numeroCuenta: '001',
        tipoMovimiento: 'debito',
        valor: -100
      };
      const createdMovimiento = { movimientoId: 1, ...newMovimiento, saldo: 900, fecha: '2024-01-01', tipoCuenta: 'ahorros', saldoInicial: 1000, estado: true, nombreCliente: 'John Doe' };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Created',
        data: createdMovimiento,
        statusCode: 201
      };

      service.create(newMovimiento).subscribe(movimiento => {
        expect(movimiento.movimientoId).toBe(1);
        expect(movimiento.valor).toBe(-100);
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body.valor).toBe(-100);
      req.flush(mockResponse);
    });

    it('should create a credito movimiento with positive valor', () => {
      const newMovimiento = {
        numeroCuenta: '001',
        tipoMovimiento: 'credito',
        valor: 200
      };
      const createdMovimiento = { movimientoId: 2, ...newMovimiento, saldo: 1200, fecha: '2024-01-02', tipoCuenta: 'ahorros', saldoInicial: 1000, estado: true, nombreCliente: 'John Doe' };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Created',
        data: createdMovimiento,
        statusCode: 201
      };

      service.create(newMovimiento).subscribe(movimiento => {
        expect(movimiento.valor).toBe(200);
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.body.valor).toBe(200);
      req.flush(mockResponse);
    });
  });

  describe('update()', () => {
    it('should update an existing movimiento', () => {
      const updatedMovimiento = {
        numeroCuenta: '001',
        tipoMovimiento: 'credito',
        valor: 250
      };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Updated',
        data: { movimientoId: 1, ...updatedMovimiento },
        statusCode: 200
      };

      service.update(1, updatedMovimiento).subscribe(movimiento => {
        expect(movimiento.valor).toBe(250);
      });

      const req = httpMock.expectOne(`${baseUrl}/1`);
      expect(req.request.method).toBe('PUT');
      req.flush(mockResponse);
    });
  });

  describe('delete()', () => {
    it('should delete a movimiento', () => {
      const mockResponse: ServiceResponse<void> = {
        success: true,
        message: 'Deleted',
        data: undefined as any,
        statusCode: 200
      };

      service.delete(1).subscribe(() => {
        expect(true).toBe(true);
      });

      const req = httpMock.expectOne(`${baseUrl}/1`);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });
});
