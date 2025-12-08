import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Technician {
  id: string;
  name: string;
  role: string;
  avatar: string;
  bgColor: string;
  status: 'available' | 'busy' | 'offline';
  assignedTickets: number;
  rating: number;
  email: string;
  department: string;
  phone?: string;
  joinedDate: Date;
  isOnline: boolean;
  specialties: string[];
}

@Injectable({
  providedIn: 'root'
})
export class TechnicianService {
  private techniciansSubject = new BehaviorSubject<Technician[]>([
    {
      id: 'tech-1',
      name: 'Sarah Wilson',
      role: 'Customer representative',
      avatar: 'assets/img/avatar1.png',
      bgColor: '#C8F1FF',
      status: 'available',
      assignedTickets: 4,
      rating: 4.8,
      email: 'sarah.wilson.ehelp.test@gmail.com',
      department: 'Customer Support',
      phone: '+212 6 12 34 56 78',
      joinedDate: new Date('2023-01-15'),
      isOnline: false,
      specialties: ['Customer Relations', 'Issue Resolution', 'Communication']
    },
    {
      id: 'tech-2',
      name: 'John Doe',
      role: 'Service supervisor',
      avatar: 'assets/img/avatar2.png',
      bgColor: '#FFF2B9',
      status: 'busy',
      assignedTickets: 5,
      rating: 4.9,
      email: 'john.doe.ehelp.test@gmail.com',
      department: 'Technical Support',
      phone: '+212 6 98 76 54 32',
      joinedDate: new Date('2022-08-20'),
      isOnline: false,
      specialties: ['Team Leadership', 'Network Issues', 'Hardware Support']
    },
    {
      id: 'tech-3',
      name: 'Mike Johnson',
      role: 'Client relations officer',
      avatar: 'assets/img/avatar3.png',
      bgColor: '#C8F1FF',
      status: 'available',
      assignedTickets: 2,
      rating: 4.7,
      email: 'mike.johnson.ehelp.test@gmail.com',
      department: 'Client Relations',
      phone: '+212 6 11 22 33 44',
      joinedDate: new Date('2023-03-10'),
      isOnline: true,
      specialties: ['Client Communication', 'Conflict Resolution', 'Account Management']
    },
    {
      id: 'tech-4',
      name: 'Jane Smith',
      role: 'Support team leader',
      avatar: 'assets/img/avatar4.png',
      bgColor: '#DAD0FC',
      status: 'available',
      assignedTickets: 1,
      rating: 4.6,
      email: 'jane.smith.ehelp.test@gmail.com',
      department: 'IT Support',
      phone: '+212 6 55 66 77 88',
      joinedDate: new Date('2022-11-05'),
      isOnline: true,
      specialties: ['Software Issues', 'System Administration', 'Team Management']
    }
  ]);

  public technicians$ = this.techniciansSubject.asObservable();

  constructor() {}

  getTechnicians(): Observable<Technician[]> {
    return this.technicians$;
  }

  getTechnicianById(id: string): Technician | undefined {
    return this.techniciansSubject.value.find(tech => tech.id === id);
  }

  getAvailableTechnicians(): Technician[] {
    return this.techniciansSubject.value.filter(tech => tech.status === 'available');
  }

  updateTechnicianStatus(techId: string, status: 'available' | 'busy' | 'offline'): void {
    const currentTechnicians = this.techniciansSubject.value;
    const updatedTechnicians = currentTechnicians.map(tech =>
      tech.id === techId ? { ...tech, status, isOnline: status !== 'offline' } : tech
    );
    this.techniciansSubject.next(updatedTechnicians);
  }

  assignTicketToTechnician(techId: string): void {
    const currentTechnicians = this.techniciansSubject.value;
    const updatedTechnicians = currentTechnicians.map(tech =>
      tech.id === techId ? { ...tech, assignedTickets: tech.assignedTickets + 1 } : tech
    );
    this.techniciansSubject.next(updatedTechnicians);
  }

  getTechnicianNames(): string[] {
    return this.techniciansSubject.value.map(tech => tech.name);
  }

  getTechnicianStats(): { total: number, available: number, busy: number, offline: number } {
    const technicians = this.techniciansSubject.value;
    return {
      total: technicians.length,
      available: technicians.filter(t => t.status === 'available').length,
      busy: technicians.filter(t => t.status === 'busy').length,
      offline: technicians.filter(t => t.status === 'offline').length
    };
  }
}