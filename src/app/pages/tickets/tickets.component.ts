import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

// ✅ SERVICES MIS À JOUR
import { TicketService, Ticket } from '../../services/ticket.service';
import { FirebaseTicketService, FirebaseTicket } from '../../services/firebase-ticket.service'; // NOUVEAU
import { LoadingService } from '../../services/loading.service';
import { NotificationService } from '../../services/notification.service';
import { AuthService } from '../../services/auth.service';
import { RoleService } from '../../services/role.service';


// Composants existants
import { TicketDetailsModalComponent } from './modals/ticket-details-modal/ticket-details-modal.component';
import { DiscussionModalComponent } from './modals/discussion-modal/discussion-modal.component';
import { RemoveTicketModalComponent } from './modals/remove-ticket-modal/remove-ticket-modal.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { NotificationBellComponent } from '../../shared/notification-bell.component';
import { ProfileDropdownComponent } from '../../components/profile-dropdown/profile-dropdown.component';
import { SidebarComponent } from '../../components/shared/sidebar/sidebar.component';

interface DateRange {
  label: string;
  value: string;
}

@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TicketDetailsModalComponent, 
    DiscussionModalComponent, RemoveTicketModalComponent, 
    LoadingSpinnerComponent, NotificationBellComponent,
    ProfileDropdownComponent, SidebarComponent
  ],
  templateUrl: './tickets.html',
  styleUrl: './tickets.css'
})
export class TicketsComponent implements OnInit, OnDestroy {
  // ✅ PROPRIÉTÉS MISES À JOUR
  tickets: FirebaseTicket[] = []; // Utiliser FirebaseTicket au lieu de Ticket
  filteredTickets: FirebaseTicket[] = [];
  currentUser: any;
  userRole: string = '';

  // Filtres et recherche
  searchTerm = '';
  filterCategory: string[] = [];
  filterStatus: string[] = [];
  filterAssignedTo: string[] = [];
  selectedDateRange: string = '';
  customDateFrom: string = '';
  customDateTo: string = '';
  sortDirection: 'asc' | 'desc' = 'desc';

  // Dropdowns UI
  showFilterDropdown = false;
  showCategoryDropdown = false;
  showStatusDropdown = false;
  showAssignDropdown = false;
  showDateDropdown = false;
  showNotificationDropdown = false;

  // Options
  categories = ['Computer hardware', 'Software', 'Network', 'HR', 'Password Reset',
    'Network Issues', 'Software Installation', 'System Access', 
    'Printer Problems', 'Internet Connection', 'Email Configuration'];
  statuses = ['New', 'Open', 'In Progress', 'Closed'];
  assignedUsers = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'];
  availableTechnicians = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'];
  availablePriorities = ['High', 'Medium', 'Low'];

  quickDateRanges: DateRange[] = [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 days', value: 'last7days' },
    { label: 'Last 30 days', value: 'last30days' }
  ];

  // Modals
  isDetailsOpen = false;
  isDiscussionOpen = false;
  isRemoveOpen = false;
  selectedTicket: FirebaseTicket | null = null;

  // Subscriptions
  private ticketsSubscription?: Subscription;
  private notificationsSubscription?: Subscription;
  notifications: any[] = [];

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
    // Initialiser les listeners Firebase
  // this.firebaseTicketService.initializeTicketListeners(this.currentUser);

  
    // 🆕 Mettre à jour les options de filtres selon les permissions
    this.updateFilterOptions();



    // S'abonner aux tickets Firebase au lieu du service local
    this.ticketsSubscription = this.firebaseTicketService.tickets$.subscribe(tickets => {
      this.tickets = tickets;
      this.applyFilters();
      console.log('Firebase tickets loaded:', tickets.length);
    });

    // S'abonner aux notifications
    this.notificationsSubscription = this.notificationService.notifications$.subscribe(notifications => {
      this.notifications = notifications;
    });

