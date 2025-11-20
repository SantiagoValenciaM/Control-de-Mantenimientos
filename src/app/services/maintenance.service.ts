import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { BehaviorSubject, Observable } from 'rxjs';
import { DashboardSummary, MaintenanceItem, MaintenanceStatus } from '../models/maintenance.model';
import { NotificationService } from './notification.service';

const MAINTENANCE_KEY = 'mc_maintenances';

@Injectable({
  providedIn: 'root',
})
export class MaintenanceService {
  private storageReady: Promise<Storage>;
  private maintenances$ = new BehaviorSubject<MaintenanceItem[]>([]);

  constructor(
    private storage: Storage,
    private notificationService: NotificationService,
  ) {
    this.storageReady = this.storage.create();
    this.loadMaintenances();
  }

  getAll$(): Observable<MaintenanceItem[]> {
    return this.maintenances$.asObservable();
  }

  async getAll(): Promise<MaintenanceItem[]> {
    await this.storageReady;
    return this.maintenances$.value;
  }

  async add(item: MaintenanceItem): Promise<void> {
    await this.storageReady;
    const next = [...this.maintenances$.value, item];
    await this.persist(next);
    await this.notificationService.scheduleReminder(item);
  }

  async update(id: string, payload: Partial<MaintenanceItem>): Promise<MaintenanceItem | null> {
    await this.storageReady;
    const next = this.maintenances$.value.map(item =>
      item.id === id ? { ...item, ...payload, updatedAt: new Date().toISOString() } : item,
    );
    await this.persist(next);
    const updatedItem = next.find(item => item.id === id) || null;
    if (updatedItem?.id) {
      await this.notificationService.cancelReminder(updatedItem.id);
      await this.notificationService.scheduleReminder(updatedItem);
    }
    return updatedItem;
  }

  async delete(id: string): Promise<void> {
    await this.storageReady;
    const next = this.maintenances$.value.filter(item => item.id !== id);
    await this.persist(next);
    await this.notificationService.cancelReminder(id);
  }

  async setStatus(id: string, status: MaintenanceStatus): Promise<void> {
    await this.update(id, { status });
  }

  async clearAll(): Promise<void> {
    await this.storageReady;
    this.maintenances$.next([]);
    await this.storage.set(MAINTENANCE_KEY, []);
  }

  async summary(): Promise<DashboardSummary> {
    const list = this.maintenances$.value;
    const totalsByCategory: Record<string, number> = {};
    const costByCategory: Record<string, number> = {};
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    list.forEach(item => {
      const key = item.customCategoryName || item.category;
      totalsByCategory[key] = (totalsByCategory[key] || 0) + 1;
      costByCategory[key] = (costByCategory[key] || 0) + (item.cost || 0);
      if (item.status === 'pendiente') pending += 1;
      if (item.status === 'en-progreso') inProgress += 1;
      if (item.status === 'completado') completed += 1;
    });

    const upcoming = [...list]
      .filter(item => !!item.scheduledDate)
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
      .slice(0, 5);

    return {
      pending,
      inProgress,
      completed,
      upcoming,
      totalsByCategory,
      costByCategory,
    };
  }

  async importBackup(raw: MaintenanceItem[]): Promise<void> {
    await this.persist(raw);
    raw.forEach(item => this.notificationService.scheduleReminder(item));
  }

  private async loadMaintenances(): Promise<void> {
    await this.storageReady;
    const saved = (await this.storage.get(MAINTENANCE_KEY)) || [];
    this.maintenances$.next(saved);
  }

  private async persist(list: MaintenanceItem[]): Promise<void> {
    await this.storageReady;
    this.maintenances$.next(list);
    await this.storage.set(MAINTENANCE_KEY, list);
  }
}
