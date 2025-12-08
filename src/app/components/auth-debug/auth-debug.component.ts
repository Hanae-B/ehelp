import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-auth-debug',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6 bg-gray-100 min-h-screen">
      <h1 class="text-2xl font-bold mb-6">Auth Debug Panel</h1>
      
      <div class="bg-white p-4 rounded-lg shadow mb-4">
        <h2 class="text-lg font-semibold mb-3">État d'authentification</h2>
        <div class="space-y-2">
          <p><strong>Utilisateur connecté :</strong> {{ currentUser ? 'Oui' : 'Non' }}</p>
          <p><strong>Nom :</strong> {{ currentUser?.firstName }} {{ currentUser?.lastName }}</p>
          <p><strong>Email :</strong> {{ currentUser?.email }}</p>
          <p><strong>Provider :</strong> {{ currentUser?.provider }}</p>
          <p><strong>ID :</strong> {{ currentUser?.id }}</p>
        </div>
      </div>

      <div class="bg-white p-4 rounded-lg shadow mb-4">
        <h2 class="text-lg font-semibold mb-3">LocalStorage</h2>
        <div class="space-y-2">
          <p><strong>Contenu :</strong></p>
          <pre class="bg-gray-100 p-2 rounded text-xs overflow-x-auto">{{ localStorageContent }}</pre>
        </div>
      </div>

      <div class="bg-white p-4 rounded-lg shadow mb-4">
        <h2 class="text-lg font-semibold mb-3">Google API</h2>
        <div class="space-y-2">
          <p><strong>Google disponible :</strong> {{ googleAvailable ? 'Oui' : 'Non' }}</p>
          <p><strong>Accounts API :</strong> {{ googleAccountsAvailable ? 'Oui' : 'Non' }}</p>
        </div>
      </div>

      <div class="bg-white p-4 rounded-lg shadow mb-4">
        <h2 class="text-lg font-semibold mb-3">Actions de test</h2>
        <div class="space-y-3">
          <button 
            (click)="testLogout()"
            class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Test Logout
          </button>
          
          <button 
            (click)="clearAll()"
            class="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700 ml-2"
          >
            Clear All & Reload
          </button>
          
          <button 
            (click)="forceLogin()"
            class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 ml-2"
          >
            Force Login Page
          </button>
        </div>
      </div>

      <div class="bg-white p-4 rounded-lg shadow">
        <h2 class="text-lg font-semibold mb-3">Console Logs</h2>
        <div class="space-y-1 max-h-40 overflow-y-auto">
          <div *ngFor="let log of logs" class="text-xs" [class]="getLogClass(log.type)">
            <span class="font-mono">{{ log.timestamp }}</span> - {{ log.message }}
          </div>
        </div>
        <button 
          (click)="clearLogs()"
          class="mt-2 bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700"
        >
          Clear Logs
        </button>
      </div>
    </div>
  `,
  styles: []
})
export class AuthDebugComponent implements OnInit {
  currentUser: any = null;
  localStorageContent: string = '';
  googleAvailable: boolean = false;
  googleAccountsAvailable: boolean = false;
  logs: Array<{type: string, message: string, timestamp: string}> = [];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    // Intercepter les logs de console
    this.interceptConsole();
  }

  ngOnInit(): void {
    this.updateDebugInfo();
    
    // S'abonner aux changements d'état
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.updateDebugInfo();
      this.addLog('info', `User state changed: ${user ? user.firstName : 'null'}`);
    });
  }

  private updateDebugInfo(): void {
    this.currentUser = this.authService.getCurrentUser();
    
    // LocalStorage
    try {
      const stored = localStorage.getItem('ehelp_user');
      this.localStorageContent = stored ? JSON.stringify(JSON.parse(stored), null, 2) : 'Aucun utilisateur stocké';
    } catch (e) {
      this.localStorageContent = 'Erreur de lecture : ' + e;
    }
    
    // Google API
    this.googleAvailable = !!(window as any).google;
    this.googleAccountsAvailable = !!((window as any).google && (window as any).google.accounts);
  }

  testLogout(): void {
    this.addLog('info', 'Test logout initiated');
    this.authService.logout();
  }

  clearAll(): void {
    this.addLog('warning', 'Clearing all data and reloading');
    localStorage.clear();
    sessionStorage.clear();
    location.reload();
  }

  forceLogin(): void {
    this.addLog('info', 'Force navigating to login');
    this.router.navigate(['/login']);
  }

  private addLog(type: string, message: string): void {
    const timestamp = new Date().toLocaleTimeString();
    this.logs.unshift({ type, message, timestamp });
    
    // Garder seulement les 50 derniers logs
    if (this.logs.length > 50) {
      this.logs = this.logs.slice(0, 50);
    }
  }

  clearLogs(): void {
    this.logs = [];
  }

  getLogClass(type: string): string {
    switch (type) {
      case 'error': return 'text-red-600';
      case 'warning': return 'text-orange-600';
      case 'info': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  }

  private interceptConsole(): void {
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    console.log = (...args) => {
      this.addLog('info', args.join(' '));
      originalLog.apply(console, args);
    };

    console.error = (...args) => {
      this.addLog('error', args.join(' '));
      originalError.apply(console, args);
    };

    console.warn = (...args) => {
      this.addLog('warning', args.join(' '));
      originalWarn.apply(console, args);
    };
  }
}