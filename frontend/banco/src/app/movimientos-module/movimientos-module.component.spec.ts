import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError, BehaviorSubject } from 'rxjs';
import { MovimientosModuleComponent } from './movimientos-module.component';
import { MovimientosService } from '../services/movimientos.service';
import { SelectionService } from '../services/selection.service';
import { Cuenta } from '../models/cuenta.model';
import { Movimiento } from '../models/movimiento.model';
import Swal from 'sweetalert2';

describe('MovimientosModuleComponent', () => {
  let component: MovimientosModuleComponent;
  let fixture: ComponentFixture<MovimientosModuleComponent>;
  let mockMovimientosService: jasmine.SpyObj<MovimientosService>;
  let mockSelectionService: jasmine.SpyObj<SelectionService>;
  let selectedCuentaSubject: BehaviorSubject<Cuenta | null>;

  const mockCuenta: Cuenta = {
  // removed cuentaId
    numeroCuenta: '001',
    tipoCuenta: 'ahorros',
    saldoInicial: 1000,
    saldoActual: 1500,
    estado: true,
    clienteId: 1,
    nombreCliente: 'John Doe'
  };

  const mockMovimientos: Movimiento[] = [
    {
      movimientoId: 1,
      numeroCuenta: '001',
      fecha: '2024-01-15T10:00:00',
      tipoMovimiento: 'credito',
      valor: 500,
      saldo: 1500,
      estado: true,
      tipoCuenta: 'ahorros',
      saldoInicial: 1000,
      nombreCliente: 'John Doe'
    },
    {
      movimientoId: 2,
      numeroCuenta: '001',
      fecha: '2024-01-10T09:00:00',
      tipoMovimiento: 'debito',
      valor: -200,
      saldo: 1000,
      estado: true,
      tipoCuenta: 'ahorros',
      saldoInicial: 1000,
      nombreCliente: 'John Doe'
    }
  ];

  beforeEach(async () => {
    selectedCuentaSubject = new BehaviorSubject<Cuenta | null>(mockCuenta);

    mockMovimientosService = jasmine.createSpyObj('MovimientosService', [
      'list',
      'create',
      'update',
      'delete'
    ]);
    mockSelectionService = jasmine.createSpyObj('SelectionService', [
      'getSelectedCuenta'
    ], {
      selectedCuenta$: selectedCuentaSubject.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [MovimientosModuleComponent, ReactiveFormsModule],
      providers: [
        { provide: MovimientosService, useValue: mockMovimientosService },
        { provide: SelectionService, useValue: mockSelectionService }
      ]
    }).compileComponents();

    mockSelectionService.getSelectedCuenta.and.returnValue(mockCuenta);
    mockMovimientosService.list.and.returnValue(of(mockMovimientos));

    fixture = TestBed.createComponent(MovimientosModuleComponent);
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
    it('should load movimientos for selected cuenta', () => {
  expect(component.selectedCuentaNumero).toBe('001');
      expect(component.selectedCuentaNumero).toBe('001');
      expect(mockMovimientosService.list).toHaveBeenCalledWith({ numeroCuenta: '001' });
    });

    it('should handle no selected cuenta', () => {
      mockSelectionService.getSelectedCuenta.and.returnValue(null);
      selectedCuentaSubject.next(null);

      const newComponent = new MovimientosModuleComponent(
        mockMovimientosService,
        TestBed.inject(ReactiveFormsModule) as any,
        fixture.componentRef.changeDetectorRef,
        mockSelectionService
      );

  expect(newComponent.selectedCuentaNumero).toBeNull();
      expect(newComponent.movimientos).toEqual([]);
    });
  });

  describe('load()', () => {
    it('should load and sort movimientos by fecha ascending (oldest first)', () => {
      const unsortedMovimientos = [mockMovimientos[0], mockMovimientos[1]];
      mockMovimientosService.list.and.returnValue(of(unsortedMovimientos));

      component.load();

      expect(component.movimientos.length).toBe(2);
      // Oldest first (2024-01-10 before 2024-01-15)
      expect(component.movimientos[0].movimientoId).toBe(2);
      expect(component.movimientos[1].movimientoId).toBe(1);
    });

    it('should filter by selected cuenta numero', () => {
      component.load();

      expect(mockMovimientosService.list).toHaveBeenCalledWith({ numeroCuenta: '001' });
    });

    it('should clear movimientos when no cuenta selected', () => {
      mockSelectionService.getSelectedCuenta.and.returnValue(null);
      component.movimientos = [...mockMovimientos];
      
      component.load();

      expect(component.movimientos).toEqual([]);
    });
  });

  describe('applyFilter()', () => {
    beforeEach(() => {
      component.movimientos = [...mockMovimientos];
    });

    it('should filter movimientos by description', () => {
      component.movimientos = [
        { ...mockMovimientos[0], descripcion: 'Deposit' },
        { ...mockMovimientos[1], descripcion: 'Withdrawal' }
      ];
      component.filter = 'deposit';
      component.applyFilter();

      expect(component.movimientos.length).toBe(1);
    });

    it('should reload when filter is empty', () => {
      spyOn(component, 'load');
      component.filter = '';
      component.applyFilter();

      expect(component.load).toHaveBeenCalled();
    });
  });

  describe('startCreate()', () => {
    it('should initialize form for new movimiento with numeroCuenta blocked and tipo editable', () => {
      component.startCreate();

      expect(component.editing).toEqual({} as any);
      expect(component.form.getRawValue().numeroCuenta).toBe('001');
      expect(component.form.getRawValue().tipoMovimiento).toBe('');
      expect(component.form.get('numeroCuenta')?.disabled).toBeTrue();
      expect(component.form.get('tipoMovimiento')?.disabled).toBeFalse();
    });

    it('should not create when no cuenta is selected', () => {
      mockSelectionService.getSelectedCuenta.and.returnValue(null);
      spyOn(console, 'error');

      component.startCreate();

      expect(console.error).toHaveBeenCalledWith('No cuenta selected');
    });
  });

  describe('edit()', () => {
    it('should populate form with movimiento data', () => {
      component.edit(mockMovimientos[0]);

      expect(component.editing).toEqual(mockMovimientos[0]);
      expect(component.form.value.tipoMovimiento).toBe('credito');
      expect(component.form.get('numeroCuenta')?.disabled).toBeTrue();
      expect(component.form.get('tipoMovimiento')?.disabled).toBeTrue();
    });

    it('should show valor as absolute value when editing debito', () => {
      const debitoMovimiento = { ...mockMovimientos[1], valor: -200 };
      component.edit(debitoMovimiento);

      expect(component.form.value.valor).toBe(200); // Positive in form
    });

    it('should show valor as absolute value when editing credito', () => {
      const creditoMovimiento = { ...mockMovimientos[0], valor: 500 };
      component.edit(creditoMovimiento);

      expect(component.form.value.valor).toBe(500);
    });
  });

  describe('save() - sign correction', () => {
    beforeEach(() => {
      spyOn(component, 'load');
    });

    it('should send negative valor for debito', () => {
      const newMovimiento = {
        numeroCuenta: '001',
        tipoMovimiento: 'debito',
        valor: -100
      };
      mockMovimientosService.create.and.returnValue(of({ 
        movimientoId: 3, 
        ...newMovimiento, 
        saldo: 1400, 
        estado: true,
        fecha: new Date().toISOString()
      }));

      component.startCreate();
      component.form.patchValue({
        tipoMovimiento: 'debito',
        valor: 100 // User enters positive
      });
      component.save();

      const payload = mockMovimientosService.create.calls.mostRecent().args[0];
      expect(payload.valor).toBe(-100); // Sent as negative
    });

    it('should send positive valor for credito', () => {
      const newMovimiento = {
        numeroCuenta: '001',
        tipoMovimiento: 'credito',
        valor: 200
      };
      mockMovimientosService.create.and.returnValue(of({ 
        movimientoId: 4, 
        ...newMovimiento, 
        saldo: 1700, 
        estado: true,
        fecha: new Date().toISOString()
      }));

      component.startCreate();
      component.form.patchValue({
        tipoMovimiento: 'credito',
        valor: 200
      });
      component.save();

      const payload = mockMovimientosService.create.calls.mostRecent().args[0];
      expect(payload.valor).toBe(200); // Sent as positive
    });

    it('should always use absolute value from form', () => {
      mockMovimientosService.create.and.returnValue(of({ 
        movimientoId: 5, 
        numeroCuenta: '001',
        tipoMovimiento: 'debito',
        valor: -150,
        saldo: 1350,
        estado: true,
        fecha: new Date().toISOString()
      }));

      component.startCreate();
      component.form.patchValue({
        tipoMovimiento: 'debito',
        valor: -150 // Even if negative is entered
      });
      component.save();

      const payload = mockMovimientosService.create.calls.mostRecent().args[0];
      expect(payload.valor).toBe(-150); // Still sent as negative with absolute value
    });

    it('should update existing movimiento', () => {
      mockMovimientosService.update.and.returnValue(of(mockMovimientos[0]));

      component.edit(mockMovimientos[0]);
      component.form.patchValue({ valor: 600 });
      component.save();

      expect(mockMovimientosService.update).toHaveBeenCalledWith(1, jasmine.objectContaining({
        valor: 600
      }));
      expect(component.load).toHaveBeenCalled();
    });

    it('should not save when form is invalid', () => {
      component.startCreate();
      component.form.patchValue({ tipoMovimiento: '' }); // Invalid
      component.save();

      expect(mockMovimientosService.create).not.toHaveBeenCalled();
    });

    it('should show error on save failure', () => {
      spyOn(Swal, 'fire');
      const error = { serviceMessage: 'Insufficient funds' };
      mockMovimientosService.create.and.returnValue(throwError(() => error));

      component.startCreate();
      component.form.patchValue({
        tipoMovimiento: 'debito',
        valor: 5000
      });
      component.save();

      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
        icon: 'error',
        text: 'Insufficient funds'
      }));
      expect(component.saving).toBe(false);
    });
  });

  describe('remove()', () => {
    beforeEach(() => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
    });

    it('should delete movimiento after confirmation', async () => {
      mockMovimientosService.delete.and.returnValue(of(undefined as any));
      spyOn(component, 'load');

      await component.remove(mockMovimientos[0]);

      expect(Swal.fire).toHaveBeenCalled();
      expect(mockMovimientosService.delete).toHaveBeenCalledWith(1);
      expect(component.load).toHaveBeenCalled();
    });

    it('should not delete when user cancels', async () => {
      (Swal.fire as jasmine.Spy).and.returnValue(Promise.resolve({ isConfirmed: false } as any));

      await component.remove(mockMovimientos[0]);

      expect(mockMovimientosService.delete).not.toHaveBeenCalled();
    });

    it('should show error on delete failure', async () => {
      const error = { serviceMessage: 'Cannot delete movimiento' };
      mockMovimientosService.delete.and.returnValue(throwError(() => error));

      await component.remove(mockMovimientos[0]);

      expect(Swal.fire).toHaveBeenCalledTimes(2);
    });
  });

  describe('cancel()', () => {
    it('should clear editing state', () => {
      component.editing = mockMovimientos[0];
      component.cancel();

      expect(component.editing).toBeNull();
    });
  });

  describe('cuenta selection integration', () => {
    it('should update when selected cuenta changes', () => {
      spyOn(component, 'load');
      const newCuenta: Cuenta = { 
        ...mockCuenta, 
  // removed cuentaId
        numeroCuenta: '002' 
      };

      selectedCuentaSubject.next(newCuenta);

  expect(component.selectedCuentaNumero).toBe('002');
      expect(component.selectedCuentaNumero).toBe('002');
      expect(component.load).toHaveBeenCalled();
    });

    it('should clear movimientos when cuenta is deselected', () => {
      component.movimientos = [...mockMovimientos];

      selectedCuentaSubject.next(null);

  expect(component.selectedCuentaNumero).toBeNull();
    });
  });

  describe('form validation', () => {
    it('should require tipoMovimiento', () => {
      component.startCreate();
      
      expect(component.form.get('tipoMovimiento')?.hasError('required')).toBeTrue();
    });

    it('should require positive valor', () => {
      component.startCreate();
      component.form.patchValue({ valor: 0 });

      expect(component.form.get('valor')?.hasError('min')).toBeTrue();
    });

    it('should require numeroCuenta', () => {
      component.startCreate();
      component.form.get('numeroCuenta')?.enable();
      component.form.patchValue({ numeroCuenta: '' });

      expect(component.form.get('numeroCuenta')?.hasError('required')).toBeTrue();
    });
  });
});
