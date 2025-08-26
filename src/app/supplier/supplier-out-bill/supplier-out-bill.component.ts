import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ClientCache } from 'src/app/shared/client-cache';
import { AddClientService } from 'src/app/services/add-client.service';

interface Supplier {
  id: number;
  name: string;
  contactNo?: string;
  location?: string;
}

@Component({
  selector: 'app-supplier-out-bill',
  templateUrl: './supplier-out-bill.component.html',
  styleUrls: ['./supplier-out-bill.component.css']
})
export class SupplierOutBillComponent implements OnInit {
  outBillForm!: FormGroup;
  suppliers: Supplier[] = [];
  clients: { id: number; name: string }[] = [];

  selectedFiles: File[] = [];
  submitting = false;
  successMsg = '';
  indianDateTime: string = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private addClientService: AddClientService
  ) { }


  ngOnInit(): void {
    this.indianDateTime = this.getCurrentISTDateTime();

    this.outBillForm = this.fb.group({
      date: [this.indianDateTime, Validators.required],
      client: ['', Validators.required],
      supplier: ['', Validators.required],
      amount: ['', [Validators.required, Validators.min(1)]],
      files: [null]
    });

    this.loadClients();

    // 🔑 Whenever client changes, reload suppliers only if valid
    this.outBillForm.get('client')?.valueChanges.subscribe((clientId) => {
      if (clientId) {
        this.loadSuppliers(clientId);
      } else {
        this.suppliers = []; // clear suppliers if no client selected
        this.outBillForm.get('supplier')?.reset();
      }
    });
  }

  // Load suppliers only if client is selected
  private loadSuppliers(clientId: number): void {
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (!userId || !clientId) {
      this.suppliers = [];
      return;
    }

    const url = `${environment.apiBaseUrl}/api/suppliers/all-supplier?userId=${userId}&clientId=${clientId}`;

    this.http.get<Supplier[]>(url).subscribe({
      next: (res) => (this.suppliers = res),
      error: (err) => {
        console.error('Failed to load suppliers', err);
        this.suppliers = [];
      }
    });
  }


  // Load clients from cache/service
  private loadClients(): void {
    ClientCache.clients$.subscribe((res) => {
      this.clients = res;
    });

    if (!ClientCache.loaded) {
      this.addClientService.refreshClients();
    }
  }

  // IST datetime helper
  private getCurrentISTDateTime(): string {
    const now = new Date();
    const istOffset = 330;
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const istTime = new Date(utc + istOffset * 60000);

    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${istTime.getFullYear()}-${pad(istTime.getMonth() + 1)}-${pad(
      istTime.getDate()
    )}T${pad(istTime.getHours())}:${pad(istTime.getMinutes())}`;
  }

  // File selection
  onFileSelected(event: any): void {
    if (event.target.files?.length > 0) {
      this.selectedFiles = Array.from(event.target.files);
      this.outBillForm.patchValue({ files: this.selectedFiles });
    }
  }

  private playSoftPing() {
    const context = new (window.AudioContext ||
      (window as any).webkitAudioContext)();
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, context.currentTime);

    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.6, context.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.9);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 1);
  }

  onSubmit(): void {
    if (this.outBillForm.invalid) {
      this.outBillForm.markAllAsTouched();
      return;
    }

    this.submitting = true;

    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    const supplier = this.outBillForm.value.supplier;
    const amount = this.outBillForm.value.amount;
    const date = this.outBillForm.value.date;
    const clientId = this.outBillForm.value.client;

    // ✅ Only files go in FormData
    const formData = new FormData();
    this.selectedFiles.forEach((file) => formData.append('files', file));

    // ✅ Build URL with all params
    const url =
      `${environment.apiBaseUrl}/api/in-bills/out-bill` +
      `?supplier=${encodeURIComponent(supplier)}` +
      `&amount=${encodeURIComponent(amount)}` +
      `&date=${encodeURIComponent(date)}` +
      `&userId=${encodeURIComponent(userId)}` +
      `&clientId=${encodeURIComponent(clientId)}`;

    this.http.post(url, formData).subscribe({
      next: () => {
        this.successMsg = 'In Bill submitted successfully!';
        this.playSoftPing();
        setTimeout(() => {
          this.selectedFiles = [];
          this.indianDateTime = this.getCurrentISTDateTime();
          this.outBillForm.reset({ date: this.indianDateTime });
          this.successMsg = '';
        }, 2000);
        this.submitting = false;
      },
      error: (err) => {
        console.error(err);
        this.playSoftPing();
        this.submitting = false;
      }
    });
  }


}
