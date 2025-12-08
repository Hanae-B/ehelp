import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, AuthResponse } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: './login.html',
  styles: []
})
export class LoginComponent implements OnInit, OnDestroy {
  // Propriétés du formulaire
  email: string = '';
  password: string = '';
  isLoading: boolean = false;
  showPassword: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  
  // États pour différents modes
  showForgotPassword: boolean = false;
  resetEmail: string = '';

  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) {
    // S'abonner au state de loading
    this.subscriptions.push(
      this.authService.isLoading$.subscribe(loading => {
        this.isLoading = loading;
      })
    );

    // Effacer les notifications sur la page de login
    this.notificationService.clearAllNotifications();
  }

  ngOnInit(): void {
    // Vérifier si l'utilisateur est déjà connecté
    if (this.authService.isAuthenticated()) {
      this.authService.logout();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // ==================== EMAIL/PASSWORD LOGIN ====================
  async onSubmit(event: Event): Promise<void> {
  event.preventDefault();
  this.clearMessages();

  if (!this.validateForm()) {
    return;
  }

  try {
    const result: AuthResponse = await this.authService.signInWithEmail(
      this.email.trim().toLowerCase(),
      this.password
    );

    if (result.success && result.requiresEmailVerification) {
      this.router.navigate(['/email-verification']);
    } else if (result.success) {
      this.notificationService.showSuccess(
        'Login successful',
        'Welcome back!'
      );
      // La redirection normale se fait ici ou dans le service
    } else {
      this.errorMessage = result.error || 'Login failed. Please check your credentials.';
    }
  } catch (error) {
    console.error('Login error:', error);
    this.errorMessage = 'An unexpected error occurred. Please try again.';
  }
}


  // ==================== GOOGLE OAUTH ====================
  async signInWithGoogle(): Promise<void> {
    this.clearMessages();
    console.log('🚀 Attempting Google sign-in...');
    
    try {
      const result: AuthResponse = await this.authService.signInWithGoogle();
      
      if (result.success) {
        console.log('✅ Google sign-in successful');
        this.notificationService.showSuccess(
          'Google Sign-in successful',
          'Welcome!'
        );
        // La redirection se fait automatiquement dans le service
      } else {
        console.error('❌ Google sign-in failed:', result.error);
        this.errorMessage = result.error || 'Google Sign-in failed. Please try again.';
      }
    } catch (error) {
      console.error('❌ Error during Google sign-in:', error);
      this.errorMessage = 'Google Sign-in error. Please try again.';
    }
  }

  // ==================== PASSWORD RESET ====================
  async onForgotPassword(): Promise<void> {
    if (!this.resetEmail) {
      this.errorMessage = 'Please enter your email address';
      return;
    }

    if (!this.isValidEmail(this.resetEmail)) {
      this.errorMessage = 'Please enter a valid email address';
      return;
    }

    try {
      this.isLoading = true;
      const result = await this.authService.resetPassword(this.resetEmail);
      
      if (result.success) {
        this.successMessage = 'Password reset email sent! Check your inbox.';
        this.showForgotPassword = false;
        this.resetEmail = '';
      } else {
        this.errorMessage = result.error || 'Failed to send reset email';
      }
    } catch (error) {
      this.errorMessage = 'An error occurred. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  // ==================== EMAIL VERIFICATION ====================
  async resendVerificationEmail(): Promise<void> {
    try {
      this.isLoading = true;
      const result = await this.authService.resendEmailVerification();
      
      if (result.success) {
        this.successMessage = 'Verification email sent! Please check your inbox.';
        this.errorMessage = '';
      } else {
        this.errorMessage = result.error || 'Failed to resend verification email';
      }
    } catch (error) {
      this.errorMessage = 'An error occurred. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  private showResendVerificationOption(): void {
    // Cette fonction peut être étendue pour afficher un bouton de renvoi d'email
    setTimeout(() => {
      if (this.errorMessage.includes('verify your email')) {
        this.errorMessage += ' You can resend the verification email if needed.';
      }
    }, 2000);
  }

  // ==================== FORM VALIDATION ====================
  private validateForm(): boolean {
    if (!this.email.trim()) {
      this.errorMessage = 'Email is required';
      return false;
    }

    if (!this.isValidEmail(this.email.trim())) {
      this.errorMessage = 'Invalid email format';
      return false;
    }

    if (!this.password) {
      this.errorMessage = 'Password is required';
      return false;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters';
      return false;
    }

    return true;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // ==================== UI HELPERS ====================
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  toggleForgotPassword(): void {
    this.showForgotPassword = !this.showForgotPassword;
    this.clearMessages();
    if (!this.showForgotPassword) {
      this.resetEmail = '';
    } else {
      this.resetEmail = this.email; // Pre-fill with current email
    }
  }

  // ==================== DEBUG HELPERS ====================
  checkGoogleAvailability(): void {
    console.log('🔍 Checking Google OAuth availability:');
    console.log('- Firebase Auth initialized:', !!this.authService);
    console.log('- Current environment:', window.location.origin);
  }
}