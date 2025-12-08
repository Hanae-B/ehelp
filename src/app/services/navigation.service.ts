import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {

  constructor(private router: Router) { }

  // Navigation vers la liste des tickets
  goToTickets(): void {
    this.router.navigate(['/tickets']);
  }

  // Navigation vers la création de ticket
  goToCreateTicket(): void {
    this.router.navigate(['/creationticket']);
  }

  // Navigation vers l'overview
  goToOverview(): void {
    this.router.navigate(['/overview']);
  }

  // Navigation vers la page de login
  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  // Navigation avec paramètres
  goToTicketDetails(ticketId: string): void {
    this.router.navigate(['/ticket-details', ticketId]);
  }

  // Navigation avec confirmation
  goToWithConfirmation(route: string, message: string): void {
    if (confirm(message)) {
      this.router.navigate([route]);
    }
  }

  // Obtenir l'URL actuelle
  getCurrentRoute(): string {
    return this.router.url;
  }

  // Vérifier si on est sur une route spécifique
  isCurrentRoute(route: string): boolean {
    return this.router.url === route;
  }
}