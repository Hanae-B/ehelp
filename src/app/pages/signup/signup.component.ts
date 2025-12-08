import { Component, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, AuthResponse } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: './signup.html',
  styleUrl: './signup.css'
})
export class SignupComponent implements OnDestroy {
  // Propriétés du formulaire
  firstName: string = '';
  lastName: string = '';
  email: string = '';
  password: string = '';
  confirmPassword: string = '';
  phone: string = '';
  division: string = '';
  
  isLoading: boolean = false;
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  
  // État pour l'email de vérification
  showEmailVerification: boolean = false;
  registeredEmail: string = '';

  // Options pour le select division
  divisions = [
    { value: 'DRHFC', label: 'DRHFC - Direction des Ressources Humaines' },
    { value: 'DBM', label: 'DBM - Direction du Budget et des Moyens' },
    { value: 'DAEC', label: 'DAEC - Direction des Affaires Économiques' },
    { value: 'DCT', label: 'DCT - Direction de la Coopération Technique' },
    { value: 'DUE', label: 'DUE - Direction de l\'Urbanisme et de l\'Environnement' },
    { value: 'DAS', label: 'DAS - Direction des Affaires Sociales' },
    { value: 'DE', label: 'DE - Direction de l\'Équipement' },
    { value: 'DAR', label: 'DAR - Direction des Affaires Rurales' }
  ];

  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService
  ) {
    // S'abonner au state de loading
    this.subscriptions.push(
      this.authService.isLoading$.subscribe(loading => {
        this.isLoading = loading;
      })
    );

    // Effacer les notifications sur la page de signup
    this.notificationService.clearAllNotifications();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // ==================== EMAIL/PASSWORD SIGNUP ====================
  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.clearMessages();

    // Validation côté client
    if (!this.validateForm()) {
      return;
    }

    try {
      const userData = {
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim().toLowerCase(),
        password: this.password,
        confirmPassword: this.confirmPassword,
        phone: this.phone.trim(),
        division: this.division
      };

      const result: AuthResponse = await this.authService.signUpWithEmail(userData);
      
      if (result.success && result.requiresEmailVerification) {
        this.showEmailVerification = true;
        this.registeredEmail = userData.email;
        this.successMessage = 'Account created successfully! Please check your email to verify your account before signing in.';
        
        // Réinitialiser le formulaire
        this.resetForm();
        
        this.notificationService.showSuccess(
          'Account created successfully',
          'Please verify your email to complete registration'
        );
      } else if (result.success) {
        // Si pas besoin de vérification (cas improbable avec Firebase)
        this.notificationService.showSuccess(
          'Account created successfully',
          `Welcome ${result.user?.firstName}!`
        );
      } else {
        this.errorMessage = result.error || 'Error during account creation';
      }
    } catch (error) {
      console.error('Signup error:', error);
      this.errorMessage = 'An unexpected error occurred during account creation. Please try again.';
    }
  }

  // ==================== GOOGLE OAUTH ====================
  async signUpWithGoogle(): Promise<void> {
    this.clearMessages();
    
    try {
      const result: AuthResponse = await this.authService.signInWithGoogle();
      
      if (result.success) {
        this.notificationService.showSuccess(
          'Google Sign-up successful',
          'Welcome! Your account has been created.'
        );
        // La redirection se fait automatiquement dans le service
      } else {
        this.errorMessage = result.error || 'Google Sign-up failed. Please try again.';
      }
    } catch (error) {
      console.error('Google signup error:', error);
      this.errorMessage = 'Google Sign-up error. Please try again.';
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

  // ==================== FORM VALIDATION ====================
  private validateForm(): boolean {
    // Validation du prénom
    if (!this.firstName.trim()) {
      this.errorMessage = 'First name is required';
      return false;
    }
    if (this.firstName.trim().length < 2) {
      this.errorMessage = 'First name must be at least 2 characters';
      return false;
    }

    // Validation du nom
    if (!this.lastName.trim()) {
      this.errorMessage = 'Last name is required';
      return false;
    }
    if (this.lastName.trim().length < 2) {
      this.errorMessage = 'Last name must be at least 2 characters';
      return false;
    }

    // Validation de l'email
    if (!this.email.trim()) {
      this.errorMessage = 'Email is required';
      return false;
    }
    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Invalid email format';
      return false;
    }

    // Validation du mot de passe
    if (!this.password) {
      this.errorMessage = 'Password is required';
      return false;
    }
    if (this.password.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters';
      return false;
    }
    if (!this.isStrongPassword(this.password)) {
      this.errorMessage = 'Password must contain at least one number and one letter';
      return false;
    }

    // Validation de la confirmation du mot de passe
    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match';
      return false;
    }

    // Validation du téléphone
    if (!this.phone.trim()) {
      this.errorMessage = 'Phone number is required';
      return false;
    }
    if (!this.isValidPhoneNumber(this.phone)) {
      this.errorMessage = 'Invalid phone number format';
      return false;
    }

    // Validation de la division
    if (!this.division) {
      this.errorMessage = 'Please select a division';
      return false;
    }

    return true;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isStrongPassword(password: string): boolean {
    // Au moins une lettre et un chiffre
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    return hasLetter && hasNumber;
  }

  private isValidPhoneNumber(phone: string): boolean {
    // Format marocain : +212 6 XX XX XX XX ou variations
    const phoneRegex = /^(\+212|0)[56789]\d{8}$/;
    const cleanPhone = phone.replace(/\s/g, '');
    return phoneRegex.test(cleanPhone);
  }

  // ==================== UI HELPERS ====================
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  private resetForm(): void {
    this.firstName = '';
    this.lastName = '';
    this.email = '';
    this.password = '';
    this.confirmPassword = '';
    this.phone = '';
    this.division = '';
  }

  goBackToSignup(): void {
    this.showEmailVerification = false;
    this.registeredEmail = '';
    this.clearMessages();
  }

  goToLogin(): void {
    // Navigation vers login sera gérée par le routerLink dans le template
    this.showEmailVerification = false;
  }

  // Méthode pour formater le numéro de téléphone
  formatPhoneNumber(): void {
    // Supprimer tous les caractères non numériques sauf le +
    let cleaned = this.phone.replace(/[^\d+]/g, '');
    
    // Si commence par 0, remplacer par +212
    if (cleaned.startsWith('0')) {
      cleaned = '+212' + cleaned.substring(1);
    }
    
    // Si commence par 6, 7, ou 5 et pas de préfixe, ajouter +212
    if (/^[56789]/.test(cleaned) && !cleaned.startsWith('+212')) {
      cleaned = '+212' + cleaned;
    }
    
    // Formater: +212 6 XX XX XX XX
    if (cleaned.startsWith('+212') && cleaned.length >= 13) {
      const number = cleaned.substring(4);
      this.phone = `+212 ${number.charAt(0)} ${number.substring(1, 3)} ${number.substring(3, 5)} ${number.substring(5, 7)} ${number.substring(7, 9)}`;
    } else {
      this.phone = cleaned;
    }
  }

  // Validation en temps réel du mot de passe
  getPasswordStrength(): string {
    if (!this.password) return '';
    
    const length = this.password.length;
    const hasLetter = /[a-zA-Z]/.test(this.password);
    const hasNumber = /\d/.test(this.password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(this.password);
    
    if (length < 6) return 'weak';
    if (hasLetter && hasNumber && hasSpecial && length >= 8) return 'strong';
    if ((hasLetter && hasNumber) || (hasLetter && hasSpecial) || (hasNumber && hasSpecial)) return 'medium';
    return 'weak';
  }
}