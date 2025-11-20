import { Component } from '@angular/core';
import { Platform } from '@ionic/angular';
import { AuthService } from './services/auth.service';
import { NotificationService } from './services/notification.service';
import { SettingsService } from './services/settings.service';
import { TranslationService } from './services/translation.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor(
    private platform: Platform,
    private notificationService: NotificationService,
    private authService: AuthService,
    private settingsService: SettingsService,
    private translationService: TranslationService,
  ) {
    this.initializeApp();
  }

  private async initializeApp(): Promise<void> {
    await this.platform.ready();
    const settings = await this.settingsService.getSettings();
    this.notificationService.setRemindersEnabled(!!settings.enableReminders);
    if (settings.notificationsEnabled) {
      await this.notificationService.ensurePermissions();
    }
    await this.authService.isAuthenticated();
    this.translationService.lang$.subscribe(lang => {
      document.documentElement.lang = lang;
    });
  }
}
