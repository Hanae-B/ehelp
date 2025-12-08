import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { RoleService } from '../../services/role.service'; // 🆕 Import RoleService
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-profile-dropdown',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <!-- Profile Icon/Avatar with Dropdown -->
    <div class="relative inline-block text-left">
      <!-- Trigger Button -->
      <button
        type="button"
        (click)="toggleDropdown()"
        class="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        [class.bg-gray-100]="isDropdownOpen"
      >
        <!-- Avatar Image -->
        <img
          [src]="userAvatar"
          [alt]="userName"
          class="w-8 h-8 rounded-full border-2 border-gray-200"
          (error)="onImageError($event)"
        />
        
        <!-- Fallback Avatar with Initials -->
        <div 
          [class.hidden]="!showFallbackAvatar"
          class="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium"
        >
          {{ getUserInitials() }}
        </div>

        <!-- User Name (optional) -->
        <span class="hidden md:block text-sm font-medium text-gray-700">
          {{ getUserFirstName() }}
        </span>

        <!-- Chevron -->
        <svg 
          class="w-4 h-4 text-gray-400 transition-transform duration-200"
          [class.rotate-180]="isDropdownOpen"
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      <!-- Dropdown Menu -->
      <div
        *ngIf="isDropdownOpen"
        class="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
        (click)="$event.stopPropagation()"
      >
        <!-- Profile Header -->
        <div class="p-4 border-b border-gray-100">
          <div class="flex items-center space-x-3">
            <img
              [src]="userAvatar"
              [alt]="userName"
              class="w-12 h-12 rounded-full border-2 border-gray-200"
              (error)="onImageError($event)"
            />
            <div 
              [class.hidden]="!showFallbackAvatar"
              class="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium"
            >
              {{ getUserInitials() }}
            </div>
            
            <div class="flex-1">
              <h3 class="text-sm font-semibold text-gray-900">{{ userName }}</h3>
              <p class="text-xs text-gray-500">{{ currentUser?.email }}</p>
              <div class="flex items-center space-x-2 mt-1">
                <span 
                  *ngIf="currentUser?.division"
                  class="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                >
                  {{ currentUser?.division }}
                </span>
                <!-- 🆕 Badge de rôle -->
                <span 
                  class="inline-block px-2 py-1 text-xs rounded-full"
                  [class]="getRoleBadgeClass()"
                >
                  {{ getRoleDisplayName() }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Menu Items -->
        <div class="py-2">
          <!-- My Profile - Toujours visible -->
          <button
            type="button"
            (click)="navigateToProfile()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
            </svg>
            <span>My Profile</span>
          </button>

          <!-- Settings - Toujours visible -->
          <button
            type="button"
            (click)="navigateToSettings()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
            <span>Settings</span>
          </button>

          <!-- Notifications Toggle - Toujours visible -->
          <button
            type="button"
            (click)="toggleNotifications()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
          >
            <div class="flex items-center space-x-3">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-5 5v-5zM4.455 12.375A7 7 0 1115.13 3.455a7.002 7.002 0 01.875 8.92M9 12l2 2 4-4"/>
              </svg>
              <span>Notifications</span>
            </div>
            <div 
              class="w-8 h-4 rounded-full transition-colors duration-200"
              [class]="notificationsEnabled ? 'bg-blue-600' : 'bg-gray-300'"
            >
              <div 
                class="w-4 h-4 bg-white rounded-full shadow transition-transform duration-200"
                [class]="notificationsEnabled ? 'transform translate-x-4' : 'transform translate-x-0'"
              ></div>
            </div>
          </button>

          <!-- Divider -->
          <div class="border-t border-gray-100 my-2"></div>

          <!-- 🆕 My Tickets - Conditionnel selon le rôle -->
          <button
            *ngIf="canViewMyTicketsMenu"
            type="button"
            (click)="navigateToTickets()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <span>{{ getMyTicketsLabel() }}</span>
          </button>

          <!-- 🆕 Create Ticket - Conditionnel selon le rôle -->
          <button
            *ngIf="canViewCreateTicketMenu"
            type="button"
            (click)="navigateToCreateTicket()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
            </svg>
            <span>Create Ticket</span>
          </button>

          <!-- 🆕 Dashboard - Conditionnel selon le rôle -->
          <button
            *ngIf="canViewDashboardMenu"
            type="button"
            (click)="navigateToDashboard()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
            </svg>
            <span>Dashboard</span>
          </button>

          <!-- Divider -->
          <div class="border-t border-gray-100 my-2"></div>

          <!-- 🆕 Account Management - Conditionnel selon le rôle -->
          <button
            *ngIf="canViewAccountMenu"
            type="button"
            (click)="navigateToAccount()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
            </svg>
            <span>Account Management</span>
          </button>

          <!-- Help -->
          <button
            type="button" 
            (click)="navigateToHelpSupport()"
            class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span>Help & Support</span>
          </button>

          <!-- Logout -->
          <button
            type="button"
            (click)="logout()"
            class="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center space-x-3"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
            </svg>
            <span>Sign Out</span>
          </button>
        </div>

        <!-- Footer with Provider Info (Google only) -->
        <div *ngIf="currentUser?.provider === 'google'" class="px-4 py-2 bg-gray-50 border-t border-gray-100 rounded-b-lg">
          <div class="flex items-center space-x-2">
            <svg class="w-3 h-3" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            
            <span class="text-xs text-gray-500">
              Connected via Google
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ProfileDropdownComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  isDropdownOpen: boolean = false;
  notificationsEnabled: boolean = true;
  userAvatar: string = '';
  userName: string = '';
  showFallbackAvatar: boolean = false;

  // 🆕 Variables de permissions
  canViewCreateTicketMenu: boolean = false;
  canViewMyTicketsMenu: boolean = false;
  canViewDashboardMenu: boolean = false;
  canViewAccountMenu: boolean = false;
  userRole: string = '';

  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService,
    private roleService: RoleService, // 🆕 Injection du RoleService
    private router: Router
  ) {}

  ngOnInit(): void {
    // Subscribe to user changes
    this.subscriptions.push(
      this.authService.currentUser$.subscribe(user => {
        console.log('👤 User changed in dropdown:', user);
        this.currentUser = user;
        this.userAvatar = this.authService.getUserAvatar();
        this.userName = this.authService.getUserFullName();
        
        // 🆕 Mettre à jour les permissions
        this.updateUserPermissions();
      })
    );

    // Subscribe to notification changes
    this.subscriptions.push(
      this.notificationService.notificationsEnabled$.subscribe(enabled => {
        this.notificationsEnabled = enabled;
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // 🆕 MÉTHODE POUR METTRE À JOUR LES PERMISSIONS
  private updateUserPermissions(): void {
    if (!this.currentUser) {
      this.resetPermissions();
      return;
    }

    this.userRole = this.currentUser.role || this.roleService.determineUserRole(this.currentUser.email);
    
    // Obtenir les permissions du service
    this.canViewCreateTicketMenu = this.roleService.hasPermission(this.currentUser, 'canViewCreateTicketMenu');
    this.canViewMyTicketsMenu = this.roleService.hasPermission(this.currentUser, 'canViewMyTicketsMenu');
    this.canViewDashboardMenu = this.roleService.hasPermission(this.currentUser, 'canViewDashboardMenu');
    this.canViewAccountMenu = this.roleService.hasPermission(this.currentUser, 'canViewAccountMenu');

    console.log('🔐 Permissions updated:', {
      role: this.userRole,
      canViewCreateTicketMenu: this.canViewCreateTicketMenu,
      canViewMyTicketsMenu: this.canViewMyTicketsMenu,
      canViewDashboardMenu: this.canViewDashboardMenu,
      canViewAccountMenu: this.canViewAccountMenu
    });
  }

  private resetPermissions(): void {
    this.canViewCreateTicketMenu = false;
    this.canViewMyTicketsMenu = false;
    this.canViewDashboardMenu = false;
    this.canViewAccountMenu = false;
    this.userRole = '';
  }

  // 🆕 MÉTHODES POUR L'AFFICHAGE DU RÔLE
  getRoleDisplayName(): string {
    if (!this.currentUser) return '';
    const role = this.currentUser.role || this.roleService.determineUserRole(this.currentUser.email);
    return this.roleService.getRoleDisplayName(role as any);
  }

  getRoleBadgeClass(): string {
    if (!this.currentUser) return 'bg-gray-100 text-gray-800';
    const role = this.currentUser.role || this.roleService.determineUserRole(this.currentUser.email);
    return this.roleService.getRoleColor(role as any);
  }

  // 🆕 MÉTHODE POUR LE LABEL "My Tickets"
  getMyTicketsLabel(): string {
    switch (this.userRole) {
      case 'admin':
        return 'All Tickets';
      case 'technician':
        return 'Assigned Tickets';
      case 'user':
      default:
        return 'My Tickets';
    }
  }

  // ==================== DROPDOWN MANAGEMENT ====================
  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  closeDropdown(): void {
    this.isDropdownOpen = false;
  }

  // Close dropdown when clicking elsewhere
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.relative')) {
      this.isDropdownOpen = false;
    }
  }

  // ==================== USER HELPERS ====================
  getUserInitials(): string {
    if (!this.currentUser) return 'U';
    const first = this.currentUser.firstName?.[0] || '';
    const last = this.currentUser.lastName?.[0] || '';
    return (first + last).toUpperCase();
  }

  getUserFirstName(): string {
    return this.currentUser?.firstName || 'User';
  }

  // ==================== IMAGE HANDLING ====================
  onImageError(event: any): void {
    event.target.style.display = 'none';
    this.showFallbackAvatar = true;
  }

  // ==================== NAVIGATION ====================
  navigateToProfile(): void {
    this.closeDropdown();
    this.router.navigate(['/profile']);
  }

  navigateToSettings(): void {
    this.closeDropdown();
    this.router.navigate(['/settings']);
  }

  navigateToAccount(): void {
    this.closeDropdown(); 
    this.router.navigate(['/account']);
  }

  navigateToHelpSupport(): void {
    this.closeDropdown();
    this.router.navigate(['/help-support']);  
  }

  navigateToTickets(): void {
    this.closeDropdown();
    this.router.navigate(['/tickets']).catch(err => {
      console.error('Navigation error:', err);
    });
  }

  navigateToCreateTicket(): void {
    this.closeDropdown();
    this.router.navigate(['/creationticket']).catch(err => {
      console.error('Navigation error:', err);
    });
  }

  navigateToDashboard(): void {
    this.closeDropdown();
    this.router.navigate(['/overview']).catch(err => {
      console.error('Navigation error:', err);
    });
  }

  // ==================== ACTIONS ====================
  toggleNotifications(): void {
    this.notificationService.toggleNotifications();
    const status = this.notificationsEnabled ? 'enabled' : 'disabled';
    this.notificationService.showInfo(
      'Notifications',
      `Notifications ${status}`
    );
  }

  logout(): void {
    console.log('🚪 Logout button clicked');
    this.closeDropdown();
    
    // Logout confirmation
    const shouldLogout = confirm('Are you sure you want to sign out?');
    
    if (shouldLogout) {
      console.log('🚪 User confirmed logout');
      
      try {
        // Call logout service
        this.authService.logout();
        
        // Show notification
        this.notificationService.showInfo(
          'Sign Out',
          'You have been successfully signed out'
        );
        
        console.log('✅ Logout completed successfully');
      } catch (error) {
        console.error('❌ Error during logout:', error);
        
        // In case of error, force redirect
        this.router.navigate(['/login']);
      }
    } else {
      console.log('🚪 User cancelled logout');
    }
  }
}