// ticket-details-modal.component.ts - VERSION CORRIGÉE
import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TicketService } from '../../../../services/ticket.service';
import { FirebaseTicketService } from '../../../../services/firebase-ticket.service';
import { AuthService } from '../../../../services/auth.service';
import { RoleService } from '../../../../services/role.service';

@Component({
  selector: 'app-ticket-details-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ticket-details-modal.html',
  styleUrl: './ticket-details-modal.css'
})
export class TicketDetailsModalComponent implements OnInit {
  @Input() isOpen = false;
  @Input() ticket: any = null;
  @Output() close = new EventEmitter<void>();

  currentUser: any;
  userRole: string = '';

  constructor(
    private ticketService: TicketService,
    private firebaseTicketService: FirebaseTicketService,
    private authService: AuthService,
    private roleService: RoleService
  ) {}

  ngOnInit(): void {
    console.log('=== TICKET DETAILS MODAL INIT ===');
    this.currentUser = this.authService.getCurrentUser();
    this.userRole = this.currentUser?.role || this.roleService.determineUserRole(this.currentUser?.email || '');
    
    console.log('Current User:', this.currentUser?.email);
    console.log('User Role:', this.userRole);
    console.log('Ticket:', this.ticket);
    
    if (this.ticket) {
      console.log('Ticket Status:', this.ticket.status);
      console.log('Assigned To Email:', this.ticket.assignedToEmail);
      console.log('Can Change Status:', this.canChangeStatus());
      console.log('Available Statuses:', this.getAvailableStatuses());
    }
  }

  // ✅ CORRECTION 1: Méthodes de permissions plus robustes
  canChangePriority(): boolean {
    if (!this.currentUser || !this.ticket) {
      console.log('❌ canChangePriority: User ou ticket manquant');
      return false;
    }
    return this.roleService.hasPermission(this.currentUser, 'canChangePriority');
  }

  canAssignTickets(): boolean {
    if (!this.currentUser || !this.ticket) {
      console.log('❌ canAssignTickets: User ou ticket manquant');
      return false;
    }
    return this.roleService.hasPermission(this.currentUser, 'canAssignTickets');
  }

  canEditThisTicket(): boolean {
    if (!this.currentUser || !this.ticket) {
      console.log('❌ canEditThisTicket: User ou ticket manquant');
      return false;
    }
    return this.roleService.canViewTicket(this.currentUser, this.ticket);
  }

  // ✅ CORRECTION 2: Vérification plus stricte pour canChangeStatus
  canChangeStatus(): boolean {
    if (!this.currentUser || !this.ticket) {
      console.log('❌ canChangeStatus: User ou ticket manquant');
      return false;
    }

    // Vérifier d'abord la permission générale
    const hasPermission = this.roleService.hasPermission(this.currentUser, 'canChangeStatus');
    console.log('🔍 Permission canChangeStatus:', hasPermission);
    
    if (!hasPermission) {
      console.log('❌ Permission canChangeStatus refusée');
      return false;
    }

    // Si c'est un technicien, vérifier qu'il est assigné au ticket
    if (this.userRole === 'technician') {
      const isAssigned = this.ticket.assignedToEmail === this.currentUser.email;
      console.log('🔍 Technicien assigné au ticket?', isAssigned);
      console.log('  - Ticket assigné à:', this.ticket.assignedToEmail);
      console.log('  - Email utilisateur:', this.currentUser.email);
      return isAssigned;
    }

    return hasPermission;
  }

  // ✅ CORRECTION 3: getAvailableStatuses plus robuste
  getAvailableStatuses(): string[] {
    if (!this.canChangeStatus()) {
      console.log('❌ getAvailableStatuses: Pas de permissions');
      return [];
    }
    
    const currentStatus = this.ticket?.status;
    console.log('📊 Statut actuel pour transitions:', currentStatus);
    
    // Flux de statuts pour les techniciens
    if (this.userRole === 'technician') {
      switch (currentStatus) {
        case 'New':
          console.log('✅ Transitions disponibles depuis New: [Open]');
          return ['Open'];
        case 'Open':
          console.log('✅ Transitions disponibles depuis Open: [In Progress]');
          return ['In Progress'];
        case 'In Progress':
          console.log('✅ Transitions disponibles depuis In Progress: [Closed]');
          return ['Closed'];
        case 'Closed':
          console.log('⚠️ Ticket fermé - aucune transition');
          return [];
        default:
          console.log('⚠️ Statut inconnu:', currentStatus);
          return [];
      }
    }
    
    console.log('❌ Rôle non autorisé à changer les statuts:', this.userRole);
    return [];
  }

