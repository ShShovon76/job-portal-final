import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class GuestGuard implements CanActivate {

  constructor(private auth: AuthService, private router: Router) {}

  canActivate() {
    const user = this.auth.getCurrentUserSnapshot();

    if (user) {
  switch (user.role) {
    case 'EMPLOYER':
      this.router.navigate(['/employer/dashboard']);
      break;
    case 'JOB_SEEKER':
      this.router.navigate(['/job-seeker/dashboard']);
      break;
    default:
      this.router.navigate(['/']);
  }
  return false;
}


    return true;
  }
}

