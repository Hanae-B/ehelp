import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Subscription } from 'rxjs';

// ✅ SERVICES MIS À JOUR
import { TicketService, Ticket } from '../../services/ticket.service';
import { FirebaseTicketService, FirebaseTicket } from '../../services/firebase-ticket.service'; // NOUVEAU
import { NotificationService } from '../../services/notification.service';
import { TechnicianService, Technician } from '../../services/technician.service';
import { AuthService } from '../../services/auth.service';
import { RoleService } from '../../services/role.service';

// Import des composants
import { TicketDetailsModalComponent } from '../tickets/modals/ticket-details-modal/ticket-details-modal.component';
import { DiscussionModalComponent } from '../tickets/modals/discussion-modal/discussion-modal.component';
import { RemoveTicketModalComponent } from '../tickets/modals/remove-ticket-modal/remove-ticket-modal.component';
import { NotificationBellComponent } from '../../shared/notification-bell.component';
import { ToastNotificationComponent } from '../../shared/toast-notification.component';
import { TechnicianCardComponent } from '../../shared/technician-card.component';
import { TechnicianDetailModalComponent } from '../../shared/technician-detail-modal.component';
import { ProfileDropdownComponent } from '../../components/profile-dropdown/profile-dropdown.component';
import { SidebarComponent } from '../../components/shared/sidebar/sidebar.component';

// Chart.js
import { NgChartsModule } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [
    RouterLink, CommonModule, TicketDetailsModalComponent, 
    DiscussionModalComponent, RemoveTicketModalComponent,
    NotificationBellComponent, ToastNotificationComponent,
    TechnicianCardComponent, TechnicianDetailModalComponent,
    ProfileDropdownComponent, SidebarComponent, NgChartsModule,
  ],
  templateUrl: './overview.html',
  styleUrls: ['./overview.css']
})
export class OverviewComponent implements OnInit, OnDestroy {
  isBrowser = false;
  
  // ✅ PROPRIÉTÉS MISES À JOUR
  allTickets: FirebaseTicket[] = []; // Utiliser FirebaseTicket au lieu de Ticket
  latestTickets: FirebaseTicket[] = [];
  currentUser: any;
  userRole: string = '';
  
  // Données des techniciens
  technicians: Technician[] = [];
  selectedTechnician: Technician | null = null;
  
  // Statistiques
  stats: any = {
    total: 0,
    new: 0,
    open: 0,
    closed: 0,
    inProgress: 0
  };
  
  // Taux de croissance (simulés pour l'affichage)
  growthRates = [12, 8, 15, 5];
  
