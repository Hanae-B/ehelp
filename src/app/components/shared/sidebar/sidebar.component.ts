import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService, User } from '../../../services/auth.service';
import { NotificationService } from '../../../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside class="w-64 bg-white shadow-lg z-10 flex flex-col h-full">
      <div class="flex items-center">
            <div class="p-6">
              <h1 class="text-2xl font-bold text-orange-500">HelpDesk</h1>
            </div>
          </div>

      <!-- Navigation -->
      <nav class="flex-1 mt-6 px-6">
        <div class="space-y-2">
          <!-- Overview -->
          <a
            [routerLink]="['/overview']"
            routerLinkActive="active-link"
            class="nav-link flex items-center px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <div class="w-5 h-5 mr-3 grid grid-cols-2 gap-0.5">
              <div class="border-2 border-current rounded-sm opacity-70"></div>
              <div class="border-2 border-current rounded-sm opacity-70"></div>
              <div class="border-2 border-current rounded-sm opacity-70"></div>
              <div class="border-2 border-current rounded-sm opacity-70"></div>
            </div>
            <span class="font-medium">Overview</span>
          </a>

          <!-- Tickets -->
          <a
            [routerLink]="['/tickets']"
            routerLinkActive="active-link"
            class="nav-link flex items-center px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors "
          >
            <div class="w-5 h-5 mr-3 relative flex flex-col justify-center space-y-1">
              <div class="h-0.5 bg-current w-4 opacity-70"></div>
              <div class="h-0.5 bg-current w-2.5 opacity-70"></div>
              <div class="h-0.5 bg-current w-2.5 opacity-70"></div>
              <div class="absolute -right-1 top-1/2 transform -translate-y-1/2 text-current text-xs leading-none opacity-70">
                ☆
              </div>
            </div>
            <span class="font-medium">Tickets</span>
            
          </a>

          
            
           
        
        </div>
      </nav>

<!-- User Info Card -->
       

        <!-- Quick Actions -->
        <div class="absolute bottom-0 w-64 p-6">
        <div class="border-t pt-4">
          <button
            (click)="navigateToProfile()"
             class="w-full flex items-center px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors transition-all duration-200 hover:scale-[1.02]"
          >
            <i class="fas fa-user w-5 h-5 mr-3"></i>
            <span class="font-medium">Account</span>
          </button>
          
         
        <!-- Logout Button -->
        <button
          (click)="logout()"
          class="w-full flex items-center  px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors transition-all duration-200 hover:scale-[1.02]"
        >
          <i class="fas fa-sign-out-alt mr-3"></i>
          <span class="font-medium">Logout</span>
        </button>

        </div>
      </div>
    </aside>
  `,
  styles: [`
    .nav-link.active-link {
      @apply text-orange-600 bg-orange-50;
    }
    
    .nav-link.active-link .opacity-70 {
      @apply opacity-100;
    }

    .nav-link:hover {
      @apply transform scale-[1.02];
    }

    /* Animation pour les badges */
    .nav-link span:last-child {
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: 0.8;
      }
    }
  `]
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() activeRoute: string = '';

  currentUser: User | null = null;
  userAvatar: string = '';
  newTicketsCount: number = 3; // Exemple - à connecter avec le service

  private subscription?: Subscription;

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.subscription = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.userAvatar = this.authService.getUserAvatar();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  getUserFullName(): string {
    return this.authService.getUserFullName();
  }

  getProviderBadgeClass(): string {
    if (this.currentUser?.provider === 'google') {
      return 'bg-red-100 text-red-700';
    }
    return 'bg-gray-100 text-gray-700';
  }

  getProviderIcon(): string {
    if (this.currentUser?.provider === 'google') {
      return 'fab fa-google';
    }
    return 'fas fa-envelope';
  }

  getProviderLabel(): string {
    if (this.currentUser?.provider === 'google') {
      return 'Google';
    }
    return 'Email';
  }

  onImageError(event: any): void {
    event.target.src = this.authService.getUserAvatar();
  }

  // Navigation methods
  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  navigateToSettings(): void {
    this.router.navigate(['/settings']);
  }

  logout(): void {
    const shouldLogout = confirm('Are you sure you want to log out ?');
    
    if (shouldLogout) {
      try {
        this.authService.logout();
        this.notificationService.showInfo(
          'Logout',
          'You have been successfully logged out'
        );
      } catch (error) {
        console.error('Error during logout:', error);
        this.router.navigate(['/login']);
      }
    }
  }
}