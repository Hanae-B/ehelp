import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, Notification } from '../services/notification.service';
import { Subscription } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { RoleService } from '../services/role.service';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Notification Bell Container -->
    <div class="relative group notification-dropdown">
      <!-- Main Bell Icon with disable toggle -->
      <div class="relative">
        <button
          (click)="toggleDropdown()"
          class="relative p-2 transition-all duration-300 cursor-pointer focus:outline-none group"
          [class.text-gray-400]="!notificationsEnabled"
          [class.text-gray-500]="notificationsEnabled"
          [class.hover:text-orange-500]="notificationsEnabled"
          [class.hover:text-red-500]="!notificationsEnabled"
        >
          <!-- Container for icon with disable effect -->
          <div class="relative flex items-center justify-center">
            <!-- Base icon -->
            <i 
              class="fas fa-bell text-xl transition-all duration-300"
              [class.opacity-30]="!notificationsEnabled"
              [class.scale-95]="!notificationsEnabled"
            ></i>
            
            <!-- Modern disable overlay -->
            <div 
              *ngIf="!notificationsEnabled"
              class="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <!-- Modern diagonal bar -->
              <div class="relative">
                <div class="w-7 h-0.5 bg-red-500 rotate-45 rounded-full shadow-sm"></div>
                <div class="absolute inset-0 w-7 h-0.5 bg-red-400 rotate-45 rounded-full blur-sm opacity-60"></div>
              </div>
            </div>

            <!-- Modern notification badge (only if enabled) -->
            <span
              *ngIf="unreadCount > 0 && notificationsEnabled"
              class="absolute -top-1 -right-1 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center text-[10px] font-bold shadow-lg animate-pulse border-2 border-white"
              style="animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;"
            >
              {{ unreadCount > 9 ? '9+' : unreadCount }}
            </span>
            
            <!-- Modern disabled indicator -->
            <div
              *ngIf="!notificationsEnabled"
              class="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center shadow-lg border-2 border-white transform transition-transform duration-200 hover:scale-110"
            >
              <i class="fas fa-times text-white text-[9px] font-bold"></i>
            </div>
          </div>
        </button>

        <!-- Modern toggle button to enable/disable -->
        <button
          (click)="toggleNotifications(); $event.stopPropagation()"
          class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] transition-all duration-300 z-10 border-2 border-white shadow-lg transform hover:scale-110 active:scale-95"
          [class.bg-gradient-to-br]="true"
          [class.from-red-500]="!notificationsEnabled"
          [class.to-red-600]="!notificationsEnabled"
          [class.hover:from-red-600]="!notificationsEnabled"
          [class.hover:to-red-700]="!notificationsEnabled"
          [class.from-emerald-500]="notificationsEnabled"
          [class.to-emerald-600]="notificationsEnabled"
          [class.hover:from-emerald-600]="notificationsEnabled"
          [class.hover:to-emerald-700]="notificationsEnabled"
          [class.text-white]="true"
          [title]="notificationsEnabled ? 'Disable notifications' : 'Enable notifications'"
        >
          <!-- Icon with rotation animation -->
          <i 
            class="fas transition-all duration-300"
            [class.fa-times]="notificationsEnabled"
            [class.fa-check]="!notificationsEnabled"
            [class.rotate-180]="!notificationsEnabled"
          ></i>
        </button>
      </div>

      <!-- Notifications dropdown -->
      <div
        *ngIf="showDropdown"
        class="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-xl z-50 w-80 max-h-96 overflow-hidden"
      >
        <!-- Header with modern design -->
        <div class="p-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-gray-100">
          <div class="flex items-center justify-between">
            <h3 class="font-semibold text-gray-900 flex items-center">
              <div class="relative mr-3">
                <i 
                  class="fas fa-bell text-orange-500 transition-all duration-300"
                  [class.opacity-30]="!notificationsEnabled"
                ></i>
                <!-- Diagonal bar in header too -->
                <div 
                  *ngIf="!notificationsEnabled"
                  class="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div class="w-4 h-0.5 bg-red-500 rotate-45 rounded-full"></div>
                </div>
              </div>
              Notifications
              <!-- Role indicator -->
              <span 
                *ngIf="userRole" 
                class="ml-3 text-xs px-2 py-1 rounded-full font-medium"
                [class]="getRoleBadgeClass()"
              >
                {{ getRoleDisplayName() }}
              </span>
              <span 
                *ngIf="!notificationsEnabled" 
                class="ml-2 text-xs bg-gradient-to-r from-red-100 to-red-200 text-red-700 px-3 py-1 rounded-full font-medium shadow-sm border border-red-200"
              >
                Disabled
              </span>
            </h3>
            <div class="flex items-center space-x-2">
              <button
                *ngIf="unreadCount > 0 && notificationsEnabled"
                (click)="markAllAsRead()"
                class="text-sm text-blue-600 hover:text-blue-800 font-medium transition-all duration-200 px-2 py-1 rounded-md hover:bg-blue-50"
              >
                Mark all as read
              </button>
            </div>
          </div>
          <div class="flex items-center justify-between mt-2">
            <p class="text-xs text-gray-600 font-medium">
              <span *ngIf="notificationsEnabled">
                {{ unreadCount }} unread notification{{ unreadCount !== 1 ? 's' : '' }}
                <span *ngIf="persistentCount > 0" class="text-orange-600">
                  ({{ persistentCount }} persistent)
                </span>
              </span>
              <span *ngIf="!notificationsEnabled" class="text-red-600">
                Notifications are disabled
              </span>
            </p>
            
            <!-- Enhanced notifications toggle in header -->
            <button
              (click)="toggleNotifications()"
              class="text-xs px-3 py-1.5 rounded-full font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-sm"
              [class.bg-gradient-to-r]="true"
              [class.from-emerald-100]="!notificationsEnabled"
              [class.to-emerald-200]="!notificationsEnabled"
              [class.text-emerald-700]="!notificationsEnabled"
              [class.hover:from-emerald-200]="!notificationsEnabled"
              [class.hover:to-emerald-300]="!notificationsEnabled"
              [class.border-emerald-300]="!notificationsEnabled"
              [class.from-red-100]="notificationsEnabled"
              [class.to-red-200]="notificationsEnabled"
              [class.text-red-700]="notificationsEnabled"
              [class.hover:from-red-200]="notificationsEnabled"
              [class.hover:to-red-300]="notificationsEnabled"
              [class.border-red-300]="notificationsEnabled"
              [class.border]="true"
            >
              {{ notificationsEnabled ? 'Disable' : 'Enable' }}
            </button>
          </div>
        </div>

        <!-- Modern message if notifications disabled -->
        <div *ngIf="!notificationsEnabled" class="p-8 text-center bg-gradient-to-br from-red-50 to-red-100 border-t border-red-200">
          <div class="relative inline-block mb-4">
            <!-- Icon with visual effect -->
            <div class="w-12 h-12 bg-gradient-to-br from-red-400 to-red-500 rounded-full flex items-center justify-center shadow-lg">
              <i class="fas fa-bell text-white text-lg opacity-30"></i>
            </div>
            <!-- Modern diagonal bar on large icon -->
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div class="w-14 h-0.5 bg-red-600 rotate-45 rounded-full shadow-sm"></div>
            </div>
          </div>
          <h4 class="font-semibold text-red-800 text-sm mb-1">Notifications disabled</h4>
          <p class="text-xs text-red-600 leading-relaxed">
            Enable notifications to receive<br>
            real-time alerts about your tickets
          </p>
          <!-- Quick enable button -->
          <button
            (click)="toggleNotifications()"
            class="mt-4 px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white text-xs font-medium rounded-full transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg"
          >
            <i class="fas fa-bell mr-1.5"></i>
            Enable notifications
          </button>
        </div>

        <!-- Notifications list (only if enabled) -->
        <div *ngIf="notificationsEnabled" class="max-h-80 overflow-y-auto">
          <div *ngIf="recentNotifications.length === 0" class="p-6 text-center text-gray-500">
            <i class="fas fa-bell-slash text-2xl mb-2 text-gray-300"></i>
            <p>No notifications</p>
            <p class="text-xs mt-1">Notifications will appear here</p>
          </div>

          <div
            *ngFor="let notification of recentNotifications; trackBy: trackByNotificationId"
            class="p-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors relative group"
            [class.bg-blue-50]="!notification.read"
            [class.border-l-4]="!notification.read"
            [class.border-l-blue-500]="!notification.read"
            [class.bg-orange-50]="notification.persistent && !notification.read"
            [class.border-l-orange-500]="notification.persistent && !notification.read"
            (click)="markAsRead(notification.id)"
          >
            <div class="flex items-start space-x-3">
              <!-- Icon -->
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                [ngClass]="getNotificationIconClass(notification.type)"
              >
                <i [class]="getNotificationIcon(notification.type)" class="text-white text-sm"></i>
              </div>

              <!-- Content -->
              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between">
                  <div class="flex-1">
                    <div class="flex items-center space-x-2">
                      <p class="text-sm font-medium text-gray-900 leading-5">
                        {{ notification.title }}
                      </p>
                      <!-- Persistent indicator -->
                      <span
                        *ngIf="notification.persistent"
                        class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800"
                        title="Persistent notification"
                      >
                        <i class="fas fa-thumbtack text-[10px] mr-1"></i>
                        Persistent
                      </span>
                      <!-- Target role indicator -->
                      <span
                        *ngIf="notification.targetRole && userRole === 'admin'"
                        class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                        title="Role-specific notification"
                      >
                        {{ notification.targetRole }}
                      </span>
                    </div>
                    <p class="text-sm text-gray-600 mt-1 leading-5 break-words">
                      {{ notification.message }}
                    </p>
                    <div class="flex items-center mt-2 space-x-4">
                      <p class="text-xs text-gray-400">
                        {{ getTimeAgo(notification.timestamp) }}
                      </p>
                      <span
                        *ngIf="notification.ticketId"
                        class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 cursor-pointer hover:bg-gray-200"
                        (click)="navigateToTicket(notification.ticketId!); $event.stopPropagation()"
                        title="Click to view ticket"
                      >
                        <i class="fas fa-ticket-alt mr-1 text-[10px]"></i>
                        {{ notification.ticketId }}
                      </span>
                      <span
                        *ngIf="notification.userFrom"
                        class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        title="Created by"
                      >
                        <i class="fas fa-user mr-1 text-[10px]"></i>
                        {{ notification.userFrom }}
                      </span>
                      <span
                        *ngIf="notification.userDivision"
                        class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                        title="Division"
                      >
                        <i class="fas fa-building mr-1 text-[10px]"></i>
                        {{ notification.userDivision }}
                      </span>
                    </div>
                  </div>

                  <!-- Unread indicator & Delete button -->
                  <div class="flex items-center ml-2">
                    <button
                      (click)="removeNotification(notification.id); $event.stopPropagation()"
                      class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all p-1 mr-2"
                      title="Delete"
                    >
                      <i class="fas fa-trash text-xs"></i>
                    </button>
                    <div
                      *ngIf="!notification.read"
                      class="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                      [class.bg-blue-500]="!notification.persistent"
                      [class.bg-orange-500]="notification.persistent"
                      title="Unread"
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer (only if notifications enabled) -->
        <div *ngIf="notificationsEnabled" class="border-t bg-gray-50">
          <div class="p-3" *ngIf="notifications.length > 8">
            <button
              (click)="viewAllNotifications()"
              class="w-full text-sm text-blue-600 hover:text-blue-800 font-medium py-2 rounded-lg hover:bg-blue-50 transition-colors"
            >
              View all notifications ({{ notifications.length }})
            </button>
          </div>

          <!-- Clear all -->
          <div class="p-3 border-t" *ngIf="notifications.length > 0">
            <button
              (click)="clearAll()"
              class="w-full text-sm text-red-600 hover:text-red-800 font-medium py-2 rounded-lg hover:bg-red-50 transition-colors"
            >
              Clear all notifications
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* Custom scrollbar for notifications */
    .max-h-80 {
      scrollbar-width: thin;
      scrollbar-color: #cbd5e0 #f7fafc;
    }
    
    .max-h-80::-webkit-scrollbar {
      width: 6px;
    }
    
    .max-h-80::-webkit-scrollbar-track {
      background: #f7fafc;
    }
    
    .max-h-80::-webkit-scrollbar-thumb {
      background-color: #cbd5e0;
      border-radius: 3px;
    }
    
    .max-h-80::-webkit-scrollbar-thumb:hover {
      background-color: #a0aec0;
    }

    /* Modern animation for badge */
    @keyframes modernPulse {
      0%, 100% {
        opacity: 1;
        transform: scale(1);
      }
      50% {
        opacity: 0.8;
        transform: scale(1.05);
      }
    }

    .animate-pulse {
      animation: modernPulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }
  `]
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  showDropdown = false;
  unreadCount = 0;
  persistentCount = 0; // Nouveau compteur pour les notifications persistantes
  notificationsEnabled = true;
  
  currentUser: any;
  userRole: string = '';
  
  private subscription?: Subscription;
  private enabledSubscription?: Subscription;
  private isBrowser: boolean;

  constructor(
    private notificationService: NotificationService,
    private authService: AuthService, 
    private roleService: RoleService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    // Récupérer l'utilisateur actuel
    this.currentUser = this.authService.getCurrentUser();
    this.userRole = this.currentUser?.role || this.roleService.determineUserRole(this.currentUser?.email || '');

    console.log('🔔 NotificationBell - User:', this.currentUser?.email, 'Role:', this.userRole);

    // Charger les notifications pour ce rôle au démarrage
    this.notificationService.loadNotificationsForUser(this.userRole, this.currentUser?.email);

    // Subscribe aux notifications filtrées par rôle
    this.subscription = this.notificationService.notifications$.subscribe(allNotifications => {
      this.notifications = this.notificationService.getNotificationsForUserRole(this.userRole);
      this.updateCounts();
      
      console.log(`🔍 ${this.userRole} - Notifications:`, this.notifications.length);
    });

    // Subscribe to notification activation state
    this.enabledSubscription = this.notificationService.notificationsEnabled$.subscribe(enabled => {
      this.notificationsEnabled = enabled;
    });

    

    if (this.isBrowser) {
      document.addEventListener('click', this.onDocumentClick.bind(this));
    }
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.enabledSubscription?.unsubscribe();

    if (this.isBrowser) {
      document.removeEventListener('click', this.onDocumentClick.bind(this));
    }
  }

  // Méthode pour calculer les différents compteurs
  private updateCounts(): void {
    this.unreadCount = this.notifications.filter(n => !n.read).length;
    this.persistentCount = this.notifications.filter(n => n.persistent && !n.read).length;
    
    console.log(`📊 Counts for ${this.userRole}:`, {
      total: this.notifications.length,
      unread: this.unreadCount,
      persistent: this.persistentCount
    });
  }

  get recentNotifications(): Notification[] {
    return this.notifications
      .sort((a, b) => {
        // Persistent notifications first, then by timestamp
        if (a.persistent && !b.persistent) return -1;
        if (!a.persistent && b.persistent) return 1;
        return b.timestamp.getTime() - a.timestamp.getTime();
      })
      .slice(0, 8);
  }

  // Méthodes pour l'affichage du rôle
  getRoleDisplayName(): string {
    return this.roleService.getRoleDisplayName(this.userRole as any);
  }

  getRoleBadgeClass(): string {
    return this.roleService.getRoleColor(this.userRole as any);
  }

  markAsRead(notificationId: string): void {
    this.notificationService.markAsRead(notificationId);
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead();
  }

  removeNotification(notificationId: string): void {
    this.notificationService.removeNotification(notificationId);
  }

  toggleDropdown(): void {
    this.showDropdown = !this.showDropdown;
  }

  closeDropdown(): void {
    this.showDropdown = false;
  }

  toggleNotifications(): void {
    this.notificationService.toggleNotifications();
    
    // Close dropdown if disabling notifications
    if (!this.notificationsEnabled) {
      this.closeDropdown();
    }
  }

  clearAll(): void {
    if (confirm('Are you sure you want to clear all notifications?')) {
      this.notificationService.clearAllNotifications();
      this.closeDropdown();
    }
  }

  viewAllNotifications(): void {
    console.log('Navigate to all notifications');
    this.closeDropdown();
  }

  // Nouvelle méthode pour naviguer vers un ticket
  navigateToTicket(ticketId: string): void {
    // Vous pouvez implémenter la navigation vers le ticket ici
    console.log('Navigate to ticket:', ticketId);
    this.closeDropdown();
    // Exemple: this.router.navigate(['/tickets', ticketId]);
  }

  trackByNotificationId(index: number, notification: Notification): string {
    return notification.id;
  }

  getNotificationIconClass(type: string): string {
    switch (type) {
      case 'success': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'warning': return 'bg-yellow-500';
      case 'info': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'success': return 'fas fa-check';
      case 'error': return 'fas fa-times';
      case 'warning': return 'fas fa-exclamation-triangle';
      case 'info': return 'fas fa-info';
      default: return 'fas fa-bell';
    }
  }

  getTimeAgo(timestamp: Date): string {
    return this.notificationService.getTimeAgo(timestamp);
  }

  private onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    const dropdown = target.closest('.notification-dropdown');
    if (!dropdown && this.showDropdown) {
      this.showDropdown = false;
    }
  }
}