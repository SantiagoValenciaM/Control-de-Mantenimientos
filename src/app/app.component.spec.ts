import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Platform } from '@ionic/angular';
import { AppComponent } from './app.component';
import { AuthService } from './services/auth.service';
import { NotificationService } from './services/notification.service';
import { SettingsService } from './services/settings.service';

describe('AppComponent', () => {
  const platformMock = {
    ready: jasmine.createSpy('ready').and.returnValue(Promise.resolve(true)),
  };
  const authMock = {
    isAuthenticated: jasmine.createSpy('isAuthenticated').and.returnValue(Promise.resolve(true)),
  };
  const notificationMock = {
    ensurePermissions: jasmine.createSpy('ensurePermissions').and.returnValue(Promise.resolve(true)),
  };
  const settingsMock = {
    getSettings: jasmine.createSpy('getSettings').and.returnValue(Promise.resolve({})),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: Platform, useValue: platformMock },
        { provide: AuthService, useValue: authMock },
        { provide: NotificationService, useValue: notificationMock },
        { provide: SettingsService, useValue: settingsMock },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});
