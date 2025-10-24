import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, ValidatorFn, AbstractControl, ValidationErrors } from '@angular/forms';
import { ClientesService } from '../services/clientes.service';
import { SelectionService } from '../services/selection.service';
import { Cliente } from '../models/cliente.model';
import { finalize } from 'rxjs/operators';
import { PasswordPromptComponent } from '../shared/password-prompt/password-prompt.component';
import * as CryptoJS from 'crypto-js';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-clientes-module',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, PasswordPromptComponent],
  template: `
    <div class="module">
      <h2>Clientes</h2>
      <div class="toolbar">
        <input placeholder="Filter by name" [(ngModel)]="filter" (input)="applyFilter()" />
        <button (click)="startCreate()">Add Cliente</button>
      </div>

      <table class="grid">
        <thead>
          <tr><th>ID</th><th>Nombre</th><th>Identificacion</th><th>Genero</th><th>Edad</th><th>Telefono</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let c of clientes">
            <td>{{c.clienteId}}</td>
            <td>{{c.nombre}}</td>
            <td>{{c.identificacion}}</td>
            <td>{{c.genero}}</td>
            <td>{{c.edad}}</td>
            <td>{{c.telefono}}</td>
            <td>
              <button (click)="edit(c)">Edit</button>
              <button (click)="remove(c)">Delete</button>
              <button (click)="selectCliente(c)">Select</button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="form" *ngIf="editing">
        <h3>{{editing.clienteId ? 'Edit' : 'Create'}} Cliente</h3>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label>
            Nombre
            <input formControlName="nombre" />
            <div class="error" *ngIf="form.get('nombre')?.errors as e">{{e?.['server'] || (e?.['required'] ? 'Required' : '')}}</div>
          </label>
          <label>
            Identificacion
            <input formControlName="identificacion" />
            <div class="error" *ngIf="form.get('identificacion')?.errors as e">{{e?.['server'] || (e?.['required'] ? 'Required' : '')}}</div>
          </label>
          <label>
            Genero
            <select formControlName="genero">
              <option value="M">M</option>
              <option value="F">F</option>
            </select>
            <div class="error" *ngIf="form.get('genero')?.errors as e">{{e?.['server'] || (e?.['required'] ? 'Required' : '')}}</div>
          </label>
          <label>
            Edad
            <input type="number" formControlName="edad" />
            <div class="error" *ngIf="form.get('edad')?.errors as e">{{e?.['server'] || (e?.['required'] ? 'Required' : '')}}</div>
          </label>
          <label>
            Direccion
            <input formControlName="direccion" />
            <div class="error" *ngIf="form.get('direccion')?.errors as e">{{e?.['server']}}</div>
          </label>
          <label>
            Telefono
            <input formControlName="telefono" />
            <div class="error" *ngIf="form.get('telefono')?.errors as e">
              {{ e?.['server']
                || (e?.['required'] ? 'Required' : '')
                || (e?.['phoneFormat'] ? 'Formato de teléfono inválido. Use 7-15 dígitos, puede incluir +, (), - y espacios' : '')
              }}
            </div>
          </label>
          <ng-container *ngIf="!editing?.clienteId">
            <label>
              Password
              <input type="password" formControlName="password" />
              <div class="error" *ngIf="form.get('password')?.errors as e">
                {{e?.['server'] || (e?.['required'] ? 'Password is required' : '')}}
              </div>
            </label>
            <label>
              Confirm Password
              <input type="password" formControlName="confirmPassword" />
              <div class="error" *ngIf="form.get('confirmPassword')?.errors as e">
                {{e?.['server'] || (e?.['required'] ? 'Password confirmation is required' : '')}}
              </div>
            </label>
            <div class="error" *ngIf="form.errors?.['passwordMismatch']">
              Passwords do not match
            </div>
          </ng-container>
          <div class="error-summary" *ngIf="form.errors && form.errors['server']">{{ form.errors['server'] }}</div>
          <div class="actions">
            <button type="submit" [disabled]="form.invalid || saving">Save</button>
            <button type="button" (click)="cancel()">Cancel</button>
          </div>
        </form>
      </div>
    </div>

    <app-password-prompt
      [show]="showPasswordPrompt"
      [clienteName]="pendingCliente?.nombre || ''"
      (confirmed)="onPasswordConfirmed($event)"
      (cancelled)="onPasswordCancelled()"
    ></app-password-prompt>
  `,
  styles: `
    .module { padding: 16px }
    .toolbar { margin-bottom: 8px }
    .grid { width: 100%; border-collapse: collapse }
    .grid th, .grid td { border: 1px solid #ddd; padding: 8px }
    .form { 
      position: fixed; 
      inset: 0; 
      background: rgba(0,0,0,0.4); 
      display: flex; 
      align-items: center; 
      justify-content: center; 
      z-index: 999;
    }
    .form > form { 
      background: white; 
      padding: 24px; 
      border-radius: 8px; 
      box-shadow: 0 4px 20px rgba(0,0,0,0.2); 
      max-width: 500px; 
      width: 90vw;
      max-height: 90vh;
      overflow-y: auto;
    }
    .form label { display: flex; flex-direction: column; margin-bottom: 12px; }
    .form label input, .form label select { margin-top: 4px; padding: 8px; width: 100%; box-sizing: border-box; }
    .error { color: #d32f2f; font-size: 12px; margin-top: 4px; }
    .actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; }
    .actions button { padding: 8px 16px; }
  `,
  changeDetection: ChangeDetectionStrategy.Default,
})
export class ClientesModuleComponent {
  clientes: any[] = [];
  filter = '';
  editing: Cliente | null = null;
  form: FormGroup;
  saving = false;
  // password prompt state
  showPasswordPrompt = false;
  pendingCliente: Cliente | null = null;
  @ViewChild(PasswordPromptComponent) passwordPrompt?: PasswordPromptComponent;

