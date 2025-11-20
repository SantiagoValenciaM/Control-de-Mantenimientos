export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  language: 'es' | 'en';
  notificationsEnabled: boolean;
  biometricEnabled?: boolean;
  createdAt: string;
}

export interface AppSettings {
  language: 'es' | 'en';
  notificationsEnabled: boolean;
  enableReminders: boolean;
  dailySummaryHour?: number;
  customCategories: string[];
  backupExportedAt?: string;
}
