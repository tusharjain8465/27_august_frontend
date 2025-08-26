import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';

interface Staff {
  id: number;
  username: string;
  mail: string;
  password: string;
  mobileNumber: number;
  shopOwnerUsername?: string;
}

@Component({
  selector: 'app-staff-management',
  templateUrl: './staff-management.component.html',
  styleUrls: ['./staff-management.component.css']
})
export class StaffManagementComponent implements OnInit {
  staffForm!: FormGroup;
  staffList: Staff[] = [];
  ownerId: number | null = null;  // ✅ dynamically from localStorage

  constructor(private fb: FormBuilder, private http: HttpClient) { }

  ngOnInit(): void {
    // ✅ Get logged-in userId from localStorage
    const user = localStorage.getItem('user');
    this.ownerId = user ? JSON.parse(user).id : null;

    this.staffForm = this.fb.group({
      username: ['', Validators.required],
      mail: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      mobileNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]]
    });

    if (this.ownerId) {
      this.loadStaff();
    }
  }

  // ✅ Load all staff for the owner
  loadStaff() {
    if (!this.ownerId) return;

    const params = new HttpParams().set('userId', this.ownerId.toString());
    this.http.get<Staff[]>(`${environment.apiBaseUrl}/api/users/staffs`, { params })
      .subscribe({
        next: (data) => this.staffList = data,
        error: (err) => console.error('Error loading staff', err)
      });
  }

  // ✅ Add new staff
  addStaff() {
    if (this.staffForm.valid && this.ownerId) {
      const params = new HttpParams().set('userId', this.ownerId.toString());
      this.http.post(`${environment.apiBaseUrl}/api/users/add-staff`, this.staffForm.value, { params, responseType: 'text' })
        .subscribe({
          next: (res) => {
            console.log('Staff added:', res);
            this.loadStaff(); // refresh list
            this.staffForm.reset();
          },
          error: (err) => console.error('Error adding staff', err)
        });
    }
  }

  // ✅ Remove staff by username
  removeStaff(username: string) {
    if (!this.ownerId) return;

    const params = new HttpParams()
      .set('username', username)
      .set('userId', this.ownerId.toString());

    this.http.post(`${environment.apiBaseUrl}/api/users/remove-staff`, null, { params, responseType: 'text' })
      .subscribe({
        next: (res) => {
          console.log('Staff removed:', res);
          this.loadStaff(); // refresh list
        },
        error: (err) => console.error('Error removing staff', err)
      });
  }
}