  // ✅ CORRECTION 4: onStatusChange avec gestion d'erreur améliorée
  async onStatusChange(): Promise<void> {
    console.log('🔄 === CHANGEMENT DE STATUT ===');
    console.log('Nouveau statut:', this.ticket.status);
    console.log('Utilisateur:', this.currentUser?.email);
    console.log('Rôle:', this.userRole);

    if (!this.canChangeStatus()) {
      console.warn('❌ Utilisateur non autorisé à changer le statut');
      // Remettre l'ancien statut dans l'interface
      this.resetStatusToOriginal();
      return;
    }

    const originalStatus = this.ticket.status;

    try {
      // Utiliser la méthode spécifique du service
      await this.firebaseTicketService.changeStatus(
        this.ticket.id, 
        this.ticket.status, 
        this.currentUser
      );
      
      console.log('✅ Statut mis à jour avec succès');
      
    } catch (error) {
      console.error('❌ Erreur mise à jour statut:', error);
      
      // Remettre l'ancien statut
      this.ticket.status = originalStatus;
      
      // Afficher un message d'erreur approprié
      if (error instanceof Error) {
        if (error.message.includes('Permission refusée')) {
          console.error('🚫 Erreur de permissions');
          alert('Erreur: Vous ne pouvez modifier que les tickets qui vous sont assignés.');
        } else {
          console.error('💥 Erreur Firebase:', error.message);
          alert(`Erreur: ${error.message}`);
        }
      } else {
        alert('Erreur inconnue lors de la mise à jour du statut');
      }
    }
  }

  // ✅ NOUVELLE MÉTHODE: Remettre le statut original en cas d'erreur
  private resetStatusToOriginal(): void {
    // Ici, vous pourriez garder une copie du statut original
    // Pour simplifier, on ne fait rien car Firebase va automatiquement
    // remettre à jour via le listener
    console.log('🔄 Reset du statut via listener Firebase...');
  }

  // ✅ CORRECTION 5: onPriorityChange améliorée
  async onPriorityChange(): Promise<void> {
    if (!this.canChangePriority()) {
      console.warn('❌ Utilisateur non autorisé à changer la priorité');
      return;
    }

    console.log('🔄 Changement de priorité vers:', this.ticket.priority);
    
    try {
      const updates: any = { priority: this.ticket.priority };
      
      // Si le ticket est "New" et qu'on lui donne une priorité, le passer à "Open"
      if (this.ticket.status === 'New' && this.ticket.priority) {
        this.ticket.status = 'Open';
        updates.status = 'Open';
        console.log('📈 Ticket passé automatiquement de New à Open');
      }
      
      await this.firebaseTicketService.updateTicket(this.ticket.id, updates, this.currentUser);
      console.log('✅ Priorité mise à jour avec succès');
      
    } catch (error) {
      console.error('❌ Erreur mise à jour priorité:', error);
      alert('Erreur lors de la mise à jour de la priorité');
    }
  }

  // ✅ CORRECTION 6: onAssigneeChange améliorée
  async onAssigneeChange(): Promise<void> {
    if (!this.canAssignTickets()) {
      console.warn('❌ Utilisateur non autorisé à assigner des tickets');
      return;
    }

    console.log('🔄 Changement d\'assignation vers:', this.ticket.assignedTo);
    
    try {
      const updates: any = { 
        assignedTo: this.ticket.assignedTo,
        assignedToEmail: this.getTechnicianEmail(this.ticket.assignedTo)
      };
      
      // Si le ticket est "New" et qu'on l'assigne, le passer à "Open"
      if (this.ticket.status === 'New' && this.ticket.assignedTo) {
        this.ticket.status = 'Open';
        updates.status = 'Open';
        console.log('📈 Ticket passé automatiquement de New à Open');
      }
      
      await this.firebaseTicketService.updateTicket(this.ticket.id, updates, this.currentUser);
      console.log('✅ Assignation mise à jour avec succès');
      
    } catch (error) {
      console.error('❌ Erreur mise à jour assignation:', error);
      alert('Erreur lors de l\'assignation du ticket');
    }
  }

