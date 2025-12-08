import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Technician } from '../services/technician.service';

@Component({
  selector: 'app-technician-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer group"
         (click)="onTechnicianClick()">
      
      <!-- Informations principales -->
      <div class="flex items-center flex-1">
        <!-- Avatar avec indicateur de statut -->
        <div class="relative mr-3">
          <div
            class="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden"
            [ngStyle]="{ 'background-color': technician.bgColor }">
            <img
              [src]="technician.avatar"
              [alt]="technician.name"
              class="w-full h-full object-cover rounded-full"
              (error)="onImageError($event)" />
          </div>
          <!-- Indicateur de statut -->
          <div 
            class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white"
            [ngClass]="getStatusIndicatorClass()">
          </div>
        </div>

        <!-- Détails du technicien -->
        <div class="flex-1 min-w-0">
          <div class="flex items-center space-x-2">
            <div class="font-medium text-gray-900 truncate">{{ technician.name }}</div>
            <!-- Badge de statut -->
            <span 
              class="px-2 py-0.5 text-xs font-medium rounded-full"
              [ngClass]="getStatusBadgeClass()">
              {{ getStatusText() }}
            </span>
          </div>
          
          <div class="text-sm text-gray-500 truncate">{{ technician.role }}</div>
          
          <!-- Informations supplémentaires -->
          <div class="flex items-center space-x-3 mt-1 text-xs text-gray-400">
            <span class="flex items-center">
              <i class="fas fa-ticket-alt w-3 h-3 mr-1"></i>
              {{ technician.assignedTickets }} tickets
            </span>
            <span class="flex items-center">
              <i class="fas fa-star w-3 h-3 mr-1 text-yellow-400"></i>
              {{ technician.rating }}
            </span>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <!-- Bouton d'assignation (visible seulement si disponible) -->
        <button
          *ngIf="technician.status === 'available' && showAssignButton"
          (click)="onAssignClick($event)"
          class="p-2 text-green-600 hover:bg-green-50 rounded-full transition-colors"
          title="Assign ticket">
          <i class="fas fa-plus w-3 h-3"></i>
        </button>
        
        <!-- Menu d'options -->
        <button
          (click)="onMenuClick($event)"
          class="p-2 text-gray-400 hover:bg-gray-100 rounded-full transition-colors"
          title="More options">
          <i class="fas fa-ellipsis-v w-3 h-3"></i>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .hover\\:bg-gray-50:hover {
      background-color: #f9fafb;
    }
    
    .group:hover .group-hover\\:opacity-100 {
      opacity: 1;
    }
    
    .transition-colors {
      transition-property: color, background-color, border-color;
      transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
      transition-duration: 150ms;
    }
    
    .transition-opacity {
      transition-property: opacity;
      transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
      transition-duration: 150ms;
    }
    
    .cursor-pointer {
      cursor: pointer;
    }
  `]
})
export class TechnicianCardComponent {
  @Input() technician!: Technician;
  @Input() showAssignButton = false;
  
  @Output() technicianClick = new EventEmitter<Technician>();
  @Output() assignClick = new EventEmitter<Technician>();
  @Output() menuClick = new EventEmitter<Technician>();

  onTechnicianClick(): void {
    this.technicianClick.emit(this.technician);
  }

  onAssignClick(event: Event): void {
    event.stopPropagation();
    this.assignClick.emit(this.technician);
  }

  onMenuClick(event: Event): void {
    event.stopPropagation();
    this.menuClick.emit(this.technician);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/img/default-avatar.png';
  }

  getStatusIndicatorClass(): string {
    switch (this.technician.status) {
      case 'available':
        return 'bg-green-500';
      case 'busy':
        return 'bg-yellow-500';
      case 'offline':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  }

  getStatusBadgeClass(): string {
    switch (this.technician.status) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'busy':
        return 'bg-yellow-100 text-yellow-800';
      case 'offline':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusText(): string {
    switch (this.technician.status) {
      case 'available':
        return 'Available';
      case 'busy':
        return 'Busy';
      case 'offline':
        return 'Offline';
      default:
        return 'Unknown';
    }
  }
}