import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-gray-50">
      <!-- Header -->
      <div class="bg-white shadow-sm border-b">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between items-center py-4">
            <div class="flex items-center space-x-4">
              <button
                (click)="goBack()"
                class="flex items-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                <i class="fas fa-arrow-left mr-2"></i>
                Back
              </button>
              <h1 class="text-2xl font-bold text-gray-900">My Account</h1>
            </div>
          </div>
        </div>
      </div>

      <!-- Profile Header -->
      <div class="bg-white border-b">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div class="flex items-center space-x-6">
            <img
              [src]="userAvatar"
              [alt]="currentUser?.firstName"
              class="w-24 h-24 rounded-full border-4 border-white shadow-lg"
              (error)="onImageError($event)"
            />
            <div class="flex-1">
              <h2 class="text-3xl font-bold text-gray-900">{{ getUserFullName() }}</h2>
              <p class="text-gray-600">{{ currentUser?.email }}</p>
              <div class="flex items-center mt-2">
                <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
                      [class]="getProviderClass()">
                  <i [class]="getProviderIcon()" class="mr-2"></i>
                  {{ getProviderLabel() }}
                </span>
                <span *ngIf="currentUser?.division" 
                      class="ml-3 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                  <i class="fas fa-building mr-2"></i>
                  {{ currentUser?.division }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <!-- Quick Actions -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <button
            (click)="navigateToProfile()"
            class="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-all hover:bg-gray-50"
          >
            <div class="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-4 mx-auto">
              <i class="fas fa-user text-blue-600"></i>
            </div>
            <h3 class="text-lg font-semibold text-gray-900">Profile</h3>
            <p class="text-sm text-gray-600">Edit your personal information</p>
          </button>

          <button
            (click)="navigateToSettings()"
            class="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-all hover:bg-gray-50"
          >
            <div class="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-4 mx-auto">
              <i class="fas fa-cog text-green-600"></i>
            </div>
            <h3 class="text-lg font-semibold text-gray-900">Settings</h3>
            <p class="text-sm text-gray-600">Configure your application</p>
          </button>

          <button
            (click)="navigateToTickets()"
            class="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-all hover:bg-gray-50"
          >
            <div class="flex items-center justify-center w-12 h-12 bg-orange-100 rounded-lg mb-4 mx-auto">
              <i class="fas fa-ticket-alt text-orange-600"></i>
            </div>
            <h3 class="text-lg font-semibold text-gray-900">My Tickets</h3>
            <p class="text-sm text-gray-600">Manage your support requests</p>
          </button>

          <button
            (click)="navigateToHelp()"
            class="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-all hover:bg-gray-50"
          >
            <div class="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-4 mx-auto">
              <i class="fas fa-question-circle text-purple-600"></i>
            </div>
            <h3 class="text-lg font-semibold text-gray-900">Help</h3>
            <p class="text-sm text-gray-600">Get help and support</p>
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <!-- Account Overview -->
          <div class="bg-white rounded-lg shadow-sm border p-6">
            <h3 class="text-lg font-semibold mb-6">Account Overview</h3>
            
            <div class="space-y-4">
              <div class="flex items-center justify-between py-3 border-b border-gray-100">
                <div class="flex items-center">
                  <i class="fas fa-envelope text-gray-400 mr-3"></i>
                  <div>
                    <p class="font-medium text-gray-900">Email</p>
                    <p class="text-sm text-gray-600">{{ currentUser?.email }}</p>
                  </div>
                </div>
                <span class="text-green-600 text-sm font-medium">
                  <i class="fas fa-check-circle mr-1"></i>
                  Verified
                </span>
              </div>

              <div class="flex items-center justify-between py-3 border-b border-gray-100">
                <div class="flex items-center">
                  <i class="fas fa-phone text-gray-400 mr-3"></i>
                  <div>
                    <p class="font-medium text-gray-900">Phone</p>
                    <p class="text-sm text-gray-600">{{ currentUser?.phone || 'Not provided' }}</p>
                  </div>
                </div>
                <button 
                  (click)="navigateToProfile()"
                  class="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Edit
                </button>
              </div>

              <div class="flex items-center justify-between py-3 border-b border-gray-100">
                <div class="flex items-center">
                  <i class="fas fa-building text-gray-400 mr-3"></i>
                  <div>
                    <p class="font-medium text-gray-900">Division</p>
                    <p class="text-sm text-gray-600">{{ currentUser?.division || 'Not specified' }}</p>
                  </div>
                </div>
                <button 
                  (click)="navigateToProfile()"
                  class="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Edit
                </button>
              </div>

              <div class="flex items-center justify-between py-3">
                <div class="flex items-center">
                  <i class="fas fa-calendar text-gray-400 mr-3"></i>
                  <div>
                    <p class="font-medium text-gray-900">Member since</p>
                    <p class="text-sm text-gray-600">{{ getMemberSince() }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Activity Summary -->
          <div class="bg-white rounded-lg shadow-sm border p-6">
            <h3 class="text-lg font-semibold mb-6">Recent Activity</h3>
            
            <div class="space-y-4">
              <!-- Stats Cards -->
              <div class="grid grid-cols-2 gap-4 mb-6">
                <div class="bg-blue-50 p-4 rounded-lg">
                  <h4 class="text-2xl font-bold text-blue-600">{{ userStats.totalTickets }}</h4>
                  <p class="text-sm text-blue-700">Tickets created</p>
                </div>
                <div class="bg-green-50 p-4 rounded-lg">
                  <h4 class="text-2xl font-bold text-green-600">{{ userStats.resolvedTickets }}</h4>
                  <p class="text-sm text-green-700">Tickets resolved</p>
                </div>
              </div>

              <!-- Recent Activity -->
              <div class="space-y-3">
                <h4 class="font-medium text-gray-900">Recent actions</h4>
                
                <div class="space-y-3">
                  <div class="flex items-center p-3 bg-gray-50 rounded-lg">
                    <div class="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                      <i class="fas fa-plus text-blue-600 text-sm"></i>
                    </div>
                    <div class="flex-1">
                      <p class="text-sm font-medium">Ticket created</p>
                      <p class="text-xs text-gray-500">2 hours ago</p>
                    </div>
                  </div>

                  <div class="flex items-center p-3 bg-gray-50 rounded-lg">
                    <div class="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                      <i class="fas fa-edit text-green-600 text-sm"></i>
                    </div>
                    <div class="flex-1">
                      <p class="text-sm font-medium">Profile updated</p>
                      <p class="text-xs text-gray-500">Yesterday at 2:30 PM</p>
                    </div>
                  </div>

                  <div class="flex items-center p-3 bg-gray-50 rounded-lg">
                    <div class="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                      <i class="fas fa-sign-in-alt text-orange-600 text-sm"></i>
                    </div>
                    <div class="flex-1">
                      <p class="text-sm font-medium">Successful login</p>
                      <p class="text-xs text-gray-500">Two days ago at 9:15 AM</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Account Management -->
        <div class="mt-8 bg-white rounded-lg shadow-sm border">
          <div class="px-6 py-4 border-b border-gray-200">
            <h3 class="text-lg font-semibold">Account Management</h3>
          </div>
          
          <div class="p-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              <!-- Security Settings -->
              <div>
                <h4 class="text-md font-medium mb-4">Security</h4>
                <div class="space-y-4">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="font-medium">Two-factor authentication</p>
                      <p class="text-sm text-gray-600">Additional protection for your account</p>
                    </div>
                    <button class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm">
                      Enable
                    </button>
                  </div>

                  <div class="flex items-center justify-between">
                    <div>
                      <p class="font-medium">Active sessions</p>
                      <p class="text-sm text-gray-600">Manage connected devices</p>
                    </div>
                    <button 
                      (click)="showActiveSessions = true"
                      class="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      View ({{ activeSessions.length }})
                    </button>
                  </div>

                  <div class="flex items-center justify-between" *ngIf="currentUser?.provider === 'email'">
                    <div>
                      <p class="font-medium">Password</p>
                      <p class="text-sm text-gray-600">Last changed 3 months ago</p>
                    </div>
                    <button 
                      (click)="navigateToSettings()"
                      class="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Change
                    </button>
                  </div>
                </div>
              </div>

              <!-- Privacy Settings -->
              <div>
                <h4 class="text-md font-medium mb-4">Privacy</h4>
                <div class="space-y-4">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="font-medium">Profile visibility</p>
                      <p class="text-sm text-gray-600">Who can see your information</p>
                    </div>
                    <select class="border border-gray-300 rounded-md px-3 py-1 text-sm">
                      <option>Organization</option>
                      <option>Team</option>
                      <option>Private</option>
                    </select>
                  </div>

                  <div class="flex items-center justify-between">
                    <div>
                      <p class="font-medium">Email notifications</p>
                      <p class="text-sm text-gray-600">Receive email updates</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" [(ngModel)]="emailNotifications" class="sr-only peer">
                      <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div class="flex items-center justify-between">
                    <div>
                      <p class="font-medium">Telemetry data</p>
                      <p class="text-sm text-gray-600">Share anonymous usage data</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" [(ngModel)]="telemetryEnabled" class="sr-only peer">
                      <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <!-- Export Data -->
            <div class="mt-8 pt-8 border-t border-gray-200">
              <div class="flex items-center justify-between">
                <div>
                  <h4 class="text-md font-medium">Export my data</h4>
                  <p class="text-sm text-gray-600">Download a copy of all your data</p>
                </div>
                <button 
                  (click)="exportUserData()"
                  [disabled]="isExporting"
                  class="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 text-sm disabled:opacity-50"
                >
                  <i class="fas fa-download mr-2" *ngIf="!isExporting"></i>
                  <i class="fas fa-spinner fa-spin mr-2" *ngIf="isExporting"></i>
                  {{ isExporting ? 'Exporting...' : 'Export' }}
                </button>
              </div>
            </div>

            <!-- Danger Zone -->
            <div class="mt-8 pt-8 border-t border-red-200">
              <div class="bg-red-50 p-6 rounded-lg">
                <h4 class="text-md font-medium text-red-800 mb-2">Danger Zone</h4>
                <p class="text-sm text-red-700 mb-4">
                  These actions are irreversible. Make sure you understand the consequences.
                </p>
                <div class="flex space-x-4">
                  <button 
                    (click)="showDeactivateModal = true"
                    class="bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700 text-sm"
                  >
                    Deactivate account
                  </button>
                  <button 
                    (click)="showDeleteModal = true"
                    class="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm"
                  >
                    Delete account
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Active Sessions Modal -->
      <div *ngIf="showActiveSessions" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-96 overflow-y-auto">
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-lg font-semibold">Active sessions</h3>
            <button (click)="showActiveSessions = false" class="text-gray-400 hover:text-gray-600">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="space-y-4">
            <div *ngFor="let session of activeSessions" class="flex items-center justify-between p-4 border rounded-lg">
              <div class="flex items-center">
                <div class="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-4">
                  <i [class]="session.deviceIcon" class="text-gray-600"></i>
                </div>
                <div>
                  <p class="font-medium">{{ session.device }}</p>
                  <p class="text-sm text-gray-600">{{ session.location }} • {{ session.lastActive }}</p>
                  <span *ngIf="session.current" class="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                    Current session
                  </span>
                </div>
              </div>
              <button 
                *ngIf="!session.current"
                (click)="terminateSession(session.id)"
                class="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Terminate
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Delete Account Modal -->
      <div *ngIf="showDeleteModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 max-w-md mx-4">
          <div class="flex items-center mb-4">
            <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mr-4">
              <i class="fas fa-exclamation-triangle text-red-600"></i>
            </div>
            <h3 class="text-lg font-semibold text-red-600">Delete account</h3>
          </div>
          
          <p class="text-gray-700 mb-6">
            Are you absolutely sure you want to delete your account? This will permanently delete 
            all your data, tickets and settings. This action cannot be undone.
          </p>
          
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Type "DELETE" to confirm:
            </label>
            <input
              type="text"
              [(ngModel)]="deleteConfirmation"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="DELETE"
            >
          </div>
          
          <div class="flex space-x-3">
            <button
              (click)="showDeleteModal = false; deleteConfirmation = ''"
              class="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
            <button
              (click)="deleteAccount()"
              [disabled]="deleteConfirmation !== 'DELETE' || isDeleting"
              class="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
            >
              {{ isDeleting ? 'Deleting...' : 'Delete permanently' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Deactivate Account Modal -->
      <div *ngIf="showDeactivateModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 max-w-md mx-4">
          <div class="flex items-center mb-4">
            <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mr-4">
              <i class="fas fa-pause-circle text-yellow-600"></i>
            </div>
            <h3 class="text-lg font-semibold text-yellow-600">Deactivate account</h3>
          </div>
          
          <p class="text-gray-700 mb-6">
            Deactivating your account will hide your profile and prevent you from signing in, 
            but your data will be preserved. You can reactivate your account at any time.
          </p>
          
          <div class="flex space-x-3">
            <button
              (click)="showDeactivateModal = false"
              class="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
            <button
              (click)="deactivateAccount()"
              [disabled]="isDeactivating"
              class="flex-1 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50"
            >
              {{ isDeactivating ? 'Deactivating...' : 'Deactivate' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .toggle-switch {
      @apply relative inline-flex items-center cursor-pointer;
    }
  `]
})
export class AccountComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  userAvatar: string = '';
  showActiveSessions: boolean = false;
  showDeleteModal: boolean = false;
  showDeactivateModal: boolean = false;
  deleteConfirmation: string = '';
  isDeleting: boolean = false;
  isDeactivating: boolean = false;
  isExporting: boolean = false;
  emailNotifications: boolean = true;
  telemetryEnabled: boolean = false;

  userStats = {
    totalTickets: 12,
    resolvedTickets: 8
  };

  activeSessions = [
    {
      id: '1',
      device: 'MacBook Pro - Chrome',
      location: 'New York, USA',
      lastActive: '3 hours ago',
      current: false,
      deviceIcon: 'fas fa-laptop'
    },
    {
      id: '2',
      device: 'iPhone - Safari',
      location: 'Boston, USA',
      lastActive: '1 hours ago',
      current: false,
      deviceIcon: 'fas fa-mobile-alt'
    },
    {
      id: '3',
      device: 'Windows PC - Edge',
      location: 'Morocco',
      lastActive: 'Now',
      current: true,
      deviceIcon: 'fas fa-desktop'
    }
  ];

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
        this.loadUserPreferences();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  loadUserPreferences(): void {
    // Load user preferences from localStorage or API
    const preferences = localStorage.getItem('user_preferences');
    if (preferences) {
      try {
        const parsed = JSON.parse(preferences);
        this.emailNotifications = parsed.emailNotifications ?? true;
        this.telemetryEnabled = parsed.telemetryEnabled ?? false;
      } catch (error) {
        console.warn('Error loading preferences:', error);
      }
    }
  }

  saveUserPreferences(): void {
    const preferences = {
      emailNotifications: this.emailNotifications,
      telemetryEnabled: this.telemetryEnabled
    };
    localStorage.setItem('user_preferences', JSON.stringify(preferences));
  }

  getUserFullName(): string {
    return this.authService.getUserFullName();
  }

  getProviderClass(): string {
    if (this.currentUser?.provider === 'google') {
      return 'bg-red-100 text-red-800';
    }
    return 'bg-gray-100 text-gray-800';
  }

  getProviderIcon(): string {
    if (this.currentUser?.provider === 'google') {
      return 'fab fa-google';
    }
    return 'fas fa-envelope';
  }

  getProviderLabel(): string {
    if (this.currentUser?.provider === 'google') {
      return 'Google Account';
    }
    return 'Email Account';
  }

  getMemberSince(): string {
    // Simulate membership date
    const memberSince = new Date();
    memberSince.setMonth(memberSince.getMonth() - 6);
    return memberSince.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long'
    });
  }

  async exportUserData(): Promise<void> {
    this.isExporting = true;
    try {
      // Simulate data export
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Create JSON file with user data
      const userData = {
        profile: this.currentUser,
        preferences: {
          emailNotifications: this.emailNotifications,
          telemetryEnabled: this.telemetryEnabled
        },
        stats: this.userStats,
        exportDate: new Date().toISOString()
      };
      
      const dataStr = JSON.stringify(userData, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `helpdesk-data-${this.currentUser?.uid}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      
      this.notificationService.showSuccess(
        'Export successful',
        'Your data has been exported successfully'
      );
    } catch (error) {
      this.notificationService.showError('Error', 'Error exporting data');
    } finally {
      this.isExporting = false;
    }
  }

  terminateSession(sessionId: string): void {
    this.activeSessions = this.activeSessions.filter(s => s.id !== sessionId);
    this.notificationService.showSuccess('Session terminated', 'Session terminated successfully');
  }

  async deactivateAccount(): Promise<void> {
    this.isDeactivating = true;
    try {
      // Simulate deactivation
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      this.notificationService.showInfo(
        'Account deactivated',
        'Your account has been deactivated. Contact support to reactivate.'
      );
      
      this.authService.logout();
    } catch (error) {
      this.notificationService.showError('Error', 'Error during deactivation');
    } finally {
      this.isDeactivating = false;
      this.showDeactivateModal = false;
    }
  }

  async deleteAccount(): Promise<void> {
    if (this.deleteConfirmation !== 'DELETE') {
      return;
    }

    this.isDeleting = true;
    try {
      // Simulate deletion
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      this.notificationService.showInfo(
        'Account deleted',
        'Your account and all data have been permanently deleted'
      );
      
      this.authService.logout();
    } catch (error) {
      this.notificationService.showError('Error', 'Error during deletion');
    } finally {
      this.isDeleting = false;
      this.showDeleteModal = false;
      this.deleteConfirmation = '';
    }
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

  navigateToTickets(): void {
    this.router.navigate(['/tickets']);
  }

  navigateToHelp(): void {
    this.router.navigate(['/help-support']);
  }

  goBack(): void {
    this.router.navigate(['/overview']);
  }
}