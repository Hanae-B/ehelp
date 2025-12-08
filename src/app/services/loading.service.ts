import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface LoadingState {
  [key: string]: boolean;
}

export interface TicketOperations {
  deletions: { [ticketId: string]: boolean };
  updates: { [ticketId: string]: boolean };
}

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private loadingSubject = new BehaviorSubject<LoadingState>({});
  public loading$ = this.loadingSubject.asObservable();

  private loadingCountSubject = new BehaviorSubject<number>(0);
  public loadingCount$ = this.loadingCountSubject.asObservable();

  private ticketOperationsSubject = new BehaviorSubject<TicketOperations>({
    deletions: {},
    updates: {}
  });
  public ticketOperations$ = this.ticketOperationsSubject.asObservable();

  constructor() {}

  // Démarrer le loading pour une action spécifique
  startLoading(key: string = 'global'): void {
    const currentState = this.loadingSubject.value;
    const wasLoading = currentState[key];
    
    if (!wasLoading) {
      const newState = { ...currentState, [key]: true };
      this.loadingSubject.next(newState);
      this.incrementLoadingCount();
      console.log(`Loading started for: ${key}`);
    }
  }

  // Arrêter le loading pour une action spécifique
  stopLoading(key: string = 'global'): void {
    const currentState = this.loadingSubject.value;
    const wasLoading = currentState[key];
    
    if (wasLoading) {
      const newState = { ...currentState };
      delete newState[key];
      this.loadingSubject.next(newState);
      this.decrementLoadingCount();
      console.log(`Loading stopped for: ${key}`);
    }
  }

  // Vérifier si une action spécifique est en cours de loading
  isLoading(key: string = 'global'): boolean {
    return this.loadingSubject.value[key] || false;
  }

  // Vérifier s'il y a un loading global
  isAnyLoading(): boolean {
    return this.loadingCountSubject.value > 0;
  }

  // Obtenir l'état de tous les loadings
  getAllLoadingStates(): LoadingState {
    return this.loadingSubject.value;
  }

  // Arrêter tous les loadings
  stopAllLoading(): void {
    this.loadingSubject.next({});
    this.loadingCountSubject.next(0);
    this.ticketOperationsSubject.next({
      deletions: {},
      updates: {}
    });
    console.log('All loading stopped');
  }

  // Wrapper pour exécuter une fonction avec loading automatique (instantané)
  async withLoading<T>(
    key: string,
    fn: () => Promise<T>
  ): Promise<T> {
    this.startLoading(key);
    try {
      return await fn();
    } finally {
      this.stopLoading(key);
    }
  }

  // Wrapper pour les observables avec loading (instantané)
  withLoadingObservable<T>(key: string) {
    return {
      next: (value: T) => {
        this.stopLoading(key);
        return value;
      },
      error: (error: any) => {
        this.stopLoading(key);
        throw error;
      },
      subscribe: () => {
        this.startLoading(key);
      }
    };
  }

  // Gestion spécifique des suppressions de tickets (avec tracking dédié)
  startTicketDeletion(ticketId: string): void {
    const currentState = this.ticketOperationsSubject.value;
    this.ticketOperationsSubject.next({
      ...currentState,
      deletions: {
        ...currentState.deletions,
        [ticketId]: true
      }
    });
    this.startLoading(`ticket-deletion-${ticketId}`);
  }

  stopTicketDeletion(ticketId: string): void {
    const currentState = this.ticketOperationsSubject.value;
    const newDeletions = { ...currentState.deletions };
    delete newDeletions[ticketId];
    
    this.ticketOperationsSubject.next({
      ...currentState,
      deletions: newDeletions
    });
    this.stopLoading(`ticket-deletion-${ticketId}`);
  }

  // Gestion spécifique des mises à jour de tickets (avec tracking dédié)
  startTicketUpdate(ticketId: string): void {
    const currentState = this.ticketOperationsSubject.value;
    this.ticketOperationsSubject.next({
      ...currentState,
      updates: {
        ...currentState.updates,
        [ticketId]: true
      }
    });
    this.startLoading(`ticket-update-${ticketId}`);
  }

  stopTicketUpdate(ticketId: string): void {
    const currentState = this.ticketOperationsSubject.value;
    const newUpdates = { ...currentState.updates };
    delete newUpdates[ticketId];
    
    this.ticketOperationsSubject.next({
      ...currentState,
      updates: newUpdates
    });
    this.stopLoading(`ticket-update-${ticketId}`);
  }

  // Méthodes prédéfinies pour les actions communes
  startTicketCreation(): void {
    this.startLoading('ticket-creation');
  }

  stopTicketCreation(): void {
    this.stopLoading('ticket-creation');
  }

  startDataLoading(): void {
    this.startLoading('data-loading');
  }

  stopDataLoading(): void {
    this.stopLoading('data-loading');
  }

  // Vérifications spécifiques
  
  isTicketCreationLoading(): boolean {  
    return this.isLoading('ticket-creation');
  }

  isTicketDeletionLoading(ticketId: string): boolean {
    return this.ticketOperationsSubject.value.deletions[ticketId] || false;
  }

  isTicketUpdateLoading(ticketId: string): boolean {
    return this.ticketOperationsSubject.value.updates[ticketId] || false;
  }

  isDataLoading(): boolean {
    return this.isLoading('data-loading');
  }

  // Méthodes optimisées pour performance maximale
  quickStart(key: string): void {
    const currentState = this.loadingSubject.value;
    if (!currentState[key]) {
      currentState[key] = true;
      this.loadingSubject.next(currentState);
      this.loadingCountSubject.next(this.loadingCountSubject.value + 1);
    }
  }

  quickStop(key: string): void {
    const currentState = this.loadingSubject.value;
    if (currentState[key]) {
      delete currentState[key];
      this.loadingSubject.next(currentState);
      this.loadingCountSubject.next(Math.max(0, this.loadingCountSubject.value - 1));
    }
  }
  getCurrentLoadingStates(): LoadingState {
    return this.loadingSubject.value;
  }

  getCurrentTicketOperations(): TicketOperations {
    return this.ticketOperationsSubject.value;
  }

  // Méthodes privées pour gérer le compteur (optimisées depuis la version 2)
  private incrementLoadingCount(): void {
    const currentCount = this.loadingCountSubject.value;
    this.loadingCountSubject.next(currentCount + 1);
  }

  private decrementLoadingCount(): void {
    const currentCount = this.loadingCountSubject.value;
    this.loadingCountSubject.next(Math.max(0, currentCount - 1));
  }




}