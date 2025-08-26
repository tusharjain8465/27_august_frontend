import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Client } from '../models/client.model';
import { environment } from '../../environments/environment';
import { tap } from 'rxjs/operators';
import { ClientCache } from '../shared/client-cache';

@Injectable({
  providedIn: 'root'
})
export class ExistingClientService {
  private clientBaseUrl = `${environment.apiBaseUrl}/api/clients`;
  private salesBaseUrl = `${environment.apiBaseUrl}/api/sales`;
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  /** ✅ Helper: Get userId from localStorage */
  private getUserId(): string | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user).id.toString() : null;
  }

  // 1. Get all clients
  getAllClients(userId: number): Observable<Client[]> {
    return this.http.get<Client[]>(`${this.clientBaseUrl}/all`, {
      params: { userId: userId.toString() }
    });
  }

  // 2. Get client by ID
  getClientById(id: number): Observable<Client> {
    const userId = this.getUserId();
    return this.http.get<Client>(`${this.clientBaseUrl}/${id}`, {
      params: { userId: userId ?? '' }
    });
  }

  // 3. Edit client
  updateClient(id: number, data: Partial<Client>): Observable<Client> {
    const userId = this.getUserId();
    return this.http.put<Client>(`${this.clientBaseUrl}/edit/${id}`, data, {
      params: { userId: userId ?? '' }
    });
  }

  // 4. Delete client
  deleteClient(id: number): Observable<string> {
    const userId = this.getUserId();
    return this.http.delete(`${this.clientBaseUrl}/delete/${id}`, {
      params: { userId: userId ?? '' },
      responseType: 'text'
    }).pipe(
      tap(() => {
        this.refreshClients();
      })
    );
  }

  // Refresh client cache after any update/delete
  refreshClients() {
    const userId = this.getUserId();
    if (!userId) {
      console.error('❌ Cannot refresh clients: No userId found in localStorage');
      return;
    }

    this.http.get<any[]>(`${this.clientBaseUrl}/all`, {
      params: { userId }
    }).subscribe({
      next: (res) => ClientCache.setClients(res),
      error: (err) => console.error('Failed to refresh clients:', err)
    });
  }

  // 5. Confirm/Edit a sale entry
  confirmEditSales(id: number, data: any) {
    const userId = this.getUserId();
    return this.http.put(`${this.salesBaseUrl}/edit/${id}`, data, {
      params: { userId: userId ?? '' },
      responseType: 'text'
    });
  }

  // 6. Delete a sale entry
  confirmDeleteSales(id: number) {
    const userId = this.getUserId();
    return this.http.delete(`${this.salesBaseUrl}/delete/${id}`, {
      params: { userId: userId ?? '' },
      responseType: 'text'
    });
  }

  getTrashCount(userId: number) {
    return this.http.get<number>(`${this.salesBaseUrl}/trash/count`, {
      params: { userId: userId.toString() }
    });
  }


  loadHistoryCount(userId: number) {
    return this.http.get<number>(`${this.salesBaseUrl}/history/count`, {
      params: { userId: userId.toString() }
    });
  }

    loadDepositCount(userId: number) {
    return this.http.get<number>(`${this.salesBaseUrl}/deposit/count`, {
      params: { userId: userId.toString() }
    });
  }




  

}
