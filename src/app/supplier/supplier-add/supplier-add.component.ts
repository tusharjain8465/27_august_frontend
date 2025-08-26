import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ClientCache } from 'src/app/shared/client-cache';
import { AddClientService } from 'src/app/services/add-client.service';

@Component({
  selector: 'app-supplier-add',
  templateUrl: './supplier-add.component.html',
  styleUrls: ['./supplier-add.component.css']
})
export class SupplierAddComponent implements OnInit {
  submitting = false;

  clients: { id: number, name: string }[] = [];

  form = this.fb.group({
    clientId: [null, Validators.required],
    datetimeIST: ['', Validators.required],
    name: ['', [Validators.required, Validators.maxLength(80)]],
    contactNo: [
      '',
      [
        Validators.required,
        Validators.pattern(/^[6-9]\d{9}$/),
        Validators.minLength(10),
        Validators.maxLength(10)
      ]
    ],
    location: ['', Validators.required]
  });

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private addClientService: AddClientService
  ) { }

  ngOnInit(): void {
    // initialize datetime
    this.form.patchValue({ datetimeIST: this.nowISTForInput() });
    this.loadClients();
  }

  private loadClients() {
    // Subscribe to global client cache
    ClientCache.clients$.subscribe(res => {
      this.clients = res;
    });

    if (!ClientCache.loaded) this.addClientService.refreshClients();
  }

  private nowISTForInput(): string {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const istMs = utcMs + 330 * 60000;
    const d = new Date(istMs);
    return this.toInputValue(d);
  }

  private toInputValue(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  onSubmit() {
    if (this.form.invalid) {
      alert('Please fill all required fields.');
      this.form.markAllAsTouched();
      return;
    }

    const { clientId, ...formData } = this.form.value;
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    let url = `${environment.apiBaseUrl}/api/suppliers/add?userId=${userId}&clientId=${clientId}`;

    this.submitting = true;
    this.http.post(url, formData).subscribe({
      next: (res: any) => {
        alert(`Supplier "${res.name}" added successfully`);
        this.playSoftPing();

        // ✅ Reset form but keep fresh datetime
        this.form.reset({
          clientId: null,
          datetimeIST: this.nowISTForInput(),
          name: '',
          contactNo: '',
          location: ''
        });

        this.submitting = false;
      },
      error: (err) => {
        console.error(err);
        this.submitting = false;
        this.playSoftPing();
      }
    });
  }

  private playSoftPing() {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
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
}