    console.log('=== DEBUG PERMISSIONS ===');
    console.log('Current user:', this.currentUser);
    console.log('User role:', this.userRole);
    console.log('User permissions:', this.roleService.getPermissionsForUser(this.currentUser));
    console.log('Can create tickets:', this.canCreateTickets);
    console.log('Role permissions:', this.roleService.getPermissionsForUser(this.currentUser));
    console.log('========================');


  

  }

  ngOnDestroy(): void {
    if (this.ticketsSubscription) {
      this.ticketsSubscription.unsubscribe();
    }
    if (this.notificationsSubscription) {
      this.notificationsSubscription.unsubscribe();
    }
  }


  // 🆕 NOUVELLE MÉTHODE - Mise à jour des options de filtres selon les permissions
  private updateFilterOptions(): void {
    const filterOptions = this.roleService.getAvailableFilterOptions(this.currentUser);
    
    // Mettre à jour les options disponibles
    this.categories = filterOptions.categories;
    this.statuses = filterOptions.statuses;
    this.assignedUsers = filterOptions.assignedUsers;
    
    // Mettre à jour les variables de contrôle d'affichage
    this.canFilterByAssignedTo = filterOptions.canFilterByAssignedTo;
    this.canFilterByCategory = this.roleService.hasPermission(this.currentUser, 'canFilterByCategory');
    this.canFilterByStatus = this.roleService.hasPermission(this.currentUser, 'canFilterByStatus');
    this.canFilterByDateRange = this.roleService.hasPermission(this.currentUser, 'canFilterByDateRange');

    console.log('🔧 Filter options updated:', {
      role: this.userRole,
      categories: this.categories.length,
      statuses: this.statuses.length,
      assignedUsers: this.assignedUsers.length,
      canFilterByAssignedTo: this.canFilterByAssignedTo,
      canFilterByCategory: this.canFilterByCategory,
      canFilterByStatus: this.canFilterByStatus,
      canFilterByDateRange: this.canFilterByDateRange
    });
  }

  
  // Nouvelles variables pour les permissions de filtres
  canFilterByAssignedTo: boolean = false;
  canFilterByCategory: boolean = false;
  canFilterByStatus: boolean = false;
  canFilterByDateRange: boolean = false;


  getRoleDisplayName(): string {
  if (!this.currentUser) return '';
  const role = this.currentUser.role || this.roleService.determineUserRole(this.currentUser.email);
  return this.roleService.getRoleDisplayName(role as any);
}



  // ✅ MÉTHODE APPLYFILTERS MISE À JOUR
  applyFilters(): void {
  // Commencer par les tickets de base
  let filtered = [...this.tickets];

  // Appliquer les filtres de recherche
  if (this.searchTerm.trim()) {
    const term = this.searchTerm.toLowerCase();
    filtered = filtered.filter(ticket =>
      (ticket.id && ticket.id.toLowerCase().includes(term)) ||
      ticket.fullName.toLowerCase().includes(term) ||
      ticket.title?.toLowerCase().includes(term) ||
      ticket.category.toLowerCase().includes(term)
    );
  }

  // Filtres par catégorie
  if (this.filterCategory.length > 0) {
    filtered = filtered.filter(ticket => this.filterCategory.includes(ticket.category));
  }

  // Filtres par statut
  if (this.filterStatus.length > 0) {
    filtered = filtered.filter(ticket => this.filterStatus.includes(ticket.status));
  }

  // Filtres par assigné
  if (this.filterAssignedTo.length > 0) {
    filtered = filtered.filter(ticket => 
      ticket.assignedTo && this.filterAssignedTo.includes(ticket.assignedTo)
    );
  }

  // Appliquer le filtre de date
  filtered = this.applyDateFilter(filtered);

  // Tri
  filtered.sort((a, b) => {
    const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
    const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
    
    return this.sortDirection === 'desc' 
      ? dateB.getTime() - dateA.getTime()
      : dateA.getTime() - dateB.getTime();
  });

  // Tickets épinglés en premier
  filtered.sort((a, b) => {
    const aIsPinned = this.isTicketPinnedForCurrentUser(a);
    const bIsPinned = this.isTicketPinnedForCurrentUser(b);
    
    if (aIsPinned && !bIsPinned) return -1;
    if (!aIsPinned && bIsPinned) return 1;
    return 0;
  });

  this.filteredTickets = filtered;
}



  private applyDateFilter(tickets: FirebaseTicket[]): FirebaseTicket[] {
    const now = new Date();
    let fromDate: Date | null = null;
    let toDate: Date | null = null;

    switch (this.selectedDateRange) {
      case 'today':
        fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        toDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        break;
      case 'last7days':
        fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        toDate = now;
        break;
      case 'last30days':
        fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        toDate = now;
        break;
      case 'custom':
        if (this.customDateFrom) fromDate = new Date(this.customDateFrom);
        if (this.customDateTo) {
          toDate = new Date(this.customDateTo);
          toDate.setHours(23, 59, 59, 999);
        }
        break;
    }

    if (fromDate || toDate) {
      return tickets.filter(ticket => {
        const ticketDate = ticket.createdAt?.toDate ? ticket.createdAt.toDate() : new Date(ticket.createdAt || 0);
        
        if (fromDate && toDate) {
          return ticketDate >= fromDate && ticketDate <= toDate;
        } else if (fromDate) {
          return ticketDate >= fromDate;
        } else if (toDate) {
          return ticketDate <= toDate;
        }
        return true;
      });
    }

    return tickets;
  }

  // ✅ MÉTHODES D'ACTION MISES À JOUR
  async onDeleteTicket(ticket: FirebaseTicket): Promise<void> {
    if (!ticket.id) return;

    const confirmed = confirm(`Are you sure you want to delete the ticket ${ticket.id} ?`);
    if (!confirmed) return;

    try {
      await this.firebaseTicketService.deleteTicket(ticket.id, this.currentUser);
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    }
  }

  async assignTechnician(ticket: FirebaseTicket, technicianName: string, event?: Event): Promise<void> {
    if (event) event.stopPropagation();
    if (!ticket.id) return;

    const technicianEmails: { [key: string]: string } = {
      'John Doe': 'john.doe@ehelp.ma',
      'Jane Smith': 'jane.smith@ehelp.ma',
      'Mike Johnson': 'mike.johnson@ehelp.ma',
      'Sarah Wilson': 'sarah.wilson@ehelp.ma'
    };

    try {
      await this.firebaseTicketService.assignTechnician(
        ticket.id, 
        technicianName, 
        technicianEmails[technicianName], 
        this.currentUser
      );
    } catch (error) {
      console.error('Erreur lors de l\'assignation:', error);
    }
  }

  async setPriority(ticket: FirebaseTicket, priority: string, event?: Event): Promise<void> {
    if (event) event.stopPropagation();
    if (!ticket.id) return;

    try {
      await this.firebaseTicketService.setPriority(ticket.id, priority, this.currentUser);
    } catch (error) {
      console.error('Erreur lors du changement de priorité:', error);
    }
  }

  async changeStatus(ticket: FirebaseTicket, newStatus: string): Promise<void> {
    if (!ticket.id) return;

    try {
      await this.firebaseTicketService.changeStatus(ticket.id, newStatus, this.currentUser);
    } catch (error) {
      console.error('Erreur lors du changement de statut:', error);
    }
  }

  // ✅ MÉTHODES DE PERMISSIONS
  get canCreateTickets(): boolean {
  return this.roleService.hasPermission(this.currentUser, 'canCreateTickets');
}

  canDeleteTicket(ticket: FirebaseTicket): boolean {
    const userRole = this.userRole;
    
    switch (userRole) {
      case 'admin':
        return true;
      case 'technician':
      case 'user':
        return ticket.createdBy === this.currentUser.uid;
      default:
        return false;
    }
  }

  canEditTicket(ticket: FirebaseTicket): boolean {
    return this.roleService.canViewTicket(this.currentUser, ticket) && 
           this.roleService.hasPermission(this.currentUser, 'canEditTickets');
  }

  canAssignTechnician(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canAssignTickets');
  }

  canChangePriority(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canChangePriority');
  }

  canChangeStatus(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canChangeStatus');
  }

  getAvailableStatuses(currentStatus: string): string[] {
    return this.roleService.getAvailableStatuses(this.currentUser, currentStatus);
  }

  // Navigation et UI (méthodes existantes inchangées)
  navigateToCreateTicket(): void {
    this.router.navigate(['/creationticket']);
  }

  navigateToOverview(): void {
    this.router.navigate(['/overview']);
  }

  logout(): void {
    const shouldLogout = confirm('Are you sure you want to log out? ?');
    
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

  // Modals
  openDetails(ticket: FirebaseTicket): void {
    this.selectedTicket = ticket;
    this.isDetailsOpen = true;
  }

  openDiscussion(ticket: FirebaseTicket): void {
  DiscussionModalComponent.setTicketPinned(ticket.id || '', this.isTicketPinnedForCurrentUser(ticket));
  this.selectedTicket = ticket;
  this.isDiscussionOpen = true;
}

  openRemove(ticket: FirebaseTicket): void {
    this.selectedTicket = ticket;
    this.isRemoveOpen = true;
  }

  closeModals(): void {
    this.isDetailsOpen = false;
    this.isDiscussionOpen = false;
    this.isRemoveOpen = false;
    this.selectedTicket = null;
  }

  // Méthodes utilitaires (inchangées)
  getStatusClass(status: string): string {
    switch (status) {
      case 'New': return 'px-2 py-1 bg-blue-100 text-blue-600 rounded-full text-xs inline-flex items-center whitespace-nowrap';
      case 'Open': return 'px-2 py-1 bg-yellow-50 rounded-full text-[#946800] text-xs inline-flex items-center whitespace-nowrap';
      case 'In Progress': return 'px-2 py-1 bg-red-50 rounded-full text-[#CA3214] text-xs inline-flex items-center whitespace-nowrap';
      case 'Closed': return 'px-2 py-1 bg-green-50 rounded-full text-[#1A7A5E] text-xs inline-flex items-center whitespace-nowrap';
      default: return 'px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs inline-flex items-center whitespace-nowrap';
    }
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'High': return 'text-red-500';
      case 'Medium': return 'text-yellow-500';
      case 'Low': return 'text-teal-500';
      default: return 'text-gray-500';
    }
  }

  formatDate(timestamp: any): string {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Right now';
    if (diffInMinutes < 60) return `${diffInMinutes}min`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}hour`;
    return `${Math.floor(diffInMinutes / 1440)}j`;
  }

  // Filtres et recherche (méthodes existantes)
  toggleFilter(filterArray: string[], value: string): void {
    const index = filterArray.indexOf(value);
    if (index > -1) {
      filterArray.splice(index, 1);
    } else {
      filterArray.push(value);
    }
    this.applyFilters();
  }

  isFilterActive(filterArray: string[], value: string): boolean {
    return filterArray.includes(value);
  }

  toggleSort(): void {
    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    this.applyFilters();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterCategory = [];
    this.filterStatus = [];
    this.filterAssignedTo = [];
    this.selectedDateRange = '';
    this.customDateFrom = '';
    this.customDateTo = '';
    this.sortDirection = 'desc';
    this.closeAllDropdowns();
    this.applyFilters();
  }

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.filterCategory.length > 0) count++;
    if (this.filterStatus.length > 0) count++;
    if (this.filterAssignedTo.length > 0) count++;
    if (this.selectedDateRange) count++;
    return count;
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  // Gestion des dropdowns
  toggleFilterDropdown(): void {
    this.showFilterDropdown = !this.showFilterDropdown;
    if (!this.showFilterDropdown) {
      this.closeAllSubDropdowns();
    }
  }

  closeAllDropdowns(): void {
    this.showFilterDropdown = false;
    this.closeAllSubDropdowns();
  }

  closeAllSubDropdowns(): void {
    this.showCategoryDropdown = false;
    this.showStatusDropdown = false;
    this.showAssignDropdown = false;
    this.showDateDropdown = false;
  }

  // Loading states
  isTicketDeletionLoading(ticketId: string): boolean {
    return this.loadingService.isTicketDeletionLoading(ticketId);
  }

  isTicketAssignmentLoading(ticketId: string): boolean {
    return this.loadingService.isLoading(`assign-${ticketId}`);
  }

  isTicketPriorityLoading(ticketId: string): boolean {
    return this.loadingService.isLoading(`priority-${ticketId}`);
  }

  // Pin functionality
  async toggleTicketPin(ticket: FirebaseTicket, event: Event): Promise<void> {
  event.stopPropagation();
  if (!ticket.id) return;
  
  try {
    await this.firebaseTicketService.toggleTicketPin(ticket.id, this.currentUser);
  } catch (error) {
    console.error('Erreur lors de l\'épinglage:', error);
  }
}



  onTicketPinToggled(event: { ticketId: string, isPinned: boolean }): void {
  if (event.isPinned) {
    const currentPinnedCount = this.tickets.filter(t => this.isTicketPinnedForCurrentUser(t) && t.id !== event.ticketId).length;
    
    if (currentPinnedCount >= 3) {
      this.notificationService.showWarning(
        'Pinning limit reached',
        'You can only pin a maximum of 3 tickets.'
      );
      DiscussionModalComponent.setTicketPinned(event.ticketId, false);
      return;
    }
  }
  
  this.firebaseTicketService.toggleTicketPin(event.ticketId, this.currentUser)
    .then(() => {
      DiscussionModalComponent.setTicketPinned(event.ticketId, event.isPinned);
    })
    .catch(error => {
      console.error('Erreur lors de la mise à jour:', error);
    });
}


// Ajoutez ces méthodes dans votre TicketsComponent

toggleCategoryDropdown(): void {
  this.showCategoryDropdown = !this.showCategoryDropdown;
  if (this.showCategoryDropdown) {
    this.showStatusDropdown = false;
    this.showAssignDropdown = false;
    this.showDateDropdown = false;
  }
}

toggleStatusDropdown(): void {
  this.showStatusDropdown = !this.showStatusDropdown;
  if (this.showStatusDropdown) {
    this.showCategoryDropdown = false;
    this.showAssignDropdown = false;
    this.showDateDropdown = false;
  }
}

getPinnedTicketsCount(): number {
  return this.tickets.filter(ticket => this.isTicketPinnedForCurrentUser(ticket)).length;
}

getTicketStats() {
  const unassigned = this.tickets.filter(t => !t.assignedTo || t.assignedTo === '').length;
  const noPriority = this.tickets.filter(t => !t.priority || t.priority === '').length;
  return { unassigned, noPriority };
}

isAnyLoading(): boolean {
  return this.loadingService.isAnyLoading();
}

isTicketUpdateLoading(ticketId: string | undefined): boolean {
  if (!ticketId) return false;
  return this.loadingService.isTicketUpdateLoading(ticketId);
}

toggleAssignDropdown(): void {
  this.showAssignDropdown = !this.showAssignDropdown;
  if (this.showAssignDropdown) {
    this.showCategoryDropdown = false;
    this.showStatusDropdown = false;
    this.showDateDropdown = false;
  }
}

toggleDateDropdown(): void {
  this.showDateDropdown = !this.showDateDropdown;
  if (this.showDateDropdown) {
    this.showCategoryDropdown = false;
    this.showStatusDropdown = false;
    this.showAssignDropdown = false;
  }
}

selectDateRange(value: string): void {
  this.selectedDateRange = value;
  if (value !== 'custom') {
    this.customDateFrom = '';
    this.customDateTo = '';
  }
  this.applyFilters();
}

onCustomDateChange(): void {
  this.selectedDateRange = 'custom';
  this.applyFilters();
}

getPriorityDotClass(priority: string): string {
  switch (priority) {
    case 'High': return 'w-2 h-2 bg-red-500 rounded-full mr-1';
    case 'Medium': return 'w-2 h-2 bg-yellow-500 rounded-full mr-1';
    case 'Low': return 'w-2 h-2 bg-teal-500 rounded-full mr-1';
    default: return 'w-2 h-2 bg-gray-500 rounded-full mr-1';
  }
}

getStatusDotClass(status: string): string {
  switch (status) {
    case 'New': return 'w-1.5 h-1.5 bg-blue-500 rounded-full mr-1';
    case 'Open': return 'w-1.5 h-1.5 bg-yellow-500 rounded-full mr-1';
    case 'In Progress': return 'w-2 h-2 bg-red-500 rounded-full mr-1';
    case 'Closed': return 'w-2 h-2 bg-green-500 rounded-full mr-1';
    default: return 'w-1.5 h-1.5 bg-gray-500 rounded-full mr-1';
  }
}

deleteTicket(ticket: FirebaseTicket | null): void {
  if (ticket) {
    this.onDeleteTicket(ticket);
  }
}

  // Vérifier si un ticket est épinglé pour l'utilisateur actuel
isTicketPinnedForCurrentUser(ticket: FirebaseTicket): boolean {
  return ticket.pinnedBy?.includes(this.currentUser.uid) || false;
}
}