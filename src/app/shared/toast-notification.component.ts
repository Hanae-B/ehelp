import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, Notification } from '../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-toast-notification',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Toast Notifications Container -->
    <div class="fixed top-4 right-4 z-50 space-y-2" style="max-width: 400px;">
      <div
        *ngFor="let notification of visibleNotifications; trackBy: trackByNotificationId"
        class="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden transform transition-all duration-300 ease-in-out"
        [class.animate-slide-in]="notification.isNew"
        [class.animate-slide-out]="notification.isRemoving"
        (mouseenter)="pauseAutoRemove(notification.id)"
        (mouseleave)="resumeAutoRemove(notification.id)"
      >
        <!-- Notification Content -->
        <div class="p-4">
          <div class="flex items-start">
            <!-- Icon -->
            <div class="flex-shrink-0 mr-3">
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center"
                [ngClass]="getIconContainerClass(notification.type)"
              >
                <i [class]="getIconClass(notification.type)" class="text-sm"></i>
              </div>
            </div>
            
            <!-- Content -->
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <p class="text-sm font-medium text-gray-900 truncate">
                    {{ notification.title }}
                  </p>
                  <p class="mt-1 text-sm text-gray-500 break-words">
                    {{ notification.message }}
                  </p>
                  <p class="mt-1 text-xs text-gray-400">
                    {{ getTimeAgo(notification.timestamp) }}
                  </p>
                </div>
                
                <!-- Close Button -->
                <button
                  (click)="removeNotification(notification.id)"
                  class="ml-2 flex-shrink-0 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                >
                  <i class="fas fa-times text-xs"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Progress Bar -->
        <div
          *ngIf="notification.showProgress && !notification.isPaused"
          class="h-1 bg-gray-100"
        >
          <div
  class="h-full transition-all ease-linear"
  [class]="getProgressBarClass(notification.type)"
  [style.width.%]="notification.progressWidth ?? 100"
  [style.transition-duration.ms]="notification.remainingTime || 100"
