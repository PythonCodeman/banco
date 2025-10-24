import { ChangeDetectionStrategy, Component, ChangeDetectorRef, OnDestroy } from '@angular/core';
import Swal from 'sweetalert2';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CuentasService } from '../services/cuentas.service';
import { SelectionService } from '../services/selection.service';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Cuenta } from '../models/cuenta.model';

@Component({
  selector: 'app-cuentas-module',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="module">
      <h2>Cuentas{{ selectedClienteName ? (' (' + selectedClienteName + ')') : '' }}</h2>
      <div class="toolbar">
        <input placeholder="Filter by number" [(ngModel)]="filter" (input)="applyFilter()" />
        <button (click)="startCreate()" [disabled]="!selectedClienteId">Add Cuenta</button>
      </div>

      <div class="alert-info" *ngIf="!selectedClienteId">
        <strong>⚠ No hay cliente seleccionado.</strong> Por favor, seleccione un cliente desde el módulo de Clientes.
      </div>

      <table class="grid">
        <thead>
          <tr><th>Numero de Cuenta</th><th>Tipo Cuenta</th><th>Saldo Actual</th><th>Saldo Inicial</th> <th>Actions</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let c of cuentas">
            <td>{{c.numeroCuenta}}</td>
            <td>{{c.tipoCuenta | titlecase}}</td>
            <td>{{c.saldoActual}}</td>
            <td>{{c.saldoInicial}}</td>
            
            <td>
              <button (click)="edit(c)">Edit</button>
              <button (click)="remove(c)">Delete</button>
              <button (click)="selectCuenta(c)">Select</button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="form" *ngIf="editing">
  <h3>{{editing && editing.numeroCuenta ? 'Edit' : 'Create'}} Cuenta</h3>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label>
            NumeroCuenta
            <input formControlName="numeroCuenta" />
          </label>
          <label>
            TipoCuenta
            <select formControlName="tipoCuenta">
              <option value="ahorros">Ahorros</option>
              <option value="corriente">Corriente</option>
            </select>
          </label>
          <label>
            SaldoInicial
            <input type="number" formControlName="saldoInicial" />
          </label>
          <div class="actions">
            <button type="submit" [disabled]="form.invalid || saving">Save</button>
            <button type="button" (click)="cancel()">Cancel</button>
          </div>
        </form>
      </div>
    </div>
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
      max-width: 450px; 
      width: 90vw;
    }
    .form label { display: flex; flex-direction: column; margin-bottom: 12px; }
    .form label input, .form label select { margin-top: 4px; padding: 8px; width: 100%; box-sizing: border-box; }
    .actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; }
    .actions button { padding: 8px 16px; }
    .alert-info { 
      background: #e3f2fd; 
      border: 1px solid #2196f3; 
      padding: 12px 16px; 
      border-radius: 4px; 
      color: #1565c0; 
      margin-bottom: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.Default,
})
export class CuentasModuleComponent implements OnDestroy {
  cuentas: any[] = [];
  selectedClienteName: string | null = null;
  filter = '';
  editing: any = null;
  form: FormGroup;
  saving = false;
  private subs = new Subscription();
  // expose publicly so template can read selected cliente id
  selectedClienteId: number | null = null;

  constructor(private service: CuentasService, fb: FormBuilder, private cdr: ChangeDetectorRef,
              private selection: SelectionService, private router: Router) {
    this.form = fb.group({
  // removed cuentaId
      numeroCuenta: ['', Validators.required],
      // use lowercase in the form for backend
  tipoCuenta: ['ahorros', Validators.required],
      saldoInicial: [0, Validators.required],
      clienteId: [null, Validators.required]
    });
    // initialize selectedCliente from selection service
    this.selectedClienteId = this.selection.getSelectedCliente()?.clienteId ?? null;
    // subscribe to selected cliente and reload filtered cuentas
    this.subs.add(this.selection.selectedCliente$.subscribe(c => {
      this.selectedClienteId = c?.clienteId ?? null;
      this.selectedClienteName = c?.nombre ?? null;
      // clear cuentas if no client is selected
      if (!this.selectedClienteId) {
        this.cuentas = [];
        try { this.cdr.detectChanges(); } catch (e) { /* noop */ }
        return;
      }
      this.load();
    }));
    // initial load if a client is already selected
    if (this.selectedClienteId) this.load();
  }