  // Password confirmation validator
  private passwordMatchValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const password = control.get('password');
      const confirmPassword = control.get('confirmPassword');
      
      if (!password || !confirmPassword) return null;
      
      // Skip validation if both are empty (when editing without changing password)
      if (!password.value && !confirmPassword.value) return null;
      
      return password.value === confirmPassword.value ? null : { passwordMismatch: true };
    };
  }

  constructor(private service: ClientesService, fb: FormBuilder, private cdr: ChangeDetectorRef,
              private selection: SelectionService, private router: Router) {
    this.form = fb.group({
      clienteId: [null],
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      identificacion: ['', [Validators.required, Validators.minLength(5)]],
      genero: ['M', Validators.required],
      edad: [0, [Validators.required, Validators.min(0), Validators.max(150)]],
      direccion: [''],
      telefono: ['', [Validators.required, this.phoneValidator()]],
      password: [''],
      confirmPassword: ['']
    }, { validators: this.passwordMatchValidator() });
    this.load();
  }

  load() {
    this.service.list().subscribe(list => {
      this.clientes = (list || []).sort((a, b) => a.clienteId - b.clienteId);
      // ensure view updates after async load
      try { this.cdr.detectChanges(); } catch (e) { /* noop */ }
    });
  }

  // Phone validation: allow formatting chars but require 7-15 digits total
  private phoneValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const raw = (control.value || '').toString().trim();
      if (!raw) return { required: true };
      // allow +, spaces, dashes, parentheses, but count only digits
      const digits = raw.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        return { phoneFormat: true };
      }
      // ensure it contains only allowed characters
      const allowed = /^[0-9()+\-\s]+$/;
      return allowed.test(raw) ? null : { phoneFormat: true };
    };
  }

  applyFilter() {
    const q = (this.filter || '').toLowerCase();
    if (!q) return this.load();
    this.clientes = this.clientes.filter(c => (c.nombre || c.idPersona || '')?.toString().toLowerCase().includes(q));
  }

  startCreate() {
    this.editing = {} as any;
    this.form.reset({ 
      clienteId: null, 
      nombre: '', 
      identificacion: '', 
      genero: 'M', 
      edad: 0, 
      direccion: '', 
      telefono: '',
      password: '',
      confirmPassword: ''
    });
    // Make password and confirmation required only during creation
    this.form.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.get('confirmPassword')?.setValidators([Validators.required]);
    this.form.get('password')?.updateValueAndValidity();
    this.form.get('confirmPassword')?.updateValueAndValidity();
  }

  edit(c: Cliente) {
    this.editing = { ...c };
    this.form.patchValue(this.editing as any);
    // Remove password and confirmation validation when editing
    this.form.get('password')?.clearValidators();
    this.form.get('confirmPassword')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();
    this.form.get('confirmPassword')?.updateValueAndValidity();
    // Clear form-level errors to ensure save button is enabled
    this.form.updateValueAndValidity();
  }

  cancel() {
    this.editing = null;
  }

  save() {
    if (this.form.invalid) return;
    this.saving = true;
    const value = this.form.value;
      // Construct a clean payload with only the required fields
      const payload: any = {
        nombre: value.nombre?.trim(),
        identificacion: value.identificacion?.trim(),
        genero: value.genero,
        edad: Number(value.edad),
        direccion: value.direccion?.trim() || '',
        telefono: value.telefono?.trim() || '',
        personaEstado: true,
        clienteEstado: true
      };
      
      // Add hashed password only for new clients
      if (!this.editing?.clienteId && value.password) {
        payload.password = CryptoJS.MD5(value.password).toString();
      }
      
      console.log('Sending payload to API:', payload);
    const op = value.clienteId ? this.service.update(value.clienteId, payload) : this.service.create(payload);
    op.pipe(finalize(() => this.saving = false)).subscribe(() => {
      this.editing = null;
      this.load();
    }, (err: any) => {
      console.error('ERROR ', err);
        // Handle service error (ServiceResponse) or validation errors
        const serviceMessage = err?.serviceMessage;
        if (serviceMessage) {
          this.form.setErrors({ server: serviceMessage });
          return;
        }
        const details = err?.error?.errors || err?.error;
      if (details && typeof details === 'object') {
          console.log('Validation errors:', details);
        Object.keys(details).forEach(key => {
          const control = this.form.get(key);
          if (control) {
              const errorMsg = Array.isArray(details[key]) ? details[key].join(' ') : details[key];
              control.setErrors({ server: errorMsg });
          }
        });
          // Set form-level error if we get a general message
          if (details.message || details.title) {
            this.form.setErrors({ server: details.message || details.title });
          }
      }
        // Handle unknown errors
        if (!details) {
          console.error('API Error Response:', err);
          this.form.setErrors({ server: err?.serviceMessage || err?.error?.title || err?.message || 'Save failed' });
        }
    });
  }

  remove(c: Cliente) {
    Swal.fire({
      title: '¿Eliminar cliente?',
      text: 'Esta acción no se puede deshacer',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.service.delete(c.clienteId).subscribe(() => {
          this.load();
          Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1500, showConfirmButton: false });
        }, (err: any) => {
          const msg = err?.serviceMessage || err?.error?.message || err?.message || 'Delete failed';
          Swal.fire({ icon: 'error', title: 'No se pudo eliminar', text: msg });
        });
      }
    });
  }

  selectCliente(c: Cliente) {
    // Open password dialog instead of browser prompt
    this.pendingCliente = c;
    this.showPasswordPrompt = true;
  }

  onPasswordConfirmed(pwd: string) {
    if (!this.pendingCliente) return;
    const hash = CryptoJS.MD5(pwd).toString();
    this.service.authenticate(this.pendingCliente.clienteId, hash).subscribe(resp => {
      // authentication succeeded
      this.selection.selectCliente(resp || this.pendingCliente!);
      this.showPasswordPrompt = false;
      this.pendingCliente = null;
      this.router.navigate(['/cuentas']);
    }, err => {
      console.error('Authentication failed', err);
      // Map 401 to a friendly message
      const msg = (err?.status === 401 || err?.serviceStatusCode === 401)
        ? 'Wrong password'
        : (err?.serviceMessage || err?.error?.message || err?.error || err?.message || 'Invalid credentials');
      // Keep the dialog open and show the message
      this.showPasswordPrompt = true;
      this.passwordPrompt?.showError(msg);
      // Ensure UI updates immediately (useful in zoneless setups)
      try { this.cdr.detectChanges(); } catch {}
    });
  }

  onPasswordCancelled() {
    this.showPasswordPrompt = false;
    this.pendingCliente = null;
  }

}
