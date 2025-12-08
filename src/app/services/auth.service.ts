import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, from } from 'rxjs';
import { RoleService } from './role.service';



// Firebase imports
import { 
  Auth, 
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  UserCredential
} from '@angular/fire/auth';

// Firestore imports
import { 
  Firestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc,
  collection,
  serverTimestamp 
} from '@angular/fire/firestore';




export interface User {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  picture?: string;
  provider: 'google' | 'email';
  division?: string;
  phone?: string;
  emailVerified: boolean;
  createdAt?: any;
  lastLoginAt?: any;
  // Nouveaux champs pour les rôles et permissions (pour plus tard)
  role?: 'user' | 'technician' | 'admin';
  permissions?: string[];
  isActive?: boolean;
}

export interface AuthResponse {
  success: boolean;
   user?: User | null;
  error?: string;
  requiresEmailVerification?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isLoadingSubject = new BehaviorSubject<boolean>(false);
  
  
  
  public currentUser$ = this.currentUserSubject.asObservable();
  public isLoading$ = this.isLoadingSubject.asObservable();


  
  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (this.isBrowser()) {
      this.initializeAuthState();
    }
  }

  // ==================== FIREBASE AUTH STATE LISTENER ====================
  private initializeAuthState(): void {
  console.log('🔄 Initialisation de l\'état d\'authentification');
  
  onAuthStateChanged(this.auth, async (firebaseUser) => {
    console.log('🔄 Changement d\'état auth:', firebaseUser ? firebaseUser.email : 'null');
    
    if (firebaseUser) {
      try {
        await this.ensureUserProfile(firebaseUser);
        const user = await this.getUserFromFirestore(firebaseUser.uid);
        
        if (user) {
          this.currentUserSubject.next({
            ...user,
            emailVerified: firebaseUser.emailVerified
          });
        }
      } catch (error) {
        console.error('❌ Erreur lors de la récupération du profil:', error);
        this.currentUserSubject.next(null);
      }
    } else {
      this.currentUserSubject.next(null);
    }
  });
}

