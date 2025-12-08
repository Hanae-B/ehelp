import { Component, signal, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastNotificationComponent } from './shared/toast-notification.component';
import { LoadingSpinnerComponent } from './shared/loading-spinner.component';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Subscription } from 'rxjs';

import { AuthService } from './services/auth.service';
import { FirebaseTicketService } from './services/firebase-ticket.service';
import { TicketService } from './services/ticket.service';
import { NotificationService } from './services/notification.service';
import { RoleService } from './services/role.service'; // 🆕 AJOUTER CETTE IMPORT

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastNotificationComponent, LoadingSpinnerComponent, CommonModule],
  template: `
    <!-- Main App Content -->
    <router-outlet></router-outlet>
    
    <!-- Global Toast Notifications -->
    <app-toast-notification></app-toast-notification>
    
    <!-- Global Loading Spinner -->
    <app-loading-spinner
       [showGlobalLoading]="true"
      [showInlineLoading]="false"
      loadingMessage="Processing..."
    ></app-loading-spinner>
  `,
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit, OnDestroy {
  protected readonly title = signal('eHelp-Taza-angular');
  
  private authSubscription?: Subscription;
  private migrationDone = new Set<string>();
  private isBrowser: boolean;

  constructor(
    private authService: AuthService,
    private firebaseTicketService: FirebaseTicketService,
    private ticketService: TicketService,
    private notificationService: NotificationService,
    private roleService: RoleService, // 🆕 AJOUTER CETTE INJECTION
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    console.log('=== APP COMPONENT INIT ===');
    
    this.authSubscription = this.authService.currentUser$.subscribe(async (user) => {
      console.log('=== AUTH STATE CHANGE ===');
      console.log('User:', user?.email, 'UID:', user?.uid);
      
      if (user) {
        // 🆕 AJOUTER CETTE LIGNE - Initialiser les notifications pour l'utilisateur
        await this.initializeUserNotifications(user);
        
        // NETTOYER avant de réinitialiser
        this.firebaseTicketService.cleanup();
        
        // Petite attente pour éviter les conflits
        setTimeout(() => {
          this.firebaseTicketService.initializeTicketListeners(user);
          console.log('Listeners initialisés pour:', user.email);
        }, 100);
        
        // Migration
        if (this.isBrowser) {
          await this.migrateTicketsForUser(user);
        }
      } else {
        // 🆕 MODIFIER CETTE LIGNE - Nettoyage spécialisé au logout
        this.firebaseTicketService.cleanup();
        this.migrationDone.clear();
        this.notificationService.clearNotificationsOnLogout(); // 🆕 AJOUTER CETTE LIGNE
      }
    });
  }

  // 🆕 AJOUTER CETTE NOUVELLE MÉTHODE
  private async initializeUserNotifications(user: any): Promise<void> {
    try {
      console.log('🔔 Initialisation des notifications pour:', user.email);
      
      // Déterminer le rôle de l'utilisateur
      const userRole = user.role || this.roleService.determineUserRole(user.email);
      console.log('👤 Rôle utilisateur:', userRole);
      
      // Charger les notifications pour ce rôle
      this.notificationService.loadNotificationsForUser(userRole, user.email);
      
      // Obtenir le nombre de notifications non lues pour ce rôle
      const unreadCount = this.notificationService.getUnreadCountForRole(userRole);
      
      // Afficher une notification de bienvenue si nécessaire
      if (unreadCount > 0) {
        console.log(`📬 ${unreadCount} notifications non lues pour ${userRole}`);
        
        
      } else {
        console.log(`✅ Aucune notification non lue pour ${userRole}`);
      }
      
      // Log des informations de debug
      const notificationInfo = this.notificationService.getStoredNotificationsInfo();
      console.log('📊 Info notifications stockées:', notificationInfo);
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation des notifications:', error);
    }
  }

  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
    this.firebaseTicketService.cleanup();
  }

  // LE RESTE DE VOTRE CODE EXISTANT RESTE INCHANGÉ
  private async migrateTicketsForUser(user: any): Promise<void> {
    const migrationKey = `tickets-migrated-${user.uid}`;
    
    if (this.migrationDone.has(user.uid) || localStorage.getItem(migrationKey) === 'true') {
      console.log('Migration déjà effectuée pour cet utilisateur:', user.email);
      return;
    }

    try {
      console.log('Vérification des tickets à migrer pour:', user.email);
      
      this.ticketService.getTickets().subscribe({
        next: async (existingTickets) => {
          const userTickets = existingTickets.filter(ticket => 
            ticket.email === user.email || 
            ticket.fullName === `${user.firstName} ${user.lastName}`
          );

          if (userTickets.length > 0 && !this.migrationDone.has(user.uid)) {
            console.log(`${userTickets.length} tickets trouvés pour ${user.email}, début de la migration...`);
            
            try {
              await this.firebaseTicketService.migrateExistingTickets(userTickets);
              
              localStorage.setItem(migrationKey, 'true');
              this.migrationDone.add(user.uid);
              
              console.log('Migration terminée pour:', user.email);
              
              setTimeout(() => {
                this.notificationService.showSuccess(
                  'Migration terminée',
                  `${userTickets.length} de vos tickets ont été migrés`,
                  5000
                );
              }, 2000);
              
            } catch (error) {
              console.error('Erreur lors de la migration pour', user.email, ':', error);
              this.notificationService.showError(
                'Erreur de migration',
                'Impossible de migrer vos tickets.'
              );
            }
          } else {
            localStorage.setItem(migrationKey, 'true');
            this.migrationDone.add(user.uid);
            console.log('Aucun ticket à migrer pour:', user.email);
          }
        },
        error: (error) => {
          console.error('Erreur lors de la récupération des tickets existants:', error);
        }
      });
      
    } catch (error) {
      console.error('Erreur lors de la vérification de migration pour', user.email, ':', error);
    }
  }
}