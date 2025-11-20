import { Component, OnDestroy, OnInit } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { MaintenanceItem } from '../models/maintenance.model';
import { AppSettings, UserProfile } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { MaintenanceService } from '../services/maintenance.service';
import { NotificationService } from '../services/notification.service';
import { SettingsService } from '../services/settings.service';
import { TranslationService } from '../services/translation.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false,
})
export class Tab3Page implements OnInit, OnDestroy {
  maintenances: MaintenanceItem[] = [];
  user: UserProfile | null = null;
  settings: AppSettings | null = null;
  totalCost = 0;
  totalsByCategory: Record<string, number> = {};
  newCategory = '';
  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private maintenanceService: MaintenanceService,
    private settingsService: SettingsService,
    private notificationService: NotificationService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private translation: TranslationService,
  ) {}

  ngOnInit(): void {
    this.subscriptions.push(
      this.authService.user$().subscribe(user => (this.user = user)),
      this.settingsService.settings$().subscribe(settings => {
        this.settings = settings;
        this.notificationService.setRemindersEnabled(!!settings.enableReminders);
      }),
      this.maintenanceService.getAll$().subscribe(items => {
        this.maintenances = items;
        this.computeAnalytics(items);
      }),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  private computeAnalytics(items: MaintenanceItem[]): void {
    this.totalCost = items.reduce((sum, i) => sum + (i.cost || 0), 0);
    const totals: Record<string, number> = {};
    items.forEach(i => {
      totals[i.category] = (totals[i.category] || 0) + 1;
    });
    this.totalsByCategory = totals;
  }

  async toggleNotifications(enabled: boolean): Promise<void> {
    await this.settingsService.updateSettings({ notificationsEnabled: enabled });
    if (enabled) {
      await this.notificationService.ensurePermissions();
    }
    this.presentToast(this.t('reports.preferences'));
  }

  async toggleReminders(enabled: boolean): Promise<void> {
    await this.settingsService.updateSettings({ enableReminders: enabled });
    this.notificationService.setRemindersEnabled(enabled);
    this.presentToast(this.t('reports.reminders'));
  }

  async changeLanguage(lang: string | number | null | undefined): Promise<void> {
    const selected = lang === 'en' ? 'en' : 'es';
    await this.settingsService.updateSettings({ language: selected });
    this.presentToast(this.t('reports.language'));
  }

  async addCustomCategory(): Promise<void> {
    if (!this.newCategory.trim()) {
      return;
    }
    await this.settingsService.addCustomCategory(this.newCategory);
    this.presentToast(this.t('reports.addCategory'));
    this.newCategory = '';
  }

  async exportBackup(): Promise<void> {
    const backup = {
      generatedAt: new Date().toISOString(),
      maintenances: this.maintenances,
      settings: this.settings,
      user: this.user,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-mantenimientos.json';
    a.click();
    URL.revokeObjectURL(url);
    this.presentToast(this.t('reports.export'));
  }

  async importBackup(event: Event): Promise<void> {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data.maintenances)) {
        await this.maintenanceService.importBackup(data.maintenances);
      }
      if (data.settings) {
        await this.settingsService.updateSettings(data.settings);
      }
      this.presentToast(this.t('reports.import'));
    } catch (err) {
      this.presentToast('Archivo inválido');
    } finally {
      target.value = '';
    }
  }

  async logout(): Promise<void> {
    const confirm = await this.alertCtrl.create({
      header: this.t('alerts.logoutTitle'),
      message: this.t('alerts.logoutMessage'),
      buttons: [
        { text: this.t('alerts.cancel'), role: 'cancel' },
        { text: this.t('reports.logout'), role: 'destructive', handler: () => this.authService.logout() },
      ],
    });
    await confirm.present();
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 1800, color: 'success' });
    await toast.present();
  }

  t(key: string): string {
    return this.translation.t(key);
  }
}
