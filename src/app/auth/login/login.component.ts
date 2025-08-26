import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AddClientService } from 'src/app/services/add-client.service';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  loginForm: FormGroup;
  hidePassword: boolean = true;
  errorMessage: string = '';
  userData: any = null;

  constructor(
    private fb: FormBuilder,
    private clientsvc: AddClientService,
    private router: Router,
    private authService: AuthService
  ) {
    this.loginForm = this.fb.group({
      username: [''],
      mail: [''],
      mobileNumber: [''],
      password: ['', Validators.required]
    });

    this.setupFieldMutualExclusion();
  }

  setupFieldMutualExclusion(): void {
    this.loginForm.get('username')?.valueChanges.subscribe(val => {
      if (val) {
        this.loginForm.get('mail')?.disable({ emitEvent: false });
        this.loginForm.get('mobileNumber')?.disable({ emitEvent: false });
      } else {
        this.enableIfAllEmpty();
      }
    });

    this.loginForm.get('mail')?.valueChanges.subscribe(val => {
      if (val) {
        this.loginForm.get('username')?.disable({ emitEvent: false });
        this.loginForm.get('mobileNumber')?.disable({ emitEvent: false });
      } else {
        this.enableIfAllEmpty();
      }
    });

    this.loginForm.get('mobileNumber')?.valueChanges.subscribe(val => {
      if (val) {
        this.loginForm.get('username')?.disable({ emitEvent: false });
        this.loginForm.get('mail')?.disable({ emitEvent: false });
      } else {
        this.enableIfAllEmpty();
      }
    });
  }

  enableIfAllEmpty(): void {
    const username = this.loginForm.get('username')?.value;
    const mail = this.loginForm.get('mail')?.value;
    const mobile = this.loginForm.get('mobileNumber')?.value;

    if (!username && !mail && !mobile) {
      this.loginForm.get('username')?.enable({ emitEvent: false });
      this.loginForm.get('mail')?.enable({ emitEvent: false });
      this.loginForm.get('mobileNumber')?.enable({ emitEvent: false });
    }
  }

  onSubmit(): void {
    if (!this.loginForm.valid) {
      this.errorMessage = 'Please enter a valid password and one of username/mail/mobile.';
      return;
    }

    const { username, mail, mobileNumber, password } = this.loginForm.value;
    const loginPayload = { username, mail, mobileNumber, password };

    this.clientsvc.loginUser(loginPayload).subscribe({
      next: (res: any) => {
        console.log('✅ Login successful', res);

        this.userData = res.user;

        // ✅ Use AuthService to save everything in localStorage
        this.authService.saveUserAndToken(res.token, res.user);

        // ✅ Start auto logout
        this.authService.startAutoLogout();

        // ✅ Navigate to central navigation
        this.router.navigate(['/central-navigation']);
      },
      error: (err) => {
        console.error('Login failed', err);
        this.errorMessage = 'Login failed. Please check your credentials.';
      }
    });
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  loginWithGoogle() {
    console.log('Login with Google clicked');
  }

  loginWithFacebook() {
    console.log('Login with Facebook clicked');
  }

  forgotPassword(): void {
    this.router.navigate(['forget-password']);
  }
}