></div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }

    .animate-slide-in {
      animation: slideIn 0.3s ease-out;
    }

    .animate-slide-out {
      animation: slideOut 0.3s ease-in;
    }
  `]
})
export class ToastNotificationComponent implements OnInit, OnDestroy {
  visibleNotifications: (Notification & { 
    isNew?: boolean; 
    isRemoving?: boolean; 
    startTime?: number; 
    isPaused?: boolean;
    showProgress?: boolean;
    remainingTime?: number;
    pausedTime?: number;
    progressWidth?: number;
  })[] = [];
  
  private subscription?: Subscription;
  private enabledSubscription?: Subscription;
  private timers: { [key: string]: any } = {};
  private notificationsEnabled = true;

  // Very short default durations (in milliseconds)
  private readonly DEFAULT_DURATIONS = {
    success: 2000,    // 2 seconds
    info: 2500,       // 2.5 seconds
    warning: 3000,    // 3 seconds
    error: 3500       // 3.5 seconds
  };

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    // Subscribe to notification activation state
    this.enabledSubscription = this.notificationService.notificationsEnabled$.subscribe(enabled => {
      this.notificationsEnabled = enabled;
      
      // If notifications are disabled, remove all visible toasts
      if (!enabled) {
        this.clearAllToasts();
      }
    });

    this.subscription = this.notificationService.notifications$.subscribe(notifications => {
      // Don't show toasts if notifications are disabled
      if (!this.notificationsEnabled) {
        return;
      }

      // Take only the 3 most recent notifications for toasts
      const recentNotifications = notifications.slice(0, 3);
      
      // Detect new notifications
      recentNotifications.forEach(notification => {
        if (!this.visibleNotifications.find(vn => vn.id === notification.id)) {
          // Use very short duration based on type
          const duration = this.DEFAULT_DURATIONS[notification.type as keyof typeof this.DEFAULT_DURATIONS] || 2500;
          
          const enhancedNotification = {
            ...notification,
            isNew: true,
            startTime: Date.now(),
            showProgress: true,
            remainingTime: duration
          };
          
          this.visibleNotifications.unshift(enhancedNotification);
          
          // Remove 'isNew' flag after animation
          setTimeout(() => {
            const notif = this.visibleNotifications.find(vn => vn.id === notification.id);
            if (notif) {
              notif.isNew = false;
            }
          }, 300);
          
          // Auto-remove after short duration
          this.scheduleRemoval(notification.id, duration);
        }
      });
      
      // Remove notifications that are no longer in the top 3
      this.visibleNotifications = this.visibleNotifications.filter(vn =>
        recentNotifications.find(n => n.id === vn.id)
      );
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    if (this.enabledSubscription) {
      this.enabledSubscription.unsubscribe();
    }
    this.clearAllTimers();
  }

  private clearAllToasts(): void {
    this.visibleNotifications.forEach(notification => {
      if (this.timers[notification.id]) {
        clearTimeout(this.timers[notification.id]);
        delete this.timers[notification.id];
      }
    });
    this.visibleNotifications = [];
  }

  private clearAllTimers(): void {
    Object.values(this.timers).forEach(timer => clearTimeout(timer));
    this.timers = {};
  }

  pauseAutoRemove(notificationId: string): void {
    const notification = this.visibleNotifications.find(vn => vn.id === notificationId);
    if (notification && this.timers[notificationId]) {
      notification.isPaused = true;
      notification.pausedTime = Date.now();
      clearTimeout(this.timers[notificationId]);
      delete this.timers[notificationId];
    }
  }

  resumeAutoRemove(notificationId: string): void {
    const notification = this.visibleNotifications.find(vn => vn.id === notificationId);
    if (notification && notification.isPaused && notification.pausedTime && notification.startTime) {
      notification.isPaused = false;
      
      // Calculate remaining time
      const elapsed = notification.pausedTime - notification.startTime;
      const originalDuration = this.DEFAULT_DURATIONS[notification.type as keyof typeof this.DEFAULT_DURATIONS] || 2500;
      const remainingTime = Math.max(500, originalDuration - elapsed); // Minimum 500ms
      
      notification.remainingTime = remainingTime;
      notification.startTime = Date.now(); // Restart timing
      
      this.scheduleRemoval(notificationId, remainingTime);
    }
  }

  trackByNotificationId(index: number, notification: Notification): string {
    return notification.id;
  }

  removeNotification(notificationId: string): void {
    const notification = this.visibleNotifications.find(vn => vn.id === notificationId);
    if (notification) {
      // Clear timer
      if (this.timers[notificationId]) {
        clearTimeout(this.timers[notificationId]);
        delete this.timers[notificationId];
      }
      
      // Exit animation
      notification.isRemoving = true;
      
      // Remove after animation
      setTimeout(() => {
        this.visibleNotifications = this.visibleNotifications.filter(vn => vn.id !== notificationId);
      }, 300);
    }
  }

  private scheduleRemoval(notificationId: string, duration: number): void {
    // Clear old timer
    if (this.timers[notificationId]) {
      clearTimeout(this.timers[notificationId]);
    }
    
    this.timers[notificationId] = setTimeout(() => {
      this.removeNotification(notificationId);
      delete this.timers[notificationId];
    }, duration);
  }

  getIconClass(type: string): string {
    switch (type) {
      case 'success': return 'fas fa-check';
      case 'error': return 'fas fa-times';
      case 'warning': return 'fas fa-exclamation-triangle';
      case 'info': return 'fas fa-info';
      default: return 'fas fa-bell';
    }
  }

  getIconContainerClass(type: string): string {
    switch (type) {
      case 'success': return 'bg-green-100 text-green-600';
      case 'error': return 'bg-red-100 text-red-600';
      case 'warning': return 'bg-yellow-100 text-yellow-600';
      case 'info': return 'bg-blue-100 text-blue-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  }

  getProgressBarClass(type: string): string {
    switch (type) {
      case 'success': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'warning': return 'bg-yellow-500';
      case 'info': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  }

  getProgressWidth(notification: any): number {
  if (!notification.startTime || !notification.remainingTime) {
    return 0;
  }

  const elapsed = Date.now() - notification.startTime;
  const progress = Math.max(0, Math.min(100, (elapsed / notification.remainingTime) * 100));
  const newWidth = 100 - progress;

  // Force la mise à jour après la détection des changements
  setTimeout(() => {
    notification.progressWidth = newWidth;
  });

  // Retourne la valeur calculée ou celle stockée
  return notification.progressWidth ?? newWidth;
}


  getTimeAgo(timestamp: Date): string {
    return this.notificationService.getTimeAgo(timestamp);
  }
}