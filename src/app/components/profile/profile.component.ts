import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div class="bg-white shadow rounded-lg">
        
        <!-- Header -->
        <div class="px-4 py-5 sm:p-6 border-b border-gray-200">
          <h3 class="text-lg leading-6 font-medium text-gray-900">My Profile</h3>
          <p class="mt-1 max-w-2xl text-sm text-gray-500">
            Manage your personal information and preferences.
          </p>
        </div>

        <!-- Profile Picture -->
        <div class="px-4 py-5 sm:p-6 border-b border-gray-200">
          <div class="flex items-center space-x-6">
            <div class="flex-shrink-0">
              <img
                [src]="userAvatar"
                [alt]="currentUser?.firstName"
                class="h-20 w-20 rounded-full object-cover border-4 border-gray-200"
                (error)="onImageError($event)"
              />
            </div>
            
            <div class="flex-1">
              <h4 class="text-sm font-medium text-gray-900 mb-2">Profile picture</h4>
              <div class="flex items-center space-x-3">
                <label class="cursor-pointer bg-white py-2 px-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50">
                  <span>Change picture</span>
                  <input 
                    type="file" 
                    class="sr-only" 
                    accept="image/*"
                    (change)="onImageSelect($event)"
                  />
                </label>
                
                <button 
                  *ngIf="currentUser?.provider === 'google' && originalGooglePicture"
                  (click)="restoreGooglePhoto()"
                  class="py-2 px-3 border border-blue-300 rounded-md shadow-sm text-sm font-medium text-blue-700 hover:bg-blue-50"
                >
                  Restore Google photo
                </button>
              </div>
              <p class="mt-1 text-xs text-gray-500">
                JPG, PNG up to 2MB. Recommended: 200x200px
              </p>
            </div>
          </div>
        </div>

        <!-- Personal Information -->
        <form (ngSubmit)="saveProfile()" class="space-y-6">
          <div class="px-4 py-5 sm:p-6">
            <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
              
              <!-- First Name -->
              <div>
                <label for="firstName" class="block text-sm font-medium text-gray-700">
                  First Name *
                </label>
                <input
                  type="text"
                  id="firstName"
                  [(ngModel)]="editForm.firstName"
                  name="firstName"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <!-- Last Name -->
              <div>
                <label for="lastName" class="block text-sm font-medium text-gray-700">
                  Last Name *
                </label>
                <input
                  type="text"
                  id="lastName"
                  [(ngModel)]="editForm.lastName"
                  name="lastName"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <!-- Email -->
              <div>
                <label for="email" class="block text-sm font-medium text-gray-700">
                  Email *
                </label>
                <input
                  type="email"
                  id="email"
                  [(ngModel)]="editForm.email"
                  name="email"
                  [disabled]="currentUser?.provider === 'google'"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                />
                <p *ngIf="currentUser?.provider === 'google'" class="mt-1 text-xs text-gray-500">
                  Email cannot be changed for Google accounts
                </p>
              </div>

              <!-- Phone -->
              <div>
                <label for="phone" class="block text-sm font-medium text-gray-700">
                  Phone
                </label>
                <input
                  type="tel"
                  id="phone"
                  [(ngModel)]="editForm.phone"
                  name="phone"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <!-- Division -->
              <div class="sm:col-span-2">
                <label for="division" class="block text-sm font-medium text-gray-700">
                  Division
                </label>
                <select
                  id="division"
                  [(ngModel)]="editForm.division"
                  name="division"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select a division</option>
                  <option value="DRHFC">DRHFC - Direction des Ressources Humaines</option>
                  <option value="DBM">DBM - Direction du Budget et des Moyens</option>
                  <option value="DAEC">DAEC - Direction des Affaires Économiques</option>
                  <option value="DCT">DCT - Direction de la Coopération Technique</option>
                  <option value="DUE ">DUE - Direction de l\'Urbanisme et de l\'Environnement</option>
                  <option value="DAS">DAS - Direction des Affaires Sociales</option>
                  <option value="DE">DE - Direction de l\'Équipement</option>
                  <option value="DAR">DAR - Direction des Affaires Rurales</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Account Information -->
          <div class="px-4 py-5 sm:p-6 border-t border-gray-200">
            <h4 class="text-lg font-medium text-gray-900 mb-4">Account Information</h4>
            <div class="bg-gray-50 p-4 rounded-lg">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span class="text-sm font-medium text-gray-700">Login method:</span>
                  <div class="flex items-center mt-1">
                    <svg *ngIf="currentUser?.provider === 'google'" class="w-4 h-4 mr-2" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span class="text-sm text-gray-600">
                      {{ currentUser?.provider === 'google' ? 'Google OAuth' : 'Email/Password' }}
                    </span>
                  </div>
                </div>
                <div>
                  <span class="text-sm font-medium text-gray-700">User ID:</span>
                  <p class="text-sm text-gray-600 font-mono">{{ currentUser?.uid }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 flex justify-between items-center">
            <button
              type="button"
              (click)="goBack()"
              class="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Back
            </button>
            
            <div class="space-x-3">
              <button
                type="button"
                (click)="resetForm()"
                class="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="isLoading"
                class="bg-blue-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <span *ngIf="!isLoading">Save</span>
                <span *ngIf="isLoading" class="flex items-center">
                  <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: []
})
export class ProfileComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  userAvatar: string = '';
  originalGooglePicture: string = '';
  isLoading: boolean = false;
  
  editForm = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    division: ''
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
        this.loadUserData(user);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  private loadUserData(user: User): void {
    this.editForm = {
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      phone: user.phone || '',
      division: user.division || ''
    };
    
    this.userAvatar = this.authService.getUserAvatar();
    
    // Save original Google photo
    if (user.provider === 'google' && user.picture) {
      this.originalGooglePicture = user.picture;
    }
  }

  async onImageSelect(event: any): Promise<void> {
    const file = event.target.files[0];
    if (!file) return;

    // File validation
    if (!file.type.startsWith('image/')) {
      this.notificationService.showError('Error', 'Please select a valid image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB
      this.notificationService.showError('Error', 'File size must not exceed 2MB');
      return;
    }

    try {
      this.isLoading = true;
      const imageUrl = await this.authService.uploadProfileImage(file);
      const result = await this.authService.updateProfilePicture(imageUrl);
      
      if (result.success) {
        this.userAvatar = this.authService.getUserAvatar();
        this.notificationService.showSuccess('Success', 'Profile picture updated');
      } else {
        this.notificationService.showError('Error', result.error || 'Update error');
      }
    } catch (error) {
      this.notificationService.showError('Error', 'Image upload error');
    } finally {
      this.isLoading = false;
    }
  }

  async restoreGooglePhoto(): Promise<void> {
    if (!this.originalGooglePicture) return;

    try {
      const result = await this.authService.updateProfilePicture(this.originalGooglePicture);
      if (result.success) {
        this.userAvatar = this.authService.getUserAvatar();
        this.notificationService.showSuccess('Success', 'Google photo restored');
      }
    } catch (error) {
      this.notificationService.showError('Error', 'Restore error');
    }
  }

  async saveProfile(): Promise<void> {
    if (!this.currentUser) return;

    try {
      this.isLoading = true;
      const result = await this.authService.updateProfile(this.editForm);
      
      if (result.success) {
        this.notificationService.showSuccess('Success', 'Profile updated successfully');
        this.loadUserData(result.user!);
      } else {
        this.notificationService.showError('Error', result.error || 'Update error');
      }
    } catch (error) {
      this.notificationService.showError('Error', 'Save error');
    } finally {
      this.isLoading = false;
    }
  }

  resetForm(): void {
    if (this.currentUser) {
      this.loadUserData(this.currentUser);
    }
  }

  goBack(): void {
    this.router.navigate(['/overview']);
  }

  onImageError(event: any): void {
    // In case of image loading error, use default avatar
    event.target.src = this.authService.getUserAvatar();
  }
}