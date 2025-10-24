import { ChangeDetectionStrategy, Component, ChangeDetectorRef, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ReportesService } from '../services/reportes.service';
import { SelectionService } from '../services/selection.service';
import { EstadoCuentaReporte, ReporteCuenta } from '../models/reporte.model';

@Component({
  selector: 'app-reportes-module',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="module">
      <h2>Reportes - Estado de Cuenta</h2>
      
      <div class="toolbar" *ngIf="!selectedClienteId">
        <div class="alert-info">
          <strong>⚠ No hay cliente seleccionado.</strong> Por favor, seleccione un cliente desde el módulo de Clientes.
        </div>
      </div>

      <div class="report-form" *ngIf="selectedClienteId">
        <div class="cliente-info">
          <h3>Cliente: {{ selectedClienteName }}</h3>
        </div>
        
        <form [formGroup]="form" (ngSubmit)="generarReporte()">
          <div class="date-inputs">
            <label>
              Fecha Desde
              <input type="date" formControlName="fechaDesde" />
            </label>
            <label>
              Fecha Hasta
              <input type="date" formControlName="fechaHasta" />
            </label>
            <button type="submit" [disabled]="form.invalid || loading">
              {{ loading ? 'Cargando...' : 'Generar Reporte' }}
            </button>
          </div>
          <div class="error" *ngIf="form.errors?.['dateRange']">
            La fecha hasta debe ser posterior a la fecha desde.
          </div>
        </form>
      </div>

      <div class="report-content" *ngIf="reporte">
        <div class="report-header">
          <h3>Estado de Cuenta</h3>
          <div class="export-buttons">
            <button class="btn-pdf" (click)="exportarPDF()">📄 Descargar PDF</button>
            <button class="btn-json" (click)="exportarJSON()">📋 Descargar JSON</button>
          </div>
        </div>

        <div class="report-info">
          <p><strong>Cliente:</strong> {{ reporte.nombreCliente }} ({{ reporte.identificacion }})</p>
          <p><strong>Período:</strong> {{ reporte.fechaDesde | date:'dd/MM/yyyy' }} - {{ reporte.fechaHasta | date:'dd/MM/yyyy' }}</p>
        </div>

        <div class="cuenta-section" *ngFor="let cuenta of reporte.cuentas">
          <h4>Cuenta {{ cuenta.numeroCuenta }} - {{ cuenta.tipoCuenta | titlecase }}</h4>
          
          <div class="cuenta-summary">
            <div class="summary-item">
              <span class="label">Saldo Inicial:</span>
              <span class="value">\${{ cuenta.saldoInicial | number:'1.2-2' }}</span>
            </div>
            <div class="summary-item debito">
              <span class="label">Total Débitos:</span>
              <span class="value">\${{ cuenta.totalDebitos | number:'1.2-2' }}</span>
            </div>
            <div class="summary-item credito">
              <span class="label">Total Créditos:</span>
              <span class="value">\${{ cuenta.totalCreditos | number:'1.2-2' }}</span>
            </div>
            <div class="summary-item neto">
              <span class="label">Cambio Neto:</span>
              <span class="value" [class.positive]="cuenta.cambioNeto > 0" [class.negative]="cuenta.cambioNeto < 0">\${{ cuenta.cambioNeto | number:'1.2-2' }}</span>
            </div>
            <div class="summary-item final">
              <span class="label">Saldo Final:</span>
              <span class="value">\${{ cuenta.saldoFinal | number:'1.2-2' }}</span>
            </div>
          </div>

          <table class="movimientos-table" *ngIf="cuenta.movimientos.length > 0">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Valor</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let mov of cuenta.movimientos">
                <td>{{ mov.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  <span [class]="'badge ' + mov.tipoMovimiento">
                    {{ mov.tipoMovimiento | titlecase }}
                  </span>
                </td>
                <td [class]="mov.tipoMovimiento === 'debito' ? 'debito' : 'credito'">
                  \${{ mov.valor | number:'1.2-2' }}
                </td>
                <td>\${{ mov.saldo | number:'1.2-2' }}</td>
              </tr>
            </tbody>
          </table>
          
          <p class="no-movimientos" *ngIf="cuenta.movimientos.length === 0">
            No hay movimientos en el período seleccionado.
          </p>
        </div>

        
      </div>
    </div>
  `,
  styles: `
    .module { padding: 16px; max-width: 1200px; margin: 0 auto; }
    
    .alert-info { 
      background: #e3f2fd; 
      border: 1px solid #2196f3; 
      padding: 12px 16px; 
      border-radius: 4px; 
      color: #1565c0; 
    }
    
    .cliente-info { margin-bottom: 16px; }
    .cliente-info h3 { margin: 0; color: #333; }
    
    .report-form { 
      background: #f5f5f5; 
      padding: 16px; 
      border-radius: 8px; 
      margin-bottom: 24px; 
    }
    
    .date-inputs { 
      display: flex; 
      gap: 16px; 
      align-items: flex-end; 
    }
    
    .date-inputs label { 
      display: flex; 
      flex-direction: column; 
      gap: 4px; 
    }
    
    .date-inputs input { 
      padding: 8px; 
      border: 1px solid #ddd; 
      border-radius: 4px; 
      font-size: 14px; 
    }
    
    .date-inputs button { 
      padding: 8px 16px; 
      background: #2196f3; 
      color: white; 
      border: none; 
      border-radius: 4px; 
      cursor: pointer; 
      font-weight: 500; 
    }
    
    .date-inputs button:disabled { 
      background: #ccc; 
      cursor: not-allowed; 
    }
    
    .error { 
      color: #d32f2f; 
      font-size: 12px; 
      margin-top: 8px; 
    }
    
    .report-content { 
      border: 1px solid #ddd; 
      border-radius: 8px; 
      padding: 24px; 
      background: white; 
    }
    
    .report-header { 
      display: flex; 
      justify-content: space-between; 
      align-items: center; 
      margin-bottom: 20px; 
      padding-bottom: 16px; 
      border-bottom: 2px solid #eee; 
    }
    
    .report-header h3 { margin: 0; }
    
    .export-buttons { display: flex; gap: 8px; }
    
    .btn-pdf, .btn-json { 
      padding: 8px 16px; 
      border: none; 
      border-radius: 4px; 
      cursor: pointer; 
      font-weight: 500; 
      font-size: 14px; 
    }
    
    .btn-pdf { 
      background: #f44336; 
      color: white; 
    }
    
    .btn-json { 
      background: #4caf50; 
      color: white; 
    }
    
    .btn-pdf:hover { background: #d32f2f; }
    .btn-json:hover { background: #388e3c; }
    
    .report-info { 
      background: #f9f9f9; 
      padding: 12px; 
      border-radius: 4px; 
      margin-bottom: 24px; 
    }
    
    .report-info p { margin: 4px 0; }
    
    .cuenta-section { 
      margin-bottom: 32px; 
      padding: 16px; 
      border: 1px solid #e0e0e0; 
      border-radius: 8px; 
    }
    
    .cuenta-section h4 { 
      margin-top: 0; 
      color: #1976d2; 
    }
    
    .cuenta-summary { 
      display: grid; 
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); 
      gap: 12px; 
      margin-bottom: 16px; 
    }
    
    .summary-item { 
      padding: 12px; 
      border-radius: 4px; 
      background: #f5f5f5; 
      display: flex; 
      justify-content: space-between; 
    }
    
    .summary-item.debito { background: #ffebee; }
    .summary-item.credito { background: #e8f5e9; }
  .summary-item.final { background: #e3f2fd; font-weight: bold; }
  .summary-item.neto { background: #fff8e1; }
    
    .summary-item .label { font-weight: 500; }
    .summary-item .value { font-weight: bold; }
    
    .movimientos-table { 
      width: 100%; 
      border-collapse: collapse; 
      margin-top: 16px; 
    }
    
    .movimientos-table th, .movimientos-table td { 
      border: 1px solid #ddd; 
      padding: 8px; 
      text-align: left; 
    }
    
    .movimientos-table th { 
      background: #f5f5f5; 
      font-weight: 600; 
    }
    
    .movimientos-table tbody tr:hover { background: #f9f9f9; }
    
    .badge { 
      padding: 4px 8px; 
      border-radius: 4px; 
      font-size: 12px; 
      font-weight: 500; 
    }
    
    .badge.debito { background: #ffcdd2; color: #c62828; }
    .badge.credito { background: #c8e6c9; color: #2e7d32; }
    
    td.debito { color: #c62828; font-weight: 500; }
    td.credito { color: #2e7d32; font-weight: 500; }
    
    .no-movimientos { 
      text-align: center; 
      color: #999; 
      font-style: italic; 
      padding: 16px; 
    }
    
    .summary-item .value.positive { color: #2e7d32; }
    .summary-item .value.negative { color: #c62828; }
  `,
  changeDetection: ChangeDetectionStrategy.Default,
})
export class ReportesModuleComponent implements OnInit, OnDestroy {
  selectedClienteId: number | null = null;
  selectedClienteName: string | null = null;
  form: FormGroup;
  loading = false;
  reporte: EstadoCuentaReporte | null = null;
  private subs = new Subscription();

  constructor(
    private reportesService: ReportesService,
    private selectionService: SelectionService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    // Initialize form with default 30 days range
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);

    this.form = this.fb.group({
      fechaDesde: [this.formatDate(thirtyDaysAgo), Validators.required],
      fechaHasta: [this.formatDate(today), Validators.required]
    }, { validators: this.dateRangeValidator });
  }

  ngOnInit(): void {
    // Subscribe to selected cliente
    this.subs.add(
      this.selectionService.selectedCliente$.subscribe(cliente => {
        this.selectedClienteId = cliente?.clienteId ?? null;
        this.selectedClienteName = cliente?.nombre ?? null;
        this.reporte = null; // Clear report when cliente changes
        this.cdr.detectChanges();
      })
    );

    // Check query params for date range
    this.subs.add(
      this.route.queryParams.subscribe(params => {
        if (params['desde']) {
          this.form.patchValue({ fechaDesde: params['desde'] });
        }
        if (params['hasta']) {
          this.form.patchValue({ fechaHasta: params['hasta'] });
        }
        
        // Auto-generate report if dates are in URL and cliente is selected
        if (params['desde'] && params['hasta'] && this.selectedClienteId) {
          this.generarReporte();
        }
      })
    );

    // Initialize with selected cliente
    const cliente = this.selectionService.getSelectedCliente();
    this.selectedClienteId = cliente?.clienteId ?? null;
    this.selectedClienteName = cliente?.nombre ?? null;
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  dateRangeValidator(group: FormGroup): { [key: string]: any } | null {
    const desde = group.get('fechaDesde')?.value;
    const hasta = group.get('fechaHasta')?.value;
    
    if (desde && hasta && new Date(desde) > new Date(hasta)) {
      return { dateRange: true };
    }
    return null;
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  generarReporte(): void {
    if (this.form.invalid || !this.selectedClienteId) {
      return;
    }

    this.loading = true;
    const { fechaDesde, fechaHasta } = this.form.value;

    // Update URL with query params
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { desde: fechaDesde, hasta: fechaHasta },
      queryParamsHandling: 'merge'
    });

    this.reportesService.getEstadoCuenta(this.selectedClienteId, fechaDesde, fechaHasta)
      .subscribe({
        next: (reporte) => {
          this.reporte = reporte;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          const msg = err?.serviceMessage || err?.error?.message || err?.message || 'Error al generar reporte';
          Swal.fire({ icon: 'error', title: 'Error', text: msg });
          this.cdr.detectChanges();
        }
      });
  }

  exportarJSON(): void {
    if (!this.reporte) return;

    const dataStr = JSON.stringify(this.reporte, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estado-cuenta-${this.reporte.nombreCliente}-${this.reporte.fechaDesde}-${this.reporte.fechaHasta}.json`;
    link.click();
    URL.revokeObjectURL(url);

    Swal.fire({ 
      icon: 'success', 
      title: 'JSON Descargado', 
      timer: 1500, 
      showConfirmButton: false 
    });
  }

  exportarPDF(): void {
    if (!this.reporte) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Estado de Cuenta', pageWidth / 2, 20, { align: 'center' });
    
    // Cliente info
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Cliente: ${this.reporte.nombreCliente}`, 14, 35);
    doc.text(`Identificación: ${this.reporte.identificacion}`, 14, 42);
    doc.text(`Período: ${this.formatDateForDisplay(this.reporte.fechaDesde)} - ${this.formatDateForDisplay(this.reporte.fechaHasta)}`, 14, 49);
    
    let yPosition = 60;

    // Iterate through cuentas
    this.reporte.cuentas.forEach((cuenta, index) => {
      // Check if we need a new page
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }

      // Cuenta header
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text(`Cuenta ${cuenta.numeroCuenta} - ${cuenta.tipoCuenta}`, 14, yPosition);
      yPosition += 8;

  // Cuenta summary
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Saldo Inicial: $${cuenta.saldoInicial.toFixed(2)}`, 14, yPosition);
      doc.text(`Total Débitos: $${cuenta.totalDebitos.toFixed(2)}`, 80, yPosition);
      doc.text(`Total Créditos: $${cuenta.totalCreditos.toFixed(2)}`, 130, yPosition);
      yPosition += 6;
  doc.text(`Cambio Neto: $${cuenta.cambioNeto.toFixed(2)}`, 14, yPosition);
  yPosition += 6;
      doc.setFont('helvetica', 'bold');
      doc.text(`Saldo Final: $${cuenta.saldoFinal.toFixed(2)}`, 14, yPosition);
      yPosition += 10;

      // Movimientos table
      if (cuenta.movimientos.length > 0) {
        const tableData = cuenta.movimientos.map(mov => [
          this.formatDateForDisplay(mov.fecha),
          mov.tipoMovimiento.toUpperCase(),
          `$${mov.valor.toFixed(2)}`,
          `$${mov.saldo.toFixed(2)}`
        ]);

        autoTable(doc, {
          startY: yPosition,
          head: [['Fecha', 'Tipo', 'Valor', 'Saldo']],
          body: tableData,
          theme: 'grid',
          headStyles: { fillColor: [33, 150, 243], fontSize: 9 },
          bodyStyles: { fontSize: 8 },
          margin: { left: 14, right: 14 }
        });

        yPosition = (doc as any).lastAutoTable.finalY + 10;
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.text('No hay movimientos en este período', 14, yPosition);
        yPosition += 10;
      }
    });

    // Save PDF
    doc.save(`estado-cuenta-${this.reporte.nombreCliente}-${this.reporte.fechaDesde}-${this.reporte.fechaHasta}.pdf`);

    Swal.fire({ 
      icon: 'success', 
      title: 'PDF Generado', 
      timer: 1500, 
      showConfirmButton: false 
    });
  }

  private formatDateForDisplay(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
}
