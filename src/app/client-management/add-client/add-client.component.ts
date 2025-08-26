import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AddClientService } from 'src/app/services/add-client.service';

@Component({
  selector: 'app-add-client',
  templateUrl: './add-client.component.html',
  styleUrls: ['./add-client.component.css']
})
export class AddClientComponent {
  clientForm: FormGroup;
  showToast = false;

  constructor(
    private fb: FormBuilder,
    private addClientService: AddClientService
  ) {
    this.clientForm = this.fb.group({
      clientName: ['', Validators.required],
      location: [''],
      contact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]]
    });
  }

  onSubmit(): void {
    if (this.clientForm.valid) {
      const payload = {
        name: this.clientForm.get('clientName')?.value,
        location: this.clientForm.get('location')?.value,
        contact: this.clientForm.get('contact')?.value
      };

      // ✅ Get logged-in userId from localStorage
      const user = localStorage.getItem('user');
      const userId = user ? JSON.parse(user).id : null;

      if (!userId) {
        console.error('❌ User ID not found in localStorage. Please log in again.');
        return;
      }

      // ✅ Pass both userId and payload to service
      this.addClientService.addClient(userId, payload).subscribe({
        next: (res: any) => {
          console.log('✅ Client added:', res);

          this.showToast = true;
          setTimeout(() => (this.showToast = false), 3000);

          this.clientForm.reset();
        },
        error: (err: any) => {
          console.error('❌ Error while adding client:', err);
        }
      });

      console.log('Client Saved Payload:', payload);
    }
  }

  get contactInvalid() {
    const control = this.clientForm.get('contact');
    return control?.invalid && (control.dirty || control.touched);
  }
}
