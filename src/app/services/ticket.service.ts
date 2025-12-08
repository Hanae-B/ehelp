import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { NotificationService } from './notification.service';
import { LoadingService } from './loading.service';

export interface Ticket {
  id: string;
  priority: string;
  fullName: string;
  email: string;
  division: string;
  category: string;
  created: string;
  status: string;
  assignedTo?: string;
  date: Date;
  isPinned?: boolean;
  title?: string;
  issue?: string;
  attachments?: File[];
  requestBy?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TicketService {
    
  private ticketsSubject = new BehaviorSubject<Ticket[]>([
    {
      id: 'ABC34',
      priority: '',
      fullName: 'Ahmed Benali',
      email: 'ahmed.benali@gov.ma',
      division: 'IT',
      category: 'Computer hardware',
      created: '30 min ago',
      status: 'New',
      assignedTo: '',
      date: new Date('2025-08-14T09:30:00'),
      isPinned: false
    },
    {
      id: 'HIJ56',
      priority: '',
      fullName: 'Soukaina Alami',
      email: 'soukaina.alami@gov.ma',
      division: 'RH',
      category: 'HR',
      created: '3 min ago',
      status: 'New',
      assignedTo: '',
      date: new Date('2025-08-14T10:30:00'),
      isPinned: false
    },
    {
      id: 'DEF56',
      priority: '',
      fullName: 'Nadia Bennani',
      email: 'nadia.bennani@gov.ma',
      division: 'RH',
      category: 'Software',
      created: '1 hour ago',
      status: 'New',
      assignedTo: '',
      date: new Date('2025-08-14T09:00:00'),
      isPinned: false
    },
    
    {
      id: 'MNO12',
      priority: 'High',
      fullName: 'Karim Kettani',
      email: 'karim.kettani@gov.ma',
      division: 'Communication',
      category: 'Software',
      created: '2 hour ago',
      status: 'Open',
      assignedTo: 'Sarah Wilson',
      date: new Date('2025-08-14T08:00:00'),
      isPinned: false
    },
    {
      id: 'GHI78',
      priority: 'Medium',
      fullName: 'Mustapha Sabri',
      email: 'mustapha.sabri@gov.ma',
      division: 'Logistique',
      category: 'Computer hardware',
      created: '2 hour ago',
      status: 'Open',
      assignedTo: 'John Doe',
      date: new Date('2025-08-14T08:00:00'),
      isPinned: false
    },
    {
      id: 'STU56',
      priority: 'Low',
      fullName: 'Fatima Zahra El Amrani',
      email: 'fatima.elamrani@gov.ma',
      division: 'IT',
      category: 'Computer hardware',
      created: '6 hour ago',
      status: 'Closed',
      assignedTo: 'Jane Smith',
      date: new Date('2025-08-14T04:00:00'),
      isPinned: false
    },
    {
      id: 'VWX78',
      priority: 'High',
      fullName: 'Barton Alice',
      email: 'olivia@gmail.com',
      division: 'IT',
      category: 'Computer hardware',
      created: '3 hour ago',
      status: 'In Progress',
      assignedTo: 'Mike Johnson',
      date: new Date('2025-08-14T07:00:00'),
      isPinned: false
    },
    {
      id: 'YZA90',
      priority: 'Medium',
      fullName: 'Aicha Tazi',
      email: 'aicha.tazi@gov.ma',
      division: 'IT',
      category: 'Network',
      created: '3 hour ago',
      status: 'In Progress',
      assignedTo: 'Sarah Wilson',
      date: new Date('2025-08-14T07:00:00'),
      isPinned: false
    },
    {
      id: 'PQR34',
      priority: 'Low',
      fullName: 'Rachid Fassi',
      email: 'rachid.fassi@gov.ma',
      division: 'RH',
      category: 'Software',
      created: '4 hour ago',
      status: 'In Progress',
      assignedTo: 'John Doe',
      date: new Date('2025-08-14T06:00:00'),
      isPinned: false
    },
    {
      id: 'BCD12',
      priority: 'High',
      fullName: 'Houda Sekkat',
      email: 'houda.sekkat@gov.ma',
      division: 'Technique',
      category: 'Computer hardware',
      created: '5 hour ago',
      status: 'Closed',
      assignedTo: 'Sarah Wilson',
      date: new Date('2025-08-14T05:00:00'),
      isPinned: false
    },
    {
      id: 'FEG34',
      priority: 'Low',
      fullName: 'Brahim Ouali',
      email: 'brahim.ouali@gov.ma',
      division: 'Logistique',
      category: 'Network',
      created: '8 hour ago',
      status: 'Closed',
      assignedTo: 'Mike Johnson',
      date: new Date('2025-08-14T02:00:00'),
      isPinned: false
    },
    {
      id: 'KLM78',
      priority: 'High',
      fullName: 'Omar Bennani',
      email: 'omar.bennani@gov.ma',
      division: 'IT',
      category: 'Network',
      created: '1 day ago',
      status: 'Closed',
      assignedTo: 'John Doe',
      date: new Date('2025-08-13T10:00:00'),
      isPinned: false
    },
    {
      id: 'NOP90',
      priority: 'Low',
      fullName: 'Laila Chakir',
      email: 'laila.chakir@gov.ma',
      division: 'Finance',
      category: 'Software',
      created: '2 days ago',
      status: 'archived',
      assignedTo: 'Sarah Wilson',
      date: new Date('2025-08-12T14:00:00'),
      isPinned: false
    },
    {
      id: 'QRS12',
      priority: 'Medium',
      fullName: 'Youssef Filali',
      email: 'youssef.filali@gov.ma',
      division: 'Communication',
      category: 'Computer hardware',
      created: '3 days ago',
      status: 'archived',
      assignedTo: 'Mike Johnson',
      date: new Date('2025-08-11T16:00:00'),
      isPinned: false
    }
  ]);

  public tickets$ = this.ticketsSubject.asObservable();

  private requestorEmailMap: { [key: string]: string } = {
    'Ahmed Benali': 'ahmed.benali@gov.ma',
    'Nadia Bennani': 'nadia.bennani@gov.ma',
    'Zineb Essaadi': 'zineb.essaadi@gov.ma',
    'Karim Kettani': 'karim.kettani@gov.ma',
    'Mustapha Sabri': 'mustapha.sabri@gov.ma',
    'Fatima Zahra El Amrani': 'fatima.elamrani@gov.ma',
    'Aicha Tazi': 'aicha.tazi@gov.ma',
    'Rachid Fassi': 'rachid.fassi@gov.ma',
    'Houda Sekkat': 'houda.sekkat@gov.ma',
    'Brahim Ouali': 'brahim.ouali@gov.ma'
  };

  constructor(
    private notificationService: NotificationService,
    private loadingService: LoadingService
  ) { }

  getTickets(): Observable<Ticket[]> {
    return this.tickets$;
  }

  async addTicket(ticketData: any): Promise<string> {
    this.loadingService.quickStart('ticket-creation');
    
    try {
      // Délai ultra-court pour feedback visuel
      await new Promise(resolve => setTimeout(resolve, 20));
      
      const currentTickets = this.ticketsSubject.value;
      const newId = this.generateTicketId();
      
      const newTicket: Ticket = {
        id: newId,
        priority: '',
        fullName: ticketData.requestBy,
        email: this.requestorEmailMap[ticketData.requestBy] || 'unknown@gov.ma',
        division: ticketData.division,
        category: ticketData.category,
        created: 'Just now',
        status: 'New',
        assignedTo: undefined,
        date: new Date(),
        isPinned: false,
        title: ticketData.title,
        issue: ticketData.issue,
        attachments: ticketData.attachments || [],
        requestBy: ticketData.requestBy
      };

      const updatedTickets = [newTicket, ...currentTickets];
      this.ticketsSubject.next(updatedTickets);
      
      this.notificationService.addNotification({
        type: 'success',
        title: 'New Ticket Created',
        message: `${ticketData.requestBy} created ticket ${newId}`,
        ticketId: newId,
        userFrom: ticketData.requestBy,
        duration: 3000
      });
      
      return newId;
      
    } catch (error) {
      this.notificationService.showError(
        'Error Creating Ticket',
        'Could not create ticket. Please try again.'
      );
      throw error;
    } finally {
      this.loadingService.quickStop('ticket-creation');
    }
  }

  // SOLUTION AVEC LOADING ULTRA-RAPIDE (10ms)
  // SOLUTION OPTIMISÉE - Suppression rapide sans délai artificiel
async deleteTicket(ticketId: string): Promise<void> {
  this.loadingService.startTicketDeletion(ticketId);
  
  try {
    // ✅ SUPPRIMÉ le délai artificiel qui causait des problèmes
    // await new Promise(resolve => setTimeout(resolve, 1));
    
    const currentTickets = this.ticketsSubject.value;
    const ticketToDelete = currentTickets.find(t => t.id === ticketId);
    
    if (!ticketToDelete) {
      throw new Error('Ticket not found');
    }
    
    // Suppression immédiate du ticket
    const updatedTickets = currentTickets.filter(ticket => ticket.id !== ticketId);
    this.ticketsSubject.next(updatedTickets);
    
    this.notificationService.showInfo(
  'Ticket supprimé',
  `Le ticket ${ticketId} a été supprimé avec succès`,
  4000
);
    
  } catch (error) {
    this.notificationService.showError(
      'Error Deleting Ticket',
      `Could not delete ticket ${ticketId}. Please try again.`
    );
    throw error;
  } finally {
    // Arrêter le loading immédiatement
    this.loadingService.stopTicketDeletion(ticketId);
  }
}

  async assignTechnician(ticketId: string, technicianName: string): Promise<void> {
    this.loadingService.quickStart(`assign-${ticketId}`);
    
    try {
      // Délai minimal de 5ms
      await new Promise(resolve => setTimeout(resolve, 5));
      
      await this.updateTicket(ticketId, { 
        assignedTo: technicianName,
        status: 'Open'
      });
      
      this.notificationService.showSuccess(
        'Technician Assigned',
        `Ticket ${ticketId} assigned to ${technicianName}`,
        2000
      );
      
    } catch (error) {
      this.notificationService.showError(
        'Assignment Failed',
        `Could not assign ticket ${ticketId}`
      );
      throw error;
    } finally {
      this.loadingService.quickStop(`assign-${ticketId}`);
    }
  }

  async setPriority(ticketId: string, priority: string): Promise<void> {
    this.loadingService.quickStart(`priority-${ticketId}`);
    
    try {
      // Délai minimal de 5ms
      await new Promise(resolve => setTimeout(resolve, 5));
      
      await this.updateTicket(ticketId, { priority });
      
      this.notificationService.showInfo(
        'Priority Set',
        `Ticket ${ticketId} priority set to ${priority}`,
        2000
      );
      
    } catch (error) {
      this.notificationService.showError(
        'Priority Update Failed',
        `Could not set priority for ticket ${ticketId}`
      );
      throw error;
    } finally {
      this.loadingService.quickStop(`priority-${ticketId}`);
    }
  }

  async updateTicket(ticketId: string, updates: Partial<Ticket>): Promise<void> {
    const needsLoading = updates.status || updates.assignedTo;
    
    if (needsLoading) {
      this.loadingService.quickStart(`update-${ticketId}`);
    }
    
    try {
      // Délai ultra-minimal si loading activé
      if (needsLoading) {
        await new Promise(resolve => setTimeout(resolve, 5));
      }
      
      const currentTickets = this.ticketsSubject.value;
      const updatedTickets = currentTickets.map(ticket => 
        ticket.id === ticketId ? { ...ticket, ...updates } : ticket
      );
      this.ticketsSubject.next(updatedTickets);
      
      if (updates.isPinned !== undefined) {
        this.notificationService.showInfo(
  updates.isPinned ? 'Ticket épinglé' : 'Ticket désépinglé',
  `Le ticket ${ticketId} a été ${updates.isPinned ? 'épinglé' : 'désépinglé'}`,
  3000
);
      }
      
      if (updates.status) {
        this.notificationService.showInfo(
          'Status Updated',
          `Ticket ${ticketId} status: ${updates.status}`,
          2000
        );
      }
      
      if (updates.assignedTo) {
        this.notificationService.showInfo(
          'Technician Assigned',
          `Ticket ${ticketId} assigned to ${updates.assignedTo}`,
          2000
        );
      }
      
      if (updates.priority) {
        this.notificationService.showInfo(
          'Priority Set',
          `Ticket ${ticketId} priority: ${updates.priority}`,
          2000
        );
      }
      
    } catch (error) {
      this.notificationService.showError(
        'Update Failed',
        `Could not update ticket ${ticketId}`
      );
      throw error;
    } finally {
      if (needsLoading) {
        this.loadingService.quickStop(`update-${ticketId}`);
      }
    }
  }

  getTicketById(id: string): Ticket | undefined {
    return this.ticketsSubject.value.find(ticket => ticket.id === id);
  }

  getUnassignedTickets(): Ticket[] {
    return this.ticketsSubject.value.filter(ticket => !ticket.assignedTo);
  }

  getTicketsWithoutPriority(): Ticket[] {
    return this.ticketsSubject.value.filter(ticket => !ticket.priority);
  }

  getTicketStats(): { unassigned: number, noPriority: number, total: number } {
    const tickets = this.ticketsSubject.value;
    return {
      unassigned: tickets.filter(t => !t.assignedTo).length,
      noPriority: tickets.filter(t => !t.priority).length,
      total: tickets.length
    };
  }

  private generateTicketId(): string {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    
    let result = '';
    for (let i = 0; i < 3; i++) {
      result += letters.charAt(Math.floor(Math.random() * letters.length));
    }
    for (let i = 0; i < 2; i++) {
      result += numbers.charAt(Math.floor(Math.random() * numbers.length));
    }
    
    const existingTickets = this.ticketsSubject.value;
    if (existingTickets.some(ticket => ticket.id === result)) {
      return this.generateTicketId();
    }
    
    return result;
  }


  
}