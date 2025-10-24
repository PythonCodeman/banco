import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError, BehaviorSubject } from 'rxjs';
import { CuentasModuleComponent } from './cuentas-module.component';
import { CuentasService } from '../services/cuentas.service';
import { SelectionService } from '../services/selection.service';
import { Cliente } from '../models/cliente.model';
import { Cuenta } from '../models/cuenta.model';
import Swal from 'sweetalert2';

describe('CuentasModuleComponent', () => {
  let component: CuentasModuleComponent;
  let fixture: ComponentFixture<CuentasModuleComponent>;
  let mockCuentasService: jasmine.SpyObj<CuentasService>;
  let mockSelectionService: jasmine.SpyObj<SelectionService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let selectedClienteSubject: BehaviorSubject<Cliente | null>;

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

  const mockCuentas: Cuenta[] = [
    {
  // removed cuentaId
      numeroCuenta: '001',
      tipoCuenta: 'ahorros',
      saldoInicial: 1000,
      saldoActual: 1500,
      estado: true,
      clienteId: 1,
      nombreCliente: 'John Doe'
    },
    {
  // removed cuentaId
      numeroCuenta: '002',
      tipoCuenta: 'corriente',
      saldoInicial: 2000,
      saldoActual: 2200,
      estado: true,
      clienteId: 1,
      nombreCliente: 'John Doe'
    }
  ];

  beforeEach(async () => {
    selectedClienteSubject = new BehaviorSubject<Cliente | null>(mockCliente);

    mockCuentasService = jasmine.createSpyObj('CuentasService', [
      'list',
      'create',
      'update',
      'delete'
    ]);
    mockSelectionService = jasmine.createSpyObj('SelectionService', [
      'getSelectedCliente',
      'getSelectedCuenta',
      'selectCuenta'
    ], {
      selectedCliente$: selectedClienteSubject.asObservable()
    });
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [CuentasModuleComponent, ReactiveFormsModule],
      providers: [
        { provide: CuentasService, useValue: mockCuentasService },
        { provide: SelectionService, useValue: mockSelectionService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    mockSelectionService.getSelectedCliente.and.returnValue(mockCliente);
    mockCuentasService.list.and.returnValue(of(mockCuentas));
    
    fixture = TestBed.createComponent(CuentasModuleComponent);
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
    it('should load cuentas for selected cliente', () => {
      expect(component.selectedClienteId).toBe(1);
      expect(component.selectedClienteName).toBe('John Doe');
      expect(mockCuentasService.list).toHaveBeenCalledWith({ clienteId: 1 });
    });

    it('should handle no selected cliente', () => {
      mockSelectionService.getSelectedCliente.and.returnValue(null);
      selectedClienteSubject.next(null);
      
      const newComponent = new CuentasModuleComponent(
        mockCuentasService,
        TestBed.inject(ReactiveFormsModule) as any,
        fixture.componentRef.changeDetectorRef,
        mockSelectionService,
        mockRouter
      );

      expect(newComponent.selectedClienteId).toBeNull();
      expect(newComponent.cuentas).toEqual([]);
    });
  });

  describe('load()', () => {
    it('should load and sort cuentas by numeroCuenta', () => {
      const unsortedCuentas = [mockCuentas[1], mockCuentas[0]];
      mockCuentasService.list.and.returnValue(of(unsortedCuentas));

      component.load();

      expect(component.cuentas[0].numeroCuenta).toBe('001');
      expect(component.cuentas[1].numeroCuenta).toBe('002');
    });

    it('should filter by selected cliente', () => {
      component.selectedClienteId = 1;
      component.load();

      expect(mockCuentasService.list).toHaveBeenCalledWith({ clienteId: 1 });
    });

    it('should clear cuentas when no cliente selected', () => {
      component.selectedClienteId = null;
      component.cuentas = [...mockCuentas];
      
      selectedClienteSubject.next(null);

      expect(component.cuentas).toEqual([]);
    });
  });

  describe('applyFilter()', () => {
    beforeEach(() => {
      component.cuentas = [...mockCuentas];
    });

    it('should filter cuentas by numero de cuenta', () => {
      component.filter = '001';
      component.applyFilter();

      expect(component.cuentas.length).toBe(1);
      expect(component.cuentas[0].numeroCuenta).toBe('001');
    });

    it('should reload when filter is empty', () => {
      spyOn(component, 'load');
      component.filter = '';
      component.applyFilter();

      expect(component.load).toHaveBeenCalled();
    });
  });

  describe('startCreate()', () => {
    it('should initialize form for new cuenta with pre-filled clienteId', () => {
      component.selectedClienteId = 1;
      component.startCreate();

      expect(component.editing).toEqual({} as any);
      expect(component.form.getRawValue().clienteId).toBe(1);
      expect(component.form.getRawValue().tipoCuenta).toBe('ahorros');
      expect(component.form.get('numeroCuenta')?.enabled).toBeTrue();
    });

    it('should disable clienteId field when cliente is selected', () => {
      component.selectedClienteId = 1;
      component.startCreate();

      expect(component.form.get('clienteId')?.disabled).toBeTrue();
    });

    it('should not create when no cliente is selected', () => {
      component.selectedClienteId = null;
      component.startCreate();

      expect(component.form.get('clienteId')?.enabled).toBeTrue();
    });
  });

  describe('edit()', () => {
    it('should populate form with cuenta data', () => {
      component.edit(mockCuentas[0]);

      expect(component.editing).toEqual(mockCuentas[0]);
      expect(component.form.getRawValue().numeroCuenta).toBe('001');
      expect(component.form.getRawValue().tipoCuenta).toBe('ahorros');
    });

    it('should disable numeroCuenta field when editing', () => {
      component.edit(mockCuentas[0]);

      expect(component.form.get('numeroCuenta')?.disabled).toBeTrue();
    });

    it('should convert tipoCuenta to lowercase', () => {
      const cuenta = { ...mockCuentas[0], tipoCuenta: 'AHORROS' };
      component.edit(cuenta);

      expect(component.form.getRawValue().tipoCuenta).toBe('ahorros');
    });
  });

  describe('save()', () => {
    beforeEach(() => {
      spyOn(component, 'load');
    });

    it('should create new cuenta', () => {
      const newCuenta = {
        numeroCuenta: '003',
        tipoCuenta: 'ahorros',
        saldoInicial: 500,
        clienteId: 1
      };
  mockCuentasService.create.and.returnValue(of({ ...newCuenta, saldoActual: 500, estado: true }));

      component.selectedClienteId = 1;
      component.startCreate();
      component.form.patchValue(newCuenta);
      component.save();

      expect(mockCuentasService.create).toHaveBeenCalledWith(jasmine.objectContaining({
        numeroCuenta: '003',
        tipoCuenta: 'ahorros',
        saldoInicial: 500,
        clienteId: 1,
        estado: true
      }));
      expect(component.load).toHaveBeenCalled();
      expect(component.editing).toBeNull();
    });

    it('should update existing cuenta', () => {
      const updatedCuenta = {
  // removed cuentaId
        numeroCuenta: '001',
        tipoCuenta: 'corriente',
        saldoInicial: 1200,
        clienteId: 1
      };
      mockCuentasService.update.and.returnValue(of(updatedCuenta));

      component.edit(mockCuentas[0]);
      component.form.patchValue({ tipoCuenta: 'corriente', saldoInicial: 1200 });
      component.save();

      expect(mockCuentasService.update).toHaveBeenCalledWith('001', jasmine.objectContaining({
        numeroCuenta: '001',
        tipoCuenta: 'corriente',
        saldoInicial: 1200
      }));
    });

    it('should not save when form is invalid', () => {
      component.startCreate();
      component.form.patchValue({ numeroCuenta: '' });
      component.save();

      expect(mockCuentasService.create).not.toHaveBeenCalled();
    });

    it('should show error on save failure', () => {
      spyOn(Swal, 'fire');
      const error = { serviceMessage: 'Cuenta number already exists' };
      mockCuentasService.create.and.returnValue(throwError(() => error));

      component.selectedClienteId = 1;
      component.startCreate();
      component.form.patchValue({
        numeroCuenta: '001',
        tipoCuenta: 'ahorros',
        saldoInicial: 100
      });
      component.save();

      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
        icon: 'error',
        text: 'Cuenta number already exists'
      }));
      expect(component.saving).toBe(false);
    });
  });

  describe('remove()', () => {
    beforeEach(() => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
    });

    it('should delete cuenta after confirmation', async () => {
      mockCuentasService.delete.and.returnValue(of(undefined as any));
      spyOn(component, 'load');

      await component.remove(mockCuentas[0]);

      expect(Swal.fire).toHaveBeenCalled();
      expect(mockCuentasService.delete).toHaveBeenCalledWith('001');
      expect(component.load).toHaveBeenCalled();
    });

    it('should not delete when user cancels', async () => {
      (Swal.fire as jasmine.Spy).and.returnValue(Promise.resolve({ isConfirmed: false } as any));

      await component.remove(mockCuentas[0]);

      expect(mockCuentasService.delete).not.toHaveBeenCalled();
    });

    it('should show error on delete failure', async () => {
      const error = { serviceMessage: 'Cannot delete cuenta with movimientos' };
      mockCuentasService.delete.and.returnValue(throwError(() => error));

      await component.remove(mockCuentas[0]);

      expect(Swal.fire).toHaveBeenCalledTimes(2);
    });
  });

  describe('selectCuenta()', () => {
    it('should select cuenta and navigate to movimientos', () => {
      component.selectCuenta(mockCuentas[0]);

      expect(mockSelectionService.selectCuenta).toHaveBeenCalledWith(mockCuentas[0]);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/movimientos']);
    });
  });

  describe('cancel()', () => {
    it('should clear editing state', () => {
      component.editing = mockCuentas[0];
      component.cancel();

      expect(component.editing).toBeNull();
    });
  });

  describe('cliente selection integration', () => {
    it('should update when selected cliente changes', () => {
      spyOn(component, 'load');
      const newCliente: Cliente = { ...mockCliente, clienteId: 2, nombre: 'Jane Doe' };

      selectedClienteSubject.next(newCliente);

      expect(component.selectedClienteId).toBe(2);
      expect(component.selectedClienteName).toBe('Jane Doe');
      expect(component.load).toHaveBeenCalled();
    });

    it('should clear cuentas when cliente is deselected', () => {
      component.cuentas = [...mockCuentas];

      selectedClienteSubject.next(null);

      expect(component.cuentas).toEqual([]);
      expect(component.selectedClienteId).toBeNull();
    });
  });
});
