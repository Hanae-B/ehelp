import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Router } from '@angular/router';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number; 
  timestamp: Date;
  read: boolean;
  ticketId?: string;
  userFrom?: string;
  targetRole?: string;
  persistent?: boolean;  // 🆕 Pour les notifications qui restent jusqu'à lecture
  userEmail?: string;    // 🆕 Email de l'utilisateur qui a déclenché la notification
  userDivision?: string; // 🆕 Division de l'utilisateur
  actionType?: string;   // 🆕 Type d'action (ticket_created, ticket_updated, etc.)
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<Notification[]>([]);

  // Notification activation state
  private notificationsEnabledSubject = new BehaviorSubject<boolean>(true);
  
  // 🆕 Stockage local des notifications persistantes pour chaque rôle
  private readonly STORAGE_KEY = 'helpdesk_notifications';
  private readonly ADMIN_NOTIFICATIONS_KEY = 'helpdesk_admin_notifications';
  
  // Observable for activation state
  public notificationsEnabled$ = this.notificationsEnabledSubject.asObservable();
  public notifications$ = this.notificationsSubject.asObservable();

  constructor(private router: Router) {
    // Charger les notifications persistantes au démarrage
    this.loadStoredNotifications();
  }

  // 🆕 CHARGER LES NOTIFICATIONS PERSISTANTES DEPUIS LE STOCKAGE LOCAL
  private loadStoredNotifications(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const notifications = JSON.parse(stored);
        // Convertir les timestamps string en Date
        const parsedNotifications = notifications.map((n: any) => ({
          ...n,
          timestamp: new Date(n.timestamp)
        }));
        this.notificationsSubject.next(parsedNotifications);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
      this.notificationsSubject.next([]);
    }
  }

  // 🆕 SAUVEGARDER LES NOTIFICATIONS PERSISTANTES
  private saveNotificationsToStorage(): void {
    try {
      const notifications = this.notificationsSubject.value;
      // Ne sauvegarder que les notifications persistantes
      const persistentNotifications = notifications.filter(n => n.persistent);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(persistentNotifications));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des notifications:', error);
    }
  }

  // 🆕 NETTOYER LES NOTIFICATIONS EXPIRÉES (plus de 7 jours)
  private cleanupExpiredNotifications(): void {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const current = this.notificationsSubject.value;
    const filtered = current.filter(n => n.timestamp > sevenDaysAgo);
    
    if (filtered.length !== current.length) {
      this.notificationsSubject.next(filtered);
      this.saveNotificationsToStorage();
    }
  }

  // Vérifier si nous sommes sur les pages d'authentification 
  private isOnAuthPage(): boolean {
    const authPages = ['/login', '/signup', '/', ''];
    return authPages.includes(this.router.url);
  }

  // Get current activation state
  areNotificationsEnabled(): boolean {
    return this.notificationsEnabledSubject.value;
  }

  // Enable/disable notifications
  toggleNotifications(): void {
    const currentState = this.notificationsEnabledSubject.value;
    this.notificationsEnabledSubject.next(!currentState);
  }

  // 🆕 MÉTHODE PRINCIPALE AMÉLIORÉE POUR AJOUTER DES NOTIFICATIONS
  addNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'read'>): string {
    // Block notifications on auth pages (sauf si persistante)
    if (this.isOnAuthPage() && !notification.persistent) {
      console.log('Notifications non-persistantes bloquées sur les pages d\'auth');
      return '';
    }

    if (!this.areNotificationsEnabled() && !notification.persistent) {
      return '';
    }

    const newNotification: Notification = {
      ...notification,
      id: this.generateId(),
      timestamp: new Date(),
      read: false
    };

    const currentNotifications = this.notificationsSubject.value;
    this.notificationsSubject.next([newNotification, ...currentNotifications]);

    // Sauvegarder si persistante
    if (notification.persistent) {
      this.saveNotificationsToStorage();
    }

    // Auto-remove après durée spécifiée (sauf si persistante)
    if (notification.duration && !notification.persistent) {
      setTimeout(() => {
        this.removeNotification(newNotification.id);
      }, notification.duration);
    }

    console.log('📬 Notification ajoutée:', {
      type: notification.type,
      title: notification.title,
      persistent: notification.persistent,
      targetRole: notification.targetRole
    });

    return newNotification.id;
  }

  // 🆕 NOTIFICATION SPÉCIALE POUR LA CRÉATION DE TICKETS PAR LES UTILISATEURS
  notifyAdminNewTicketCreated(ticketData: {
    ticketId: string;
    createdBy: string;
    userEmail: string;
    userDivision?: string;
    ticketTitle?: string;
  }): string {
    console.log('🎫 Notification admin pour nouveau ticket:', ticketData);

    // Notification temporaire pour le créateur du ticket
    this.showSuccess(
      'Ticket created successfully',
      `Your ticket ${ticketData.ticketId} was successfully created`,
      5000
    );

    // Notification persistante pour les admins
    return this.addNotification({
      type: 'info',
      title: 'New ticket created',
      message: `${ticketData.createdBy} (${ticketData.userDivision || 'Division non spécifiée'}) created a new ticket`,
      ticketId: ticketData.ticketId,
      userFrom: ticketData.createdBy,
      userEmail: ticketData.userEmail,
      userDivision: ticketData.userDivision,
      targetRole: 'admin',
      persistent: true,  // 🔥 Cette notification restera jusqu'à ce qu'un admin la lise
      actionType: 'ticket_created'
    });
  }

  // 🆕 NOTIFICATION POUR ASSIGNATION DE TICKET À UN TECHNICIEN
  notifyTechnicianTicketAssigned(ticketData: {
    ticketId: string;
    assignedTo: string;
    assignedToEmail: string;
    assignedBy: string;
    ticketTitle?: string;
  }): string {
    return this.addNotification({
      type: 'info',
      title: 'Assigned ticket',
      message: `The ticket ${ticketData.ticketId} was assigned to you by ${ticketData.assignedBy}`,
      ticketId: ticketData.ticketId,
      userFrom: ticketData.assignedBy,
      targetRole: 'technician',
      persistent: true,
      actionType: 'ticket_assigned'
    });
  }

  // 🆕 NOTIFICATION POUR CHANGEMENT DE STATUT DE TICKET
  notifyTicketStatusChanged(ticketData: {
    ticketId: string;
    newStatus: string;
    changedBy: string;
    ticketCreatorEmail?: string;
  }): string {
    return this.addNotification({
      type: 'info',
      title: 'Ticket status updated',
      message: `The ticket ${ticketData.ticketId} is now "${ticketData.newStatus}"`,
      ticketId: ticketData.ticketId,
      userFrom: ticketData.changedBy,
      persistent: true,
      actionType: 'ticket_status_changed'
    });
  }

  // 🆕 MÉTHODE POUR CHARGER LES NOTIFICATIONS AU LOGIN SELON LE RÔLE
  loadNotificationsForUser(userRole: string, userEmail?: string): void {
    this.cleanupExpiredNotifications();
    
    const allNotifications = this.notificationsSubject.value;
    console.log(`🔄 Chargement des notifications pour ${userRole}:`, allNotifications.length);
    
    // Filtrer selon le rôle
    let userNotifications: Notification[] = [];
    
    switch (userRole) {
      case 'admin':
        // Admin voit toutes les notifications + celles qui lui sont spécifiquement destinées
        userNotifications = allNotifications.filter(n => 
          !n.targetRole || n.targetRole === 'admin'
        );
        break;
        
      case 'technician':
        // Technicien voit les notifications qui lui sont destinées ou générales
        userNotifications = allNotifications.filter(n => 
          !n.targetRole || n.targetRole === 'technician'
        );
        break;
        
      case 'user':
      default:
        // Utilisateur normal voit les notifications générales
        userNotifications = allNotifications.filter(n => 
          !n.targetRole || n.targetRole === 'user'
        );
        break;
    }
    
    console.log(`📱 ${userRole} verra ${userNotifications.length} notifications`);
    
    // Afficher les notifications non lues s'il y en a
    const unreadCount = userNotifications.filter(n => !n.read).length;
    if (unreadCount > 0) {
      console.log(`🔔 ${unreadCount} unread notifications for ${userRole}`);
    }
  }

  // 🆕 OBTENIR LES NOTIFICATIONS FILTRÉES PAR RÔLE
  getNotificationsForUserRole(userRole: string): Notification[] {
    const allNotifications = this.notificationsSubject.value;
    
    switch (userRole) {
      case 'admin':
        return allNotifications.filter(n => !n.targetRole || n.targetRole === 'admin');
      case 'technician':
        return allNotifications.filter(n => !n.targetRole || n.targetRole === 'technician');
      case 'user':
      default:
        return allNotifications.filter(n => !n.targetRole || n.targetRole === 'user');
    }
  }

  // Predefined notifications for different actions (méthodes existantes)
  showSuccess(title: string, message: string, duration: number = 5000): string {
    return this.addNotification({
      type: 'success',
      title,
      message,
      duration
    });
  }

  showError(title: string, message: string, duration: number = 7000): string {
    return this.addNotification({
      type: 'error',
      title,
      message,
      duration
    });
  }

  showWarning(title: string, message: string, duration: number = 6000): string {
    return this.addNotification({
      type: 'warning',
      title,
      message,
      duration
    });
  }

  showInfo(title: string, message: string, duration: number = 4000): string {
    return this.addNotification({
      type: 'info',
      title,
      message,
      duration
    });
  }

  

  // Firebase Auth specific notifications (méthodes existantes)
  showEmailVerificationSent(email: string): string {
    return this.addNotification({
      type: 'info',
      title: 'Verification Email Sent',
      message: `Please check your email (${email}) to verify your account`,
      duration: 8000
    });
  }

  showPasswordResetSent(email: string): string {
    return this.addNotification({
      type: 'info',
      title: 'Password Reset Email Sent',
      message: `Please check your email (${email}) for password reset instructions`,
      duration: 8000
    });
  }

  showAccountCreated(): string {
    return this.addNotification({
      type: 'success',
      title: 'Account Created Successfully',
      message: 'Welcome! Please verify your email to complete registration',
      duration: 6000
    });
  }

  // Mark a notification as read
  markAsRead(notificationId: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.map(notif =>
      notif.id === notificationId ? { ...notif, read: true } : notif
    );
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
  }

  // Mark all notifications as read
  markAllAsRead(): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.map(notif => ({ ...notif, read: true }));
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
  }

  // Remove a notification
  removeNotification(notificationId: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.filter(notif => notif.id !== notificationId);
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
  }

  // Remove all notifications
  clearAllNotifications(): void {
    this.notificationsSubject.next([]);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  // Get count of unread notifications
  getUnreadCount(): number {
    return this.notificationsSubject.value.filter(notif => !notif.read).length;
  }

  // 🆕 GET UNREAD COUNT FOR SPECIFIC ROLE
  getUnreadCountForRole(userRole: string): number {
    const roleNotifications = this.getNotificationsForUserRole(userRole);
    return roleNotifications.filter(notif => !notif.read).length;
  }

  // Get recent notifications (last 24h)
  getRecentNotifications(): Notification[] {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return this.notificationsSubject.value.filter(notif => notif.timestamp > oneDayAgo);
  }

  // Generate unique ID
  private generateId(): string {
    return 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  // Format elapsed time
  getTimeAgo(timestamp: Date): string {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - timestamp.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Right now';
    if (diffInMinutes < 60) return `${diffInMinutes}min`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h`;

    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}j`;
  }

  // Clear notifications on logout
  clearNotificationsOnLogout(): void {
    // Ne pas effacer les notifications persistantes au logout
    const currentNotifications = this.notificationsSubject.value;
    const persistentNotifications = currentNotifications.filter(n => n.persistent);
    this.notificationsSubject.next(persistentNotifications);
    this.saveNotificationsToStorage();
  }

  // 🆕 MÉTHODES DE MAINTENANCE
  getStoredNotificationsInfo(): {
    total: number;
    persistent: number;
    byRole: { [key: string]: number };
  } {
    const notifications = this.notificationsSubject.value;
    const persistent = notifications.filter(n => n.persistent).length;
    
    const byRole = notifications.reduce((acc, n) => {
      const role = n.targetRole || 'general';
      acc[role] = (acc[role] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
    
    return {
      total: notifications.length,
      persistent,
      byRole
    };
  }

  // 🆕 FORCER LE NETTOYAGE DES NOTIFICATIONS ANCIENNES
  forceCleanup(): void {
    this.cleanupExpiredNotifications();
  }







  // === MÉTHODES DE COMPATIBILITÉ AVEC L'ANCIEN TICKETSERVICE ===

/**
 * Notifie qu'un ticket a été supprimé
 */
notifyTicketDeleted(ticketId: string): string {
  return this.addNotification({
    type: 'info',
    title: 'Ticket deleted',
    message: `The ticket ${ticketId} has been successfully deleted`,
    ticketId,
    duration: 4000
  });
}

/**
 * Notifie qu'un ticket a été épinglé/désépinglé
 */
notifyTicketPinned(ticketId: string, isPinned: boolean): string {
  return this.addNotification({
    type: 'info',
    title: isPinned ? 'Pinned ticket' : 'Ticket unpinned',
    message: `The ticket ${ticketId} has been ${isPinned ? 'pin' : 'unpin'}`,
    ticketId,
    duration: 3000
  });
}

/**
 * Notifie qu'un ticket a été créé (version simple pour compatibilité)
 */
notifyTicketCreated(ticketId: string, createdBy: string): string {
  return this.addNotification({
    type: 'success',
    title: 'Ticket created successfully',
    message: `New ticket ${ticketId} created by ${createdBy}`,
    ticketId,
    userFrom: createdBy,
    duration: 5000
  });
}

/**
 * Version persistante de la notification de création de ticket
 */
notifyTicketCreatedPersistent(ticketId: string, createdBy: string, division: string): string {
  // Notification temporaire pour l'utilisateur
  this.showSuccess(
    'Ticket created successfully',
    `New ticket ${ticketId} created by ${createdBy}`,
    5000
  );
  
  // Notification persistante pour les admins
  return this.addNotification({
    type: 'info',
    title: 'New ticket created',
    message: `New ticket created by ${createdBy} - ${division} Division`,
    ticketId,
    userFrom: createdBy,
    persistent: true,
    targetRole: 'admin'
    // Pas de duration = reste dans la liste jusqu'à suppression manuelle
  });
}
}