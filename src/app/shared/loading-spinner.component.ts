import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingService } from '../services/loading.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Global Loading Overlay -->
    <div 
      *ngIf="showGlobalLoading && isGlobalLoading"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 transition-opacity duration-300"
      [class.opacity-100]="isGlobalLoading"
      [class.opacity-0]="!isGlobalLoading"
    >
      <div class="bg-white rounded-lg p-6 shadow-xl flex items-center space-x-4 min-w-64">
        <div class="relative">
          <div class="w-8 h-8 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin"></div>
        </div>
        <div class="flex flex-col">
          <span class="text-gray-900 font-medium">{{ loadingMessage }}</span>
          <span class="text-gray-500 text-sm">Please wait...</span>
        </div>
      </div>
    </div>

    <!-- Inline Loading Spinner -->
    <div 
      *ngIf="showInlineLoading && (specificLoading || isAnyLoading)"
      class="flex items-center justify-center space-x-2 p-4"
      [class]="inlineClasses"
    >
      <div [class]="getSpinnerClass()"></div>
      <span [class]="getTextClass()" *ngIf="showText">
        {{ loadingMessage }}
      </span>
    </div>

    <!-- Button Loading State -->
    <ng-content *ngIf="!showGlobalLoading && !showInlineLoading"></ng-content>
  `,
  styles: [`
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .animate-spin {
      animation: spin 1s linear infinite;
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .animate-pulse {
      animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }

    /* Custom spinner animations */
    .spinner-dots::after {
      content: '';
      animation: dots 1.5s linear infinite;
    }
    
    @keyframes dots {
      0%, 20% { content: '.'; }
      40% { content: '..'; }
      60%, 100% { content: '...'; }
    }
  `]
})
export class LoadingSpinnerComponent implements OnInit, OnDestroy {
  @Input() loadingKey: string = '';
  @Input() showGlobalLoading: boolean = true;
  @Input() showInlineLoading: boolean = false;
  @Input() loadingMessage: string = 'Loading';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() color: 'blue' | 'orange' | 'green' | 'red' = 'orange';
  @Input() showText: boolean = true;
  @Input() inlineClasses: string = '';

  isGlobalLoading = false;
  isAnyLoading = false;
  specificLoading = false;

  private subscription?: Subscription;

  constructor(private loadingService: LoadingService) {}

  ngOnInit(): void {
    // Observer le loading global
    this.subscription = this.loadingService.loadingCount$.subscribe(count => {
      this.isAnyLoading = count > 0;
      this.isGlobalLoading = count > 0;
    });

    // Observer un loading spécifique si une clé est fournie
    if (this.loadingKey) {
      this.loadingService.loading$.subscribe(loadingState => {
        this.specificLoading = loadingState[this.loadingKey] || false;
      });
    }
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  getSpinnerClass(): string {
    let classes = 'rounded-full animate-spin ';
    
    // Taille
    switch (this.size) {
      case 'sm':
        classes += 'w-4 h-4 border-2 ';
        break;
      case 'md':
        classes += 'w-6 h-6 border-2 ';
        break;
      case 'lg':
        classes += 'w-8 h-8 border-4 ';
        break;
    }
    
    // Couleur
    switch (this.color) {
      case 'blue':
        classes += 'border-blue-200 border-t-blue-500';
        break;
      case 'orange':
        classes += 'border-orange-200 border-t-orange-500';
        break;
      case 'green':
        classes += 'border-green-200 border-t-green-500';
        break;
      case 'red':
        classes += 'border-red-200 border-t-red-500';
        break;
    }
    
    return classes;
  }

  getTextClass(): string {
    let classes = '';
    
    switch (this.size) {
      case 'sm':
        classes += 'text-sm ';
        break;
      case 'md':
        classes += 'text-base ';
        break;
      case 'lg':
        classes += 'text-lg ';
        break;
    }
    
    switch (this.color) {
      case 'blue':
        classes += 'text-blue-600';
        break;
      case 'orange':
        classes += 'text-orange-600';
        break;
      case 'green':
        classes += 'text-green-600';
        break;
      case 'red':
        classes += 'text-red-600';
        break;
    }
    
    return classes;
  }
}