export type MaintenanceCategory = 'casa' | 'vehiculo' | 'salud' | 'mascota' | 'personal' | 'custom';

export type Frequency = 'unico' | 'diario' | 'semanal' | 'mensual' | 'anual';

export type MaintenanceStatus = 'pendiente' | 'en-progreso' | 'completado';

export interface MaintenanceAttachment {
  type: 'photo' | 'file';
  dataUrl: string;
  name?: string;
}

export interface MaintenanceItem {
  id: string;
  title: string;
  category: MaintenanceCategory;
  customCategoryName?: string;
  description?: string;
  scheduledDate: string;
  frequency: Frequency;
  status: MaintenanceStatus;
  notes?: string;
  cost?: number;
  mileage?: number;
  nextDate?: string;
  insuranceExpiry?: string;
  insuranceProvider?: string;
  results?: string;
  reminderMinutes?: number;
  reminderAt?: string;
  attachment?: MaintenanceAttachment;
  petInfo?: {
    name: string;
    type: string;
    breed?: string;
  };
  healthType?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  pending: number;
  inProgress: number;
  completed: number;
  upcoming: MaintenanceItem[];
  totalsByCategory: Record<MaintenanceCategory | string, number>;
  costByCategory: Record<MaintenanceCategory | string, number>;
}
