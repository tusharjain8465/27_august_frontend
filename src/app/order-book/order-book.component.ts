import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ClientCache } from '../shared/client-cache';
import { AddClientService } from '../services/add-client.service';

interface Supplier { id: number; name: string; }
interface Client { id: number; name: string; }
interface Order {
  id?: number;
  dateTime: string;
  supplier: string;   // ✅ match backend
  notes: string;
}


@Component({
  selector: 'app-order-book',
  templateUrl: './order-book.component.html',
  styleUrls: ['./order-book.component.css']
})
export class OrderBookComponent implements OnInit {
  orderForm!: FormGroup;
  orders: Order[] = [];

  suppliers: Supplier[] = [];
  clients: Client[] = [];

  selectedSupplier: number | null = null;
  selectedClient: number | null = null;

  submitting = false;
  submitted = false;
  successMsg = '';
  indianDateTime: string = '';
  private destroyed = false;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private addClientService: AddClientService
  ) { }

  ngOnInit(): void {
    this.indianDateTime = this.getCurrentISTDateTime();

    this.orderForm = this.fb.group({
      date: [this.indianDateTime, Validators.required],
      clientId: [null, Validators.required],
      supplier: [null, Validators.required],   // ✅ must match payload + backend
      notes: ['']
    });

    this.loadClients();

    this.orderForm.get('clientId')?.valueChanges.subscribe((clientId) => {
      if (clientId) {
        this.selectedClient = clientId;
        this.loadSuppliers();
        this.loadOrders();
      } else {
        this.suppliers = [];
        this.orders = [];
      }
    });
  }

  private getUserId(): string | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user).id.toString() : null;
  }

  onClientChange(clientId: number | string): void {
    const id = Number(clientId);
    if (!id || this.selectedClient === id) return;

    this.selectedClient = id;
    this.selectedSupplier = null;
    this.suppliers = [];
    this.orderForm.patchValue({ supplierId: null });

    this.loadSuppliers();
    this.loadOrders();
  }

  private loadClients(): void {
    ClientCache.clients$.subscribe((res) => {
      this.clients = res;
      if (this.clients.length > 0 && !this.orderForm.get('clientId')?.value) {
        this.orderForm.patchValue({ clientId: Number(this.clients[0].id) });
        this.selectedClient = Number(this.clients[0].id);
      }
    });

    if (!ClientCache.loaded) {
      this.addClientService.refreshClients();
    }
  }

  loadSuppliers(): void {
    const userId = this.getUserId();
    if (!userId || !this.selectedClient) {
      this.suppliers = [];
      return;
    }

    const requestedClient = this.selectedClient;
    this.http.get<Supplier[]>(`${environment.apiBaseUrl}/api/suppliers/all-supplier`, {
      params: { userId, clientId: String(requestedClient) }
    }).subscribe({
      next: (res) => {
        if (this.selectedClient === requestedClient && !this.destroyed) {
          this.suppliers = res || [];
        }
      },
      error: (err) => {
        console.error('Failed to load suppliers', err);
        this.suppliers = [];
      }
    });
  }

  loadOrders(): void {
    const userId = this.getUserId();
    const clientId = this.orderForm.value.clientId;
    const supplier = this.orderForm.value.supplierName || '';
    if (!userId || !clientId) return;

    this.http.get<Order[]>(`${environment.apiBaseUrl}/api/orders/all`, {
      params: { userId, clientId }
    }).subscribe({
      next: (res) => (this.orders = res),
      error: (err) => console.error('Failed to load orders', err)
    });
  }

  onSubmit(): void {
    if (this.orderForm.invalid) {
      this.orderForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    const userId = this.getUserId();
    const clientId = this.orderForm.value.clientId;
    if (!userId || !clientId) {
      this.submitting = false;
      return;
    }

    const params = new HttpParams()
      .set('userId', userId)
      .set('clientId', clientId);

    const orderPayload = {
      dateTime: this.orderForm.value.date,
      supplier: this.orderForm.value.supplier,   // ✅ expects `supplier`
      notes: this.orderForm.value.notes
    };

    this.http.post(`${environment.apiBaseUrl}/api/orders/add`, orderPayload, { params })
      .subscribe({
        next: () => {
          this.successMsg = 'Order submitted successfully!';
          this.submitted = true;
          this.submitting = false;
          this.loadOrders();
          this.resetForm();
        },
        error: (err) => {
          console.error(err);
          this.submitting = false;
        }
      });
  }



  updateOrder(order: Order): void {
    const userId = this.getUserId();
    const clientId = this.orderForm.value.clientId;
    if (!userId || !clientId || !order.id) return;

    this.http.put(`${environment.apiBaseUrl}/api/orders/edit/${order.id}`, order, {
      params: { userId, clientId }
    }).subscribe({
      next: () => {
        this.successMsg = 'Order updated successfully!';
        this.loadOrders();
      },
      error: (err) => console.error(err)
    });
  }

  

  deleteOrder(id: number): void {
    const userId = this.getUserId();
    const clientId = this.orderForm.value.clientId;
    if (!userId || !clientId) return;

    this.http.delete(`${environment.apiBaseUrl}/api/orders/delete/${id}`, {
      params: { userId, clientId }
    }).subscribe({
      next: () => {
        this.successMsg = 'Order deleted successfully!';
        this.loadOrders();
      },
      error: (err) => console.error(err)
    });
  }

  /** ✅ Reset Form */
  resetForm(): void {
    this.orderForm.reset({
      date: this.getCurrentISTDateTime(),
      clientId: this.selectedClient || null,
      supplier: null,   // ✅ match form control
      notes: ''
    });
    this.submitted = false;
    this.successMsg = '';
  }


  private getCurrentISTDateTime(): string {
    const now = new Date();
    const istOffset = 330;
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const istTime = new Date(utc + istOffset * 60000);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${istTime.getFullYear()}-${pad(istTime.getMonth() + 1)}-${pad(istTime.getDate())}T${pad(istTime.getHours())}:${pad(istTime.getMinutes())}:${pad(istTime.getSeconds())}`;
  }

  editOrder() { this.submitted = false; this.successMsg = 'Edited successfully!'; }
  generatePdf() { this.submitted = false; this.successMsg = 'PDF Generated!'; }
}
