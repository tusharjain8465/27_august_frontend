import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { AddClientService } from 'src/app/services/add-client.service';
import { ClientCache } from 'src/app/shared/client-cache';

interface Supplier {
  id: number;
  name: string;
}

interface Bill {
  id: number;
  supplierName: string;
  dateTime: string;
  amount: number;
  type: string;
  isEditing?: boolean;
  originalAmount?: number;
}

@Component({
  selector: 'app-supplier-all-bills',
  templateUrl: './supplier-all-bills.component.html',
  styleUrls: ['./supplier-all-bills.component.css']
})
export class SupplierAllBillsComponent implements OnInit {

  suppliers: Supplier[] = [];
  bills: Bill[] = [];
  clients: { id: number; name: string }[] = [];

  filteredBills: Bill[] = [];
  groupedBills: { [key: string]: Bill[] } = {};
  selectedClientId: number | null = null;


  selectedSupplierName: string = '';   // supplier is a string name
  selectedBillType: string = '';
  startDate: string = '';
  endDate: string = '';
  searchText: string = '';

  page: number = 0;
  size: number = 20;
  totalPages: number = 0;
  totalElements: number = 0;

  constructor(private http: HttpClient, private addClientService: AddClientService
  ) { }

  ngOnInit(): void {
    this.loadClients();
  }

  // Load clients
  private loadClients(): void {
    ClientCache.clients$.subscribe((res) => {
      this.clients = res;

      // ✅ auto-select first client if none selected
      if (this.clients.length > 0 && !this.selectedClientId) {
        this.selectedClientId = this.clients[0].id;
        this.fetchSuppliers();
        this.fetchBills();
      }
    });

    if (!ClientCache.loaded) {
      this.addClientService.refreshClients();
    }
  }

  // Triggered when user selects a new client from dropdown
  onClientChange(clientId: number): void {
    this.selectedClientId = clientId;
    this.fetchSuppliers();
    this.fetchBills();
  }

  // Fetch suppliers
  private fetchSuppliers(): void {
    if (!this.selectedClientId) {
      this.suppliers = [];
      return;
    }

    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    const url = `${environment.apiBaseUrl}/api/suppliers/all-supplier?userId=${userId}&clientId=${this.selectedClientId}`;

    this.http.get<Supplier[]>(url).subscribe({
      next: (res) => (this.suppliers = res),
      error: (err) => {
        console.error('Failed to load suppliers', err);
        this.suppliers = [];
      }
    });
  }

  fetchBills(): void {
    let params = new HttpParams()
      .set('page', this.page.toString())
      .set('size', this.size.toString());

    // supplier name (string) instead of supplierId
    if (this.selectedSupplierName) {
      params = params.set('supplier', this.selectedSupplierName);
    }

    // bill type
    if (this.selectedBillType) {
      params = params.set('type', this.selectedBillType);
    }

    // dates
    if (this.startDate) params = params.set('startDate', this.startDate);
    if (this.endDate) params = params.set('endDate', this.endDate);

    // search
    if (this.searchText) params = params.set('search', this.searchText);

    // ✅ add userId & clientId (required)
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (userId) params = params.set('userId', userId.toString());
    if (this.selectedClientId) {
      params = params.set('clientId', this.selectedClientId.toString());
    } else {
      // 🚨 if backend requires clientId, block call until selected
      console.error("ClientId is required but not selected!");
      return;
    }

    this.http.get<any>(`${environment.apiBaseUrl}/api/in-bills/all-bills`, { params }).subscribe(
      data => {
        const billsData = data.content || [];

        this.bills = billsData.map((b: any) => ({
          id: b.id,
          supplierName: b.supplierName,
          dateTime: b.dateTime,
          amount: b.amount,
          type: b.type.toLowerCase(),
          isEditing: false,
          originalAmount: b.amount
        }));

        this.totalPages = data.totalPages;
        this.totalElements = data.totalElements;

        this.filterBills();
      },
      err => console.error(err)
    );
  }

  resetFilters(): void {
    this.selectedSupplierName = '';
    this.selectedBillType = '';
    this.startDate = '';
    this.endDate = '';
    this.searchText = '';
    this.page = 0;
    // ❌ keep clientId mandatory, so don’t reset it
    this.fetchBills();
  }


  get groupedDates(): string[] {
    return Object.keys(this.groupedBills);
  }

  filterBills(): void {
    this.filteredBills = this.bills.filter(bill => {
      let match = true;

      if (this.selectedBillType) match = match && bill.type === this.selectedBillType;
      return match;
    });

    // Group by date
    this.groupedBills = {};
    this.filteredBills.forEach(bill => {
      const dateKey = new Date(bill.dateTime).toDateString();
      if (!this.groupedBills[dateKey]) this.groupedBills[dateKey] = [];
      this.groupedBills[dateKey].push(bill);
    });
  }

  getSupplierNameById(id: number): string {
    const supplier = this.suppliers.find(s => s.id === id);
    return supplier ? supplier.name : '';
  }


  // Edit/Discard
  editBill(bill: Bill): void {
    bill.isEditing = true;
  }

  discardEdit(bill: Bill): void {
    bill.amount = bill.originalAmount!;
    bill.isEditing = false;
  }

  submitEdit(bill: Bill): void {
    const params = new HttpParams().set('amount', bill.amount.toString());
    this.http.put(`${environment.apiBaseUrl}/api/in-bills/amount-edit/${bill.id}`, null, { params }).subscribe(
      () => {
        bill.isEditing = false;
        bill.originalAmount = bill.amount;
        this.fetchBills();

      },
      err => { this.fetchBills(); }

    );
  }

  // Delete
  deleteBill(bill: Bill): void {
    if (confirm('Are you sure you want to delete this bill?')) {
      this.http.delete(`${environment.apiBaseUrl}/api/in-bills/delete/${bill.id}`).subscribe(
        () => this.fetchBills(),
        err => this.fetchBills()
      );

      this.playWaterDrop();
      this.fetchBills();
    }
  }


  private playWaterDrop() {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Create white noise
    const bufferSize = context.sampleRate * 1; // 1 second buffer
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1; // white noise
    }

    const noise = context.createBufferSource();
    noise.buffer = buffer;

    // Create gain node to shape the envelope and reduce volume
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, context.currentTime + 0.01); // low volume attack
    gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.8); // decay

    noise.connect(gain).connect(context.destination);
    noise.start();
    noise.stop(context.currentTime + 1); // stop after 1 second
  }


  // Pagination
  goToPage(pageIndex: number) {
    if (pageIndex < 0 || pageIndex >= this.totalPages) return;
    this.page = pageIndex;
    this.fetchBills();
  }

  nextPage() {
    this.goToPage(this.page + 1);
  }

  prevPage() {
    this.goToPage(this.page - 1);
  }

  onSearchChange() {
    this.page = 0;
    this.fetchBills();
  }
}
