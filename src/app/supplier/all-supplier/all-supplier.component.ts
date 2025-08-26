import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ClientCache } from 'src/app/shared/client-cache';
import { AddClientService } from 'src/app/services/add-client.service';

interface Supplier {
  id: number;
  name: string;
  contactNo: string;
  location: string;
  datetimeIST?: string | null;
  isEditing?: boolean;          // local only
  _backup?: Supplier | null;    // local backup for cancel
}

@Component({
  selector: 'app-all-supplier',
  templateUrl: './all-supplier.component.html',
  styleUrls: ['./all-supplier.component.css']
})
export class AllSupplierComponent implements OnInit {
  suppliers: Supplier[] = [];
  loading = false;
  errorMessage = '';
  clients: { id: number; name: string }[] = [];
  selectedClientId: number | null = null;

  // ✅ Pagination
  page = 0;
  size = 20;
  hasMore = true;

  constructor(
    private http: HttpClient,
    private addClientService: AddClientService
  ) { }

  ngOnInit(): void {
    this.loadClients();
  }

  private loadClients(): void {
    ClientCache.clients$.subscribe((res) => {
      this.clients = res;

      // Load suppliers only once clients are available
      if (this.clients.length > 0) {
        this.loadSuppliers(true);
      }
    });

    if (!ClientCache.loaded) {
      this.addClientService.refreshClients();
    }
  }

  // ✅ Fetch suppliers with pagination
  loadSuppliers(reset: boolean = false): void {
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (!userId) {
      this.errorMessage = 'User not found';
      return;
    }

    if (reset) {
      this.page = 0;
      this.suppliers = [];
      this.hasMore = true;
    }

    if (!this.hasMore) return;

    this.loading = true;
    this.errorMessage = '';

    let url = `${environment.apiBaseUrl}/api/suppliers/all-supplier?userId=${userId}&page=${this.page}&size=${this.size}`;
    if (this.selectedClientId) {
      url += `&clientId=${this.selectedClientId}`;
    }

    this.http.get<Supplier[]>(url).subscribe({
      next: (res) => {
        const newSuppliers = res || [];
        if (newSuppliers.length < this.size) {
          this.hasMore = false;
        }
        this.suppliers = [...this.suppliers, ...newSuppliers];
        this.loading = false;
      },
      error: (err) => {
        this.suppliers = [];
        this.loading = false;
      }
    });
  }

  // Load next page (for infinite scroll / Load More button)
  loadMore(): void {
    if (this.hasMore && !this.loading) {
      this.page++;
      this.loadSuppliers();
    }
  }

  fetchSuppliers(): void {
    this.loadSuppliers(true); // reset pagination
  }

  // --- Edit functions ---
  enableEdit(supplier: Supplier): void {
    supplier.isEditing = true;
    supplier._backup = { ...supplier }; // keep backup
  }

  saveEdit(supplier: Supplier): void {
    const { isEditing, _backup, ...payload } = supplier;

    this.http.put(`${environment.apiBaseUrl}/api/suppliers/edit/${supplier.id}`, payload)
      .subscribe({
        next: () => {
          supplier.isEditing = false;
          supplier._backup = null;
          this.fetchSuppliers();
        },
        error: (err) => {
          console.error('Update failed', err);
          this.cancelEdit(supplier); // revert locally
          this.fetchSuppliers();

        }
      });
  }

  cancelEdit(supplier: Supplier): void {
    if (supplier._backup) {
      Object.assign(supplier, supplier._backup);
      supplier._backup = null;
    }
    supplier.isEditing = false;
  }

  // --- Delete ---
  deleteSupplier(id: number): void {
    if (confirm('Are you sure you want to delete this supplier?')) {
      this.http.delete(`${environment.apiBaseUrl}/api/suppliers/delete/${id}`)
        .subscribe({
          next: () => {
            this.suppliers = this.suppliers.filter(s => s.id !== id);
            this.playWaterDrop();
            this.fetchSuppliers();
          },
          error: (err) => {
            console.error('Delete failed', err);
            this.playWaterDrop();
            this.fetchSuppliers();

          }
        });
    }
  }

  // --- UI effect ---
  private playWaterDrop(): void {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    const bufferSize = context.sampleRate * 1;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = context.createBufferSource();
    noise.buffer = buffer;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, context.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.8);

    noise.connect(gain).connect(context.destination);
    noise.start();
    noise.stop(context.currentTime + 1);
  }
}
