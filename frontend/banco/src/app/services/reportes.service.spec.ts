import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ReportesService } from './reportes.service';
import { API_BASE } from './api.constants';
import { ServiceResponse } from './http-helpers';
import { EstadoCuentaReporte, BackendReporteResponse } from '../models/reporte.model';

describe('ReportesService', () => {
  let service: ReportesService;
  let httpMock: HttpTestingController;
  const baseUrl = `${API_BASE}/reportes`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ReportesService]
    });
    service = TestBed.inject(ReportesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getEstadoCuenta()', () => {
    it('should fetch and transform backend response with per-cuenta cambioNeto', () => {
      const backend: BackendReporteResponse = {
        cliente: { nombre: 'John Doe', identificacion: '12345' },
        reporte: [
          {
            numeroCuenta: '001',
            tipoCuenta: 'ahorros',
            saldoInicial: 1000,
            estado: true,
            saldoActual: 1300,
            movimientos: [],
            totalCreditos: 500,
            totalDebitos: -200
          }
        ]
      };

      const mockResponse: ServiceResponse<BackendReporteResponse> = {
        success: true,
        message: 'Success',
        data: backend,
        statusCode: 200
      };

      service.getEstadoCuenta(1, '2024-01-01', '2024-01-31').subscribe(reporte => {
        expect(reporte.nombreCliente).toBe('John Doe');
        expect(reporte.identificacion).toBe('12345');
        expect(reporte.cuentas.length).toBe(1);
        const c = reporte.cuentas[0];
        expect(c.numeroCuenta).toBe('001');
        expect(c.saldoInicial).toBe(1000);
        expect(c.totalCreditos).toBe(500);
        expect(c.totalDebitos).toBe(-200);
        expect(c.cambioNeto).toBe(300);
        expect(c.saldoFinal).toBe(1300);
      });

      const req = httpMock.expectOne(req => req.url === baseUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('clienteId')).toBe('1');
      expect(req.request.params.get('fechaDesde')).toBe('2024-01-01');
      expect(req.request.params.get('fechaHasta')).toBe('2024-01-31');
      req.flush(mockResponse);
    });
  });

  describe('getEstadoCuentaPDF()', () => {
    it('should fetch PDF as base64 string', () => {
      const mockBase64 = 'JVBERi0xLjQKJeLjz9MKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwo+Pg==';
      const mockResponse: ServiceResponse<string> = {
        success: true,
        message: 'Success',
        data: mockBase64,
        statusCode: 200
      };

      service.getEstadoCuentaPDF(1, '2024-01-01', '2024-01-31').subscribe(base64 => {
        expect(base64).toBe(mockBase64);
      });

      const req = httpMock.expectOne(req => req.url === `${baseUrl}/pdf`);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('clienteId')).toBe('1');
      req.flush(mockResponse);
    });
  });
});
