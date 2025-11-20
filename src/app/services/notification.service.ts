import { Injectable } from '@angular/core';
import { LocalNotifications, PermissionStatus } from '@capacitor/local-notifications';
import { MaintenanceItem } from '../models/maintenance.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private permission: PermissionStatus['display'] = 'prompt';
  private remindersEnabled = true;

  setRemindersEnabled(enabled: boolean): void {
    this.remindersEnabled = enabled;
  }

  async ensurePermissions(): Promise<boolean> {
    try {
      const current = await LocalNotifications.checkPermissions();
      this.permission = current.display;
      if (current.display !== 'granted') {
        const granted = await LocalNotifications.requestPermissions();
        this.permission = granted.display;
      }
      return this.permission === 'granted';
    } catch (err) {
      console.warn('Notifications not available', err);
      return false;
    }
  }

  private notificationIdFromItem(id: string): number {
    return Math.abs(
      id
        .split('')
        .reduce((acc, char) => acc + char.charCodeAt(0), 0) %
        50000,
    );
  }

  async scheduleReminder(item: MaintenanceItem): Promise<void> {
    if (!this.remindersEnabled || !item.reminderAt || this.permission !== 'granted') {
      return;
    }

    const at = new Date(item.reminderAt);
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) {
      return;
    }

    const id = this.notificationIdFromItem(item.id);
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: `Recordatorio: ${item.title}`,
          body: `${item.category.toUpperCase()} • ${item.description || 'Mantenimiento programado'}`,
          schedule: { at },
          smallIcon: 'ic_stat_ionic_logo',
          sound: undefined,
        },
      ],
    });
  }

  async cancelReminder(itemId: string): Promise<void> {
    if (this.permission !== 'granted') {
      return;
    }
    await LocalNotifications.cancel({
      notifications: [{ id: this.notificationIdFromItem(itemId) }],
    });
  }
}
