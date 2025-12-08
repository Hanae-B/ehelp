import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

// ✅ SERVICES MIS À JOUR
import { TicketService } from '../../services/ticket.service';
import { FirebaseTicketService } from '../../services/firebase-ticket.service'; // NOUVEAU
import { LoadingService } from '../../services/loading.service';
import { NotificationService } from '../../services/notification.service';
import { AuthService } from '../../services/auth.service';
import { RoleService } from '../../services/role.service';

import { ProfileDropdownComponent } from '../../components/profile-dropdown/profile-dropdown.component';
import { SidebarComponent } from '../../components/shared/sidebar/sidebar.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { NotificationBellComponent } from '../../shared/notification-bell.component';
import { ToastNotificationComponent } from '../../shared/toast-notification.component';

@Component({
  selector: 'app-creationticket',
  imports: [
    CommonModule, 
    FormsModule, 
    LoadingSpinnerComponent,
    NotificationBellComponent,
    ToastNotificationComponent,
    ProfileDropdownComponent,
    SidebarComponent
  ],
  templateUrl: './creationticket.html',
  styleUrl: './creationticket.css'
})
export class CreationticketComponent implements OnInit {
  
  ticket = {
    title: '',
    division: '',
    category: '',
    requestBy: '',
    issue: '',
    attachments: [] as File[]
  };

  isSubmitting = false;
  currentUser: any;
  userRole: string = '';

  divisions = [
    'DRHFC',
    'DBM',
    'DAEC',
    'DCT', 
    'DUE', 
    'DAS', 
    'DE', 
    'DAR', 
  ];


  categories = [
    'Computer hardware', 'Software', 'Network', 'HR', 'Password Reset',
    'Network Issues', 'Software Installation', 'System Access', 
    'Printer Problems', 'Internet Connection', 'Email Configuration'
  ];

  requestors = [
    'Ahmed Benali', 'Nadia Bennani', 'Zineb Essaadi', 'Karim Kettani',
    'Mustapha Sabri', 'Fatima Zahra El Amrani', 'Aicha Tazi', 
    'Rachid Fassi', 'Houda Sekkat', 'Brahim Ouali','test test'
  ];

  constructor(
    private router: Router,
    private ticketService: TicketService,
    private firebaseTicketService: FirebaseTicketService, // ✅ NOUVEAU SERVICE
    private loadingService: LoadingService,
    private notificationService: NotificationService,
    private authService: AuthService,
    private roleService: RoleService
  ) {}

  ngOnInit(): void {
    // ✅ INITIALISATION MISE À JOUR
    this.currentUser = this.authService.getCurrentUser();
    
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    this.userRole = this.currentUser.role || this.roleService.determineUserRole(this.currentUser.email);

    // Pré-remplir pour les utilisateurs normaux
    if (this.userRole === 'user') {
      this.ticket.division = this.currentUser.division || '';
      this.ticket.requestBy = `${this.currentUser.firstName} ${this.currentUser.lastName}`;
    }

    console.log('User role:', this.userRole);
    console.log('User permissions:', this.roleService.getPermissionsForUser(this.currentUser));
  }

  // ✅ MÉTHODE DE SOUMISSION MISE À JOUR
  async onSubmit(): Promise<void> {
    if (!this.isFormValid() || this.isSubmitting) {
      this.notificationService.showWarning(
        'Incomplete form',
        'Please fill in all required fields.'
      );
      return;
    }

    if (!this.currentUser) {
      this.notificationService.showError('Error', 'User not logged in');
      return;
    }

    this.isSubmitting = true;

    try {
      // ✅ UTILISER LE NOUVEAU SERVICE FIREBASE
      const ticketId = await this.firebaseTicketService.createTicket(this.ticket, this.currentUser);
      
      console.log('Ticket successfully created in Firebase:', ticketId);
      
      this.resetForm();
      
      // Redirection avec délai pour voir la notification
      setTimeout(() => {
        this.router.navigate(['/tickets']);
      }, 1500);
      
    } catch (error) {
      console.error('Error creating ticket:', error);
      // L'erreur est déjà gérée par le FirebaseTicketService
    } finally {
      this.isSubmitting = false;
    }
  }

  navigateToOverview(): void {
    this.router.navigate(['/overview']);
  }

  onFileSelectedImproved(event: any): void {
  const files = event.target.files;
  if (files) {
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];

    for (let file of files) {
      if (this.validateFileSize(file)) {
        validFiles.push(file);
      } else {
        invalidFiles.push(file.name);
      }
    }

    this.ticket.attachments = validFiles;

    if (validFiles.length > 0 && invalidFiles.length === 0) {
      this.notificationService.showSuccess(
        'Added files',
        `${validFiles.length} file(s) added successfully.`
      );
    } else if (invalidFiles.length > 0) {
      this.notificationService.showWarning(
        'Files too large',
        `Some files exceed the 10MB limit.`
      );
    }
  }
}

  triggerFileInput(): void {
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    fileInput?.click();
  }

  validateFileSize(file: File): boolean {
    const maxSize = 10 * 1024 * 1024; // 10MB
    return file.size <= maxSize;
  }

  removeFile(index: number): void {
    this.ticket.attachments.splice(index, 1);
    this.notificationService.showInfo('Deleted file', 'The file has been removed from attachments.');
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  isCreationLoading(): boolean {
    return this.loadingService.isTicketCreationLoading();
  }

  public isFormValid(): boolean {
    return this.ticket.title.trim() !== '' &&
           this.ticket.division !== '' &&
           this.ticket.category !== '' &&
           this.ticket.requestBy !== '' &&
           this.ticket.issue.trim() !== '';
  }

  private resetForm(): void {
    const shouldPreFill = this.userRole === 'user';
    
    this.ticket = {
      title: '',
      division: shouldPreFill ? (this.currentUser?.division || '') : '',
      category: '',
      requestBy: shouldPreFill ? `${this.currentUser?.firstName} ${this.currentUser?.lastName}` : '',
      issue: '',
      attachments: []
    };

    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  onCancel(): void {
    if (this.hasUnsavedChanges()) {
      const confirmLeave = confirm('Vous avez des modifications non sauvegardées. Voulez-vous vraiment quitter ?');
      if (!confirmLeave) {
        return;
      }
    }
    
    this.router.navigate(['/tickets']);
  }

  private hasUnsavedChanges(): boolean {
    return this.ticket.title.trim() !== '' ||
           this.ticket.issue.trim() !== '' ||
           this.ticket.attachments.length > 0;
  }

  logout(): void {
    const shouldLogout = confirm('Are you sure you want to log out?');
    
    if (shouldLogout) {
      try {
        this.authService.logout();
        this.notificationService.showInfo('Logout', 'You have been successfully logged out');
      } catch (error) {
        console.error('Error during logout:', error);
        localStorage.clear();
        this.router.navigate(['/login']);
      }
    }
  }

  // ✅ MÉTHODES POUR LES PERMISSIONS
  get isAdminUser(): boolean {
    return this.roleService.hasRole(this.currentUser, 'admin');
  }

  get isRegularUser(): boolean {
    return this.roleService.hasRole(this.currentUser, 'user');
  }

  get isTechnicianUser(): boolean {
    return this.roleService.hasRole(this.currentUser, 'technician');
  }

  get canCreateTickets(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canCreateTickets');
  }
}