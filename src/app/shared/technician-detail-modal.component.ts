import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Technician } from '../services/technician.service';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-technician-detail-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      *ngIf="isOpen" 
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      (click)="onBackdropClick($event)">
      
      <div 
        class="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-hidden"
        (click)="$event.stopPropagation()">
        
        <!-- Header -->
        <div class="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 class="text-xl font-semibold text-gray-900">Technician Details</h2>
          <button 
            (click)="closeModal()"
            class="text-gray-400 hover:text-gray-600 transition-colors">
            <i class="fas fa-times w-5 h-5"></i>
          </button>
        </div>

        <!-- Content -->
        <div class="p-6 overflow-y-auto" *ngIf="technician">
          
          <!-- Profil principal -->
          <div class="flex items-center space-x-4 mb-6">
            <div class="relative">
              <div
                class="w-16 h-16 rounded-full flex items-center justify-center overflow-hidden"
                [ngStyle]="{ 'background-color': technician.bgColor }">
                <img
                  [src]="technician.avatar"
                  [alt]="technician.name"
                  class="w-full h-full object-cover rounded-full"
                  (error)="onImageError($event)" />
              </div>
              <!-- Indicateur de statut -->
              <div 
                class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-3 border-white"
                [ngClass]="getStatusIndicatorClass()">
              </div>
            </div>
            
            <div class="flex-1">
              <h3 class="text-lg font-semibold text-gray-900">{{ technician.name }}</h3>
              <p class="text-sm text-gray-600">{{ technician.role }}</p>
              <div class="flex items-center space-x-2 mt-1">
                <span 
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  [ngClass]="getStatusBadgeClass()">
                  {{ getStatusText() }}
                </span>
                <span class="flex items-center text-xs text-gray-500">
                  <i class="fas fa-star w-3 h-3 mr-1 text-yellow-400"></i>
                  {{ technician.rating }} rating
                </span>
              </div>
            </div>
          </div>

          <!-- Informations de contact -->
          <div class="mb-6">
            <h4 class="text-sm font-medium text-gray-900 mb-3">Contact Information</h4>
            <div class="space-y-2">
              <div class="flex items-center text-sm">
                <i class="fas fa-envelope w-4 h-4 mr-3 text-gray-400"></i>
                <span class="text-gray-600">{{ technician.email }}</span>
              </div>
              <div class="flex items-center text-sm" *ngIf="technician.phone">
                <i class="fas fa-phone w-4 h-4 mr-3 text-gray-400"></i>
                <span class="text-gray-600">{{ technician.phone }}</span>
              </div>
              <div class="flex items-center text-sm">
                <i class="fas fa-building w-4 h-4 mr-3 text-gray-400"></i>
                <span class="text-gray-600">{{ technician.department }}</span>
              </div>
            </div>
          </div>

          <!-- Statistiques -->
          <div class="mb-6">
            <h4 class="text-sm font-medium text-gray-900 mb-3">Statistics</h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="bg-blue-50 p-3 rounded-lg">
                <div class="text-2xl font-bold text-blue-600">{{ technician.assignedTickets }}</div>
                <div class="text-xs text-blue-600">Active Tickets</div>
              </div>
              <div class="bg-green-50 p-3 rounded-lg">
                <div class="text-2xl font-bold text-green-600">{{ technician.rating }}</div>
                <div class="text-xs text-green-600">Avg Rating</div>
              </div>
            </div>
          </div>

          <!-- Spécialités -->
          <div class="mb-6">
            <h4 class="text-sm font-medium text-gray-900 mb-3">Specialties</h4>
            <div class="flex flex-wrap gap-2">
              <span 
                *ngFor="let specialty of technician.specialties"
                class="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                {{ specialty }}
              </span>
            </div>
          </div>

          <!-- Informations supplémentaires -->
          <div class="text-xs text-gray-500 pt-4 border-t border-gray-200">
            <div class="flex justify-between items-center">
              <span>Joined {{ getJoinedDate() }}</span>
              <span 
                class="flex items-center"
                [ngClass]="technician.isOnline ? 'text-green-600' : 'text-gray-400'">
                <i class="fas fa-circle w-2 h-2 mr-1"></i>
                {{ technician.isOnline ? 'Online' : 'Offline' }}
              </span>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex justify-end space-x-3 p-6 bg-gray-50 border-t border-gray-200">
          <button
            (click)="closeModal()"
            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
            Close
          </button>
          <button
            *ngIf="technician?.status === 'available'"
            (click)="onAssignTicket()"
            class="px-4 py-2 text-sm font-medium text-white bg-orange-600 border border-transparent rounded-md hover:bg-orange-700 transition-colors">
            Assign Ticket
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .border-3 {
      border-width: 3px;
    }
    
    .max-h-\\[90vh\\] {
      max-height: 90vh;
    }
    
    .overflow-y-auto {
      overflow-y: auto;
    }
  `]
})
export class TechnicianDetailModalComponent implements OnChanges {

  constructor(private cdr: ChangeDetectorRef) {}

  @Input() isOpen = false;
  @Input() technician: Technician | null = null;
  
  @Output() close = new EventEmitter<void>();
  @Output() assignTicket = new EventEmitter<Technician>();

  ngOnChanges(changes: SimpleChanges): void {
  if (changes['isOpen']) {
    document.body.style.overflow = this.isOpen ? 'hidden' : '';
    this.cdr.detectChanges(); // force Angular à reconnaître le changement
  }
}

  onBackdropClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  closeModal(): void {
    document.body.style.overflow = '';
    this.close.emit();
  }

  onAssignTicket(): void {
    if (this.technician) {
      this.assignTicket.emit(this.technician);
    }
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/img/default-avatar.png';
  }

  getStatusIndicatorClass(): string {
    if (!this.technician) return 'bg-gray-400';
    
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
    if (!this.technician) return 'bg-gray-100 text-gray-800';
    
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
    if (!this.technician) return 'Unknown';
    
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

  getJoinedDate(): string {
    if (!this.technician) return '';
    
    const now = new Date();
    const joined = new Date(this.technician.joinedDate);
    const diffInMonths = (now.getFullYear() - joined.getFullYear()) * 12 + (now.getMonth() - joined.getMonth());
    
    if (diffInMonths < 1) return 'This month';
    if (diffInMonths < 12) return `${diffInMonths} month${diffInMonths > 1 ? 's' : ''} ago`;
    
    const years = Math.floor(diffInMonths / 12);
    return `${years} year${years > 1 ? 's' : ''} ago`;
  }
}