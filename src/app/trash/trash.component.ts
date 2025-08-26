import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { ClientCache } from '../shared/client-cache';
import { AddClientService } from '../services/add-client.service';

interface SaleEntry {
  id: number;
  accessoryName: string;
  quantity?: number;
  totalPrice: number;
  profit?: number;
  returnFlag?: boolean;
  saleDateTime: string;
  clientName: string;
  note?: string;
  isEditing?: boolean;
}

interface GroupedSales {
  date: string;
  entries: SaleEntry[];
}

@Component({
  selector: 'app-trash',
  templateUrl: './trash.component.html',
  styleUrls: ['./trash.component.css']
})
export class TrashComponent implements OnInit {

  clients: any[] = [];
  selectedClient: string = '';
  groupedSales: GroupedSales[] = [];

  private salesBaseUrl = `${environment.apiBaseUrl}/api/sales`;
  private userId: number | null = null;

  constructor(private http: HttpClient, private addClientService: AddClientService) { }

  ngOnInit(): void {
    const user = localStorage.getItem('user');
    this.userId = user ? JSON.parse(user).id : null;

    this.loadClients();
    this.fetchAllSales();
  }

  private loadClients(): void {
    ClientCache.clients$.subscribe(res => {
      this.clients = res;
    });

    if (!ClientCache.loaded) this.addClientService.refreshClients();
  }

  filterSales(): void {
    if (this.selectedClient) {
      this.http.get<SaleEntry[]>(
        `${this.salesBaseUrl}/all-sales-deleted/by-client/${this.selectedClient}?userId=${this.userId}`
      ).subscribe(data => {
        this.groupedSales = this.groupSalesByDate(data);
      });
    } else {
      this.fetchAllSales();
    }
  }

  fetchAllSales(): void {
    this.http.get<SaleEntry[]>(
      `${this.salesBaseUrl}/all-sales-deleted?userId=${this.userId}`
    ).subscribe(data => {
      this.groupedSales = this.groupSalesByDate(data);
    });
  }


  private groupSalesByDate(sales: SaleEntry[]): GroupedSales[] {
    const grouped: { [date: string]: SaleEntry[] } = {};

    for (const sale of sales) {
      const date = sale.saleDateTime.split('T')[0];
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(sale);
    }

    return Object.entries(grouped).map(([date, entries]) => ({ date, entries }));
  }

  deleteEntry(entry: SaleEntry): void {
    if (confirm(`Are you sure you want to delete "${entry.accessoryName}"?`)) {
      this.http.delete(
        `${this.salesBaseUrl}/delete/${entry.id}?userId=${this.userId}`
      ).subscribe(() => this.fetchAllSales(), () => this.fetchAllSales());
      this.playWaterDrop();
    }
  }

  restoreEntry(entry: SaleEntry): void {
    if (confirm(`Are you sure you want to restore on same date and time "${entry.accessoryName}"?`)) {
      this.http.delete(
        `${this.salesBaseUrl}/restore/${entry.id}?userId=${this.userId}`
      ).subscribe(() => this.fetchAllSales(), () => this.fetchAllSales());
      this.playSoftPing();
    }
  }

  // 🔊 Same sound functions as before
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

  private playWaterDrop() {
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
