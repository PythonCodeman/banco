import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="sidebar">
      <ul>
        <li>
          <a routerLink="/clientes" routerLinkActive="active">Clientes</a>
        </li>
        <li>
          <a routerLink="/cuentas" routerLinkActive="active">Cuentas</a>
        </li>
        <li>
          <a routerLink="/movimientos" routerLinkActive="active">Movimientos</a>
        </li>
        <li>
          <a routerLink="/reportes" routerLinkActive="active">Reportes</a>
        </li>
      </ul>
    </nav>
  `,
  styleUrls: ['./sidebar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {

}
