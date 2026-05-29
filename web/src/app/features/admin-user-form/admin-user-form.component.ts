import { Component, EventEmitter, Output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Role } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
	selector: 'app-admin-user-form',
	standalone: true,
	imports: [ReactiveFormsModule],
	templateUrl: './admin-user-form.component.html',
	styleUrl: './admin-user-form.component.css'
})
export class AdminUserFormComponent {
	@Output() readonly created = new EventEmitter<void>();
	@Output() readonly cancelled = new EventEmitter<void>();

	readonly submitted = signal(false);
	readonly roles: Role[] = ['Employee', 'Manager', 'HR', 'Admin'];
	readonly form = this.fb.nonNullable.group({
		firstName: ['', Validators.required],
		lastName: ['', Validators.required],
		description: [''],
		email: ['', [Validators.required, Validators.email]],
		password: ['', [Validators.required, Validators.minLength(8)]],
		confirmPassword: ['', Validators.required],
		role: ['Employee' as Role, Validators.required]
	}, { validators: this.passwordsMatch });

	constructor(
		private readonly fb: FormBuilder,
		private readonly api: ApiService,
		private readonly toast: ToastService
	) {}

	submit() {
		this.submitted.set(true);

		if (this.form.invalid) {
			this.form.markAllAsTouched();
			return;
		}

		const value = this.form.getRawValue();
		const name = `${value.firstName.trim()} ${value.lastName.trim()}`.trim();

		this.api.createUser({
			name,
			email: value.email,
			password: value.password,
			role: value.role
		}).subscribe({
			next: (user) => {
				this.toast.success(`${user.name} created successfully.`);
				this.form.reset({
					firstName: '',
					lastName: '',
					description: '',
					email: '',
					password: '',
					confirmPassword: '',
					role: 'Employee'
				});
				this.submitted.set(false);
				this.created.emit();
			},
			error: (error) => this.toast.error(error.error?.message ?? 'Unable to create user.')
		});
	}

	showError(controlName: 'firstName' | 'lastName' | 'description' | 'email' | 'password' | 'confirmPassword' | 'role') {
		const control = this.form.controls[controlName];
		return control.invalid && (control.touched || this.submitted());
	}

	showPasswordMismatch() {
		return this.form.hasError('passwordMismatch') && (this.form.controls.confirmPassword.touched || this.submitted());
	}

	private passwordsMatch(control: AbstractControl): ValidationErrors | null {
		const password = control.get('password')?.value;
		const confirmPassword = control.get('confirmPassword')?.value;

		if (!password || !confirmPassword) {
			return null;
		}

		return password === confirmPassword ? null : { passwordMismatch: true };
	}
}
