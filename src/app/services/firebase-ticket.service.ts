import { Injectable } from '@angular/core';
import { 
  Firestore,
  collection,
  doc,
  addDoc,
  getDocs,
  onSnapshot,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch
} from '@angular/fire/firestore';
import { BehaviorSubject, Observable } from 'rxjs';
import { NotificationService } from './notification.service';
import { LoadingService } from './loading.service';
import { RoleService } from './role.service';

// Type pour la fonction de désabonnement Firebase
type Unsubscribe = () => void;

export interface FirebaseTicket {
 id?: string;
  title: string;
  priority: string;
  fullName: string;
  email: string;
  division: string;
  category: string;
  status: string;
  assignedTo?: string;
  assignedToEmail?: string;
  issue: string;
  attachments?: any[];
  createdBy: string;
  createdByEmail: string;
  requestBy?: string;
  createdAt: any;
  updatedAt: any;
// Nouveaux champs pour gérer les suppressions et épinglages par utilisateur
  deletedBy?: string[];           // Array des UIDs qui ont "supprimé" ce ticket de leur vue
  pinnedBy?: string[];            // Array des UIDs qui ont épinglé ce ticket
  isPhysicallyDeleted?: boolean;  // true seulement quand l'admin supprime définitivement
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseTicketService {
  private ticketsSubject = new BehaviorSubject<FirebaseTicket[]>([]);
  public tickets$ = this.ticketsSubject.asObservable();
 

  private currentListener: Unsubscribe | null = null;
  private listenerCount = 0;
  private isInitializing = false;

  constructor(
    private firestore: Firestore,
    private notificationService: NotificationService,
    private loadingService: LoadingService,
    private roleService: RoleService
  ) {
    console.log('FirebaseTicketService créé à:', new Date().toISOString());
  }

  /**
 * Méthode pour accéder à Firestore (utilisée par d'autres composants)  
 */
getFirestore(): Firestore {
  return this.firestore;
}
  /**
   * Initialise les listeners en temps réel pour les tickets
   */
  initializeTicketListeners(currentUser: any): void {
  this.listenerCount++;
  console.log(`=== INIT LISTENERS #${this.listenerCount} ===`);
  console.log('Utilisateur:', currentUser?.email);
  console.log('Timestamp:', new Date().toISOString());

  if (!currentUser) {
    console.log('ERREUR: currentUser est null');
    return;
  }

  // PROTECTION contre les appels simultanés
  if (this.isInitializing) {
    console.log('PROTECTION: Initialisation déjà en cours, ignoré');
    return;
  }

  // Éviter les multiples listeners actifs
  if (this.currentListener) {
    console.log('PROTECTION: Listener déjà actif, ignoré');
    return;
  }

  this.isInitializing = true;

  const ticketsRef = collection(this.firestore, 'tickets');
  
  let q;
  const userRole = currentUser.role || this.roleService.determineUserRole(currentUser.email);
  
  console.log('Rôle utilisateur déterminé:', userRole);
  
  switch (userRole) {
    case 'admin':
      q = query(ticketsRef, orderBy('createdAt', 'desc'));
      console.log('Query ADMIN créée');
      break;
    
    case 'technician':
      q = query(
        ticketsRef, 
        where('assignedToEmail', '==', currentUser.email),
        orderBy('createdAt', 'desc')
      );
      console.log('Query TECHNICIAN créée pour email:', currentUser.email);
      break;
    
    case 'user':
    default:
      q = query(
        ticketsRef, 
        where('createdBy', '==', currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      console.log('Query USER SIMPLIFIÉE pour UID:', currentUser.uid);
      break;
  }

  console.log('Création du listener onSnapshot...');

  // === Listener avec filtrage des suppressions ===
  this.currentListener = onSnapshot(
    q, 
    (querySnapshot) => {
      console.log(`📡 SNAPSHOT REÇU - ${querySnapshot.docs.length} documents`);

      if (querySnapshot.docs.length === 0) {
        console.log('⚠️ AUCUN DOCUMENT TROUVÉ POUR CET UTILISATEUR');
      }

      const tickets: FirebaseTicket[] = [];
      
      querySnapshot.forEach((doc) => {
        const ticketData = doc.data() as FirebaseTicket;
        
        // 1️⃣ Exclure les tickets physiquement supprimés
        if (ticketData.isPhysicallyDeleted) {
          return;
        }
        
        // 2️⃣ Exclure les tickets supprimés logiquement par cet utilisateur
        if (ticketData.deletedBy && ticketData.deletedBy.includes(currentUser.uid)) {
          return;
        }
        
        tickets.push({
          id: doc.id,
          ...ticketData
        });
      });
      
      console.log(`${tickets.length} tickets traités après filtrage des suppressions`);
      this.ticketsSubject.next(tickets);
    }, 
    (error) => {
      console.error('ERREUR LISTENER:', error);
      this.notificationService.showError(
        'Erreur de connexion',
        'Impossible de charger les tickets en temps réel'
      );
      this.isInitializing = false;
    }
  );

  this.isInitializing = false;
  console.log('Listener configuré avec succès');
  console.log('=== FIN INIT LISTENERS ===');
}



  /**
   * Crée un nouveau ticket dans Firebase
   */
async createTicket(ticketData: any, currentUser: any): Promise<string> {
  console.log('=== CREATE TICKET ===');
  this.loadingService.quickStart('ticket-creation');
  
  try {
    const newTicket: Omit<FirebaseTicket, 'id'> = {
      title: ticketData.title,
      priority: '',
      fullName: currentUser.firstName + ' ' + currentUser.lastName,
      email: currentUser.email,
      division: ticketData.division || currentUser.division || 'Non spécifié',
      category: ticketData.category,
      status: 'New',
      issue: ticketData.issue,
      attachments: ticketData.attachments || [],
      createdBy: currentUser.uid,
      createdByEmail: currentUser.email,
      requestBy: ticketData.requestBy || currentUser.firstName + ' ' + currentUser.lastName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      pinnedBy: [],
      deletedBy: []
    };

    const docRef = await addDoc(collection(this.firestore, 'tickets'), newTicket);
    
    const userRole = currentUser.role || this.roleService.determineUserRole(currentUser.email);
    
    // 🆕 NOTIFICATION AMÉLIORÉE POUR LES ADMINS
    if (userRole === 'admin') {
      console.log('🔔 Envoi notification admin pour nouveau ticket');
      
      // Utiliser la nouvelle méthode de notification spéciale
      this.notificationService.notifyAdminNewTicketCreated({
        ticketId: docRef.id,
        createdBy: currentUser.firstName + ' ' + currentUser.lastName,
        userEmail: currentUser.email,
        userDivision: currentUser.division || ticketData.division,
        ticketTitle: ticketData.title
      });
    } else {
      // Si c'est un admin qui crée un ticket, notification simple
      this.notificationService.showSuccess(
        'Ticket créé avec succès',
        `Nouveau ticket créé avec l'ID: ${docRef.id}`,
        5000
      );
    }

    return docRef.id;
    
  } catch (error) {
    console.error('ERREUR création ticket:', error);
    this.notificationService.showError(
      'Erreur de création',
      'Impossible de créer le ticket. Veuillez réessayer.'
    );
    throw error;
  } finally {
    this.loadingService.quickStop('ticket-creation');
  }
}

  /**
   * Met à jour un ticket existant
   */
  async updateTicket(ticketId: string, updates: Partial<FirebaseTicket>, currentUser: any): Promise<void> {
    this.loadingService.quickStart(`update-${ticketId}`);
    
    try {
      const ticketRef = doc(this.firestore, 'tickets', ticketId);
      
      const currentTicket = this.ticketsSubject.value.find(t => t.id === ticketId);
      if (!currentTicket || !this.canModifyTicket(currentUser, currentTicket)) {
        throw new Error('Permission refusée');
      }

      const updateData = {
        ...updates,
        updatedAt: serverTimestamp()
      };

      await updateDoc(ticketRef, updateData);
      
      if (updates.status) {
        this.notificationService.showInfo(
          'Statut mis à jour',
          `Ticket ${ticketId} - Nouveau statut: ${updates.status}`,
          3000
        );
      }
      
      if (updates.assignedTo) {
        this.notificationService.showInfo(
          'Technicien assigné',
          `Ticket ${ticketId} assigné à ${updates.assignedTo}`,
          3000
        );
      }
      
    } catch (error) {
      console.error('Erreur mise à jour ticket:', error);
      this.notificationService.showError(
        'Erreur de mise à jour',
        'Impossible de mettre à jour le ticket.'
      );
      throw error;
    } finally {
      this.loadingService.quickStop(`update-${ticketId}`);
    }
  }

  /**
   * Supprime un ticket et l'archive si nécessaire
   */
  async deleteTicket(ticketId: string, currentUser: any): Promise<void> {
  console.log('=== DELETE TICKET ===');
  console.log('Ticket ID:', ticketId);
  console.log('Utilisateur:', currentUser?.email);
  
  this.loadingService.startTicketDeletion(ticketId);
  
  try {
    const currentTicket = this.ticketsSubject.value.find(t => t.id === ticketId);
    if (!currentTicket || !this.canDeleteTicket(currentUser, currentTicket)) {
      throw new Error('Permission refusée');
    }

    const userRole = currentUser.role || this.roleService.determineUserRole(currentUser.email);
    const ticketRef = doc(this.firestore, 'tickets', ticketId);
    
    if (userRole === 'admin') {
      // ✅ ADMIN : Archivage + suppression physique
      console.log('Admin suppression -> archivage et suppression physique');
      await this.archiveTicket(currentTicket);
      await deleteDoc(ticketRef);
      
      this.notificationService.showSuccess(
        'Ticket archivé',
        `Le ticket ${ticketId} a été archivé avec succès`,
        3000
      );
    } else {
      // ✅ USER/TECHNICIEN : Suppression logique (masquer de leur vue seulement)
      console.log('Suppression logique pour user/technician');
      
      const currentDeletedBy = currentTicket.deletedBy || [];
      
      // Ajouter l'UID de l'utilisateur à la liste des suppressions
      if (!currentDeletedBy.includes(currentUser.uid)) {
        currentDeletedBy.push(currentUser.uid);
      }
      
      await updateDoc(ticketRef, {
        deletedBy: currentDeletedBy,
        updatedAt: serverTimestamp()
      });
      
      this.notificationService.showSuccess(
        'Ticket supprimé de votre vue',
        `Le ticket ${ticketId} a été supprimé de votre liste seulement`,
        3000
      );
    }
    
  } catch (error) {
    console.error('ERREUR suppression ticket:', error);
    this.notificationService.showError(
      'Erreur de suppression',
      'Impossible de supprimer le ticket.'
    );
    throw error;
  } finally {
    this.loadingService.stopTicketDeletion(ticketId);
  }
}

// Nouvelle méthode pour l'épinglage par utilisateur
async toggleTicketPin(ticketId: string, currentUser: any): Promise<void> {
  try {
    const currentTicket = this.ticketsSubject.value.find(t => t.id === ticketId);
    if (!currentTicket) return;
    
    const ticketRef = doc(this.firestore, 'tickets', ticketId);
    const currentPinnedBy = currentTicket.pinnedBy || [];
    const userPinnedTickets = this.ticketsSubject.value.filter(t => 
      t.pinnedBy && t.pinnedBy.includes(currentUser.uid)
    );
    
    const isCurrentlyPinned = currentPinnedBy.includes(currentUser.uid);
    
    if (!isCurrentlyPinned) {
      // Vérifier la limite de 3 tickets épinglés par utilisateur
      if (userPinnedTickets.length >= 3) {
        this.notificationService.showWarning(
          'Limite d\'épinglage atteinte',
          'Vous ne pouvez épingler que 3 tickets maximum.'
        );
        return;
      }
      
      // Ajouter l'utilisateur à la liste des épinglages
      currentPinnedBy.push(currentUser.uid);
    } else {
      // Retirer l'utilisateur de la liste des épinglages
      const index = currentPinnedBy.indexOf(currentUser.uid);
      if (index > -1) {
        currentPinnedBy.splice(index, 1);
      }
    }
    
    await updateDoc(ticketRef, {
      pinnedBy: currentPinnedBy,
      updatedAt: serverTimestamp()
    });
    
    console.log(`Ticket ${isCurrentlyPinned ? 'désépinglé' : 'épinglé'} pour l'utilisateur ${currentUser.email}`);
    
  } catch (error) {
    console.error('Erreur lors de l\'épinglage:', error);
    throw error;
  }
}




  /**
   * Archive un ticket dans la collection 'archivedTickets'
   */
  private async archiveTicket(ticket: FirebaseTicket): Promise<void> {
    try {
      console.log('Archivage du ticket:', ticket.id);
      
      const archiveData = {
        ...ticket,
        archivedAt: serverTimestamp(),
        originalId: ticket.id,
        archivedBy: 'admin'
      };
      
      // Supprimer l'ID car Firebase va en générer un nouveau
      delete archiveData.id;
      
      const archiveRef = await addDoc(collection(this.firestore, 'archivedTickets'), archiveData);
      console.log('Ticket archivé avec nouvel ID:', archiveRef.id);
      
    } catch (error) {
      console.error('ERREUR archivage:', error);
      throw error;
    }
  }

  /**
   * Assigne un technicien à un ticket
   */
  async assignTechnician(ticketId: string, technicianName: string, technicianEmail: string, currentUser: any): Promise<void> {
  if (!this.roleService.hasPermission(currentUser, 'canAssignTickets')) {
    throw new Error('Permission refusée');
  }

  await this.updateTicket(ticketId, {
    assignedTo: technicianName,
    assignedToEmail: technicianEmail,
    status: 'Open'
  }, currentUser);

  // 🆕 NOTIFICATION AU TECHNICIEN ASSIGNÉ
  this.notificationService.notifyTechnicianTicketAssigned({
    ticketId: ticketId,
    assignedTo: technicianName,
    assignedToEmail: technicianEmail,
    assignedBy: currentUser.firstName + ' ' + currentUser.lastName
  });
}
  /**
   * Définit la priorité d'un ticket
   */
  async setPriority(ticketId: string, priority: string, currentUser: any): Promise<void> {
    if (!this.roleService.hasPermission(currentUser, 'canChangePriority')) {
      throw new Error('Permission refusée');
    }

    await this.updateTicket(ticketId, { priority }, currentUser);
  }

  /**
   * Change le statut d'un ticket
   */
  async changeStatus(ticketId: string, newStatus: string, currentUser: any): Promise<void> {
  if (!this.roleService.hasPermission(currentUser, 'canChangeStatus')) {
    throw new Error('Permission refusée');
  }

  const currentTicket = this.ticketsSubject.value.find(t => t.id === ticketId);
  const oldStatus = currentTicket?.status;

  await this.updateTicket(ticketId, { status: newStatus }, currentUser);

  // 🆕 NOTIFICATION DE CHANGEMENT DE STATUT
  if (currentTicket && oldStatus !== newStatus) {
    this.notificationService.notifyTicketStatusChanged({
      ticketId: ticketId,
      newStatus: newStatus,
      changedBy: currentUser.firstName + ' ' + currentUser.lastName,
      ticketCreatorEmail: currentTicket.createdByEmail
    });
  }
}

  /**
   * Vérifie si l'utilisateur peut modifier un ticket
   */
  private canModifyTicket(user: any, ticket: FirebaseTicket): boolean {
    return this.roleService.canViewTicket(user, ticket);
  }

  /**
   * Vérifie si l'utilisateur peut supprimer un ticket
   */
  private canDeleteTicket(user: any, ticket: FirebaseTicket): boolean {
  const userRole = user.role || this.roleService.determineUserRole(user.email);
  
  switch (userRole) {
    case 'admin':
      return true; // Admin peut tout supprimer (avec archivage)
    
    case 'technician':
      // ✅ CORRECTION : Technicien peut supprimer de sa vue les tickets assignés à lui
      return ticket.assignedToEmail === user.email;
    
    case 'user':
      // ✅ User peut supprimer de sa vue ses propres tickets
      return ticket.createdBy === user.uid;
    
    default:
      return false;
  }
}
  /**
   * Obtient les statistiques filtrées pour l'utilisateur
   */
  getFilteredStats(currentUser: any): any {
    const tickets = this.ticketsSubject.value;
    const filteredTickets = this.roleService.filterTicketsForUser(currentUser, tickets);
    
    return {
      total: filteredTickets.length,
      new: filteredTickets.filter(t => t.status === 'New').length,
      open: filteredTickets.filter(t => t.status === 'Open').length,
      inProgress: filteredTickets.filter(t => t.status === 'In Progress').length,
      closed: filteredTickets.filter(t => t.status === 'Closed').length
    };
  }

  /**
   * Migration des tickets existants vers Firebase
   */
  async migrateExistingTickets(existingTickets: any[]): Promise<void> {
  console.log('=== MIGRATION TICKETS ===');
  console.log('Nombre de tickets à migrer:', existingTickets.length);
  
  this.loadingService.quickStart('migration');
  
  try {
    const batch = writeBatch(this.firestore);
    
    for (const ticket of existingTickets) {
      const docRef = doc(collection(this.firestore, 'tickets'));
      
      const migratedTicket: Omit<FirebaseTicket, 'id'> = {
        title: ticket.title || 'Ticket migré',
        priority: ticket.priority || '',
        fullName: ticket.fullName,
        email: ticket.email,
        division: ticket.division,
        category: ticket.category,
        status: ticket.status,
        assignedTo: ticket.assignedTo || '',
        assignedToEmail: this.getTechnicianEmail(ticket.assignedTo),
        issue: ticket.issue || 'Issue migrée',
        attachments: ticket.attachments || [],
        createdBy: 'migrated',
        createdByEmail: ticket.email,
        requestBy: ticket.fullName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        pinnedBy: ticket.isPinned ? ['migrated'] : [],
        deletedBy: []
      };
      
      batch.set(docRef, migratedTicket);
    }
    
    await batch.commit();
    console.log('Migration terminée avec succès');
    
    this.notificationService.showSuccess(
      'Migration terminée',
      `${existingTickets.length} tickets ont été migrés vers Firebase`,
      5000
    );
    
  } catch (error) {
    console.error('ERREUR migration:', error);
    this.notificationService.showError(
      'Erreur de migration',
      'Échec de la migration des tickets'
    );
    throw error;
  } finally {
    this.loadingService.quickStop('migration');
  }
}

  /**
   * Obtient l'email d'un technicien par son nom
   */
  private getTechnicianEmail(technicianName: string): string {
    const mapping: { [key: string]: string } = {
      'John Doe': 'john.doe@ehelp.ma',
      'Jane Smith': 'jane.smith@ehelp.ma',
      'Mike Johnson': 'mike.johnson@ehelp.ma',
      'Sarah Wilson': 'sarah.wilson@ehelp.ma'
    };
    
    return mapping[technicianName] || '';
  }

  /**
   * Nettoie les listeners
   */
  cleanup(): void {
    console.log('=== CLEANUP FIREBASE SERVICE ===');
    console.log('Timestamp:', new Date().toISOString());
    
    if (this.currentListener) {
      console.log('Nettoyage du listener actuel');
      this.currentListener();
      this.currentListener = null;
    } else {
      console.log('Aucun listener à nettoyer');
    }
    
    console.log('Reset du BehaviorSubject');
    this.ticketsSubject.next([]);
    
    this.listenerCount = 0;
    this.isInitializing = false;
    
    console.log('=== FIN CLEANUP ===');
  }

  /**
   * Méthode de diagnostic
   */
  getDebugInfo(): any {
    return {
      listenerCount: this.listenerCount,
      hasActiveListener: !!this.currentListener,
      currentTicketsCount: this.ticketsSubject.value.length,
      isInitializing: this.isInitializing,
      timestamp: new Date().toISOString()
    };
  }
}