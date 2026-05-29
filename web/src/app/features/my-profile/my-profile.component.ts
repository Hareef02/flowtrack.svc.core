import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { User } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
	selector: 'app-my-profile',
	standalone: true,
	imports: [ReactiveFormsModule],
	templateUrl: './my-profile.component.html',
	styleUrl: './my-profile.component.css'
})
export class MyProfileComponent {
	private readonly api = inject(ApiService);
	private readonly auth = inject(AuthService);
	private readonly fb = inject(FormBuilder);
	private readonly toast = inject(ToastService);
	private currentUser: User | null = null;

	@Output() readonly cancelled = new EventEmitter<void>();

	@Input() set user(value: User | null) {
		this.currentUser = value;
		this.form.patchValue({
			firstName: this.firstName(),
			lastName: this.lastName(),
			email: value?.email ?? '',
			description: value?.description ?? ''
		}, { emitEvent: false });
		this.avatar.set(value?.avatarUrl ?? null);
	}

	get user() {
		return this.currentUser;
	}

	readonly avatar = signal<string | null>(null);
	readonly saving = signal(false);

	readonly form = this.fb.nonNullable.group({
		firstName: ['', Validators.required],
		lastName: [''],
		email: ['', [Validators.required, Validators.email]],
		description: ['']
	});

	firstName() {
		return (this.user?.name ?? '').split(' ')[0] ?? '';
	}

	lastName() {
		return (this.user?.name ?? '').split(' ').slice(1).join(' ');
	}

	initials() {
		return (this.user?.name ?? 'User')
			.split(' ')
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();
	}

	saveProfile() {
		if (this.form.invalid) {
			this.form.markAllAsTouched();
			return;
		}

		const raw = this.form.getRawValue();
		const name = `${raw.firstName} ${raw.lastName}`.trim();
		this.saving.set(true);

		this.api.updateMe({
			name,
			email: raw.email,
			description: raw.description,
			avatarUrl: this.avatar()
		}).subscribe({
			next: (user) => {
				this.auth.updateCurrentUser(user);
				this.toast.success('Profile saved.');
				this.saving.set(false);
			},
			error: (error) => {
				this.toast.error(error.error?.message ?? 'Unable to save profile.');
				this.saving.set(false);
			}
		});
	}

	uploadAvatar(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];

		if (!file) {
			return;
		}

		if (!file.type.startsWith('image/')) {
			this.toast.error('Please choose an image file.');
			input.value = '';
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			const value = String(reader.result);
			this.avatar.set(value);
			this.saveAvatar(value);
			input.value = '';
		};
		reader.readAsDataURL(file);
	}

	forgotPassword() {
		const email = this.user?.email;

		if (!email) {
			this.toast.error('Email is missing for this profile.');
			return;
		}

		this.api.requestPasswordReset(email).subscribe({
			next: () => this.toast.success('Password reset link sent to your email.'),
			error: (error) => this.toast.error(error.error?.message ?? 'Unable to send password reset link.')
		});
	}

	private saveAvatar(avatarUrl: string) {
		if (!this.user) {
			return;
		}

		const raw = this.form.getRawValue();
		const name = `${raw.firstName || this.firstName()} ${raw.lastName || this.lastName()}`.trim();

		this.api.updateMe({
			name,
			email: raw.email || this.user.email,
			description: raw.description,
			avatarUrl
		}).subscribe({
			next: (user) => {
				this.auth.updateCurrentUser(user);
				this.toast.success('Profile image updated.');
			},
			error: (error) => {
				this.avatar.set(this.user?.avatarUrl ?? null);
				this.toast.error(error.error?.message ?? 'Unable to update profile image.');
			}
		});
	}
}