// ==================== l ajout d'une nouvelle methode lié a firebase ====================
private async mapFirebaseUserToAppUser(firebaseUser: FirebaseUser): Promise<User> {
  const firestoreUser = await this.getUserFromFirestore(firebaseUser.uid);

  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    firstName: firestoreUser?.firstName ?? '',
    lastName: firestoreUser?.lastName ?? '',
    picture: firestoreUser?.picture ?? firebaseUser.photoURL ?? '',
    provider: firebaseUser.providerData[0]?.providerId === 'google.com' ? 'google' : 'email',
    division: firestoreUser?.division,
    phone: firestoreUser?.phone,
    emailVerified: firebaseUser.emailVerified,
    createdAt: firestoreUser?.createdAt,
    lastLoginAt: firestoreUser?.lastLoginAt,
    role: firestoreUser?.role ?? 'user',
    permissions: firestoreUser?.permissions ?? [],
    isActive: firestoreUser?.isActive ?? true
  };
}




  // ==================== EMAIL/PASSWORD AUTH ====================


  
  async signInWithEmail(email: string, password: string): Promise<AuthResponse> {
  this.isLoadingSubject.next(true);

  try {
    console.log('🔄 Tentative de connexion pour:', email);
    
    const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
    const firebaseUser = userCredential.user;

    console.log('📧 Email vérifié:', firebaseUser.emailVerified);
    console.log('👤 Utilisateur Firebase:', firebaseUser.uid);
    await firebaseUser.reload(); // ✅ recharge les infos de l'utilisateur


    // CORRECTION: Ne pas déconnecter si l'email n'est pas vérifié
    // Au lieu de ça, permettre la connexion mais rediriger vers une page de vérification
    if (!firebaseUser.emailVerified) {
      console.log('⚠️ Email non vérifié, mais connexion autorisée');
      
      // Créer ou mettre à jour le profil utilisateur
      await this.ensureUserProfile(firebaseUser);
      const appUser = await this.mapFirebaseUserToAppUser(firebaseUser);
      this.currentUserSubject.next(appUser);

      
      this.isLoadingSubject.next(false);
      
      return { 
        success: true,
        requiresEmailVerification: true,
        user: await this.getUserFromFirestore(firebaseUser.uid)
      };
    }

    // Email vérifié, connexion normale
    await this.ensureUserProfile(firebaseUser);
    this.router.navigate(['/overview']);
    this.isLoadingSubject.next(false);
    
    return { success: true };
  } catch (error: any) {
    console.error('❌ Erreur de connexion:', error);
    this.isLoadingSubject.next(false);
    
    let errorMessage = 'Une erreur est survenue lors de la connexion';
    if (error.code === 'auth/user-not-found') {
      errorMessage = 'Aucun compte trouvé avec cet email';
    } else if (error.code === 'auth/wrong-password') {
      errorMessage = 'Mot de passe incorrect';
    } else if (error.code === 'auth/invalid-credential') {
      errorMessage = 'Identifiants invalides';
    } else if (error.code === 'auth/too-many-requests') {
      errorMessage = 'Trop de tentatives. Réessayez plus tard';
    }
    
    return { success: false, error: errorMessage };
  }
}

  async signUpWithEmail(userData: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
  division?: string;
}): Promise<AuthResponse> {
  this.isLoadingSubject.next(true);
  
  try {
    console.log('🔄 Tentative d\'inscription pour:', userData.email);
    
    if (userData.password !== userData.confirmPassword) {
      throw new Error('Les mots de passe ne correspondent pas');
    }

    // Créer le compte Firebase
    const userCredential = await createUserWithEmailAndPassword(
      this.auth, 
      userData.email, 
      userData.password
    );
    await sendEmailVerification(userCredential.user);


    const firebaseUser = userCredential.user;
    console.log('✅ Compte Firebase créé:', firebaseUser.uid);

    // Mettre à jour le profil Firebase
    await updateProfile(firebaseUser, {
      displayName: `${userData.firstName} ${userData.lastName}`
    });

    // Créer le profil utilisateur dans Firestore
    const user: User = {
      uid: firebaseUser.uid,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      provider: 'email',
      division: userData.division,
      phone: userData.phone,
      emailVerified: false,
      role: 'user',
      isActive: true,
      createdAt: serverTimestamp()
    };

    await this.createUserProfile(user);
    console.log('✅ Profil utilisateur créé dans Firestore');

    // Envoyer email de vérification
    try {
      await sendEmailVerification(firebaseUser);
      console.log('📧 Email de vérification envoyé');
    } catch (emailError) {
      console.error('⚠️ Erreur envoi email:', emailError);
      // Ne pas échouer l'inscription si l'email ne peut pas être envoyé
    }

    // CORRECTION: Ne pas se déconnecter automatiquement
    // Garder l'utilisateur connecté mais marquer qu'il doit vérifier son email
    this.isLoadingSubject.next(false);
    
    return { 
      success: true, 
      user,
      requiresEmailVerification: true
    };
  } catch (error: any) {
    console.error('❌ Erreur inscription:', error);
    this.isLoadingSubject.next(false);
    
    let errorMessage = 'Une erreur est survenue lors de l\'inscription';
    if (error.code === 'auth/email-already-in-use') {
      errorMessage = 'Un compte existe déjà avec cet email';
    } else if (error.code === 'auth/weak-password') {
      errorMessage = 'Le mot de passe est trop faible';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Format d\'email invalide';
    }
    
    return { success: false, error: errorMessage };
  }
}


private async ensureUserProfile(firebaseUser: any): Promise<void> {
  try {
    const userDoc = await getDoc(doc(this.firestore, 'users', firebaseUser.uid));
    
    if (!userDoc.exists()) {
      console.log('📝 Création du profil utilisateur manquant');
      
    const roleService = new RoleService(); // Créer une instance temporaire
    const role = roleService.determineUserRole(firebaseUser.email);
          
      const user: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        firstName: firebaseUser.displayName?.split(' ')[0] || 'User',
        lastName: firebaseUser.displayName?.split(' ').slice(1).join(' ') || '',
        picture: firebaseUser.photoURL || '',
        provider: firebaseUser.providerData[0]?.providerId === 'google.com' ? 'google' : 'email',
        emailVerified: firebaseUser.emailVerified,
        role: role, // ← Assigner le rôle
        isActive: true,
        createdAt: serverTimestamp()
      };

      await this.createUserProfile(user);
    } else {
      // Vérifier et mettre à jour le rôle si nécessaire
      const userData = userDoc.data() as User;
      
      const roleService = new RoleService(); // Créer une instance temporaire
      const expectedRole = roleService.determineUserRole(firebaseUser.email);
      
      if (userData.role !== expectedRole) {
        console.log(`🔄 Mise à jour du rôle: ${userData.role} → ${expectedRole}`);
        await updateDoc(doc(this.firestore, 'users', firebaseUser.uid), {
          role: expectedRole,
          lastLoginAt: serverTimestamp()
        });
      } else {
        // Juste mettre à jour lastLoginAt
        await updateDoc(doc(this.firestore, 'users', firebaseUser.uid), {
          emailVerified: firebaseUser.emailVerified,
          lastLoginAt: serverTimestamp()
        });
      }
    }
  } catch (error) {
    console.error('❌ Erreur création profil:', error);
  }
}