  private getTechnicianEmail(technicianName: string): string {
    const mapping: { [key: string]: string } = {
      'John Doe': 'john.doe.ehelp.test@gmail.com',
      'Jane Smith': 'jane.smith.ehelp.test@gmail.com',
      'Mike Johnson': 'mike.johnson.ehelp.test@gmail.com',
      'Sarah Wilson': 'sarah.wilson.ehelp.test@gmail.com'
    };
    return mapping[technicianName] || '';
  }

  // ✅ MÉTHODES D'AFFICHAGE AMÉLIORÉES
  getFormattedDate(date: any): string {
    if (!date) return 'Date non disponible';
    
    try {
      // Gérer les différents types de dates Firebase
      let dateObj: Date;
      
      if (date && typeof date.toDate === 'function') {
        // Timestamp Firebase
        dateObj = date.toDate();
      } else if (date instanceof Date) {
        dateObj = date;
      } else if (typeof date === 'string' || typeof date === 'number') {
        dateObj = new Date(date);
      } else {
        return 'Invalid date format';
      }

      const options: Intl.DateTimeFormatOptions = {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      };
      
      return dateObj.toLocaleDateString('fr-FR', options);
    } catch (error) {
      console.error('Erreur formatage date:', error);
      return 'Erreur de date';
    }
  }

  // ✅ MÉTHODE SPÉCIFIQUE POUR LE TEMPLATE
  formatDate(date: any): string {
    return this.getFormattedDate(date);
  }

