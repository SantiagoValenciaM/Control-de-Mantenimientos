import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular';
import { AuthService } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false,
})
export class RegisterPage {
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController,
    private translation: TranslationService,
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm: ['', [Validators.required]],
    });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.presentToast(this.translation.t('auth.fillAllFields'));
      return;
    }
    const { name, email, password, confirm } = this.form.value;
    if (password !== confirm) {
      this.presentToast(this.translation.t('auth.passwordMismatch'));
      return;
    }
    const loading = await this.loadingCtrl.create({ message: 'Creando cuenta...' });
    await loading.present();
    try {
      await this.authService.register(name, email, password);
      await loading.dismiss();
      this.presentToast(this.translation.t('auth.accountCreated'));
      this.router.navigateByUrl('/tabs/tab1', { replaceUrl: true });
    } catch (err: any) {
      await loading.dismiss();
      this.presentToast(err?.message || this.translation.t('auth.cannotRegister'));
    }
  }

  goToLogin(): void {
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 2200, color: 'secondary' });
    await toast.present();
  }

  t(key: string): string {
    return this.translation.t(key);
  }
}
