import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { DashboardSummary, MaintenanceItem } from '../models/maintenance.model';
import { AuthService } from '../services/auth.service';
import { MaintenanceService } from '../services/maintenance.service';
import { TranslationService } from '../services/translation.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false,
})
export class Tab1Page implements OnInit, OnDestroy {
  userName = '';
  summary: DashboardSummary = {
    pending: 0,
    inProgress: 0,
    completed: 0,
    upcoming: [],
    totalsByCategory: {},
    costByCategory: {},
  };
  upcoming: MaintenanceItem[] = [];
  alerts: MaintenanceItem[] = [];
  private subscriptions: Subscription[] = [];

  constructor(
    private maintenanceService: MaintenanceService,
    private authService: AuthService,
    private navCtrl: NavController,
    private translation: TranslationService,
  ) {}

  ngOnInit(): void {
    this.subscriptions.push(
      this.maintenanceService.getAll$().subscribe(items => this.buildSummary(items)),
      this.authService.user$().subscribe(user => (this.userName = user?.name || '')),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  quickAdd(): void {
    this.navCtrl.navigateForward('/tabs/tab2');
  }

  async complete(item: MaintenanceItem): Promise<void> {
    await this.maintenanceService.setStatus(item.id, 'completado');
  }

  categoryLabel(item: MaintenanceItem): string {
    return item.category === 'custom' ? item.customCategoryName || 'Personalizado' : item.category;
  }

  statusColor(status: string): string {
    if (status === 'completado') return 'success';
    if (status === 'en-progreso') return 'tertiary';
    return 'warning';
  }

  t(key: string): string {
    return this.translation.t(key);
  }

  private buildSummary(items: MaintenanceItem[]): void {
    const pending = items.filter(i => i.status === 'pendiente').length;
    const inProgress = items.filter(i => i.status === 'en-progreso').length;
    const completed = items.filter(i => i.status === 'completado').length;

    const totalsByCategory: Record<string, number> = {};
    const costByCategory: Record<string, number> = {};
    items.forEach(item => {
      totalsByCategory[item.category] = (totalsByCategory[item.category] || 0) + 1;
      costByCategory[item.category] = (costByCategory[item.category] || 0) + (item.cost || 0);
    });

    this.summary = {
      pending,
      inProgress,
      completed,
      upcoming: [],
      totalsByCategory,
      costByCategory,
    };

    const now = Date.now();
    const soon = now + 1000 * 60 * 60 * 24 * 3;
    const sorted = [...items]
      .filter(i => !!i.scheduledDate)
      .sort((a, b) => {
        return new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime();
      });

    this.upcoming = sorted.slice(0, 5);
    this.alerts = sorted
      .filter(item => {
        const when = new Date(item.scheduledDate).getTime();
        return when <= soon || item.status === 'pendiente';
      })
      .slice(0, 5);
  }
}