  // Données du graphique
  pieChartData!: ChartData<'doughnut'>;
  pieChartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    plugins: {
      legend: {
        display: false
      }
    }
  };
  
  // État des modals
  isDetailsOpen = false;
  isDiscussionOpen = false;
  isRemoveOpen = false;
  isTechnicianDetailOpen = false;
  selectedTicket: FirebaseTicket | null = null;
  
  // Options d'affichage des techniciens
  technicianViewMode: 'all' | 'available' | 'online' = 'all';
  
  // Subscriptions
  private ticketsSubscription?: Subscription;
  private techniciansSubscription?: Subscription;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private router: Router,
    private ticketService: TicketService,
    private firebaseTicketService: FirebaseTicketService, // ✅ NOUVEAU SERVICE
    private notificationService: NotificationService,
    private technicianService: TechnicianService,
    private authService: AuthService,
    private roleService: RoleService
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    // ✅ INITIALISATION MISE À JOUR
    this.currentUser = this.authService.getCurrentUser();
    
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    this.userRole = this.currentUser.role || this.roleService.determineUserRole(this.currentUser.email);

    // S'abonner aux tickets Firebase au lieu du service local
    this.ticketsSubscription = this.firebaseTicketService.tickets$.subscribe(tickets => {
      this.allTickets = tickets;
      this.updateStatistics();
      this.updateLatestTickets();
      this.updateChartData();
    });

    // S'abonner aux techniciens (seulement si autorisé)
    if (this.canViewTechnicians) {
      this.techniciansSubscription = this.technicianService.getTechnicians().subscribe(technicians => {
        this.technicians = this.filterTechnicians(technicians);
      });
    }

    console.log('User role:', this.userRole);
    console.log('User permissions:', this.roleService.getPermissionsForUser(this.currentUser));
  }

  ngOnDestroy(): void {
    if (this.ticketsSubscription) {
      this.ticketsSubscription.unsubscribe();
    }
    if (this.techniciansSubscription) {
      this.techniciansSubscription.unsubscribe();
    }
  }

  // ✅ MÉTHODES DE STATISTIQUES MISES À JOUR
  private updateStatistics(): void {
    // Utiliser les statistiques filtrées du service Firebase
    this.stats = this.firebaseTicketService.getFilteredStats(this.currentUser);
  }

  private updateLatestTickets(): void {
    // Filtrer les tickets selon les permissions de l'utilisateur
    const filteredTickets = this.roleService.filterTicketsForUser(this.currentUser, this.allTickets);
    
    this.latestTickets = [...filteredTickets]
      .filter(ticket => 
        ticket.status === 'New' && 
        (!ticket.priority || ticket.priority === '') && 
        (!ticket.assignedTo || ticket.assignedTo === '')
      )
      .sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return dateB.getTime() - dateA.getTime();
      })
      .slice(0, 5);
  }

  private updateChartData(): void {
    if (this.isBrowser) {
      this.pieChartData = {
        labels: ['New Tickets', 'Open Tickets', 'Closed Tickets', 'In Progress Tickets'],
        datasets: [
          {
            data: [
              this.stats.new,
              this.stats.open,
              this.stats.closed,
              this.stats.inProgress
            ],
            backgroundColor: ['#60a5fa', '#fde047', '#34d399', '#f87171'],
          }
        ]
      };
    }
  }

  private filterTechnicians(technicians: Technician[]): Technician[] {
    switch (this.technicianViewMode) {
      case 'available':
        return technicians.filter(tech => tech.status === 'available');
      case 'online':
        return technicians.filter(tech => tech.isOnline);
      default:
        return technicians;
    }
  }

  get totalTickets(): number {
    return this.stats.total;
  }

  // ✅ MÉTHODES DE PERMISSIONS
  get canViewTechnicians(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canViewTechnicians');
  }

  get canViewAllStats(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canViewAllStats');
  }

  get canAssignTickets(): boolean {
    return this.roleService.hasPermission(this.currentUser, 'canAssignTickets');
  }

  // Gestion des événements des techniciens
  onTechnicianViewChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.technicianViewMode = target.value as 'all' | 'available' | 'online';
    
    if (this.techniciansSubscription) {
      this.techniciansSubscription = this.technicianService.getTechnicians().subscribe(technicians => {
        this.technicians = this.filterTechnicians(technicians);
      });
    }
  }

  onTechnicianClick(technician: Technician): void {
    this.selectedTechnician = technician;
    this.isTechnicianDetailOpen = true;
  }

  async onTechnicianAssign(technician: Technician): Promise<void> {
    if (this.latestTickets.length > 0 && this.canAssignTickets) {
      const firstUnassignedTicket = this.latestTickets[0];
      
      if (firstUnassignedTicket.id) {
        try {
          await this.firebaseTicketService.assignTechnician(
            firstUnassignedTicket.id, 
            technician.name,
            `${technician.name.toLowerCase().replace(' ', '.')}@ehelp.ma`, // Email généré
            this.currentUser
          );
          
          this.technicianService.assignTicketToTechnician(technician.id);
        } catch (error) {
          console.error('Erreur lors de l\'assignation:', error);
        }
      }
    }
  }

  onTechnicianMenu(technician: Technician): void {
    console.log('Menu clicked for technician:', technician.name);
  }

  onTechnicianModalAssign(technician: Technician): void {
    this.onTechnicianAssign(technician);
    this.closeTechnicianModal();
  }

  closeTechnicianModal(): void {
    this.isTechnicianDetailOpen = false;
    this.selectedTechnician = null;
  }

  // Navigation
  navigateToTickets(): void {
    this.router.navigate(['/tickets']);
  }

  logout(): void {
    const shouldLogout = confirm('Êtes-vous sûr de vouloir vous déconnecter ?');
    
    if (shouldLogout) {
      try {
        this.authService.logout();
        this.notificationService.showInfo('Déconnexion', 'Vous avez été déconnecté avec succès');
      } catch (error) {
        console.error('Error during logout:', error);
        localStorage.clear();
        this.router.navigate(['/login']);
      }
    }
  }


  // Ajoutez cette méthode dans OverviewComponent :
