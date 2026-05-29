import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';

@Component({
	selector: 'app-reset-password',
	standalone: true,
	imports: [ReactiveFormsModule],
	templateUrl: './reset-password.component.html',
	styleUrl: './reset-password.component.css'
})
export class ResetPasswordComponent {
	readonly loading = signal(false);
	readonly submitted = signal(false);
	readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';

	readonly form = this.fb.nonNullable.group({
		password: ['', [Validators.required, Validators.minLength(8)]],
		confirmPassword: ['', Validators.required]
	});

	constructor(
		private readonly api: ApiService,
		private readonly fb: FormBuilder,
		private readonly route: ActivatedRoute,
		private readonly router: Router,
		private readonly toast: ToastService
	) {}

	submit() {
		this.submitted.set(true);

		if (this.form.invalid || this.form.controls.password.value !== this.form.controls.confirmPassword.value) {
			this.form.markAllAsTouched();
			return;
		}

		this.loading.set(true);
		this.api.resetPassword({ token: this.token, password: this.form.controls.password.value }).subscribe({
			next: () => {
				this.toast.success('Password reset successfully. Please sign in.');
				this.router.navigateByUrl('/login');
			},
			error: (error) => {
				this.toast.error(error.error?.message ?? 'Unable to reset password.');
				this.loading.set(false);
			}
		});
	}

	showError(controlName: 'password' | 'confirmPassword') {
		const control = this.form.controls[controlName];
		return control.invalid && (control.touched || this.submitted());
	}

	passwordsMismatch() {
		return this.submitted() && this.form.controls.password.value !== this.form.controls.confirmPassword.value;
	}
}
