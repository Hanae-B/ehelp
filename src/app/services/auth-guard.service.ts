import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { AuthService } from './auth.service';

// Guard principal pour vérifier l'authentification
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        const isAuthenticated = !!user;
        
        if (isAuthenticated) {
          return true;
        } else {
          console.log('User not authenticated, redirecting to login');
          this.router.navigate(['/login']);
          return false;
        }
      })
    );
  }
}

// Guard pour empêcher l'accès aux pages de login/signup si déjà connecté
@Injectable({
  providedIn: 'root'
})
export class LoginGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        const isAuthenticated = !!user;
        
        if (!isAuthenticated) {
          // Permettre l'accès aux pages login/signup si pas authentifié
          return true;
        } else {
          // Rediriger vers overview si déjà authentifié
          console.log('User already authenticated, redirecting to overview');
          this.router.navigate(['/overview']);
          return false;
        }
      })
    );
  }
}

// Guard pour vérifier que l'email est vérifié
@Injectable({
  providedIn: 'root'
})
export class EmailVerifiedGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        if (!user) {
          this.router.navigate(['/login']);
          return false;
        }

        // Les utilisateurs Google sont automatiquement vérifiés
        if (user.provider === 'google') {
          return true;
        }

        // Vérifier la vérification d'email pour les comptes par email
        if (user.provider === 'email' && !user.emailVerified) {
          console.log('Email not verified, access denied');
          this.router.navigate(['/login']);
          return false;
        }

        return true;
      })
    );
  }
}

// Guard pour vérifier les rôles spécifiques (pour plus tard)
@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        if (!user) {
          this.router.navigate(['/login']);
          return false;
        }

        const requiredRole = route.data['role'];
        const requiredPermission = route.data['permission'];

        // Vérifier le rôle si spécifié
        if (requiredRole && !this.authService.hasRole(requiredRole)) {
          console.log(`Access denied. Required role: ${requiredRole}, User role: ${user.role}`);
          this.router.navigate(['/overview']); // Rediriger vers une page autorisée
          return false;
        }

        // Vérifier la permission si spécifiée
        if (requiredPermission && !this.authService.hasPermission(requiredPermission)) {
          console.log(`Access denied. Required permission: ${requiredPermission}`);
          this.router.navigate(['/overview']);
          return false;
        }

        return true;
      })
    );
  }
}

// Guard combiné pour une protection complète (optionnel)
@Injectable({
  providedIn: 'root'
})
export class FullAuthGuard implements CanActivate {
  
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        // 1. Vérifier l'authentification
        if (!user) {
          console.log('User not authenticated, redirecting to login');
          this.router.navigate(['/login']);
          return false;
        }

        // 2. Vérifier la vérification d'email (sauf pour Google)
        if (user.provider === 'email' && !user.emailVerified) {
          console.log('Email not verified, redirecting to login');
          this.router.navigate(['/login']);
          return false;
        }

        // 3. Vérifier si le compte est actif
        if (user.isActive === false) {
          console.log('Account is inactive');
          this.router.navigate(['/login']);
          return false;
        }

        return true;
      })
    );
  }
}