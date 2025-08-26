import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ExistingClientService } from '../services/existing-client.service';

@Component({
  selector: 'app-central-navigation',
  templateUrl: './central-navigation.component.html',
  styleUrls: ['./central-navigation.component.css']
})
export class CentralNavigationComponent implements OnInit {
  username: string = '';
  roles: string[] = [];
  userId: string | null = null;
  featureAccess: string[] = [];   // ✅ store allowed features
  trashCount: number = 0;
  historyCount: number = 0;
  depositCount: number = 0;



  constructor(private router: Router, private authService: AuthService, private http: HttpClient, private existingClientService: ExistingClientService) { }

  ngOnInit() {

    const user = this.authService.getUser();
    this.username = (user?.username || '').toLowerCase();
    this.roles = (user?.roles || []).map((r: string) =>
      r.toUpperCase() === 'ONWER' ? 'OWNER' : r
    );
    this.userId = this.authService.getUserId();

    if (!this.username) {
      this.router.navigate(['/login']);
    }

    this.loadFeatureAccess();
    this.loadTrashCount();
    this.loadHistoryCount();
    this.loadDepositCount();

  }


  hasRole(role: string): boolean {
    return this.roles.includes(role.toUpperCase());
  }


  private loadFeatureAccess() {
    const clientName = localStorage.getItem('selectedClient'); // ✅ get current client
    if (!this.userId || !clientName) return;

    const params = new HttpParams()
      .set('clientName', clientName)
      .set('userId', this.userId);

    this.http.get<any[]>(`${environment.apiBaseUrl}/api/feature/all/fetch/shop/staff`, { params })
      .subscribe(data => {
        // ✅ collect all feature names
        this.featureAccess = [...new Set(data.map(d => d.featureName))];
      });
  }

  hasFeature(feature: string): boolean {
    // OWNER/ADMIN always full access
    if (this.roles.includes('OWNER') || this.roles.includes('ADMIN')) return true;
    return this.featureAccess.includes(feature);
  }


  loadTrashCount(): void {
    // ✅ Get logged-in userId
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (!userId) {
      console.error('❌ User ID not found in localStorage');
      return;
    }

    this.existingClientService.getTrashCount(userId).subscribe({
      next: (count: number) => {
        this.trashCount = count;
      },
      error: (err) => {
        console.error('Failed to load trash count:', err);
      }
    });
  }


  loadHistoryCount(): void {
    // ✅ Get logged-in userId
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (!userId) {
      console.error('❌ User ID not found in localStorage');
      return;
    }

    this.existingClientService.loadHistoryCount(userId).subscribe({
      next: (count: number) => {
        this.historyCount = count;
      },
      error: (err) => {
        console.error('Failed to load trash count:', err);
      }
    });
  }


  loadDepositCount(): void {
    // ✅ Get logged-in userId
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (!userId) {
      console.error('❌ User ID not found in localStorage');
      return;
    }

    this.existingClientService.loadDepositCount(userId).subscribe({
      next: (count: number) => {
        this.depositCount = count;
      },
      error: (err) => {
        console.error('Failed to load trash count:', err);
      }
    });
  }


}
