import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  expanded?: boolean;
}

interface SupportTicket {
  subject: string;
  message: string;
  category: string;
  priority: string;
}

@Component({
  selector: 'app-help-support',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-gray-50">
      <!-- Header -->
      <div class="bg-white shadow-sm border-b">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between items-center py-4">
            <div class="flex items-center space-x-4">
              <button
                (click)="goBack()"
                class="flex items-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                <i class="fas fa-arrow-left mr-2"></i>
                Back
              </button>
              <h1 class="text-2xl font-bold text-gray-900">Help & Support</h1>
            </div>
          </div>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <!-- Search Bar -->
        <div class="bg-white rounded-lg shadow-sm border p-4 mb-8">
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <i class="fas fa-search text-gray-400"></i>
            </div>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (input)="searchFAQs()"
              placeholder="Search help articles..."
              class="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
          
          <!-- Quick Actions -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <button
              (click)="activeSection = 'contact'"
              class="flex items-center p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <i class="fas fa-envelope text-blue-600 text-xl mr-3"></i>
              <div class="text-left">
                <h3 class="font-medium text-blue-900">Contact Support</h3>
                <p class="text-sm text-blue-700">Create a support ticket</p>
              </div>
            </button>
            
            <button
              (click)="activeSection = 'guide'"
              class="flex items-center p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
            >
              <i class="fas fa-book text-green-600 text-xl mr-3"></i>
              <div class="text-left">
                <h3 class="font-medium text-green-900">User Guide</h3>
                <p class="text-sm text-green-700">Learn how to use the app</p>
              </div>
            </button>
            
            <button
              (click)="activeSection = 'status'"
              class="flex items-center p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
            >
              <i class="fas fa-server text-orange-600 text-xl mr-3"></i>
              <div class="text-left">
                <h3 class="font-medium text-orange-900">Service Status</h3>
                <p class="text-sm text-orange-700">Check for incidents</p>
              </div>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          <!-- Sidebar Navigation -->
          <div class="lg:col-span-1">
            <nav class="bg-white rounded-lg shadow-sm border p-4 sticky top-8">
              <ul class="space-y-2">
                <li>
                  <button
                    (click)="activeSection = 'faq'"
                    [class]="getSectionClass('faq')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-question-circle mr-3"></i>
                    FAQ
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeSection = 'guide'"
                    [class]="getSectionClass('guide')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-book mr-3"></i>
                    User Guide
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeSection = 'contact'"
                    [class]="getSectionClass('contact')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-envelope mr-3"></i>
                    Contact Support
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeSection = 'status'"
                    [class]="getSectionClass('status')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-server mr-3"></i>
                    Service Status
                  </button>
                </li>
                <li>
                  <button
                    (click)="activeSection = 'downloads'"
                    [class]="getSectionClass('downloads')"
                    class="w-full text-left px-3 py-2 rounded-md transition-colors flex items-center"
                  >
                    <i class="fas fa-download mr-3"></i>
                    Downloads
                  </button>
                </li>
              </ul>
            </nav>
          </div>

          <!-- Content Area -->
          <div class="lg:col-span-3">
            
            <!-- FAQ Section -->
            <div *ngIf="activeSection === 'faq'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Frequently Asked Questions</h2>
              
              <!-- FAQ Categories -->
              <div class="flex flex-wrap gap-2 mb-6">
                <button
                  *ngFor="let category of faqCategories"
                  (click)="selectedFAQCategory = category"
                  [class]="selectedFAQCategory === category ? 'bg-blue-100 text-blue-700 border-blue-300' : 'bg-gray-100 text-gray-700 border-gray-300'"
                  class="px-3 py-1 rounded-full text-sm border hover:bg-blue-50 transition-colors"
                >
                  {{ category }}
                </button>
              </div>

              <!-- FAQ Items -->
              <div class="space-y-4">
                <div
                  *ngFor="let faq of getFilteredFAQs()"
                  class="border border-gray-200 rounded-lg"
                >
                  <button
                    (click)="toggleFAQ(faq.id)"
                    class="w-full text-left p-4 hover:bg-gray-50 transition-colors flex justify-between items-center"
                  >
                    <span class="font-medium">{{ faq.question }}</span>
                    <i
                      [class]="faq.expanded ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"
                      class="text-gray-400"
                    ></i>
                  </button>
                  <div
                    *ngIf="faq.expanded"
                    class="px-4 pb-4 text-gray-700 border-t"
                  >
                    <div [innerHTML]="faq.answer" class="pt-4"></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- User Guide Section -->
            <div *ngIf="activeSection === 'guide'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">User Guide</h2>
              
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="space-y-4">
                  <h3 class="text-lg font-medium">Getting Started</h3>
                  <div class="space-y-3">
                    <a href="#" class="block p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div class="flex items-center">
                        <i class="fas fa-user-plus text-blue-500 mr-3"></i>
                        <div>
                          <h4 class="font-medium">Create an Account</h4>
                          <p class="text-sm text-gray-600">How to sign up and configure your profile</p>
                        </div>
                      </div>
                    </a>
                    
                    <a href="#" class="block p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div class="flex items-center">
                        <i class="fas fa-cog text-green-500 mr-3"></i>
                        <div>
                          <h4 class="font-medium">Initial Setup</h4>
                          <p class="text-sm text-gray-600">Configure the application to your needs</p>
                        </div>
                      </div>
                    </a>
                    
                    <a href="#" class="block p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div class="flex items-center">
                        <i class="fas fa-ticket-alt text-orange-500 mr-3"></i>
                        <div>
                          <h4 class="font-medium">First Ticket</h4>
                          <p class="text-sm text-gray-600">Create and manage your first ticket</p>
                        </div>
                      </div>
                    </a>
                  </div>
                </div>

                <div class="space-y-4">
                  <h3 class="text-lg font-medium">Advanced Features</h3>
                  <div class="space-y-3">
                    <a href="#" class="block p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div class="flex items-center">
                        <i class="fas fa-filter text-purple-500 mr-3"></i>
                        <div>
                          <h4 class="font-medium">Filters and Search</h4>
                          <p class="text-sm text-gray-600">Use filters to organize your tickets</p>
                        </div>
                      </div>
                    </a>
                    
                    <a href="#" class="block p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div class="flex items-center">
                        <i class="fas fa-users text-red-500 mr-3"></i>
                        <div>
                          <h4 class="font-medium">Collaboration</h4>
                          <p class="text-sm text-gray-600">Work as a team on tickets</p>
                        </div>
                      </div>
                    </a>
                    
                    <a href="#" class="block p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div class="flex items-center">
                        <i class="fas fa-chart-bar text-indigo-500 mr-3"></i>
                        <div>
                          <h4 class="font-medium">Reports and Analytics</h4>
                          <p class="text-sm text-gray-600">Analyze your team's performance</p>
                        </div>
                      </div>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <!-- Contact Support Section -->
            <div *ngIf="activeSection === 'contact'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Contact Support</h2>
              
              <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <!-- Contact Form -->
                <div>
                  <form (ngSubmit)="submitSupportTicket()" class="space-y-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">
                        Subject *
                      </label>
                      <input
                        type="text"
                        [(ngModel)]="supportTicket.subject"
                        name="subject"
                        required
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Briefly describe your issue"
                      >
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">
                        Category *
                      </label>
                      <select
                        [(ngModel)]="supportTicket.category"
                        name="category"
                        required
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select a category</option>
                        <option value="technical">Technical Issue</option>
                        <option value="account">Account Issue</option>
                        <option value="feature">Feature Request</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">
                        Priority *
                      </label>
                      <select
                        [(ngModel)]="supportTicket.priority"
                        name="priority"
                        required
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select priority</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">
                        Description *
                      </label>
                      <textarea
                        [(ngModel)]="supportTicket.message"
                        name="message"
                        required
                        rows="6"
                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Describe your issue in detail..."
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      [disabled]="isSubmitting"
                      class="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      <i class="fas fa-paper-plane mr-2" *ngIf="!isSubmitting"></i>
                      <i class="fas fa-spinner fa-spin mr-2" *ngIf="isSubmitting"></i>
                      {{ isSubmitting ? 'Sending...' : 'Send Ticket' }}
                    </button>
                  </form>
                </div>

                <!-- Contact Info -->
                <div class="space-y-6">
                  <div>
                    <h3 class="text-lg font-medium mb-4">Other Contact Methods</h3>
                    
                    <div class="space-y-4">
                      <div class="flex items-center p-3 bg-gray-50 rounded-lg">
                        <i class="fas fa-envelope text-blue-500 mr-3"></i>
                        <div>
                          <p class="font-medium">Email</p>
                          <p class="text-sm text-gray-600">support@helpdesk.com</p>
                        </div>
                      </div>
                      
                      <div class="flex items-center p-3 bg-gray-50 rounded-lg">
                        <i class="fas fa-phone text-green-500 mr-3"></i>
                        <div>
                          <p class="font-medium">Phone</p>
                          <p class="text-sm text-gray-600">+1 (555) 123-4567</p>
                        </div>
                      </div>
                      
                      <div class="flex items-center p-3 bg-gray-50 rounded-lg">
                        <i class="fas fa-clock text-orange-500 mr-3"></i>
                        <div>
                          <p class="font-medium">Hours</p>
                          <p class="text-sm text-gray-600">Mon - Fri, 8 AM - 6 PM</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 class="text-lg font-medium mb-4">Response Times</h3>
                    <div class="space-y-2">
                      <div class="flex justify-between">
                        <span class="text-sm">Urgent:</span>
                        <span class="text-sm font-medium text-red-600">< 1 hour</span>
                      </div>
                      <div class="flex justify-between">
                        <span class="text-sm">High:</span>
                        <span class="text-sm font-medium text-orange-600">< 4 hours</span>
                      </div>
                      <div class="flex justify-between">
                        <span class="text-sm">Medium:</span>
                        <span class="text-sm font-medium text-yellow-600">< 24 hours</span>
                      </div>
                      <div class="flex justify-between">
                        <span class="text-sm">Low:</span>
                        <span class="text-sm font-medium text-green-600">< 72 hours</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Service Status Section -->
            <div *ngIf="activeSection === 'status'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Service Status</h2>
              
              <!-- Overall Status -->
              <div class="mb-8 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div class="flex items-center">
                  <i class="fas fa-check-circle text-green-500 text-xl mr-3"></i>
                  <div>
                    <h3 class="text-lg font-medium text-green-900">All Systems Operational</h3>
                    <p class="text-green-700">All our services are functioning normally</p>
                  </div>
                </div>
              </div>

              <!-- Service Components -->
              <div class="space-y-4">
                <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div class="flex items-center">
                    <div class="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                    <div>
                      <h4 class="font-medium">Web Application</h4>
                      <p class="text-sm text-gray-600">Main user interface</p>
                    </div>
                  </div>
                  <span class="text-green-600 font-medium">Operational</span>
                </div>

                <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div class="flex items-center">
                    <div class="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                    <div>
                      <h4 class="font-medium">API</h4>
                      <p class="text-sm text-gray-600">Backend data service</p>
                    </div>
                  </div>
                  <span class="text-green-600 font-medium">Operational</span>
                </div>

                <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div class="flex items-center">
                    <div class="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                    <div>
                      <h4 class="font-medium">Database</h4>
                      <p class="text-sm text-gray-600">Data storage</p>
                    </div>
                  </div>
                  <span class="text-green-600 font-medium">Operational</span>
                </div>

                <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div class="flex items-center">
                    <div class="w-3 h-3 bg-yellow-500 rounded-full mr-3"></div>
                    <div>
                      <h4 class="font-medium">Email Notifications</h4>
                      <p class="text-sm text-gray-600">Email sending service</p>
                    </div>
                  </div>
                  <span class="text-yellow-600 font-medium">Degraded</span>
                </div>
              </div>

              <!-- Recent Incidents -->
              <div class="mt-8">
                <h3 class="text-lg font-medium mb-4">Recent Incidents</h3>
                <div class="space-y-4">
                  <div class="p-4 border border-gray-200 rounded-lg">
                    <div class="flex items-center justify-between mb-2">
                      <h4 class="font-medium">Scheduled Maintenance - Email Notifications</h4>
                      <span class="text-xs text-gray-500">2 hours ago</span>
                    </div>
                    <p class="text-sm text-gray-600 mb-2">
                      Maintenance on email sending service to improve performance.
                    </p>
                    <span class="inline-block px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                      In Progress
                    </span>
                  </div>

                  <div class="p-4 border border-gray-200 rounded-lg">
                    <div class="flex items-center justify-between mb-2">
                      <h4 class="font-medium">Resolved - Slow Loading</h4>
                      <span class="text-xs text-gray-500">Yesterday at 2:30 PM</span>
                    </div>
                    <p class="text-sm text-gray-600 mb-2">
                      Performance issue resolved on user interface.
                    </p>
                    <span class="inline-block px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      Resolved
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Downloads Section -->
            <div *ngIf="activeSection === 'downloads'" class="bg-white rounded-lg shadow-sm border p-6">
              <h2 class="text-xl font-semibold mb-6">Downloads</h2>
              
              <div class="space-y-6">
                <!-- Documentation -->
                <div>
                  <h3 class="text-lg font-medium mb-4">Documentation</h3>
                  <div class="space-y-3">
                    <div class="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div class="flex items-center">
                        <i class="fas fa-file-pdf text-red-500 text-xl mr-3"></i>
                        <div>
                          <h4 class="font-medium">Complete User Guide</h4>
                          <p class="text-sm text-gray-600">Complete documentation (PDF - 2.5 MB)</p>
                        </div>
                      </div>
                      <button class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                        <i class="fas fa-download mr-2"></i>
                        Download
                      </button>
                    </div>

                    <div class="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div class="flex items-center">
                        <i class="fas fa-file-alt text-blue-500 text-xl mr-3"></i>
                        <div>
                          <h4 class="font-medium">Quick Start Guide</h4>
                          <p class="text-sm text-gray-600">Quick start guide (PDF - 0.8 MB)</p>
                        </div>
                      </div>
                      <button class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                        <i class="fas fa-download mr-2"></i>
                        Download
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Templates -->
                <div class="border-t pt-6">
                  <h3 class="text-lg font-medium mb-4">Templates</h3>
                  <div class="space-y-3">
                    <div class="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div class="flex items-center">
                        <i class="fas fa-file-excel text-green-500 text-xl mr-3"></i>
                        <div>
                          <h4 class="font-medium">Bug Report Template</h4>
                          <p class="text-sm text-gray-600">Excel template for reporting bugs (XLSX - 0.3 MB)</p>
                        </div>
                      </div>
                      <button class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                        <i class="fas fa-download mr-2"></i>
                        Download
                      </button>
                    </div>

                    <div class="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div class="flex items-center">
                        <i class="fas fa-file-word text-blue-600 text-xl mr-3"></i>
                        <div>
                          <h4 class="font-medium">Feature Request Template</h4>
                          <p class="text-sm text-gray-600">Word template for new features (DOCX - 0.2 MB)</p>
                        </div>
                      </div>
                      <button class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                        <i class="fas fa-download mr-2"></i>
                        Download
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Mobile App -->
                <div class="border-t pt-6">
                  <h3 class="text-lg font-medium mb-4">Mobile App</h3>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="flex items-center p-4 bg-gray-50 rounded-lg">
                      <i class="fab fa-apple text-2xl mr-4"></i>
                      <div class="flex-1">
                        <h4 class="font-medium">iOS App</h4>
                        <p class="text-sm text-gray-600">Compatible iOS 12+</p>
                      </div>
                      <button class="bg-black text-white px-4 py-2 rounded-md hover:bg-gray-800 transition-colors">
                        App Store
                      </button>
                    </div>

                    <div class="flex items-center p-4 bg-gray-50 rounded-lg">
                      <i class="fab fa-google-play text-2xl mr-4"></i>
                      <div class="flex-1">
                        <h4 class="font-medium">Android App</h4>
                        <p class="text-sm text-gray-600">Compatible Android 7+</p>
                      </div>
                      <button class="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors">
                        Play Store
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .section-active {
      @apply bg-blue-100 text-blue-700;
    }
    .section-inactive {
      @apply text-gray-600 hover:text-gray-900 hover:bg-gray-100;
    }
  `]
})
export class HelpSupportComponent implements OnInit {
  activeSection: string = 'faq';
  searchQuery: string = '';
  selectedFAQCategory: string = 'All';
  isSubmitting: boolean = false;

  supportTicket: SupportTicket = {
    subject: '',
    message: '',
    category: '',
    priority: ''
  };

  faqCategories: string[] = ['All', 'Account', 'Tickets', 'Technical'];

  faqs: FAQ[] = [
    {
      id: '1',
      question: 'How do I create a new ticket?',
      answer: `
        <p>To create a new ticket:</p>
        <ol class="list-decimal list-inside mt-2 space-y-1">
          <li>Click the "New Ticket" button in the navigation bar</li>
          <li>Fill out the form with all necessary information</li>
          <li>Select the appropriate category and priority</li>
          <li>Add a detailed description of the problem</li>
          <li>Click "Create Ticket"</li>
        </ol>
      `,
      category: 'Tickets'
    },
    {
      id: '2',
      question: 'How do I change my password?',
      answer: `
        <p>To change your password:</p>
        <ol class="list-decimal list-inside mt-2 space-y-1">
          <li>Go to Settings > Security</li>
          <li>Click "Change Password"</li>
          <li>Enter your current password</li>
          <li>Enter and confirm your new password</li>
          <li>Click "Update"</li>
        </ol>
        <p class="mt-2 text-sm text-orange-600">Note: This option is only available for email accounts.</p>
      `,
      category: 'Account'
    },
    {
      id: '3',
      question: 'Why am I not receiving email notifications?',
      answer: `
        <p>Check the following:</p>
        <ul class="list-disc list-inside mt-2 space-y-1">
          <li>Your notification settings in Settings > Notifications</li>
          <li>Your spam/junk mail folder</li>
          <li>That your email address is correct in your profile</li>
          <li>Our address is not blocked by your email provider</li>
        </ul>
        <p class="mt-2">If the problem persists, contact our technical support.</p>
      `,
      category: 'Technical'
    },
    {
      id: '4',
      question: 'How do I pin an important ticket?',
      answer: `
        <p>To pin a ticket:</p>
        <ol class="list-decimal list-inside mt-2 space-y-1">
          <li>In the ticket list, click the pin icon next to the ticket</li>
          <li>The ticket will appear highlighted and displayed first</li>
          <li>You can pin up to 3 tickets maximum</li>
          <li>To unpin, click the pin icon again</li>
        </ol>
      `,
      category: 'Tickets'
    },
    {
      id: '5',
      question: 'What should I do if my account is locked?',
      answer: `
        <p>If your account is locked:</p>
        <ul class="list-disc list-inside mt-2 space-y-1">
          <li>Wait 15 minutes and try logging in again</li>
          <li>Check that you're using the correct credentials</li>
          <li>Use the "Forgot Password" feature if necessary</li>
          <li>Contact support if the problem persists</li>
        </ul>
      `,
      category: 'Account'
    },
    {
      id: '6',
      question: 'How do I use search filters?',
      answer: `
        <p>Filters help you quickly find tickets:</p>
        <ul class="list-disc list-inside mt-2 space-y-1">
          <li>Click the "Filter" button in the search bar</li>
          <li>Select desired criteria (status, category, etc.)</li>
          <li>Use date filters for a specific time period</li>
          <li>Combine multiple filters to refine your search</li>
          <li>Use "Reset" to clear all filters</li>
        </ul>
      `,
      category: 'Tickets'
    }
  ];

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Initialize component
  }

  getSectionClass(section: string): string {
    return this.activeSection === section ? 'section-active' : 'section-inactive';
  }

  searchFAQs(): void {
    // Filter FAQs based on search query
    // This is handled in getFilteredFAQs()
  }

  getFilteredFAQs(): FAQ[] {
    let filtered = this.faqs;

    // Filter by category
    if (this.selectedFAQCategory !== 'All') {
      filtered = filtered.filter(faq => faq.category === this.selectedFAQCategory);
    }

    // Filter by search query
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(faq => 
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query)
      );
    }

    return filtered;
  }

  toggleFAQ(faqId: string): void {
    const faq = this.faqs.find(f => f.id === faqId);
    if (faq) {
      faq.expanded = !faq.expanded;
    }
  }

  async submitSupportTicket(): Promise<void> {
    if (!this.supportTicket.subject || !this.supportTicket.message || 
        !this.supportTicket.category || !this.supportTicket.priority) {
      this.notificationService.showError('Error', 'Please fill in all required fields');
      return;
    }

    this.isSubmitting = true;
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      this.notificationService.showSuccess(
        'Ticket created', 
        'Your support ticket has been created successfully. We will respond as soon as possible.'
      );
      
      // Reset form
      this.supportTicket = {
        subject: '',
        message: '',
        category: '',
        priority: ''
      };
      
    } catch (error) {
      this.notificationService.showError('Error', 'Error creating ticket');
    } finally {
      this.isSubmitting = false;
    }
  }

  goBack(): void {
    this.router.navigate(['/overview']);
  }
}