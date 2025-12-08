import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export type UserRole = 'admin' | 'user' | 'technician';

export interface Permission {
  canViewAllTickets: boolean;
  canCreateTickets: boolean;
  canEditTickets: boolean;
  canDeleteTickets: boolean;
  canAssignTickets: boolean;
  canChangePriority: boolean;
  canChangeStatus: boolean;
  canViewTechnicians: boolean;
  canViewAllStats: boolean;
  canAccessArchive: boolean;
  
  // 🆕 NOUVELLES PERMISSIONS POUR L'INTERFACE
  canViewCreateTicketMenu: boolean;    // Afficher "Create Ticket" dans le menu
  canViewMyTicketsMenu: boolean;       // Afficher "My Tickets" dans le menu
  canViewDashboardMenu: boolean;       // Afficher "Dashboard" dans le menu
  canViewAccountMenu: boolean;         // Afficher "Account Management" dans le menu
  
  // 🆕 PERMISSIONS POUR LES FILTRES
  canFilterByCategory: boolean;        // Filtrer par catégorie
  canFilterByStatus: boolean;          // Filtrer par statut
  canFilterByAssignedTo: boolean;      // Filtrer par assigné (admin seulement)
  canFilterByDateRange: boolean;       // Filtrer par plage de dates
  canViewNewStatus: boolean;           // Voir les tickets avec statut "New"
}

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  
  // Emails prédéfinis pour les rôles
  private readonly ADMIN_EMAIL = 'hanaeboudabza@gmail.com';
  
  private readonly TECHNICIAN_EMAILS = [
    'john.doe.ehelp.test@gmail.com',
    'jane.smith.ehelp.test@gmail.com',
    'mike.johnson.ehelp.test@gmail.com',
    'sarah.wilson.ehelp.test@gmail.com'
  ];

  constructor() {}

  /**
   * Détermine le rôle d'un utilisateur basé sur son email
   */
  determineUserRole(email: string): UserRole {
    if (email === this.ADMIN_EMAIL) {
      return 'admin';
    }
    
    if (this.TECHNICIAN_EMAILS.includes(email)) {
      return 'technician';
    }
    
    return 'user';
  }

  /**
   * 🆕 PERMISSIONS MISES À JOUR PAR RÔLE
   */
  getPermissionsForRole(role: UserRole): Permission {
    switch (role) {
      case 'admin':
        return {
          // Permissions de base
          canViewAllTickets: true,
          canCreateTickets: true,
          canEditTickets: true,
          canDeleteTickets: true,
          canAssignTickets: true,
          canChangePriority: true,
          canChangeStatus: false,
          canViewTechnicians: true,
          canViewAllStats: true,
          canAccessArchive: true,
          
          // 🆕 Permissions menu - ADMIN voit tout
          canViewCreateTicketMenu: true,
          canViewMyTicketsMenu: true,
          canViewDashboardMenu: true,
          canViewAccountMenu: true,
          
          // 🆕 Permissions filtres - ADMIN peut tout filtrer
          canFilterByCategory: true,
          canFilterByStatus: true,
          canFilterByAssignedTo: true,      // ✅ Admin peut filtrer par assigné
          canFilterByDateRange: true,
          canViewNewStatus: true            // ✅ Admin voit les tickets "New"
        };

      case 'technician':
        return {
          // Permissions de base
          canViewAllTickets: false,
          canCreateTickets: false,          // ❌ Technicien ne peut pas créer
          canEditTickets: true,
          canDeleteTickets: true,
          canAssignTickets: false,
          canChangePriority: false,
          canChangeStatus: true,
          canViewTechnicians: false,
          canViewAllStats: false,
          canAccessArchive: false,
          
          // 🆕 Permissions menu - TECHNICIEN voit limité
          canViewCreateTicketMenu: false,   // ❌ Pas de "Create Ticket"
          canViewMyTicketsMenu: true,       // ✅ "My Tickets" (tickets assignés)
          canViewDashboardMenu: true,       // ✅ "Dashboard"
          canViewAccountMenu: true,         // ✅ "Account Management"
          
          // 🆕 Permissions filtres - TECHNICIEN filtres limités
          canFilterByCategory: true,
          canFilterByStatus: true,
          canFilterByAssignedTo: false,     // ❌ Ne peut pas filtrer par assigné
          canFilterByDateRange: true,
          canViewNewStatus: false           // ❌ Technicien ne voit pas les "New"
        };

      case 'user':
      default:
        return {
          // Permissions de base
          canViewAllTickets: false,
          canCreateTickets: true,           // ✅ User peut créer
          canEditTickets: false,
          canDeleteTickets: true,
          canAssignTickets: false,
          canChangePriority: false,
          canChangeStatus: false,
          canViewTechnicians: false,
          canViewAllStats: false,
          canAccessArchive: false,
          
          // 🆕 Permissions menu - USER voit tout (ses propres tickets)
          canViewCreateTicketMenu: true,    // ✅ "Create Ticket"
          canViewMyTicketsMenu: true,       // ✅ "My Tickets" (ses tickets)
          canViewDashboardMenu: true,       // ✅ "Dashboard"
          canViewAccountMenu: true,         // ✅ "Account Management"
          
          // 🆕 Permissions filtres - USER filtres limités
          canFilterByCategory: true,
          canFilterByStatus: true,
          canFilterByAssignedTo: false,     // ❌ Ne peut pas filtrer par assigné
          canFilterByDateRange: true,
          canViewNewStatus: true            // ✅ User voit ses tickets "New"
        };
    }
  }

  /**
   * Obtient les permissions pour un utilisateur donné
   */
  getPermissionsForUser(user: any): Permission {
    if (!user) {
      return this.getPermissionsForRole('user');
    }
    
    const role = user.role || this.determineUserRole(user.email);
    return this.getPermissionsForRole(role);
  }

  /**
   * Vérifie si un utilisateur a une permission spécifique
   */
  hasPermission(user: any, permission: keyof Permission): boolean {
    if (!user) {
      console.log('❌ hasPermission: User null');
      return false;
    }
    
    const permissions = this.getPermissionsForUser(user);
    const result = permissions[permission];
    
    console.log(`🔍 Permission check - User: ${user.email}, Role: ${user.role || this.determineUserRole(user.email)}, Permission: ${permission}, Result: ${result}`);
    
    return result;
  }

  /**
   * Vérifie si un utilisateur a un rôle spécifique
   */
  hasRole(user: any, role: UserRole): boolean {
    if (!user) return false;
    const userRole = user.role || this.determineUserRole(user.email);
    return userRole === role;
  }

  /**
   * Vérifie si l'utilisateur peut voir un ticket spécifique
   */
  canViewTicket(user: any, ticket: any): boolean {
    if (!user) {
      console.log('❌ canViewTicket: User null');
      return false;
    }

    const role = user.role || this.determineUserRole(user.email);
    console.log(`🔍 canViewTicket - User: ${user.email}, Role: ${role}, Ticket: ${ticket.id}`);

    switch (role) {
      case 'admin':
        console.log('✅ Admin peut voir tous les tickets');
        return true;
      
      case 'technician':
        const isAssigned = ticket.assignedToEmail === user.email;
        console.log(`🔍 Technicien - Assigné? ${isAssigned} (Ticket: ${ticket.assignedToEmail}, User: ${user.email})`);
        return isAssigned;
      
      case 'user':
      default:
        const isCreator = ticket.createdBy === user.uid;
        console.log(`🔍 User - Créateur? ${isCreator} (Ticket: ${ticket.createdBy}, User: ${user.uid})`);
        return isCreator;
    }
  }

  /**
   * Filtre les tickets selon les permissions de l'utilisateur
   */
  filterTicketsForUser(user: any, tickets: any[]): any[] {
    if (!user) return [];
    
    const role = user.role || this.determineUserRole(user.email);
    
    if (role === 'admin') {
      return tickets;
    }
    
    return tickets.filter(ticket => {
      if (role === 'technician') {
        return ticket.assignedToEmail === user.email;
      }
      
      if (role === 'user') {
        return ticket.createdBy === user.uid;
      }
      
      return false;
    });
  }

  /**
   * 🆕 OBTIENT LES STATUTS DISPONIBLES POUR LE FILTRE PAR RÔLE
   */
  getAvailableStatusesForFilter(user: any): string[] {
    if (!user) return [];
    
    const role = user.role || this.determineUserRole(user.email);
    
    switch (role) {
      case 'admin':
        return ['New', 'Open', 'In Progress', 'Closed']; // ✅ Admin voit tous les statuts
      
      case 'technician':
        return ['Open', 'In Progress', 'Closed']; // ❌ Technicien ne voit pas "New"
      
      case 'user':
      default:
        return ['New', 'Open', 'In Progress', 'Closed']; // ✅ User voit tous les statuts
    }
  }

  /**
   * 🆕 OBTIENT LES OPTIONS DE FILTRE DISPONIBLES
   */
  getAvailableFilterOptions(user: any): {
    categories: string[];
    statuses: string[];
    assignedUsers: string[];
    canFilterByAssignedTo: boolean;
  } {
    const permissions = this.getPermissionsForUser(user);
    
    return {
      categories: permissions.canFilterByCategory ? 
        ['Computer hardware', 'Software', 'Network', 'HR'] : [],
      
      statuses: permissions.canFilterByStatus ? 
        this.getAvailableStatusesForFilter(user) : [],
      
      assignedUsers: permissions.canFilterByAssignedTo ? 
        ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'] : [],
      
      canFilterByAssignedTo: permissions.canFilterByAssignedTo
    };
  }

  /**
   * Obtient le texte d'affichage pour le rôle
   */
  getRoleDisplayName(role: UserRole): string {
    switch (role) {
      case 'admin':
        return 'Administrateur';
      case 'technician':
        return 'Technicien';
      case 'user':
        return 'Fonctionnaire';
      default:
        return 'Utilisateur';
    }
  }

  /**
   * Obtient la couleur CSS pour le rôle
   */
  getRoleColor(role: UserRole): string {
    switch (role) {
      case 'admin':
        return 'text-red-600 bg-red-100';
      case 'technician':
        return 'text-blue-600 bg-blue-100';
      case 'user':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  }

  /**
   * Obtient les statistiques filtrées pour l'utilisateur
   */
  getFilteredStats(user: any, tickets: any[]) {
    const filteredTickets = this.filterTicketsForUser(user, tickets);
    
    return {
      total: filteredTickets.length,
      new: filteredTickets.filter(t => t.status === 'New').length,
      open: filteredTickets.filter(t => t.status === 'Open').length,
      inProgress: filteredTickets.filter(t => t.status === 'In Progress').length,
      closed: filteredTickets.filter(t => t.status === 'Closed').length
    };
  }

  /**
   * Détermine les options disponibles pour l'assignation
   */
  getAvailableAssignees(user: any): string[] {
    if (this.hasRole(user, 'admin')) {
      return ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'];
    }
    return [];
  }

  /**
   * Détermine les options de priorité disponibles
   */
  getAvailablePriorities(user: any): string[] {
    if (this.hasPermission(user, 'canChangePriority')) {
      return ['High', 'Medium', 'Low'];
    }
    return [];
  }

  /**
   * Détermine les options de statut disponibles pour les changements
   */
  getAvailableStatuses(user: any, currentStatus: string): string[] {
    if (!this.hasPermission(user, 'canChangeStatus')) {
      return [];
    }

    const role = user.role || this.determineUserRole(user.email);
    
    if (role === 'technician') {
      switch (currentStatus) {
        case 'New':
          return ['Open'];
        case 'Open':
          return ['In Progress'];
        case 'In Progress':
          return ['Closed'];
        default:
          return [];
      }
    }
    
    return [];
  }
}