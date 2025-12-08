import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Firestore, doc, updateDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-email-verification',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div class="sm:mx-auto sm:w-full sm:max-w-md">
        <div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          
          <!-- Icon -->
          <div class="flex justify-center mb-6">
            <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <svg class="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
              </svg>
            </div>
          </div>

          <div class="text-center">
            <h2 class="text-2xl font-bold text-gray-900 mb-4">
              Vérifiez votre email
            </h2>
            <p class="text-gray-600 mb-6">
              Un email de vérification a été envoyé à<br>
              <strong>{{ userEmail }}</strong>
            </p>
            <p class="text-sm text-gray-500 mb-8">
              Cliquez sur le lien dans l'email pour vérifier votre compte, puis revenez ici pour continuer.
            </p>
          </div>

          <!-- Actions -->
          <div class="space-y-4">
            <button
              (click)="checkEmailVerification()"
              [disabled]="isChecking"
              class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <span *ngIf="!isChecking">J'ai vérifié mon email</span>
              <span *ngIf="isChecking" class="flex items-center">
                <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Vérification...
              </span>
            </button>

            <button
              (click)="resendVerificationEmail()"
              [disabled]="isResending || cooldown > 0"
              class="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <span *ngIf="!isResending && cooldown === 0">Renvoyer l'email</span>
              <span *ngIf="isResending">Envoi en cours...</span>
              <span *ngIf="cooldown > 0">Attendre {{ cooldown }}s</span>
            </button>

            <div class="text-center">
              <button
                (click)="goToLogin()"
                class="text-sm text-blue-600 hover:text-blue-800"
              >
                Retour à la connexion
              </button>
            </div>
          </div>

          <!-- Error Message -->
          <div *ngIf="errorMessage" class="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
            {{ errorMessage }}
          </div>

          <!-- Success Message -->
          <div *ngIf="successMessage" class="mt-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded text-sm">
            {{ successMessage }}
          </div>
        </div>
      </div>
    </div>
  `
})
export class EmailVerificationComponent implements OnInit {
  userEmail: string = '';
  isChecking: boolean = false;
  isResending: boolean = false;
  cooldown: number = 0;
  errorMessage: string = '';
  successMessage: string = '';

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router,
    private firestore: Firestore // ✅ ajoute cette ligne
  ) {}

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      this.userEmail = currentUser.email;
    } else {
      // Si pas d'utilisateur, rediriger vers login
      this.router.navigate(['/login']);
    }
  }

  

  async checkEmailVerification(): Promise<void> {
  this.isChecking = true;
  this.errorMessage = '';
  this.successMessage = '';

  try {
    // Recharger l'utilisateur Firebase via le service
    await this.authService.reloadCurrentUser();

    const currentUser = this.authService.getCurrentUser();

    if (currentUser?.emailVerified) {
      this.successMessage = 'Email vérifié avec succès !';
      this.notificationService.showSuccess(
        'Email vérifié',
        'Votre compte a été vérifié. Redirection en cours...'
      );
      // ✅ Mettre à jour Firestore
      await updateDoc(doc(this.firestore, 'users', currentUser.uid), {
        emailVerified: true
      });

      setTimeout(() => {
        this.router.navigate(['/overview']);
      }, 2000);
    } else {
      this.errorMessage = 'Votre email n\'est pas encore vérifié. Veuillez vérifier votre boîte mail.';
    }
  } catch (error) {
    this.errorMessage = 'Erreur lors de la vérification. Veuillez réessayer.';
  } finally {
    this.isChecking = false;
  }
}


  async resendVerificationEmail(): Promise<void> {
    this.isResending = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const result = await this.authService.resendEmailVerification();
      
      if (result.success) {
        this.successMessage = 'Email de vérification renvoyé !';
        this.startCooldown();
      } else {
        this.errorMessage = result.error || 'Erreur lors de l\'envoi';
      }
    } catch (error) {
      this.errorMessage = 'Erreur lors de l\'envoi. Veuillez réessayer.';
    } finally {
      this.isResending = false;
    }
  }

  private startCooldown(): void {
    this.cooldown = 60; // 60 secondes
    const interval = setInterval(() => {
      this.cooldown--;
      if (this.cooldown <= 0) {
        clearInterval(interval);
      }
    }, 1000);
  }

  goToLogin(): void {
    this.authService.logout();
  }
}