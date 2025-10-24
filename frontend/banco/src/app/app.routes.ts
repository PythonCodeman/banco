import { Routes } from '@angular/router';

import { ClientesModuleComponent } from './clientes-module/clientes-module.component';
import { CuentasModuleComponent } from './cuentas-module/cuentas-module.component';
import { MovimientosModuleComponent } from './movimientos-module/movimientos-module.component';
import { ReportesModuleComponent } from './reportes-module/reportes-module.component';

export const routes: Routes = [
  { path: 'clientes', component: ClientesModuleComponent },
  { path: 'cuentas', component: CuentasModuleComponent },
  { path: 'movimientos', component: MovimientosModuleComponent },
  { path: 'reportes', component: ReportesModuleComponent },
  { path: '', redirectTo: '/clientes', pathMatch: 'full' }, // Default route
];