  load() {
    this.service.list(this.selectedClienteId ? { clienteId: this.selectedClienteId } : undefined)
      .subscribe(list => {
        this.cuentas = (list || []).sort((a, b) => (a.numeroCuenta || '').localeCompare(b.numeroCuenta || ''));
        try { this.cdr.detectChanges(); } catch (e) { /* noop */ }
      });
  }

  applyFilter() {
    const q = (this.filter || '').toLowerCase();
    if (!q) return this.load();
    this.cuentas = this.cuentas.filter(c => (c.numeroCuenta || '').toLowerCase().includes(q));
  }

  startCreate() {
    this.editing = {} as any;
    // pre-fill clienteId from selected cliente and make it read-only in form
    const preClienteId = this.selectedClienteId ?? null;
  this.form.reset({ numeroCuenta: '', tipoCuenta: 'ahorros', saldoInicial: 0, clienteId: preClienteId });
    if (preClienteId) {
      // disable editing clienteId so user cannot change it for the created cuenta
      this.form.get('clienteId')?.disable({ onlySelf: true, emitEvent: false });
      // numero de cuenta should be editable only when creating
      this.form.get('numeroCuenta')?.enable({ onlySelf: true, emitEvent: false });
    } else {
      this.form.get('clienteId')?.enable({ onlySelf: true, emitEvent: false });
      this.form.get('numeroCuenta')?.enable({ onlySelf: true, emitEvent: false });
    }
  }

  edit(c: any) {
    this.editing = { ...c };
    // ensure form value for tipoCuenta is lowercase for the form
    this.form.patchValue({ ...this.editing as any, tipoCuenta: (c.tipoCuenta || '').toString().toLowerCase() } as any);
    // numero de cuenta must not be editable when editing
    this.form.get('numeroCuenta')?.disable({ onlySelf: true, emitEvent: false });
    // clienteId should also be disabled
    this.form.get('clienteId')?.disable({ onlySelf: true, emitEvent: false });
  }

  cancel() { this.editing = null; }

  save() {
    if (this.form.invalid) return;
    this.saving = true;
    const raw = this.form.getRawValue() as Cuenta;
    const clienteIdToUse = this.selectedClienteId ?? raw.clienteId;
    const v = raw as Cuenta;

    // If editing and numeroCuenta is set, always call update
    const isEdit = !!this.editing && !!this.editing.numeroCuenta;
    const payload = isEdit ? {
      numeroCuenta: this.editing.numeroCuenta,
      tipoCuenta: (v.tipoCuenta || '').toString().toLowerCase(),
      saldoInicial: v.saldoInicial,
      estado: true
    } : {
      numeroCuenta: v.numeroCuenta,
      clienteId: clienteIdToUse,
      tipoCuenta: (v.tipoCuenta || '').toString().toLowerCase(),
      saldoInicial: v.saldoInicial,
      estado: true
    };

    const op = isEdit ? this.service.update(this.editing.numeroCuenta, payload) : this.service.create(payload);
    op.subscribe(() => {
      this.saving = false; this.editing = null; this.load();
    }, (err: any) => {
      this.saving = false;
      const msg = err?.serviceMessage || err?.error?.message || err?.message || 'Operation failed';
      Swal.fire({ icon: 'error', title: 'No se pudo guardar la cuenta', text: msg });
    });
  }

  remove(c: Cuenta) { 
    Swal.fire({
      title: '¿Eliminar cuenta?',
      text: 'Esta acción no se puede deshacer',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.service.delete(c.numeroCuenta).subscribe(() => {
          this.load();
          Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1500, showConfirmButton: false });
        }, (err: any) => {
          const msg = err?.serviceMessage || err?.error?.message || err?.message || 'Delete failed';
          Swal.fire({ icon: 'error', title: 'No se pudo eliminar', text: msg });
        });
      }
    });
  }

  selectCuenta(c: Cuenta) {
    this.selection.selectCuenta(c);
    this.router.navigate(['/movimientos']);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

}
