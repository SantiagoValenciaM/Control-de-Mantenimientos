import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular';
import { AuthService } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {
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
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.presentToast(this.translation.t('auth.fillEmailPassword'));
      return;
    }
    const loading = await this.loadingCtrl.create({ message: 'Ingresando...' });
    await loading.present();
    const { email, password } = this.form.value;
    const success = await this.authService.login(email, password);
    await loading.dismiss();
    if (!success) {
      this.presentToast(this.translation.t('auth.invalidCredentials'));
      return;
    }
    this.router.navigateByUrl('/tabs/tab1', { replaceUrl: true });
  }

  goToRegister(): void {
    this.router.navigateByUrl('/register', { replaceUrl: true });
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 2000, color: 'tertiary' });
    await toast.present();
  }

  t(key: string): string {
    return this.translation.t(key);
  }
}
