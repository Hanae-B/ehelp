import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-settings',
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
              <h1 class="text-2xl font-bold text-gray-900">Settings</h1>
            </div>
            <div class="flex items-center space-x-4">
              <button
                (click)="saveAllSettings()"
                [disabled]="isSaving"
                class="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <i class="fas fa-save mr-2" *ngIf="!isSaving"></i>
                <i class="fas fa-spinner fa-spin mr-2" *ngIf="isSaving"></i>
                {{ isSaving ? 'Saving...' : 'Save' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          <!-- Sidebar Navigation -->
          <div class="lg:col-span-1">
            <nav class="bg-white rounded-lg shadow-sm border p-4 sticky top-8">
              <ul class="space-y-2">
                <li>
                  <button
                    (click)="activeTab = 'general'"
                    [class]="getTabClass('general')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-cog mr-3"></i>
                    General
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeTab = 'account'"
                    [class]="getTabClass('account')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-user mr-3"></i>
                    Account
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeTab = 'notifications'"
                    [class]="getTabClass('notifications')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-bell mr-3"></i>
                    Notifications
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeTab = 'security'"
                    [class]="getTabClass('security')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-shield-alt mr-3"></i>
                    Security
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeTab = 'appearance'"
                    [class]="getTabClass('appearance')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-palette mr-3"></i>
                    Appearance
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeTab = 'preferences'"
                    [class]="getTabClass('preferences')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-sliders-h mr-3"></i>
                    Preferences
                  </button>
                </li>
              </ul>
            </nav>
          </div>

          <!-- Content Area -->
          <div class="lg:col-span-3">
            
            <!-- General Settings -->
            <div *ngIf="activeTab === 'general'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">General Settings</h2>
              
              <div class="space-y-6">
                <!-- Language Settings -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">
                      Interface Language
                    </label>
                    <select
                      [(ngModel)]="settings.language"
                      class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                      <option value="ar">العربية</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">
                      Timezone
                    </label>
                    <select
                      [(ngModel)]="settings.timezone"
                      class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="America/New_York">New York (UTC-5)</option>
                      <option value="Europe/London">London (UTC+0)</option>
                      <option value="Europe/Paris">Paris (UTC+1)</option>
                      <option value="UTC">UTC (UTC+0)</option>
                    </select>
                  </div>
                </div>

                <!-- Auto Refresh -->
                <div>
                  <label class="flex items-center">
                    <input
                      type="checkbox"
                      [(ngModel)]="settings.autoRefresh"
                      class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    >
                    <span class="ml-2 text-sm text-gray-700">Auto-refresh data</span>
                  </label>
                  <p class="text-xs text-gray-500 mt-1">Tickets will refresh automatically every 30 seconds</p>
                </div>

                <!-- Default Page -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">
                    Default home page
                  </label>
                  <select
                    [(ngModel)]="settings.defaultPage"
                    class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="/overview">Overview</option>
                    <option value="/tickets">Ticket List</option>
                    <option value="/creationticket">Create Ticket</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Account Settings -->
            <div *ngIf="activeTab === 'account'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Account Settings</h2>
              
              <!-- Profile Info -->
              <div class="mb-8">
                <h3 class="text-lg font-medium mb-4">Profile Information</h3>
                <div class="flex items-center space-x-6 mb-6">
                  <img
                    [src]="userAvatar"
                    [alt]="currentUser?.firstName"
                    class="w-20 h-20 rounded-full border-4 border-gray-200"
                  />
                  <div>
                    <button
                      (click)="navigateToProfile()"
                      class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Edit Profile
                    </button>
                    <p class="text-sm text-gray-500 mt-2">
                      Edit your personal information and photo
                    </p>
                  </div>
                </div>
              </div>

              <!-- Account Details -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label class="block text-sm font-medium text-gray-700">Email</label>
                  <p class="mt-1 text-sm text-gray-900">{{ currentUser?.email }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700">Account Type</label>
                  <p class="mt-1 text-sm text-gray-900">
                    {{ currentUser?.provider === 'google' ? 'Google Account' : 'Email Account' }}
                  </p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700">User ID</label>
                  <p class="mt-1 text-sm font-mono text-gray-600">{{ currentUser?.uid }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700">Division</label>
                  <p class="mt-1 text-sm text-gray-900">{{ currentUser?.division || 'Not specified' }}</p>
                </div>
              </div>

              <!-- Danger Zone -->
              <div class="border-t pt-8">
                <h3 class="text-lg font-medium text-red-600 mb-4">Danger Zone</h3>
                <div class="bg-red-50 p-4 rounded-md">
                  <p class="text-sm text-red-700 mb-4">
                    Once you delete your account, all your data will be permanently lost.
                  </p>
                  <button
                    (click)="showDeleteConfirm = true"
                    class="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            </div>

            <!-- Notifications Settings -->
            <div *ngIf="activeTab === 'notifications'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Notification Settings</h2>
              
              <div class="space-y-6">
                <!-- Email Notifications -->
                <div>
                  <h3 class="text-lg font-medium mb-4">Email Notifications</h3>
                  <div class="space-y-3">
                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">New tickets</span>
                        <p class="text-xs text-gray-500">Receive email when a new ticket is created</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.emailNotifications.newTickets"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                    
                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Ticket updates</span>
                        <p class="text-xs text-gray-500">Receive email when a ticket is updated</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.emailNotifications.ticketUpdates"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>

                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Assigned tickets</span>
                        <p class="text-xs text-gray-500">Receive email when a ticket is assigned to you</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.emailNotifications.assignments"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                  </div>
                </div>

                <!-- Browser Notifications -->
                <div class="border-t pt-6">
                  <h3 class="text-lg font-medium mb-4">Browser Notifications</h3>
                  <div class="space-y-3">
                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Push notifications</span>
                        <p class="text-xs text-gray-500">Show notifications in your browser</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.browserNotifications.enabled"
                        (change)="requestNotificationPermission()"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                    
                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Notification sounds</span>
                        <p class="text-xs text-gray-500">Play a sound for notifications</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.browserNotifications.sound"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <!-- Security Settings -->
            <div *ngIf="activeTab === 'security'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Security</h2>
              
              <div class="space-y-8">
                <!-- Password Section -->
                <div *ngIf="currentUser?.provider === 'email'">
                  <h3 class="text-lg font-medium mb-4">Password</h3>
                  <button
                    (click)="showPasswordChange = !showPasswordChange"
                    class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Change Password
                  </button>
                  
                  <div *ngIf="showPasswordChange" class="mt-4 p-4 bg-gray-50 rounded-md">
                    <form (ngSubmit)="changePassword()" class="space-y-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">
                          Current Password
                        </label>
                        <input
                          type="password"
                          [(ngModel)]="passwordForm.current"
                          name="currentPassword"
                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        >
                      </div>
                      <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">
                          New Password
                        </label>
                        <input
                          type="password"
                          [(ngModel)]="passwordForm.new"
                          name="newPassword"
                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        >
                      </div>
                      <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          [(ngModel)]="passwordForm.confirm"
                          name="confirmPassword"
                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        >
                      </div>
                      <div class="flex space-x-3">
                        <button
                          type="submit"
                          [disabled]="isPasswordChanging"
                          class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          {{ isPasswordChanging ? 'Updating...' : 'Update' }}
                        </button>
                        <button
                          type="button"
                          (click)="showPasswordChange = false"
                          class="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                <!-- Session Management -->
                <div class="border-t pt-8">
                  <h3 class="text-lg font-medium mb-4">Session Management</h3>
                  <div class="space-y-4">
                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Remember me</span>
                        <p class="text-xs text-gray-500">Stay logged in after closing browser</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.security.rememberMe"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                    
                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Auto logout</span>
                        <p class="text-xs text-gray-500">Log out after 30 minutes of inactivity</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.security.autoLogout"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                  </div>
                </div>

                <!-- Activity Log -->
                <div class="border-t pt-8">
                  <h3 class="text-lg font-medium mb-4">Recent Activity</h3>
                  <div class="space-y-3">
                    <div class="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                      <div>
                        <p class="text-sm font-medium">Successful login</p>
                        <p class="text-xs text-gray-500">Today at 10:30 AM</p>
                      </div>
                      <i class="fas fa-check-circle text-green-500"></i>
                    </div>
                    <div class="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                      <div>
                        <p class="text-sm font-medium">Profile updated</p>
                        <p class="text-xs text-gray-500">Yesterday at 2:20 PM</p>
                      </div>
                      <i class="fas fa-edit text-blue-500"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Appearance Settings -->
            <div *ngIf="activeTab === 'appearance'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Appearance</h2>
              
              <div class="space-y-6">
                <!-- Theme Selection -->
                <div>
                  <h3 class="text-lg font-medium mb-4">Theme</h3>
                  <div class="grid grid-cols-3 gap-4">
                    <button
                      (click)="settings.theme = 'light'"
                      [class]="settings.theme === 'light' ? 'ring-2 ring-blue-500' : ''"
                      class="p-4 border rounded-lg hover:border-gray-400 transition-colors"
                    >
                      <div class="w-full h-16 bg-white border rounded mb-2"></div>
                      <span class="text-sm">Light</span>
                    </button>
                    <button
                      (click)="settings.theme = 'dark'"
                      [class]="settings.theme === 'dark' ? 'ring-2 ring-blue-500' : ''"
                      class="p-4 border rounded-lg hover:border-gray-400 transition-colors"
                    >
                      <div class="w-full h-16 bg-gray-900 border rounded mb-2"></div>
                      <span class="text-sm">Dark</span>
                    </button>
                    <button
                      (click)="settings.theme = 'auto'"
                      [class]="settings.theme === 'auto' ? 'ring-2 ring-blue-500' : ''"
                      class="p-4 border rounded-lg hover:border-gray-400 transition-colors"
                    >
                      <div class="w-full h-16 bg-gradient-to-r from-white to-gray-900 border rounded mb-2"></div>
                      <span class="text-sm">Auto</span>
                    </button>
                  </div>
                </div>

                <!-- Display Options -->
                <div class="border-t pt-6">
                  <h3 class="text-lg font-medium mb-4">Display</h3>
                  <div class="space-y-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-2">
                        Font Size
                      </label>
                      <select
                        [(ngModel)]="settings.appearance.fontSize"
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                    </div>

                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Compact mode</span>
                        <p class="text-xs text-gray-500">Reduce spacing to show more items</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.appearance.compactMode"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>

                    <label class="flex items-center justify-between">
                      <div>
                        <span class="text-sm font-medium text-gray-700">Animations</span>
                        <p class="text-xs text-gray-500">Enable transitions and animations</p>
                      </div>
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.appearance.animations"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <!-- Preferences Settings -->
            <div *ngIf="activeTab === 'preferences'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Preferences</h2>
              
              <div class="space-y-6">
                <!-- Table Preferences -->
                <div>
                  <h3 class="text-lg font-medium mb-4">Tables</h3>
                  <div class="space-y-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-2">
                        Items per page
                      </label>
                      <select
                        [(ngModel)]="settings.preferences.itemsPerPage"
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="10">10</option>
                        <option value="25">25</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                      </select>
                    </div>

                    <label class="flex items-center">
                      <input
                        type="checkbox"
                        [(ngModel)]="settings.preferences.showRowNumbers"
                        class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      >
                      <span class="ml-2 text-sm text-gray-700">Show row numbers</span>
                    </label>
                  </div>
                </div>

                <!-- Default Filters -->
                <div class="border-t pt-6">
                  <h3 class="text-lg font-medium mb-4">Default Filters</h3>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-2">
                        Default Status
                      </label>
                      <select
                        [(ngModel)]="settings.preferences.defaultStatus"
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">All</option>
                        <option value="New">New</option>
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-2">
                        Default Priority
                      </label>
                      <select
                        [(ngModel)]="settings.preferences.defaultPriority"
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">All</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Delete Account Confirmation Modal -->
      <div *ngIf="showDeleteConfirm" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 max-w-md mx-4">
          <h3 class="text-lg font-semibold text-red-600 mb-4">Confirm Deletion</h3>
          <p class="text-gray-700 mb-6">
            Are you absolutely sure you want to delete your account? This action is irreversible.
          </p>
          <div class="flex space-x-3 justify-end">
            <button
              (click)="showDeleteConfirm = false"
              class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
            <button
              (click)="deleteAccount()"
              class="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
            >
              Delete Permanently
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .tab-active {
      @apply bg-blue-100 text-blue-700;
    }
    .tab-inactive {
      @apply text-gray-600 hover:text-gray-900 hover:bg-gray-100;
    }
  `]
})
export class SettingsComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  userAvatar: string = '';
  activeTab: string = 'general';
  isSaving: boolean = false;
  showDeleteConfirm: boolean = false;
  showPasswordChange: boolean = false;
  isPasswordChanging: boolean = false;

  settings = {
    language: 'en',
    timezone: 'America/New_York',
    autoRefresh: true,
    defaultPage: '/overview',
    theme: 'light',
    emailNotifications: {
      newTickets: true,
      ticketUpdates: true,
      assignments: true
    },
    browserNotifications: {
      enabled: false,
      sound: true
    },
    security: {
      rememberMe: true,
      autoLogout: false
    },
    appearance: {
      fontSize: 'medium',
      compactMode: false,
      animations: true
    },
    preferences: {
      itemsPerPage: '25',
      showRowNumbers: false,
      defaultStatus: '',
      defaultPriority: ''
    }
  };

  passwordForm = {
    current: '',
    new: '',
    confirm: ''
  };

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
        this.loadUserSettings();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  loadUserSettings(): void {
    // Load saved settings from localStorage
    const savedSettings = localStorage.getItem('user_settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        this.settings = { ...this.settings, ...parsed };
      } catch (error) {
        console.warn('Error loading settings:', error);
      }
    }
  }

  getTabClass(tab: string): string {
    return this.activeTab === tab ? 'tab-active' : 'tab-inactive';
  }

  async saveAllSettings(): Promise<void> {
    this.isSaving = true;
    try {
      // Save to localStorage
      localStorage.setItem('user_settings', JSON.stringify(this.settings));
      
      // Apply settings
      this.applySettings();
      
      this.notificationService.showSuccess('Settings', 'Settings saved successfully');
    } catch (error) {
      this.notificationService.showError('Error', 'Error saving settings');
    } finally {
      setTimeout(() => this.isSaving = false, 1000);
    }
  }

  applySettings(): void {
    // Apply theme
    if (this.settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Apply other settings...
  }

  async requestNotificationPermission(): Promise<void> {
    if (this.settings.browserNotifications.enabled && 'Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        this.settings.browserNotifications.enabled = false;
        this.notificationService.showWarning(
          'Notifications', 
          'Permission denied for browser notifications'
        );
      }
    }
  }

  async changePassword(): Promise<void> {
    if (this.passwordForm.new !== this.passwordForm.confirm) {
      this.notificationService.showError('Error', 'Passwords do not match');
      return;
    }

    if (this.passwordForm.new.length < 6) {
      this.notificationService.showError('Error', 'Password must be at least 6 characters');
      return;
    }

    this.isPasswordChanging = true;
    try {
      // Simulate password change
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      this.notificationService.showSuccess('Security', 'Password updated successfully');
      this.showPasswordChange = false;
      this.passwordForm = { current: '', new: '', confirm: '' };
    } catch (error) {
      this.notificationService.showError('Error', 'Error changing password');
    } finally {
      this.isPasswordChanging = false;
    }
  }

  async deleteAccount(): Promise<void> {
    try {
      // Simulate account deletion
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      this.notificationService.showInfo('Account', 'Account deleted successfully');
      this.authService.logout();
    } catch (error) {
      this.notificationService.showError('Error', 'Error deleting account');
    }
    this.showDeleteConfirm = false;
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  goBack(): void {
    this.router.navigate(['/overview']);
  }
}