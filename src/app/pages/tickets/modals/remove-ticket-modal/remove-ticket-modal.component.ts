// remove-ticket-modal.component.ts - VERSION CORRIGÉE

import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../services/auth.service';
import { RoleService } from '../../../../services/role.service';
import { FirebaseTicketService } from '../../../../services/firebase-ticket.service';

@Component({
  selector: 'app-remove-ticket-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './remove-ticket-modal.html',
  styleUrls: ['./remove-ticket-modal.css']
})
export class RemoveTicketModalComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() ticket: any;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<string>();
  
  isRemoving = false;
  currentUser: any;
  userRole: string = '';
  errorMessage: string = '';

  constructor(
    private authService: AuthService,
    private roleService: RoleService,
    private firebaseTicketService: FirebaseTicketService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.userRole = this.currentUser?.role || this.roleService.determineUserRole(this.currentUser?.email || '');
    
    console.log('RemoveTicketModal - User:', this.currentUser?.email, 'Role:', this.userRole);
  }

  ngOnChanges(): void {
    if (!this.isOpen) {
      this.isRemoving = false;
      this.errorMessage = '';
    }
  }

  canDeleteThisTicket(): boolean {
    if (!this.ticket || !this.currentUser) {
      console.log('canDeleteThisTicket: Ticket ou user manquant');
      return false;
    }
    
    console.log('=== DELETE PERMISSION CHECK ===');
    console.log('User role:', this.userRole);
    console.log('User email:', this.currentUser.email);
    console.log('User UID:', this.currentUser.uid);
    console.log('Ticket createdBy:', this.ticket.createdBy);
    console.log('Ticket assignedToEmail:', this.ticket.assignedToEmail);
    
    // Admin peut tout supprimer
    if (this.userRole === 'admin') {
      console.log('Admin - Permission accordée');
      return true;
    }
    
    // Technicien peut supprimer les tickets assignés à lui
    if (this.userRole === 'technician') {
      const canDelete = this.ticket.assignedToEmail === this.currentUser.email;
      console.log('Technician - Can delete:', canDelete);
      return canDelete;
    }
    
    // User peut supprimer ses propres tickets
    if (this.userRole === 'user') {
      const canDelete = this.ticket.createdBy === this.currentUser.uid;
      console.log('User - Can delete:', canDelete);
      return canDelete;
    }
    
    console.log('Permission refusée pour role:', this.userRole);
    return false;
  }

  async onRemove() {
    if (!this.canDeleteThisTicket()) {
      console.warn('Utilisateur non autorisé à supprimer ce ticket');
      this.errorMessage = 'Vous n\'êtes pas autorisé à supprimer ce ticket.';
      return;
    }
    
    if (this.ticket && !this.isRemoving) {
      this.isRemoving = true;
      this.errorMessage = '';
      
      console.log('Début suppression ticket:', this.ticket.id);
      
      try {
        // Utiliser directement le service Firebase au lieu d'émettre l'événement
        await this.firebaseTicketService.deleteTicket(this.ticket.id, this.currentUser);
        
        console.log('Ticket supprimé avec succès');
        
        // Fermer le modal après succès
        setTimeout(() => {
          this.close.emit();
          this.isRemoving = false;
        }, 500);
        
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        this.errorMessage = error instanceof Error ? error.message : 'Erreur inconnue lors de la suppression';
        this.isRemoving = false;
      }
    }
  }

  onCancel() {
    if (!this.isRemoving) {
      this.close.emit();
    }
  }

  // Méthode pour obtenir un message d'erreur spécifique selon le rôle
  getPermissionMessage(): string {
    if (!this.currentUser || !this.ticket) return 'Erreur de chargement';
    
    switch (this.userRole) {
      case 'admin':
        return 'The ticket will be archived and permanently deleted.';
      case 'technician':
        return this.ticket.assignedToEmail === this.currentUser.email 
          ? 'The ticket will be removed from your table.'
          : 'You can only delete tickets assigned to you.';
      case 'user':
        return this.ticket.createdBy === this.currentUser.uid
          ? 'The ticket will be removed from your table.'
          : 'You can only delete your own tickets.';
      default:
        return 'Insufficient permissions.';
    }
  }
}