import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-password-prompt',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="overlay" *ngIf="show">
      <div class="dialog">
        <h3>Authentication Required</h3>
        <p>Enter password for cliente {{clienteName}}</p>
        
        <div class="form-group">
          <input 
            type="password" 
            [(ngModel)]="password"
            (ngModelChange)="clearError()"
            (keyup.enter)="confirm()"
            placeholder="Password"
            #passwordInput
          />
        </div>

        <div class="error" *ngIf="error">{{error}}</div>
        
        <div class="actions">
          <button (click)="confirm()" [disabled]="!password">Confirm</button>
          <button (click)="cancel()">Cancel</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .dialog {
      background: white;
      padding: 20px 24px; /* extra horizontal padding so inputs don't touch edges */
      border-radius: 4px;
      min-width: 300px;
    }
    .form-group {
      margin: 16px 0;
    }
    input {
      width: 100%;
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      box-sizing: border-box; /* keep padding within width so it aligns nicely inside dialog */
      display: block;
    }
    .actions {
      margin-top: 16px;
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }
    .error {
      color: #d32f2f;
      font-size: 12px;
      margin-top: 4px;
    }
  `
})
export class PasswordPromptComponent {
  @Input() show = false;
  @Input() clienteName = '';
  @Output() confirmed = new EventEmitter<string>();
  @Output() cancelled = new EventEmitter<void>();

  password = '';
  error = '';

  constructor(private cdr: ChangeDetectorRef) {}

  confirm() {
    if (!this.password) {
      this.error = 'Password is required';
      this.cdr.detectChanges();
      return;
    }
    this.error = '';
    this.confirmed.emit(this.password);
    this.password = ''; // Clear after emitting
    this.cdr.detectChanges();
  }

  cancel() {
    this.password = ''; // Clear on cancel
    this.error = '';
    this.cancelled.emit();
  }

  showError(message: string) {
    this.error = message;
    this.cdr.detectChanges();
  }

  clearError() {
    if (this.error) {
      this.error = '';
      this.cdr.detectChanges();
    }
  }
}