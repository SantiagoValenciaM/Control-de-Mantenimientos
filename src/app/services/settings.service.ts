import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { BehaviorSubject, Observable } from 'rxjs';
import { AppSettings } from '../models/user.model';

const SETTINGS_KEY = 'mc_settings';

const DEFAULT_SETTINGS: AppSettings = {
  language: 'es',
  notificationsEnabled: true,
  enableReminders: true,
  dailySummaryHour: 9,
  customCategories: [],
};

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private storageReady: Promise<Storage>;
  private settings: AppSettings = DEFAULT_SETTINGS;
  private settingsSubject = new BehaviorSubject<AppSettings>(DEFAULT_SETTINGS);

  constructor(private storage: Storage) {
    this.storageReady = this.storage.create();
    this.loadSettings();
  }

  private async loadSettings(): Promise<void> {
    await this.storageReady;
    const saved = await this.storage.get(SETTINGS_KEY);
    if (saved) {
      this.settings = { ...DEFAULT_SETTINGS, ...saved };
    }
    this.settingsSubject.next(this.settings);
  }

  async getSettings(): Promise<AppSettings> {
    await this.storageReady;
    return this.settings;
  }

  settings$(): Observable<AppSettings> {
    return this.settingsSubject.asObservable();
  }

  async updateSettings(next: Partial<AppSettings>): Promise<AppSettings> {
    await this.storageReady;
    this.settings = { ...this.settings, ...next };
    await this.storage.set(SETTINGS_KEY, this.settings);
    this.settingsSubject.next(this.settings);
    return this.settings;
  }

  async addCustomCategory(name: string): Promise<AppSettings> {
    const clean = name.trim();
    if (!clean) {
      return this.settings;
    }
    const customCategories = Array.from(new Set([...(this.settings.customCategories || []), clean]));
    return this.updateSettings({ customCategories });
  }
}
