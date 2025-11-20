import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Storage } from '@ionic/storage-angular';
import { BehaviorSubject, Observable } from 'rxjs';
import { AppSettings, UserProfile } from '../models/user.model';
import { SettingsService } from './settings.service';

const USERS_KEY = 'mc_users';
const SESSION_KEY = 'mc_session';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private storageReady: Promise<Storage>;
  private users: UserProfile[] = [];
  private currentUserSubject = new BehaviorSubject<UserProfile | null>(null);
  private bootstrapPromise: Promise<void>;

  constructor(
    private storage: Storage,
    private router: Router,
    private settingsService: SettingsService,
  ) {
    this.storageReady = this.storage.create();
    this.bootstrapPromise = this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    await this.storageReady;
    this.users = (await this.storage.get(USERS_KEY)) || [];
    const sessionId = await this.storage.get(SESSION_KEY);
    if (sessionId) {
      const user = this.users.find(u => u.id === sessionId) || null;
      this.currentUserSubject.next(user);
      if (user) {
        await this.settingsService.updateSettings({
          language: user.language,
          notificationsEnabled: user.notificationsEnabled,
        } as AppSettings);
      }
    }
  }

  user$(): Observable<UserProfile | null> {
    return this.currentUserSubject.asObservable();
  }

  get currentUser(): UserProfile | null {
    return this.currentUserSubject.value;
  }

  async isAuthenticated(): Promise<boolean> {
    await this.bootstrapPromise;
    return !!this.currentUserSubject.value;
  }

  async register(name: string, email: string, password: string): Promise<UserProfile> {
    await this.storageReady;
    const exists = this.users.some(u => u.email === email.toLowerCase());
    if (exists) {
      throw new Error('Ya existe una cuenta con ese correo');
    }

    const passwordHash = await this.hashPassword(password);
    const newUser: UserProfile = {
      id: crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`,
      name,
      email: email.toLowerCase(),
      passwordHash,
      language: 'es',
      notificationsEnabled: true,
      createdAt: new Date().toISOString(),
    };

    this.users.push(newUser);
    await this.storage.set(USERS_KEY, this.users);
    await this.storage.set(SESSION_KEY, newUser.id);
    this.currentUserSubject.next(newUser);
    await this.settingsService.updateSettings({
      language: newUser.language,
      notificationsEnabled: newUser.notificationsEnabled,
    });
    return newUser;
  }

  async login(email: string, password: string): Promise<boolean> {
    await this.storageReady;
    const passwordHash = await this.hashPassword(password);
    const user = this.users.find(
      u => u.email === email.toLowerCase() && u.passwordHash === passwordHash,
    );
    if (!user) {
      return false;
    }
    await this.storage.set(SESSION_KEY, user.id);
    this.currentUserSubject.next(user);
    return true;
  }

  async logout(): Promise<void> {
    await this.storageReady;
    await this.storage.remove(SESSION_KEY);
    this.currentUserSubject.next(null);
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  async updateUser(preferences: Partial<UserProfile>): Promise<UserProfile | null> {
    await this.storageReady;
    const current = this.currentUserSubject.value;
    if (!current) {
      return null;
    }
    const updated: UserProfile = { ...current, ...preferences };
    this.users = this.users.map(u => (u.id === updated.id ? updated : u));
    await this.storage.set(USERS_KEY, this.users);
    this.currentUserSubject.next(updated);
    await this.settingsService.updateSettings({
      language: updated.language,
      notificationsEnabled: updated.notificationsEnabled,
    });
    return updated;
  }

  private async hashPassword(password: string): Promise<string> {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(password);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(digest));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (err) {
      // Fallback for environments without SubtleCrypto support
      return btoa(password);
    }
  }
}
