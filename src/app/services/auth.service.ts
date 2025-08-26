// src/app/services/auth.service.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(private router: Router) { }

  setLoggedIn(status: boolean) {
    localStorage.setItem('loggedIn', status ? 'true' : 'false');
  }

  saveUserAndToken(token: string, user: any) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    // ✅ store userId separately for quick access
    if (user?.userId) {
      localStorage.setItem('userId', user.userId);
    }
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getUser(): any {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  decodeToken(): any {
    const token = this.getToken();
    if (token) {
      try {
        return jwtDecode(token);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;

    const decoded: any = this.decodeToken();
    if (!decoded?.exp) return false;

    const expiry = decoded.exp * 1000;
    return Date.now() < expiry;
  }

  logout() {
    localStorage.clear();
    this.router.navigate(['/login']);
  }

  startAutoLogout() {
    const decoded: any = this.decodeToken();
    if (decoded?.exp) {
      const expiryTime = decoded.exp * 1000 - Date.now();
      setTimeout(() => {
        this.logout();
      }, expiryTime);
    }
  }

  getUserId(): string | null {
    return localStorage.getItem('userId');
  }



}
