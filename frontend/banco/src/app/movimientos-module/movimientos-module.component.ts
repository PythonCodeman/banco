import { ChangeDetectionStrategy, Component, ChangeDetectorRef, OnDestroy } from '@angular/core';
import Swal from 'sweetalert2';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MovimientosService } from '../services/movimientos.service';
import { SelectionService } from '../services/selection.service';
import { Subscription } from 'rxjs';
import { Movimiento } from '../models/movimiento.model';

@Component({
  selector: 'app-movimientos-module',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="module">
      <h2>Movimientos{{ selectedCuentaNumero ? (' cuenta ' + selectedCuentaNumero) : '' }}</h2>
      <div class="toolbar">
        <input placeholder="Filter by description" [(ngModel)]="filter" (input)="applyFilter()" />
  <button (click)="startCreate()" [disabled]="!selectedCuentaNumero">Add Movimiento</button>
      </div>

      <div class="alert-info" *ngIf="!selectedCuentaNumero">
        <strong>⚠ No hay cuenta seleccionada.</strong> Por favor, seleccione una cuenta desde el módulo de Cuentas.
      </div>

      <table class="grid">
        <thead>
          <tr><th>NumeroCuenta</th><th>Fecha</th><th>Tipo</th><th>Valor</th><th>Saldo</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let m of movimientos">
            <td>{{m.numeroCuenta}}</td>
            <td>{{m.fecha}}</td>
            <td>{{m.tipoMovimiento | titlecase}}</td>
            <td>{{m.valor}}</td>
            <td>{{m.saldo}}</td>
        
            <td>
              <button  (click)="edit(m)">Edit</button>
              <button  (click)="remove(m)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="form" *ngIf="editing">
        <h3>{{editing.movimientoId ? 'Edit' : 'Create'}} Movimiento</h3>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label>
            NumeroCuenta
            <input type="text" formControlName="numeroCuenta" />
          </label>
          <label>
            Tipo
            <select formControlName="tipoMovimiento">
              <option value="" disabled selected>Seleccione tipo...</option>
              <option value="debito">Debito</option>
              <option value="credito">Credito</option>
            </select>
          </label>
          <label>
            Valor
            <input type="number" formControlName="valor" />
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
      max-width: 400px; 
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
export class MovimientosModuleComponent {
  movimientos: any[] = [];
  filter = '';
  editing: any = null;
  form: FormGroup;
  saving = false;
  private subs = new Subscription();
  // expose selectedCuentaNumero so template can read it
  selectedCuentaNumero: string | null = null;

  constructor(private service: MovimientosService, fb: FormBuilder, private cdr: ChangeDetectorRef,
              private selection: SelectionService) {
    this.form = fb.group({
      movimientoId: [null],
      numeroCuenta: ['', Validators.required],
      tipoMovimiento: ['', Validators.required], // blank by default, required
      valor: [0, [Validators.required, Validators.min(0.01)]]
    });
    // don't load until a cuenta is selected
    this.selectedCuentaNumero = this.selection.getSelectedCuenta()?.numeroCuenta ?? null;
    this.subs.add(this.selection.selectedCuenta$.subscribe(c => {
      this.selectedCuentaNumero = c?.numeroCuenta ?? null;
      this.load();
    }));
  }

  load() {
    const selected = this.selection.getSelectedCuenta();
    if (!selected?.numeroCuenta) {
      // clear list if no cuenta selected
      this.movimientos = [];
      try { this.cdr.detectChanges(); } catch (e) { /* noop */ }
      return;
    }
    this.service.list({ numeroCuenta: selected.numeroCuenta })
      .subscribe(list => {
        this.movimientos = (list || []).sort((a, b) => {
          const dateA = new Date(a.fecha || 0).getTime();
          const dateB = new Date(b.fecha || 0).getTime();
          return dateA - dateB; // Oldest first (most recent at bottom)
        });
        try { this.cdr.detectChanges(); } catch (e) { /* noop */ }
      });
  }

  applyFilter() {
    const q = (this.filter || '').toLowerCase();
    if (!q) return this.load();
    this.movimientos = this.movimientos.filter(m => (m.descripcion || '').toLowerCase().includes(q));
  }

  startCreate() {
    this.editing = {} as any;
    const selected = this.selection.getSelectedCuenta();
    if (!selected?.numeroCuenta) {
      console.error('No cuenta selected');
      return;
    }
    this.form.reset({ 
      movimientoId: null, 
      numeroCuenta: selected.numeroCuenta,
      tipoMovimiento: '', // user must choose when creating
      valor: 0
    });
    // In create mode, numeroCuenta must always be blocked, only tipo and valor are editable
    this.form.get('numeroCuenta')?.disable({ onlySelf: true, emitEvent: false });
    this.form.get('tipoMovimiento')?.enable({ onlySelf: true, emitEvent: false });
    this.form.get('valor')?.enable({ onlySelf: true, emitEvent: false });
  }

  edit(m: any) { 
    this.editing = { ...m }; 
    // Always show valor as positive in the form for editing
    this.form.patchValue({ 
      ...this.editing as any,
      valor: Math.abs(m.valor || 0)
    });
    // Only allow editing of valor; lock numeroCuenta and tipoMovimiento
    this.form.get('numeroCuenta')?.disable({ onlySelf: true, emitEvent: false });
    this.form.get('tipoMovimiento')?.disable({ onlySelf: true, emitEvent: false });
  }

  cancel() { this.editing = null; }

  save() {
    if (this.form.invalid) return;
    this.saving = true;
    const v = this.form.getRawValue();
    const isDebito = (v.tipoMovimiento || '').toString().toLowerCase() === 'debito';
    const rawValor = Number(v.valor);
    // Always apply sign based on tipo: debito = negative, credito = positive
    const valorToSend = isDebito ? -Math.abs(rawValor) : Math.abs(rawValor);

    const payload = {
      numeroCuenta: v.numeroCuenta,
      tipoMovimiento: v.tipoMovimiento,  // already lowercase from form
      valor: valorToSend,
      estado: true  // always true by default
    };
    const op = v.movimientoId ? this.service.update(v.movimientoId, payload) : this.service.create(payload);
    op.subscribe(() => {
      this.saving = false; this.editing = null; this.load();
    }, (err: any) => {
      this.saving = false;
      const msg = err?.serviceMessage || err?.error?.message || err?.message || 'Operation failed';
      Swal.fire({ icon: 'error', title: 'No se pudo completar la operación', text: msg });
    });
  }

  remove(m: Movimiento) { 
    Swal.fire({
      title: '¿Eliminar movimiento?',
      text: 'Esta acción no se puede deshacer',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.service.delete(m.movimientoId).subscribe(() => {
          this.load();
          Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1500, showConfirmButton: false });
        }, (err: any) => {
          const msg = err?.serviceMessage || err?.error?.message || err?.message || 'Delete failed';
          Swal.fire({ icon: 'error', title: 'No se pudo eliminar', text: msg });
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

}
