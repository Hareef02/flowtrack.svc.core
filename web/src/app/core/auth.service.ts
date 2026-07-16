import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { User } from './models';
import { ToastService } from './toast.service';

const API_URL = environment.apiUrl;
const TOKEN_KEY = 'flowtrack_token';
const USER_KEY = 'flowtrack_user';
const SESSION_EXPIRES_AT_KEY = 'flowtrack_session_expires_at';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(this.loadUser());
  private logoutTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
    private readonly toast: ToastService
  ) {
    if (this.user()) {
      this.scheduleAutoLogout();
    }
  }

  login(email: string, password: string) {
    return this.http.post<{ expiresAt: number | null; token: string; user: User }>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap((result) => {
        const expiresAt = result.expiresAt ?? this.expiresAtFromToken(result.token);
        localStorage.setItem(TOKEN_KEY, result.token);
        localStorage.setItem(USER_KEY, JSON.stringify(result.user));
        localStorage.setItem(SESSION_EXPIRES_AT_KEY, String(expiresAt));
        this.user.set(result.user);
        this.scheduleAutoLogout();
      })
    );
  }

  logout(showMessage = false) {
    this.clearLogoutTimer();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(SESSION_EXPIRES_AT_KEY);
    this.user.set(null);

    if (showMessage) {
      this.toast.info('Session expired. Please sign in again.');
      this.router.navigateByUrl('/login');
    }
  }

  token() {
    return localStorage.getItem(TOKEN_KEY);
  }

  updateCurrentUser(user: User) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.user.set(user);
  }

  isAuthenticated() {
    if (this.isSessionExpired()) {
      this.logout();
      return false;
    }

    return Boolean(this.token());
  }

  private loadUser(): User | null {
    if (this.isSessionExpired()) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(SESSION_EXPIRES_AT_KEY);
      return null;
    }

    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) as User : null;
  }

  private scheduleAutoLogout() {
    this.clearLogoutTimer();

    const expiresAt = Number(localStorage.getItem(SESSION_EXPIRES_AT_KEY));

    const remainingMs = expiresAt - Date.now();

    if (remainingMs <= 0) {
      this.logout(true);
      return;
    }

    this.logoutTimer = setTimeout(() => this.logout(true), remainingMs);
  }

  private clearLogoutTimer() {
    if (this.logoutTimer) {
      clearTimeout(this.logoutTimer);
      this.logoutTimer = null;
    }
  }

  private isSessionExpired() {
    const expiresAt = Number(localStorage.getItem(SESSION_EXPIRES_AT_KEY));
    return !expiresAt || Date.now() >= expiresAt;
  }

  private expiresAtFromToken(token: string) {
    try {
      const [, payload] = token.split('.');
      const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
      return decoded.exp ? decoded.exp * 1000 : Date.now();
    } catch {
      return Date.now();
    }
  }
}
