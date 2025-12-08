import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { RoleService, UserRole } from './role.service';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {

  constructor(
    private router: Router,
    private authService: AuthService,
    private roleService: RoleService
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    
    const user = this.authService.getCurrentUser();
    
    if (!user) {
      this.router.navigate(['/login']);
      return false;
    }

    const requiredRoles = route.data['roles'] as UserRole[];
    const requiredPermissions = route.data['permissions'] as string[];
    
    console.log('RoleGuard - User:', user.email);
    console.log('RoleGuard - Required permissions:', requiredPermissions);
    
    // Vérifier les rôles
    if (requiredRoles && requiredRoles.length > 0) {
      const userRole = user.role || this.roleService.determineUserRole(user.email);
      if (!requiredRoles.includes(userRole)) {
        console.log(`Accès refusé. Rôles requis: ${requiredRoles}, Rôle utilisateur: ${userRole}`);
        this.router.navigate(['/overview']);
        return false;
      }
    }

    // Vérifier les permissions
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = requiredPermissions.some(permission => {
        const result = this.roleService.hasPermission(user, permission as any);
        console.log(`Permission '${permission}':`, result);
        return result;
      });
      
      if (!hasPermission) {
        console.log('Permissions insuffisantes');
        this.router.navigate(['/overview']);
        return false;
      }
    }

    console.log('RoleGuard - Accès autorisé');
    return true;
  }
}