isTicketPinnedForCurrentUser(ticket: FirebaseTicket): boolean {
  return ticket.pinnedBy?.includes(this.currentUser.uid) || false;
}

  // ✅ GESTION DES MODALS MISE À JOUR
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

  async onModalClose(): Promise<void> {
    if (this.isRemoveOpen && this.selectedTicket?.id) {
      try {
        await this.firebaseTicketService.deleteTicket(this.selectedTicket.id, this.currentUser);
        DiscussionModalComponent.clearTicketDiscussion(this.selectedTicket.id);
        this.notificationService.showSuccess(
          'Ticket supprimé',
          `Le ticket ${this.selectedTicket.id} a été supprimé avec succès`
        );
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        this.notificationService.showError(
          'Échec de la suppression',
          'Impossible de supprimer le ticket. Veuillez réessayer.'
        );
      }
    }
    this.closeModals();
  }

  onTicketPinToggled(event: { ticketId: string, isPinned: boolean }): void {
  if (event.isPinned) {
    const currentPinnedCount = this.allTickets.filter(t => this.isTicketPinnedForCurrentUser(t) && t.id !== event.ticketId).length;
    
    if (currentPinnedCount >= 3) {
      this.notificationService.showWarning(
        'Limite d\'épinglage atteinte',
        'Vous ne pouvez épingler que 3 tickets maximum.'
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
      this.notificationService.showError('Erreur', 'Impossible de mettre à jour l\'épinglage');
    });
}

  async toggleTicketPin(ticket: FirebaseTicket, event: Event): Promise<void> {
  event.stopPropagation();
  if (!ticket.id) return;
  
  try {
    await this.firebaseTicketService.toggleTicketPin(ticket.id, this.currentUser);
  } catch (error) {
    console.error('Erreur lors de l\'épinglage:', error);
    this.notificationService.showError('Erreur', 'Impossible de mettre à jour l\'épinglage');
  }
}

  // Méthodes utilitaires pour les classes CSS (inchangées)
  getStatusClass(status: string): string {
    switch (status) {
      case 'New': return 'px-2 py-1 bg-blue-100 text-blue-600 rounded-full text-xs inline-flex items-center';
      case 'Open': return 'px-2 py-1 bg-yellow-50 rounded-full text-[#946800] text-xs inline-flex items-center';
      case 'In Progress': return 'px-2 py-1 bg-red-50 rounded-full text-[#CA3214] text-xs inline-flex items-center';
      case 'Closed': return 'px-2 py-1 bg-green-50 rounded-full text-[#1A7A5E] text-xs inline-flex items-center';
      default: return 'px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs inline-flex items-center';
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



  get openTickets(): number {
  return this.stats.open;
}

get newTickets(): number {
  return this.stats.new;
}

get inProcessTickets(): number {
  return this.stats.inProgress;
}

get closedTickets(): number {
  return this.stats.closed;
}

getPriorityDotClass(priority: string): string {
  switch (priority) {
    case 'High': return 'w-2 h-2 bg-red-500 rounded-full mr-1';
    case 'Medium': return 'w-2 h-2 bg-yellow-500 rounded-full mr-1';
    case 'Low': return 'w-2 h-2 bg-teal-500 rounded-full mr-1';
    default: return 'w-2 h-2 bg-gray-500 rounded-full mr-1';
  }
}

}