  // ✅ NOUVELLE MÉTHODE : Formatage spécial pour la date de soumission
  formatSubmittedDate(timestamp: any): string {
    if (!timestamp) return 'Date non disponible';
    
    try {
      let dateObj: Date;
      
      // Gérer les différents formats de timestamp Firebase
      if (timestamp && typeof timestamp.toDate === 'function') {
        dateObj = timestamp.toDate();
      } else if (timestamp instanceof Date) {
        dateObj = timestamp;
      } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
        dateObj = new Date(timestamp);
      } else {
        return 'Date not available';
      }

      // Format: "15 janvier 2025 à 14:30"
      const options: Intl.DateTimeFormatOptions = {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      };
      
      return dateObj.toLocaleDateString('fr-FR', options).replace(' à ', ' à ');
    } catch (error) {
      console.error('Erreur formatage date de soumission:', error, timestamp);
      return 'Erreur de date';
    }
  }

  getTicketTitle(): string {
    return this.ticket?.title || 'Title not specified';
  }

  getTicketDescription(): string {
    return this.ticket?.issue || 'Description not specified';
  }

  getDisplayTitle(): string {
    return this.ticket?.title || 'Ticket title';
  }

  getDisplayDescription(): string {
    return this.ticket?.issue || 'No description provided';
  }

  // ✅ AUTRES MÉTHODES D'AFFICHAGE (restent identiques)
  getAssignmentTime(): string {
    if (!this.ticket?.assignedTo) return '';
    
    try {
      const createdTime = new Date(this.ticket.createdAt?.toDate ? this.ticket.createdAt.toDate() : this.ticket.createdAt);
      createdTime.setMinutes(createdTime.getMinutes() + 10);
      const now = new Date();
      const diffMs = now.getTime() - createdTime.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);
      
      if (diffHours > 0) {
        return `a few ${diffHours}h ago ${diffMins % 60}min ago`;
      } else {
        return `a few ${diffMins} minutes`;
      }
    } catch (error) {
      return 'a few minutes ago';
    }
  }

  getActivityEntries(): any[] {
    const activities = [];
    
    activities.push({
      type: 'created',
      text: `${this.ticket?.fullName || 'Utilisateur'} created the ticket`,
      time: this.getFormattedDate(this.ticket?.createdAt),
      icon: 'fas fa-plus',
      color: 'blue'
    });

    if (this.ticket?.assignedTo) {
      activities.push({
        type: 'assigned',
        text: `Admin assigned the ticket to ${this.ticket.assignedTo}`,
        time: this.getAssignmentTime(),
        icon: 'fas fa-user',
        color: 'blue'
      });
    }

    if (this.ticket?.priority) {
      activities.push({
        type: 'priority',
        text: `Admin set priority to ${this.ticket.priority}`,
        time: this.getTimeAfterAssignment(5),
        icon: 'fas fa-flag',
        color: 'orange'
      });
    }

    // Activités basées sur le statut
    this.addStatusActivities(activities);

    return activities;
  }

  private addStatusActivities(activities: any[]): void {
    switch (this.ticket?.status) {
      case 'In Progress':
        activities.push({
          type: 'viewed',
          text: `${this.ticket?.assignedTo || 'Technicien'} viewed the ticket`,
          time: this.getTimeAfterAssignment(15),
          icon: 'fas fa-eye',
          color: 'green'
        });
        activities.push({
          type: 'status_change',
          text: `${this.ticket?.assignedTo || 'Technicien'} changed status to In Progress`,
          time: this.getTimeAfterAssignment(20),
          icon: 'fas fa-play',
          color: 'yellow'
        });
        break;

      case 'Closed':
        activities.push(...[
          {
            type: 'viewed',
            text: `${this.ticket?.assignedTo || 'Technicien'} viewed the ticket`,
            time: this.getTimeAfterAssignment(15),
            icon: 'fas fa-eye',
            color: 'green'
          },
          {
            type: 'status_change',
            text: `${this.ticket?.assignedTo || 'Technicien'} changed status to In Progress`,
            time: this.getTimeAfterAssignment(20),
            icon: 'fas fa-play',
            color: 'yellow'
          },
          {
            type: 'resolved',
            text: `${this.ticket?.assignedTo || 'Technicien'} solved the problem`,
            time: this.getTimeAfterAssignment(120),
            icon: 'fas fa-check',
            color: 'green'
          },
          {
            type: 'closed',
            text: `${this.ticket?.assignedTo || 'Technicien'} closed the ticket`,
            time: this.getTimeAfterAssignment(125),
            icon: 'fas fa-lock',
            color: 'green'
          }
        ]);
        break;
    }
  }

  getTimeAfterAssignment(minutesOffset: number): string {
    if (!this.ticket?.createdAt) return 'il y a quelque temps';
    
    try {
      const baseTime = new Date(this.ticket.createdAt.toDate ? this.ticket.createdAt.toDate() : this.ticket.createdAt);
      baseTime.setMinutes(baseTime.getMinutes() + 10 + minutesOffset);
      const now = new Date();
      const diffMs = now.getTime() - baseTime.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);
      
      if (diffHours > 0) {
        return `il y a ${diffHours}h ${diffMins % 60}min`;
      } else {
        return `il y a ${diffMins} minutes`;
      }
    } catch (error) {
      return 'il y a quelque temps';
    }
  }

  getActivityIconClass(activity: any): string {
    return `w-6 h-6 bg-${activity.color}-100 rounded-full flex items-center justify-center flex-shrink-0 mt-2.5`;
  }

  getActivityIconColor(activity: any): string {
    return `${activity.icon} text-${activity.color}-600 text-xs`;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'New':
        return 'px-2 py-1 bg-blue-100 text-blue-600 rounded-full text-xs inline-flex items-center';
      case 'Open':
        return 'px-2 py-1 bg-yellow-50 rounded-full text-[#946800] text-xs inline-flex items-center';
      case 'In Progress':
        return 'px-2 py-1 bg-red-50 rounded-full text-[#CA3214] text-xs inline-flex items-center';
      case 'Closed':
        return 'px-2 py-1 bg-green-50 rounded-full text-[#1A7A5E] text-xs inline-flex items-center';
      default:
        return 'px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs inline-flex items-center';
    }
  }

  getStatusDotClass(status: string): string {
    switch (status) {
      case 'New':
        return 'w-1.5 h-1.5 bg-blue-500 rounded-full mr-1';
      case 'Open':
        return 'w-1.5 h-1.5 bg-yellow-500 rounded-full mr-1';
      case 'In Progress':
        return 'w-2 h-2 bg-red-500 rounded-full mr-1';
      case 'Closed':
        return 'w-2 h-2 bg-green-500 rounded-full mr-1';
      default:
        return 'w-1.5 h-1.5 bg-gray-500 rounded-full mr-1';
    }
  }

  saveChanges(): void {
    console.log('💾 Sauvegarde des changements:', this.ticket);
    this.close.emit();
  }
}