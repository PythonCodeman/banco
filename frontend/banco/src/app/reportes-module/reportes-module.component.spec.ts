import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError, BehaviorSubject } from 'rxjs';
import { ReportesModuleComponent } from './reportes-module.component';
import { ReportesService } from '../services/reportes.service';
import { SelectionService } from '../services/selection.service';
import { Cliente } from '../models/cliente.model';
import { EstadoCuentaReporte } from '../models/reporte.model';
import Swal from 'sweetalert2';

describe('ReportesModuleComponent', () => {
  let component: ReportesModuleComponent;
  let fixture: ComponentFixture<ReportesModuleComponent>;
  let mockReportesService: jasmine.SpyObj<ReportesService>;
  let mockSelectionService: jasmine.SpyObj<SelectionService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockActivatedRoute: any;
  let selectedClienteSubject: BehaviorSubject<Cliente | null>;
  let queryParamsSubject: BehaviorSubject<any>;

  const mockCliente: Cliente = {
    clienteId: 1,
    nombre: 'John Doe',
    identificacion: '12345',
    genero: 'M',
    edad: 30,
    direccion: '123 Main St',
    telefono: '555-1234',
    personaEstado: true,
    clienteEstado: true
  };

  const mockReporte: EstadoCuentaReporte = {
    clienteId: 1,
    nombreCliente: 'John Doe',
    identificacion: '12345',
    fechaDesde: '2024-01-01',
    fechaHasta: '2024-01-31',
    cuentas: [
      {
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 1000,
        totalDebitos: -200,
        totalCreditos: 500,
        cambioNeto: 300,
        saldoFinal: 1300,
        movimientos: [
          {
            fecha: '2024-01-15T10:00:00',
            tipoMovimiento: 'credito',
            valor: 500,
            saldo: 1500
          },
          {
            fecha: '2024-01-20T14:00:00',
            tipoMovimiento: 'debito',
            valor: -200,
            saldo: 1300
          }
        ]
      }
    ]
  };

  beforeEach(async () => {
    selectedClienteSubject = new BehaviorSubject<Cliente | null>(mockCliente);
    queryParamsSubject = new BehaviorSubject<any>({});

    mockReportesService = jasmine.createSpyObj('ReportesService', [
      'getEstadoCuenta',
      'getEstadoCuentaPDF'
    ]);
    mockSelectionService = jasmine.createSpyObj('SelectionService', [
      'getSelectedCliente'
    ], {
      selectedCliente$: selectedClienteSubject.asObservable()
    });
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    mockActivatedRoute = {
      queryParams: queryParamsSubject.asObservable()
    };

    await TestBed.configureTestingModule({
      imports: [ReportesModuleComponent, ReactiveFormsModule],
      providers: [
        { provide: ReportesService, useValue: mockReportesService },
        { provide: SelectionService, useValue: mockSelectionService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute }
      ]
    }).compileComponents();

    mockSelectionService.getSelectedCliente.and.returnValue(mockCliente);
    fixture = TestBed.createComponent(ReportesModuleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('initialization', () => {
    it('should initialize with selected cliente', () => {
      expect(component.selectedClienteId).toBe(1);
      expect(component.selectedClienteName).toBe('John Doe');
    });

    it('should initialize form with default 30 days range', () => {
      const fechaDesde = component.form.get('fechaDesde')?.value;
      const fechaHasta = component.form.get('fechaHasta')?.value;
      
      expect(fechaDesde).toBeTruthy();
      expect(fechaHasta).toBeTruthy();
      
      const desde = new Date(fechaDesde);
      const hasta = new Date(fechaHasta);
      const diffDays = Math.floor((hasta.getTime() - desde.getTime()) / (1000 * 60 * 60 * 24));
      
      expect(diffDays).toBe(30);
    });

    it('should handle no selected cliente', () => {
      mockSelectionService.getSelectedCliente.and.returnValue(null);
      selectedClienteSubject.next(null);
      
      expect(component.selectedClienteId).toBeNull();
    });
  });

  describe('query params', () => {
    it('should load dates from query params', () => {
      queryParamsSubject.next({ desde: '2024-01-01', hasta: '2024-01-31' });
      
      expect(component.form.get('fechaDesde')?.value).toBe('2024-01-01');
      expect(component.form.get('fechaHasta')?.value).toBe('2024-01-31');
    });

    it('should auto-generate report when dates in URL and cliente selected', () => {
      mockReportesService.getEstadoCuenta.and.returnValue(of(mockReporte));
      spyOn(component, 'generarReporte');
      
      queryParamsSubject.next({ desde: '2024-01-01', hasta: '2024-01-31' });
      
      expect(component.generarReporte).toHaveBeenCalled();
    });
  });

  describe('form validation', () => {
    it('should validate date range', () => {
      component.form.patchValue({
        fechaDesde: '2024-01-31',
        fechaHasta: '2024-01-01'
      });
      
      expect(component.form.hasError('dateRange')).toBeTrue();
    });

    it('should pass validation for valid date range', () => {
      component.form.patchValue({
        fechaDesde: '2024-01-01',
        fechaHasta: '2024-01-31'
      });
      
      expect(component.form.hasError('dateRange')).toBeFalsy();
    });
  });

  describe('generarReporte()', () => {
    it('should fetch report and update URL', () => {
      mockReportesService.getEstadoCuenta.and.returnValue(of(mockReporte));
      
      component.form.patchValue({
        fechaDesde: '2024-01-01',
        fechaHasta: '2024-01-31'
      });
      
      component.generarReporte();
      
      expect(mockReportesService.getEstadoCuenta).toHaveBeenCalledWith(
        1,
        '2024-01-01',
        '2024-01-31'
      );
      expect(mockRouter.navigate).toHaveBeenCalled();
      expect(component.reporte).toEqual(mockReporte);
      expect(component.loading).toBe(false);
    });

    it('should not generate report when form is invalid', () => {
      component.form.patchValue({
        fechaDesde: '',
        fechaHasta: ''
      });
      
      component.generarReporte();
      
      expect(mockReportesService.getEstadoCuenta).not.toHaveBeenCalled();
    });

    it('should not generate report when no cliente selected', () => {
      component.selectedClienteId = null;
      
      component.generarReporte();
      
      expect(mockReportesService.getEstadoCuenta).not.toHaveBeenCalled();
    });

    it('should handle errors', () => {
      spyOn(Swal, 'fire');
      const error = { serviceMessage: 'Error al generar reporte' };
      mockReportesService.getEstadoCuenta.and.returnValue(throwError(() => error));
      
      component.form.patchValue({
        fechaDesde: '2024-01-01',
        fechaHasta: '2024-01-31'
      });
      
      component.generarReporte();
      
      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
        icon: 'error',
        text: 'Error al generar reporte'
      }));
      expect(component.loading).toBe(false);
    });
  });

  describe('exportarJSON()', () => {
    it('should download JSON file', () => {
      component.reporte = mockReporte;
      spyOn(Swal, 'fire');
      spyOn(URL, 'createObjectURL').and.returnValue('blob:mock-url');
      spyOn(URL, 'revokeObjectURL');
      const clickSpy = jasmine.createSpy('click');
      spyOn(document, 'createElement').and.returnValue({ click: clickSpy } as any);
      
      component.exportarJSON();
      
      expect(clickSpy).toHaveBeenCalled();
      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
        icon: 'success',
        title: 'JSON Descargado'
      }));
    });

    it('should not export when no report', () => {
      component.reporte = null;
      spyOn(Swal, 'fire');
      
      component.exportarJSON();
      
      expect(Swal.fire).not.toHaveBeenCalled();
    });
  });

  describe('exportarPDF()', () => {
    it('should generate PDF', () => {
      component.reporte = mockReporte;
      spyOn(Swal, 'fire');
      
      component.exportarPDF();
      
      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
        icon: 'success',
        title: 'PDF Generado'
      }));
    });

    it('should not export when no report', () => {
      component.reporte = null;
      spyOn(Swal, 'fire');
      
      component.exportarPDF();
      
      expect(Swal.fire).not.toHaveBeenCalled();
    });
  });

  describe('cliente selection changes', () => {
    it('should clear report when cliente changes', () => {
      component.reporte = mockReporte;
      
      const newCliente: Cliente = { ...mockCliente, clienteId: 2, nombre: 'Jane Doe' };
      selectedClienteSubject.next(newCliente);
      
      expect(component.selectedClienteId).toBe(2);
      expect(component.selectedClienteName).toBe('Jane Doe');
      expect(component.reporte).toBeNull();
    });
  });
});
