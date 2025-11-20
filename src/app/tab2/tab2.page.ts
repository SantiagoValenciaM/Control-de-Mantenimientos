import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { AlertController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { MaintenanceItem, MaintenanceStatus } from '../models/maintenance.model';
import { MaintenanceService } from '../services/maintenance.service';
import { SettingsService } from '../services/settings.service';
import { TranslationService } from '../services/translation.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false,
})
export class Tab2Page implements OnInit, OnDestroy {
  segment = 'todos';
  statusFilter: MaintenanceStatus | 'todos' = 'todos';
  maintenances: MaintenanceItem[] = [];
  filtered: MaintenanceItem[] = [];
  form: FormGroup;
  formOpen = false;
  editing: MaintenanceItem | null = null;
  attachmentPreview?: string;
  customCategories: string[] = [];
  private subscriptions: Subscription[] = [];

  constructor(
    private maintenanceService: MaintenanceService,
    private settingsService: SettingsService,
    private fb: FormBuilder,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private translation: TranslationService,
  ) {
    this.form = this.fb.group({
      title: ['', Validators.required],
      category: ['casa', Validators.required],
      customCategoryName: [''],
      description: [''],
      scheduledDate: ['', Validators.required],
      frequency: ['unico', Validators.required],
      status: ['pendiente', Validators.required],
      notes: [''],
      cost: [null],
      mileage: [null],
      nextDate: [''],
      insuranceExpiry: [''],
      insuranceProvider: [''],
      results: [''],
      reminderMinutes: [120],
      setReminder: [false],
      petName: [''],
      petType: [''],
      petBreed: [''],
      healthType: [''],
    });
  }

  ngOnInit(): void {
    this.subscriptions.push(
      this.maintenanceService.getAll$().subscribe(items => {
        this.maintenances = items;
        this.applyFilter();
      }),
      this.settingsService.settings$().subscribe(settings => {
        this.customCategories = settings.customCategories || [];
      }),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  setCategory(category: string | number | null | undefined): void {
    const value = category !== null && category !== undefined ? String(category) : 'todos';
    this.segment = value;
    this.applyFilter();
  }

  setStatusFilter(status: MaintenanceStatus | 'todos'): void {
    this.statusFilter = status;
    this.applyFilter();
  }

  private applyFilter(): void {
    this.filtered = this.maintenances.filter(item => {
      const matchesCategory = this.segment === 'todos' || item.category === this.segment || item.customCategoryName === this.segment;
      const matchesStatus = this.statusFilter === 'todos' || item.status === this.statusFilter;
      return matchesCategory && matchesStatus;
    });
  }

  openForm(item?: MaintenanceItem): void {
    this.attachmentPreview = item?.attachment?.dataUrl;
    this.editing = item || null;
    this.formOpen = true;
    if (item) {
      this.form.patchValue({
        title: item.title,
        category: item.category,
        customCategoryName: item.customCategoryName,
        description: item.description,
        scheduledDate: item.scheduledDate,
        frequency: item.frequency,
        status: item.status,
        notes: item.notes,
        cost: item.cost,
        mileage: item.mileage,
        nextDate: item.nextDate,
        insuranceExpiry: item.insuranceExpiry,
        insuranceProvider: item.insuranceProvider,
        results: item.results,
        reminderMinutes: item.reminderMinutes || 120,
        setReminder: !!item.reminderAt,
        petName: item.petInfo?.name,
        petType: item.petInfo?.type,
        petBreed: item.petInfo?.breed,
        healthType: item.healthType,
      });
    } else {
      this.form.reset({
        category: 'casa',
        frequency: 'unico',
        status: 'pendiente',
        reminderMinutes: 120,
        setReminder: false,
      });
      this.attachmentPreview = undefined;
    }
  }

  closeForm(): void {
    this.formOpen = false;
    this.editing = null;
    this.attachmentPreview = undefined;
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.presentToast(this.t('maintenance.fillData'));
      return;
    }
    const formValue = this.form.value;
    const cost = formValue.cost !== null && formValue.cost !== undefined && formValue.cost !== ''
      ? Number(formValue.cost)
      : undefined;
    const mileage = formValue.mileage !== null && formValue.mileage !== undefined && formValue.mileage !== ''
      ? Number(formValue.mileage)
      : undefined;
    const reminderMinutes = formValue.setReminder
      ? Number(formValue.reminderMinutes || 0)
      : undefined;
    const reminderAt = formValue.setReminder && formValue.scheduledDate
      ? new Date(new Date(formValue.scheduledDate).getTime() - (reminderMinutes || 0) * 60000).toISOString()
      : undefined;

    const payload: Partial<MaintenanceItem> = {
      title: formValue.title,
      category: formValue.category,
      customCategoryName: formValue.category === 'custom' ? formValue.customCategoryName : undefined,
      description: formValue.description,
      scheduledDate: formValue.scheduledDate,
      frequency: formValue.frequency,
      status: formValue.status,
      notes: formValue.notes,
      cost,
      mileage,
      nextDate: formValue.nextDate,
      insuranceExpiry: formValue.insuranceExpiry,
      insuranceProvider: formValue.insuranceProvider,
      results: formValue.results,
      reminderMinutes,
      reminderAt,
      attachment: this.attachmentPreview
        ? { type: 'photo', dataUrl: this.attachmentPreview }
        : undefined,
      petInfo: formValue.petName
        ? {
            name: formValue.petName,
            type: formValue.petType,
            breed: formValue.petBreed,
          }
        : undefined,
      healthType: formValue.healthType,
      updatedAt: new Date().toISOString(),
    };

    if (this.editing) {
      await this.maintenanceService.update(this.editing.id, payload);
      this.presentToast(this.t('maintenance.update'));
    } else {
      const newItem: MaintenanceItem = {
        ...(payload as MaintenanceItem),
        id: crypto.randomUUID ? crypto.randomUUID() : `mt-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await this.maintenanceService.add(newItem);
      this.presentToast(this.t('maintenance.saved'));
    }
    this.closeForm();
  }

  async delete(item: MaintenanceItem): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: this.t('maintenance.deleteConfirm'),
      message: `${this.t('maintenance.deleteMessage')} "${item.title}"?`,
      buttons: [
        { text: this.t('alerts.cancel'), role: 'cancel' },
        {
          text: this.t('maintenance.delete'),
          role: 'destructive',
          handler: async () => {
            await this.maintenanceService.delete(item.id);
            this.presentToast(this.t('maintenance.deleted'));
          },
        },
      ],
    });
    await alert.present();
  }

  async addAttachment(): Promise<void> {
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
        quality: 70,
      });
      this.attachmentPreview = photo.dataUrl || undefined;
      this.presentToast(this.t('maintenance.attachmentReady'));
    } catch (err) {
      console.warn('No se pudo capturar la foto', err);
    }
  }

  segmentLabel(value: string): string {
    const map: Record<string, string> = {
      todos: 'Todos',
      casa: 'Casa',
      vehiculo: 'Vehículo',
      salud: 'Salud',
      mascota: 'Mascota',
      personal: 'Personal',
      custom: 'Personalizado',
    };
    return map[value] || value;
  }

  async presentToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 2000, color: 'primary' });
    await toast.present();
  }

  t(key: string): string {
    return this.translation.t(key);
  }
}
