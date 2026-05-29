import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';

@Component({
	selector: 'app-login',
	standalone: true,
	imports: [ReactiveFormsModule],
	templateUrl: './login.component.html',
	styleUrl: './login.component.css'
})
export class LoginComponent {
	readonly loading = signal(false);
	readonly resetLoading = signal(false);
	readonly error = signal('');
	readonly submitted = signal(false);
	readonly form = this.fb.nonNullable.group({
		email: ['admin@flowtrack.local', [Validators.required, Validators.email]],
		password: ['password123', [Validators.required, Validators.minLength(8)]]
	});

	constructor(
		private readonly api: ApiService,
		private readonly fb: FormBuilder,
		private readonly auth: AuthService,
		private readonly router: Router,
		private readonly toast: ToastService
	) { }

	submit() {
		this.submitted.set(true);

		if (this.form.invalid) {
			this.form.markAllAsTouched();
			return;
		}

		this.loading.set(true);
		this.error.set('');
		this.auth.login(this.form.controls.email.value, this.form.controls.password.value).subscribe({
			next: () => {
				this.toast.success('Login successful.');
				this.router.navigateByUrl('/');
			},
			error: (error) => {
				const message = error.error?.message ?? 'Unable to sign in';
				this.error.set(message);
				this.toast.error(message);
				this.loading.set(false);
			}
		});
	}

	forgotPassword() {
		const emailControl = this.form.controls.email;

		if (emailControl.invalid) {
			emailControl.markAsTouched();
			this.toast.error('Enter your email address first.');
			return;
		}

		this.resetLoading.set(true);
		this.error.set('');
		this.api.requestPasswordReset(emailControl.value).subscribe({
			next: (result) => {
				this.resetLoading.set(false);

				if (!result.resetUrl) {
					this.toast.error('No user found with this email address.');
					return;
				}

				const resetUrl = new URL(result.resetUrl);
				this.router.navigateByUrl(`${resetUrl.pathname}${resetUrl.search}`);
			},
			error: (error) => {
				const message = error.error?.message ?? 'Unable to open reset password.';
				this.error.set(message);
				this.toast.error(message);
				this.resetLoading.set(false);
			}
		});
	}

	showError(controlName: 'email' | 'password') {
		const control = this.form.controls[controlName];
		return control.invalid && (control.touched || this.submitted());
	}
}