private async getUserFromFirestore(uid: string): Promise<User | null> {
  try {
    const userDoc = await getDoc(doc(this.firestore, 'users', uid));
    if (userDoc.exists()) {
      return { uid, ...userDoc.data() } as User;
    }
    return null;
  } catch (error) {
    console.error('❌ Erreur récupération utilisateur:', error);
    return null;
  }
}


  // ==================== GOOGLE AUTH ====================
  async signInWithGoogle(): Promise<AuthResponse> {
    if (!this.isBrowser()) {
      return { success: false, error: 'OAuth not available on server side' };
    }

    this.isLoadingSubject.next(true);
    
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('profile');
      provider.addScope('email');
      
      const userCredential = await signInWithPopup(this.auth, provider);
      const firebaseUser = userCredential.user;

      // Vérifier si c'est un nouvel utilisateur
      const userDoc = await getDoc(doc(this.firestore, 'users', firebaseUser.uid));
      
      if (!userDoc.exists()) {
        // Nouveau utilisateur - créer le profil
        const user: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          firstName: firebaseUser.displayName?.split(' ')[0] || 'User',
          lastName: firebaseUser.displayName?.split(' ').slice(1).join(' ') || 'Google',
          picture: firebaseUser.photoURL || '',
          provider: 'google',
          emailVerified: firebaseUser.emailVerified,
          role: 'user',
          isActive: true,
          createdAt: serverTimestamp()
        };

        await this.createUserProfile(user);
      }

      // L'état utilisateur sera mis à jour via onAuthStateChanged
      this.router.navigate(['/overview']);
      this.isLoadingSubject.next(false);
      
      return { success: true };
    } catch (error: any) {
      console.error('Google Sign-In error:', error);
      this.isLoadingSubject.next(false);
      
      let errorMessage = 'Google Sign-In failed';
      if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = 'Sign-in cancelled';
      } else if (error.code === 'auth/popup-blocked') {
        errorMessage = 'Pop-up blocked by browser. Please allow pop-ups and try again';
      }
      
      return { success: false, error: errorMessage };
    }
  }

  // ==================== FIRESTORE OPERATIONS ====================
  private async createUserProfile(user: User): Promise<void> {
  try {
    // Déterminer le rôle basé sur l'email
    const roleService = new RoleService(); // Créer une instance temporaire
    const role = roleService.determineUserRole(user.email);    
    // Ajouter le rôle à l'utilisateur
    const userWithRole = {
      ...user,
      role: role
    };

    const userRef = doc(this.firestore, 'users', user.uid);
    await setDoc(userRef, userWithRole);
    
    console.log(`✅ Utilisateur créé avec le rôle: ${role}`);
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
}


  async updateProfile(updates: Partial<User>): Promise<AuthResponse> {
    const currentUser = this.getCurrentUser();
    if (!currentUser) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      // Mettre à jour Firestore
      const userRef = doc(this.firestore, 'users', currentUser.uid);
      await updateDoc(userRef, {
        ...updates,
        lastLoginAt: serverTimestamp()
      });

      // Mettre à jour l'état local
      const updatedUser = { ...currentUser, ...updates };
      this.currentUserSubject.next(updatedUser);
      
      return { success: true, user: updatedUser };
    } catch (error) {
      console.error('Error updating profile:', error);
      return { success: false, error: 'Failed to update profile' };
    }
  }

  // ==================== PASSWORD RESET ====================
  async resetPassword(email: string): Promise<AuthResponse> {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return { 
        success: true, 
        error: 'Password reset email sent. Please check your inbox.' 
      };
    } catch (error: any) {
      console.error('Password reset error:', error);
      
      let errorMessage = 'Failed to send password reset email';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later';
      }
      
      return { success: false, error: errorMessage };
    }
  }

  // ==================== EMAIL VERIFICATION ====================
  async resendEmailVerification(): Promise<AuthResponse> {
    if (!this.auth.currentUser) {
      return { success: false, error: 'No user logged in' };
    }

    try {
      await sendEmailVerification(this.auth.currentUser);
      return { 
        success: true, 
        error: 'Verification email sent. Please check your inbox.' 
      };
    } catch (error: any) {
      console.error('Email verification error:', error);
      return { success: false, error: 'Failed to send verification email' };
    }
  }

  // ==================== LOGOUT ====================
  async logout(): Promise<void> {
    console.log('🚪 Starting logout process...');
    
    try {
      await signOut(this.auth);
      // L'état sera réinitialisé via onAuthStateChanged
      
      setTimeout(() => {
        this.router.navigate(['/login']).catch(error => {
          console.error('❌ Error during navigation:', error);
          window.location.href = '/login';
        });
      }, 100);
    } catch (error) {
      console.error('❌ Logout error:', error);
      // Force logout en cas d'erreur
      this.currentUserSubject.next(null);
      this.router.navigate(['/login']);
    }
  }

  // ==================== UTILITY METHODS ====================
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

