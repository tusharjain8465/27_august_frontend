import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import * as FileSaver from 'file-saver';


interface Order {
  id: number;
  dateTime: string;
  supplier: string;
  notes: string;
  formattedDate?: string;
}

interface Supplier { id: number; name: string; }
interface Client { id: number; name: string; }

@Component({
  selector: 'app-existing-orders',
  templateUrl: './existing-orders.component.html',
  styleUrls: ['./existing-orders.component.css']
})
export class ExistingOrdersComponent implements OnInit, OnDestroy {
  orders: Order[] = [];
  filteredOrders: Order[] = [];
  suppliers: Supplier[] = [];
  clients: Client[] = [];

  selectedClient: number | null = null;
  selectedSupplier: string | null = null;

  editingOrder: Order | null = null;
  tempNotes = '';

  private destroyed = false;

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    this.fetchClients();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  /** --- Clients --- */
  fetchClients(): void {
    const userId = this.getUserId();
    if (!userId) return;

    this.http.get<Client[]>(`${environment.apiBaseUrl}/api/clients/all`, {
      params: { userId }
    }).subscribe({
      next: (res) => {
        this.clients = res || [];
        if (this.clients.length > 0 && !this.selectedClient) {
          this.selectedClient = this.clients[0].id;
          this.selectedSupplier = null;
          this.loadSuppliers();
          this.loadOrders();
        }
      },
      error: (err) => console.error('Failed to load clients', err)
    });
  }

  /** --- Suppliers --- */
  loadSuppliers(): void {
    const userId = this.getUserId();
    if (!userId || !this.selectedClient) {
      this.suppliers = [];
      return;
    }
    const requestedClient = this.selectedClient;

    this.http.get<Supplier[]>(`${environment.apiBaseUrl}/api/suppliers/all-supplier`, {
      params: {
        userId,
        clientId: String(requestedClient)
      }
    }).subscribe({
      next: (res) => {
        if (this.selectedClient === requestedClient && !this.destroyed) {
          this.suppliers = res || [];
        }
      },
      error: (err) => {
        console.error('Failed to load suppliers', err);
        if (this.selectedClient === requestedClient) this.suppliers = [];
      }
    });
  }

  /** --- Orders --- */
  loadOrders(): void {
    const userId = this.getUserId();
    if (!userId) return;

    let params = new HttpParams().set('userId', userId);
    if (this.selectedClient) params = params.set('clientId', String(this.selectedClient));
    if (this.selectedSupplier) params = params.set('supplier', String(this.selectedSupplier));

    this.http.get<Order[]>(`${environment.apiBaseUrl}/api/orders/all`, { params })
      .subscribe({
        next: (res) => {
          this.orders = (res || []).map(o => ({
            ...o,
            formattedDate: new Date(o.dateTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
          }));
          this.filteredOrders = [...this.orders];
        },
        error: (err) => console.error('Failed to load orders', err)
      });
  }

  /** --- Dropdown Handlers --- */
  onClientChange(clientId: number | string): void {
    const id = Number(clientId);
    if (!id || this.selectedClient === id) return;

    this.selectedClient = id;
    this.selectedSupplier = null;
    this.suppliers = [];

    this.loadSuppliers();
    this.loadOrders();
  }

  onSupplierChange(supplierName: string | null): void {
    this.selectedSupplier = supplierName;
    this.loadOrders();
  }

  /** --- Edit Modal --- */
  openEditModal(order: Order): void {
    this.editingOrder = { ...order };
    this.tempNotes = order.notes;
  }

  submitEdit(): void {
    if (!this.editingOrder) return;

    const userId = this.getUserId();
    if (!userId || !this.selectedClient) return;

    const updatedOrder = {
      id: this.editingOrder.id,
      dateTime: this.editingOrder.dateTime,
      supplier: this.editingOrder.supplier,
      notes: this.tempNotes
    };

    const params = new HttpParams()
      .set('userId', userId)
      .set('clientId', String(this.selectedClient));

    this.http.put(`${environment.apiBaseUrl}/api/orders/edit/${updatedOrder.id}`, updatedOrder, { params })
      .subscribe({
        next: () => {
          const idx = this.orders.findIndex(o => o.id === updatedOrder.id);
          if (idx !== -1) this.orders[idx] = { ...updatedOrder, formattedDate: this.orders[idx].formattedDate };
          this.loadOrders();
          this.closeModal();
        },
        error: (err) => console.error('Failed to update order', err)
      });
  }

  closeModal(): void {
    this.editingOrder = null;
    this.tempNotes = '';
  }

  /** --- Delete & PDF --- */
  deleteOrder(order: Order): void {
    this.http.delete(`${environment.apiBaseUrl}/api/orders/delete/${order.id}`)
      .subscribe({
        next: () => {
          this.orders = this.orders.filter(o => o.id !== order.id);
          this.loadOrders();
        },
        error: () => this.loadOrders()
      });
  }

  downloadPDF(order: Order): void {
    this.http.get(`${environment.apiBaseUrl}/api/orders/pdf/${order.id}`, { responseType: 'blob' })
      .subscribe({
        next: (blob) => {
          const file = new Blob([blob], { type: 'application/pdf' });
          // ✅ Works in Desktop + Android + iOS
          FileSaver.saveAs(file, `order_${order.id}.pdf`);
        },
        error: (err) => console.error('Failed to download PDF', err)
      });
  }

  /** --- Utils --- */
  private getUserId(): string | null {
    const user = localStorage.getItem('user');
    if (!user) return null;
    const id = (JSON.parse(user)?.id);
    return id != null ? String(id) : null;
  }
}
