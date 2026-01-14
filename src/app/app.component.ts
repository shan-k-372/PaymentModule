import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SecurePaymentComponent } from './secure-payment/secure-payment.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SecurePaymentComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'PaymentModule';

  onPaymentSuccess(data: any) {
    console.log(`Payment succeeded! Card ${data.brand} ... ${data.last4}`);
  }

  onPaymentError(error: string) {
    console.error(`Payment failed: ${error}`);
  }

}