async reloadCurrentUser(): Promise<void> {
  const firebaseUser = this.auth.currentUser;
  if (firebaseUser) {
    await firebaseUser.reload();
    const refreshedUser = await this.getUserFromFirestore(firebaseUser.uid);
    if (refreshedUser) {
      this.currentUserSubject.next({
        ...refreshedUser,
        emailVerified: firebaseUser.emailVerified
      });
    }
  }
}





  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  getUserAvatar(): string {
    const user = this.getCurrentUser();
    
    if (user?.picture) {
      return user.picture;
    }
    
    // Fallback avec initiales
    const initials = user ? `${user.firstName[0]}${user.lastName[0]}` : 'U';
    const colors = ['3b82f6', 'ef4444', '10b981', 'f59e0b', '8b5cf6', 'ec4899'];
    const colorIndex = user ? user.uid.length % colors.length : 0;
    const backgroundColor = colors[colorIndex];
    
    return `https://ui-avatars.com/api/?name=${initials}&background=${backgroundColor}&color=fff&size=200&font-size=0.5&bold=true`;
  }

  getUserFullName(): string {
    const user = this.getCurrentUser();
    return user ? `${user.firstName} ${user.lastName}` : 'User';
  }

  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  // Méthode pour vérifier si l'utilisateur a un rôle spécifique (pour plus tard)
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.role === role;
  }

  // Méthode pour vérifier les permissions (pour plus tard)
  hasPermission(permission: string): boolean {
    const user = this.getCurrentUser();
    return user?.permissions?.includes(permission) || false;
  }

  // ==================== PROFILE IMAGE METHODS ====================
  async uploadProfileImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject('No file provided');
        return;
      }

      // Validation du fichier
      if (!file.type.startsWith('image/')) {
        reject('File must be an image');
        return;
      }

      if (file.size > 2 * 1024 * 1024) { // 2MB
        reject('File size must be less than 2MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        resolve(result);
      };
      reader.onerror = () => reject('Error reading file');
      reader.readAsDataURL(file);
    });
  }

  async updateProfilePicture(imageUrl: string): Promise<AuthResponse> {
    const currentUser = this.getCurrentUser();
    if (!currentUser) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      // Valider l'URL de l'image
      if (imageUrl && !this.isValidImageUrl(imageUrl)) {
        return { success: false, error: 'Invalid image URL' };
      }

      const updatedUser = { ...currentUser, picture: imageUrl };
      
      // Mettre à jour dans Firestore
      const userRef = doc(this.firestore, 'users', currentUser.uid);
      await updateDoc(userRef, {
        picture: imageUrl,
        lastLoginAt: serverTimestamp()
      });

      // Mettre à jour l'état local
      this.currentUserSubject.next(updatedUser);
      
      console.log('✅ Profile picture updated:', imageUrl);
      
      return { success: true, user: updatedUser };
    } catch (error) {
      console.error('❌ Error updating profile picture:', error);
      return { success: false, error: 'Error updating profile picture' };
    }
  }

  private isValidImageUrl(url: string): boolean {
    try {
      new URL(url);
      return url.match(/\.(jpeg|jpg|gif|png|webp)$/i) !== null || 
             url.includes('googleusercontent.com') ||
             url.includes('ui-avatars.com') ||
             url.startsWith('data:image/');
    } catch {
      return false;
    }
  }
}