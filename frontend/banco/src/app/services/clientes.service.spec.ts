import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ClientesService } from './clientes.service';
import { API_BASE } from './api.constants';
import { ServiceResponse } from './http-helpers';

describe('ClientesService', () => {
  let service: ClientesService;
  let httpMock: HttpTestingController;
  const baseUrl = `${API_BASE}/clientes`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ClientesService]
    });
    service = TestBed.inject(ClientesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('list()', () => {
    it('should return a list of clientes and unwrap ServiceResponse', () => {
      const mockClientes = [
        { clienteId: 1, nombre: 'John Doe', identificacion: '12345' },
        { clienteId: 2, nombre: 'Jane Smith', identificacion: '67890' }
      ];
      const mockResponse: ServiceResponse<any[]> = {
        success: true,
        message: 'Success',
        data: mockClientes,
        statusCode: 200
      };

      service.list().subscribe(clientes => {
        expect(clientes).toEqual(mockClientes);
        expect(clientes.length).toBe(2);
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should handle error when StatusCode >= 400', () => {
      const mockResponse: ServiceResponse<any[]> = {
        success: false,
        message: 'Server error',
        data: null as any,
        statusCode: 500
      };

      service.list().subscribe(
        () => fail('should have failed'),
        error => {
          expect(error.serviceMessage).toBe('Server error');
          expect(error.serviceStatusCode).toBe(500);
        }
      );

      const req = httpMock.expectOne(baseUrl);
      req.flush(mockResponse);
    });
  });

  describe('get()', () => {
    it('should return a single cliente by id', () => {
      const mockCliente = { clienteId: 1, nombre: 'John Doe', identificacion: '12345' };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Success',
        data: mockCliente,
        statusCode: 200
      };

      service.get(1).subscribe(cliente => {
        expect(cliente).toEqual(mockCliente);
      });

      const req = httpMock.expectOne(`${baseUrl}/1`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('create()', () => {
    it('should create a new cliente with hashed password', () => {
      const newCliente = {
        nombre: 'John Doe',
        identificacion: '12345',
        genero: 'M',
        edad: 30,
        password: '5f4dcc3b5aa765d61d8327deb882cf99' // MD5 hash
      };
      const createdCliente = { clienteId: 1, ...newCliente };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Created',
        data: createdCliente,
        statusCode: 201
      };

      service.create(newCliente).subscribe(cliente => {
        expect(cliente.clienteId).toBe(1);
        expect(cliente.nombre).toBe('John Doe');
      });

      const req = httpMock.expectOne(baseUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(newCliente);
      req.flush(mockResponse);
    });
  });

  describe('update()', () => {
    it('should update an existing cliente', () => {
      const updatedCliente = {
        nombre: 'John Updated',
        identificacion: '12345',
        genero: 'M',
        edad: 31
      };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Updated',
        data: { clienteId: 1, ...updatedCliente },
        statusCode: 200
      };

      service.update(1, updatedCliente).subscribe(cliente => {
        expect(cliente.nombre).toBe('John Updated');
      });

      const req = httpMock.expectOne(`${baseUrl}/1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(updatedCliente);
      req.flush(mockResponse);
    });
  });

  describe('delete()', () => {
    it('should delete a cliente', () => {
      const mockResponse: ServiceResponse<void> = {
        success: true,
        message: 'Deleted',
        data: undefined as any,
        statusCode: 200
      };

      service.delete(1).subscribe(() => {
        expect(true).toBe(true); // Successfully deleted
      });

      const req = httpMock.expectOne(`${baseUrl}/1`);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });

  describe('authenticate()', () => {
    it('should authenticate cliente with correct credentials', () => {
      const mockCliente = { clienteId: 1, nombre: 'John Doe' };
      const mockResponse: ServiceResponse<any> = {
        success: true,
        message: 'Authenticated',
        data: mockCliente,
        statusCode: 200
      };

      service.authenticate(1, '5f4dcc3b5aa765d61d8327deb882cf99').subscribe(cliente => {
        expect(cliente).toEqual(mockCliente);
      });

      const req = httpMock.expectOne(`${baseUrl}/Authenticate`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ Id: 1, Password: '5f4dcc3b5aa765d61d8327deb882cf99' });
      req.flush(mockResponse);
    });

    it('should handle authentication failure', () => {
      const mockResponse: ServiceResponse<any> = {
        success: false,
        message: 'Invalid credentials',
        data: null as any,
        statusCode: 401
      };

      service.authenticate(1, 'wronghash').subscribe(
        () => fail('should have failed'),
        error => {
          expect(error.serviceMessage).toBe('Invalid credentials');
          expect(error.serviceStatusCode).toBe(401);
        }
      );

      const req = httpMock.expectOne(`${baseUrl}/Authenticate`);
      req.flush(mockResponse);
    });
  });
});
