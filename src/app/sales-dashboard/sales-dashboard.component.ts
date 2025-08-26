import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ClientCache } from '../shared/client-cache';
import { AddClientService } from '../services/add-client.service';

interface PeriodData {
  label: string;  // day, date, or month
  sale: number;
  profit: number;
}

@Component({
  selector: 'app-sales-dashboard',
  templateUrl: './sales-dashboard.component.html',
  styleUrls: ['./sales-dashboard.component.css']
})
export class SalesDashboardComponent implements OnInit {

  clients: { id: number, name: string }[] = [];
  filter = { client: 'All' };


  currentPeriod: 'today' | 'week' | 'month' = 'today';
  private baseUrl = environment.apiBaseUrl;


  averageSale = 0;
  averageProfit = 0;
  highestSale = 0;
  highestProfit = 0;

  periodData: PeriodData[] = [];

  totalSale = 0;
  totalProfit = 0;

  private apiUrl = `${this.baseUrl}/api/sales/graph-data`;

  constructor(private http: HttpClient, private addClientService: AddClientService) { }

  ngOnInit() {
    this.fetchDataFromApi();
    this.loadClients();

  }

  onClientChange(clientId: string) {
    this.filter.client = clientId;

    // ✅ Always reset to today when client is changed
    this.currentPeriod = 'today';

    // ✅ Fetch new data
    this.fetchDataFromApi();
  }

  private loadClients() {
    // Subscribe to global client cache
    ClientCache.clients$.subscribe(res => {
      this.clients = res;
    });

    // Fetch from backend only if cache not loaded
    if (!ClientCache.loaded) this.addClientService.refreshClients();
  }



  onPeriodChange(period: 'today' | 'week' | 'month') {
    this.currentPeriod = period;
    this.fetchDataFromApi();
  }

  fetchDataFromApi() {
    let queryParams: string[] = [];

    // ✅ Always add period
    queryParams.push(`period=${this.currentPeriod}`);

    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    // ✅ Add client filter if not "All"
    if (this.filter.client && this.filter.client !== 'All') {
      queryParams.push(`clientId=${this.filter.client}`);
    }

    queryParams.push(`userId=${userId}`);

    // ✅ Final API URL
    const url = `${this.apiUrl}?${queryParams.join('&')}`;
    console.log('Fetching from:', url);  // check URL in console

    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.averageSale = res.averageSale;
        this.averageProfit = res.averageProfit;
        this.highestSale = res.highestSale;
        this.highestProfit = res.highestProfit;

        // Transform backend response to periodData for table
        this.periodData = res.labels.map((label: string, index: number) => ({
          label: label,
          sale: res.salesData[index] || 0,
          profit: res.profitData[index] || 0
        }));

        // Totals
        this.totalSale = this.periodData.reduce((sum, item) => sum + item.sale, 0);
        this.totalProfit = this.periodData.reduce((sum, item) => sum + item.profit, 0);
      },
      error: (err) => {
        console.error('Error fetching sales data:', err);
      }
    });
  }

}
