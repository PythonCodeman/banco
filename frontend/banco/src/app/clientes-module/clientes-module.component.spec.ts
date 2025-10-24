import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ClientesModuleComponent } from './clientes-module.component';
import { ClientesService } from '../services/clientes.service';
import { SelectionService } from '../services/selection.service';
import { Cliente } from '../models/cliente.model';
import Swal from 'sweetalert2';
import * as CryptoJS from 'crypto-js';

describe('ClientesModuleComponent', () => {
  let component: ClientesModuleComponent;
  let fixture: ComponentFixture<ClientesModuleComponent>;
  let mockClientesService: jasmine.SpyObj<ClientesService>;
  let mockSelectionService: jasmine.SpyObj<SelectionService>;
  let mockRouter: jasmine.SpyObj<Router>;

  const mockClientes: Cliente[] = [
    {
      clienteId: 1,
      nombre: 'John Doe',
      identificacion: '12345',
      genero: 'M',
      edad: 30,
      direccion: '123 Main St',
      telefono: '555-1234',
      personaEstado: true,
      clienteEstado: true
    },
    {
      clienteId: 2,
      nombre: 'Jane Smith',
      identificacion: '67890',
      genero: 'F',
      edad: 25,
      direccion: '456 Oak Ave',
      telefono: '555-5678',
      personaEstado: true,
      clienteEstado: true
    }
  ];

  beforeEach(async () => {
    mockClientesService = jasmine.createSpyObj('ClientesService', [
      'list',
      'get',
      'create',
      'update',
      'delete',
      'authenticate'
    ]);
    mockSelectionService = jasmine.createSpyObj('SelectionService', ['selectCliente']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [ClientesModuleComponent, ReactiveFormsModule],
      providers: [
        { provide: ClientesService, useValue: mockClientesService },
        { provide: SelectionService, useValue: mockSelectionService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    mockClientesService.list.and.returnValue(of(mockClientes));
    fixture = TestBed.createComponent(ClientesModuleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('load()', () => {
    it('should load and sort clientes by clienteId', () => {
      const unsortedClientes = [mockClientes[1], mockClientes[0]];
      mockClientesService.list.and.returnValue(of(unsortedClientes));

      component.load();

      expect(component.clientes.length).toBe(2);
      expect(component.clientes[0].clienteId).toBe(1);
      expect(component.clientes[1].clienteId).toBe(2);
    });

    it('should handle empty list', () => {
      mockClientesService.list.and.returnValue(of([]));

      component.load();

      expect(component.clientes.length).toBe(0);
    });
  });

  describe('applyFilter()', () => {
    beforeEach(() => {
      component.clientes = [...mockClientes];
    });

    it('should filter clientes by name', () => {
      component.filter = 'john';
      component.applyFilter();

      expect(component.clientes.length).toBe(1);
      expect(component.clientes[0].nombre).toBe('John Doe');
    });

    it('should reload when filter is empty', () => {
      spyOn(component, 'load');
      component.filter = '';
      component.applyFilter();

      expect(component.load).toHaveBeenCalled();
    });
  });

  describe('startCreate()', () => {
    it('should initialize form for new cliente', () => {
      component.startCreate();

      expect(component.editing).toEqual({} as any);
      expect(component.form.get('clienteId')?.value).toBeNull();
      expect(component.form.get('nombre')?.value).toBe('');
      
      // Password field should be required for create
      component.form.get('password')?.setValue('');
      expect(component.form.get('password')?.hasError('required')).toBeTrue();
    });

    it('should make password fields required for new cliente', () => {
      component.startCreate();

      const passwordControl = component.form.get('password');
      const confirmPasswordControl = component.form.get('confirmPassword');
      
      // Check that the controls are marked as required
      passwordControl?.setValue('');
      confirmPasswordControl?.setValue('');
      
      expect(passwordControl?.hasError('required')).toBeTrue();
      expect(confirmPasswordControl?.hasError('required')).toBeTrue();
    });
  });

  describe('edit()', () => {
    it('should populate form with cliente data', () => {
      const cliente = mockClientes[0];
      component.edit(cliente);

      expect(component.editing).toEqual(cliente);
      expect(component.form.get('nombre')?.value).toBe('John Doe');
      expect(component.form.get('identificacion')?.value).toBe('12345');
    });

    it('should remove password validators when editing', () => {
      component.edit(mockClientes[0]);

      const passwordControl = component.form.get('password');
      const confirmPasswordControl = component.form.get('confirmPassword');
      
      // After clearing validators, the controls should not have required error
      passwordControl?.setValue('');
      confirmPasswordControl?.setValue('');
      
      expect(passwordControl?.hasError('required')).toBeFalse();
      expect(confirmPasswordControl?.hasError('required')).toBeFalse();
    });
  });

  describe('save()', () => {
    it('should create new cliente with MD5 hashed password', () => {
      const newCliente = {
        nombre: 'New User',
        identificacion: '99999',
        genero: 'M',
        edad: 28,
        direccion: 'New Address',
        telefono: '555-9999',
        password: 'password123',
        confirmPassword: 'password123'
      };
      mockClientesService.create.and.returnValue(of({ clienteId: 3, ...newCliente }));

      component.startCreate();
      component.form.patchValue(newCliente);
      component.save();

      expect(mockClientesService.create).toHaveBeenCalled();
      const payload = mockClientesService.create.calls.mostRecent().args[0];
      expect(payload.password).toBe(CryptoJS.MD5('password123').toString());
      expect(payload.nombre).toBe('New User');
    });

    it('should update existing cliente without password', () => {
      const updatedData = {
        clienteId: 1,
        nombre: 'Updated Name',
        identificacion: '12345',
        genero: 'M',
        edad: 31,
        direccion: '123 Main St',
        telefono: '555-1234'
      };
      mockClientesService.update.and.returnValue(of(updatedData));

      component.edit(mockClientes[0]);
      component.form.patchValue({ nombre: 'Updated Name', edad: 31 });
      component.save();

      expect(mockClientesService.update).toHaveBeenCalledWith(1, jasmine.objectContaining({
        nombre: 'Updated Name',
        edad: 31
      }));
      const payload = mockClientesService.update.calls.mostRecent().args[1];
      expect(payload.password).toBeUndefined();
    });

    it('should not save when form is invalid', () => {
      component.startCreate();
      component.form.patchValue({ nombre: '' }); // Invalid: required field
      component.save();

      expect(mockClientesService.create).not.toHaveBeenCalled();
      expect(mockClientesService.update).not.toHaveBeenCalled();
    });

    it('should handle save errors', () => {
      const error = {
        serviceMessage: 'Save failed',
        serviceStatusCode: 400
      };
      mockClientesService.create.and.returnValue(throwError(() => error));

      component.startCreate();
      component.form.patchValue({
        nombre: 'Test',
        identificacion: '12345',
        genero: 'M',
        edad: 25,
        password: 'pass123',
        confirmPassword: 'pass123'
      });
      component.save();

      expect(component.form.errors?.['server']).toBe('Save failed');
      expect(component.saving).toBe(false);
    });
  });

  describe('remove()', () => {
    beforeEach(() => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
    });

    it('should delete cliente after confirmation', async () => {
      mockClientesService.delete.and.returnValue(of(undefined as any));

      await component.remove(mockClientes[0]);

      expect(Swal.fire).toHaveBeenCalled();
      expect(mockClientesService.delete).toHaveBeenCalledWith(1);
    });

    it('should not delete when user cancels', async () => {
      (Swal.fire as jasmine.Spy).and.returnValue(Promise.resolve({ isConfirmed: false } as any));

      await component.remove(mockClientes[0]);

      expect(mockClientesService.delete).not.toHaveBeenCalled();
    });

    it('should show error on delete failure', async () => {
      const error = { serviceMessage: 'Delete failed' };
      mockClientesService.delete.and.returnValue(throwError(() => error));

      await component.remove(mockClientes[0]);

      expect(Swal.fire).toHaveBeenCalledTimes(2); // Confirmation + error
    });
  });

  describe('password validation', () => {
    it('should show error when passwords do not match', () => {
      component.startCreate();
      component.form.patchValue({
        password: 'password123',
        confirmPassword: 'different'
      });

      expect(component.form.hasError('passwordMismatch')).toBeTrue();
    });

    it('should pass validation when passwords match', () => {
      component.startCreate();
      component.form.patchValue({
        password: 'password123',
        confirmPassword: 'password123'
      });

      expect(component.form.hasError('passwordMismatch')).toBeFalse();
    });

    it('should skip validation when both password fields are empty', () => {
      component.edit(mockClientes[0]);
      component.form.patchValue({
        password: '',
        confirmPassword: ''
      });

      expect(component.form.hasError('passwordMismatch')).toBeFalse();
    });
  });

  describe('authentication flow', () => {
    it('should show password prompt on selectCliente', () => {
      component.selectCliente(mockClientes[0]);

      expect(component.showPasswordPrompt).toBeTrue();
      expect(component.pendingCliente).toEqual(mockClientes[0]);
    });

    it('should authenticate and navigate on correct password', () => {
      const passwordHash = CryptoJS.MD5('password123').toString();
      mockClientesService.authenticate.and.returnValue(of(mockClientes[0]));

      component.pendingCliente = mockClientes[0];
      component.onPasswordConfirmed('password123');

      expect(mockClientesService.authenticate).toHaveBeenCalledWith(1, passwordHash);
      expect(mockSelectionService.selectCliente).toHaveBeenCalledWith(mockClientes[0]);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/cuentas']);
      expect(component.showPasswordPrompt).toBe(false);
    });

    it('should show error on wrong password', () => {
      const error = { status: 401, serviceMessage: 'Invalid credentials' };
      mockClientesService.authenticate.and.returnValue(throwError(() => error));
      component.passwordPrompt = jasmine.createSpyObj('PasswordPromptComponent', ['showError']);

      component.pendingCliente = mockClientes[0];
      component.onPasswordConfirmed('wrongpassword');

      expect(component.showPasswordPrompt).toBeTrue();
      expect(component.passwordPrompt?.showError).toHaveBeenCalledWith('Wrong password');
    });

    it('should clear state on password cancelled', () => {
      component.pendingCliente = mockClientes[0];
      component.showPasswordPrompt = true;

      component.onPasswordCancelled();

      expect(component.showPasswordPrompt).toBe(false);
      expect(component.pendingCliente).toBeNull();
    });
  });

  describe('cancel()', () => {
    it('should clear editing state', () => {
      component.editing = mockClientes[0];
      component.cancel();

      expect(component.editing).toBeNull();
    });
  });
});
