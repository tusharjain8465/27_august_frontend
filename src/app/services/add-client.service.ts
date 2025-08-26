import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { tap } from 'rxjs/operators';
import { ClientCache } from '../shared/client-cache';

@Injectable({
  providedIn: 'root'
})
export class AddClientService {

  private baseUrl = environment.apiBaseUrl;

  constructor(private httpClient: HttpClient) { }

  /**
   * 🔹 Helper to get userId (from param or localStorage)
   */
  private getUserId(userId?: string | null): string {
    return userId || JSON.parse(localStorage.getItem('user') || '{}')?.id;
  }

  /**
   * 🔹 Add client (auto-refresh cache)
   */
  addClient(userId: string, obj: any) {
    const token = localStorage.getItem('token'); // or however you store JWT

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

    const url = `${this.baseUrl}/api/clients/add?userId=${userId}`;
    return this.httpClient.post(url, obj, { headers }).pipe(
      tap(() => {
        this.refreshClients(userId);
      })
    );
  }
  /**
   * 🔹 Fetch all clients for a specific user
   */
  refreshClients(userId?: string | null) {
    const uid = this.getUserId(userId);
    this.httpClient.get<any[]>(`${this.baseUrl}/api/clients/all?userId=${uid}`).subscribe({
      next: (res) => ClientCache.setClients(res),
      error: (err) => console.error('Failed to refresh clients:', err)
    });
  }

  /**
   * 🔹 Register user
   */
  registerUser(obj: any) {
    return this.httpClient.post(`${this.baseUrl}/api/users/register`, obj);
  }

  /**
   * 🔹 Login user
   */
  loginUser(obj: any) {
    return this.httpClient.post(`${this.baseUrl}/api/auth/login`, obj);
  }

  /**
   * 🔹 Send OTP
   */
  sendOtp(obj: any, userId?: string | null) {
    const uid = this.getUserId(userId);
    return this.httpClient.post(`${this.baseUrl}/api/auth/send-otp?userId=${uid}`, obj);
  }

  /**
   * 🔹 Verify OTP
   */
  verifyOtp(obj: any, userId?: string | null) {
    const uid = this.getUserId(userId);
    return this.httpClient.post(`${this.baseUrl}/api/auth/verify-otp?userId=${uid}`, obj);
  }

  /**
   * 🔹 Forget password
   */
  forgetPassword(obj: any, userId?: string | null) {
    const uid = this.getUserId(userId);
    return this.httpClient.post(`${this.baseUrl}/api/auth/reset-password-mail?userId=${uid}`, obj);
  }
}
