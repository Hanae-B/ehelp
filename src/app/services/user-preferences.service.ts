import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface UserPreferences {
  // General Settings
  language: string;
  timezone: string;
  autoRefresh: boolean;
  defaultPage: string;
  
  // Theme & Appearance
  theme: 'light' | 'dark' | 'auto';
  fontSize: 'small' | 'medium' | 'large';
  compactMode: boolean;
  animations: boolean;
  
  // Notifications
  emailNotifications: {
    newTickets: boolean;
    ticketUpdates: boolean;
    assignments: boolean;
    reminders: boolean;
  };
  browserNotifications: {
    enabled: boolean;
    sound: boolean;
  };
  
  // Security
  rememberMe: boolean;
  autoLogout: boolean;
  twoFactorEnabled: boolean;
  
  // Table Preferences
  itemsPerPage: number;
  showRowNumbers: boolean;
  defaultStatus: string;
  defaultPriority: string;
  
  // Privacy
  profileVisibility: 'organization' | 'team' | 'private';
  telemetryEnabled: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class UserPreferencesService {
  private readonly STORAGE_KEY = 'helpdesk_user_preferences';
  
  private defaultPreferences: UserPreferences = {
    language: 'en',
    timezone: 'America/New_York',
    autoRefresh: true,
    defaultPage: '/overview',
    theme: 'light',
    fontSize: 'medium',
    compactMode: false,
    animations: true,
    emailNotifications: {
      newTickets: true,
      ticketUpdates: true,
      assignments: true,
      reminders: false
    },
    browserNotifications: {
      enabled: false,
      sound: true
    },
    rememberMe: true,
    autoLogout: false,
    twoFactorEnabled: false,
    itemsPerPage: 25,
    showRowNumbers: false,
    defaultStatus: '',
    defaultPriority: '',
    profileVisibility: 'organization',
    telemetryEnabled: false
  };

  private preferencesSubject = new BehaviorSubject<UserPreferences>(this.defaultPreferences);
  public preferences$ = this.preferencesSubject.asObservable();

  constructor() {
    this.loadPreferences();
  }

  /**
   * Load preferences from localStorage
   */
  private loadPreferences(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const preferences = JSON.parse(saved);
        // Merge with default preferences to ensure all fields exist
        const mergedPreferences = { ...this.defaultPreferences, ...preferences };
        this.preferencesSubject.next(mergedPreferences);
      }
    } catch (error) {
      console.warn('Error loading user preferences:', error);
      this.preferencesSubject.next(this.defaultPreferences);
    }
  }

  /**
   * Save preferences to localStorage
   */
  private savePreferences(preferences: UserPreferences): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  }

  /**
   * Get current preferences
   */
  getCurrentPreferences(): UserPreferences {
    return this.preferencesSubject.value;
  }

  /**
   * Update preferences (partial or complete)
   */
  updatePreferences(updates: Partial<UserPreferences>): void {
    const current = this.preferencesSubject.value;
    const updated = { ...current, ...updates };
    this.preferencesSubject.next(updated);
    this.savePreferences(updated);
  }

  /**
   * Update a specific preference
   */
  updatePreference<K extends keyof UserPreferences>(
    key: K, 
    value: UserPreferences[K]
  ): void {
    this.updatePreferences({ [key]: value } as Partial<UserPreferences>);
  }

  /**
   * Reset all preferences to defaults
   */
  resetPreferences(): void {
    this.preferencesSubject.next(this.defaultPreferences);
    this.savePreferences(this.defaultPreferences);
  }

  /**
   * Export preferences as JSON string
   */
  exportPreferences(): string {
    return JSON.stringify(this.preferencesSubject.value, null, 2);
  }

  /**
   * Import preferences from JSON string
   */
  importPreferences(preferencesJson: string): boolean {
    try {
      const preferences = JSON.parse(preferencesJson);
      const mergedPreferences = { ...this.defaultPreferences, ...preferences };
      this.preferencesSubject.next(mergedPreferences);
      this.savePreferences(mergedPreferences);
      return true;
    } catch (error) {
      console.error('Error importing preferences:', error);
      return false;
    }
  }

  /**
   * Apply theme settings to the DOM
   */
  applyTheme(): void {
    const preferences = this.getCurrentPreferences();
    const root = document.documentElement;
    
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else if (preferences.theme === 'light') {
      root.classList.remove('dark');
    } else { // auto
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', isDark);
    }

    // Apply font size
    root.classList.remove('text-sm', 'text-base', 'text-lg');
    switch (preferences.fontSize) {
      case 'small':
        root.classList.add('text-sm');
        break;
      case 'large':
        root.classList.add('text-lg');
        break;
      default:
        root.classList.add('text-base');
        break;
    }

    // Apply compact mode
    root.classList.toggle('compact-mode', preferences.compactMode);

    // Apply animations
    root.classList.toggle('no-animations', !preferences.animations);
  }

  /**
   * Check browser notification permission
   */
  async checkNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }
    return Notification.permission;
  }

  /**
   * Request browser notification permission
   */
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }
    
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      this.updatePreference('browserNotifications', {
        ...this.getCurrentPreferences().browserNotifications,
        enabled: false
      });
    }
    return permission;
  }
}