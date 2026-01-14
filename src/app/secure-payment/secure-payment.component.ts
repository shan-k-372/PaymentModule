import { CommonModule, isPlatformBrowser } from '@angular/common';
import { 
  Component, 
  Input,
  Output, 
  EventEmitter, 
  AfterViewInit, 
  PLATFORM_ID, 
  ViewChild, 
  ElementRef, 
  inject 
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { 
  loadStripe,
  Stripe,
  StripeElements,
  StripeCardNumberElement,
  StripeCardExpiryElement,
  StripeCardCvcElement
 } from '@stripe/stripe-js';

import { PaymentApiService } from '../payment-api.service';
import { zip } from 'rxjs';
import { count } from 'console';

@Component({
  selector: 'app-secure-payment',
  imports: [CommonModule, FormsModule],
  templateUrl: './secure-payment.component.html',
  styleUrl: './secure-payment.component.scss'
})
export class SecurePaymentComponent implements AfterViewInit {

  constructor(private paymentApi: PaymentApiService) {}

  @ViewChild('cardNumberEl') cardNumberEl!: ElementRef<HTMLDivElement>;
  @ViewChild('cardExpiryEl') cardExpiryEl!: ElementRef<HTMLDivElement>;
  @ViewChild('cardCvvEl') cardCvvEl!: ElementRef<HTMLDivElement>;
  

  private platformId = inject(PLATFORM_ID);

  // @Input() disabled: boolean = false;
  @Input() publishableKey: string = 'pk_test_51SpL6AB10Ykx50vWnWrNfAyt9X9271Fpz4B1JEgDo7jYuI5b8JNxzkVjUqDBpQObufR4UmJQfZe8qnVYpW5PqVDi00rs4Cqkic';

  @Output() paymentSuccess = new EventEmitter<{
    tokenId?: string;
    brand?: string;
    last4?: string;
  }>();

  @Output() paymentError = new EventEmitter<string>();

  successMessage: string | null = null;
  errorMessage: string | null = null;
  loading: boolean = false;

  stripe!: Stripe;
  elements!: StripeElements;
  cardNumber!: StripeCardNumberElement;
  cardExpiry!: StripeCardExpiryElement;
  cardCvc!: StripeCardCvcElement;

  cardState = {
    number: { complete: false, error: '' },
    expiry: { complete: false, error: '' },
    cvv: { complete: false, error: '' },
  };

  address = {
    street: '',
    city: '',
    state: '',
    zipCode: '',
  };

  addressErrors = {
    street: '',
    city: '',
    state: '',
    zipCode: '',
  };

  get isFormValid(): boolean {

    const addressValid = this.address.street.trim() !== '' &&
                          this.address.city.trim() !== '' &&
                          /^[A-Z]{2}$/.test(this.address.state.trim().toUpperCase()) &&
                          /^\d{5}(-\d{4})?$/.test(this.address.zipCode.trim());

    return this.cardState.number.complete &&
           this.cardState.expiry.complete &&
           this.cardState.cvv.complete &&
           addressValid;
  }

  async ngAfterViewInit() {

    if (!isPlatformBrowser(this.platformId)) {
      console.log('Not running in browser, skipping Stripe initialization');
      return;
    }

    console.log('Browser Detected');

    this.stripe = (await loadStripe(this.publishableKey))!;
    this.elements = this.stripe.elements();

    const style = {
      base: {
        color: '#32325d',
        fontSize: '16px',
        '::placeholder': {
          color: '#aab7c4'
        }
      },
      invalid: {
        color: '#fa755a',
      }
    };

    this.cardNumber = this.elements.create('cardNumber',{ style });
    this.cardExpiry = this.elements.create('cardExpiry',{ style });
    this.cardCvc = this.elements.create('cardCvc',{ style });

    setTimeout(() => {
      this.cardNumber.mount(this.cardNumberEl.nativeElement);
      this.cardExpiry.mount(this.cardExpiryEl.nativeElement);
      this.cardCvc.mount(this.cardCvvEl.nativeElement);
      // console.log('Stripe elements mounted');
    }, 1000);

    this.cardNumber.on('change', (event) => {
      this.updateCardState('number', event);
    });

    this.cardExpiry.on('change', (event) => {
      this.updateCardState('expiry', event);
    });

    this.cardCvc.on('change', (event) => {
      this.updateCardState('cvv', event);
    });

  }
  updateCardState(field: 'number' | 'expiry' | 'cvv', event: any) {
    this.cardState[field].complete = event.complete;
    this.cardState[field].error = event.error ? event.error.message : '';
  }

  validateAddress = () => {
    this.addressErrors.street = this.address.street.trim() ? '' : 'Street is required';
    this.addressErrors.city = this.address.city.trim() ? '' : 'City is required';
    const stateRegex = /^[A-Z]{2}$/;
    this.addressErrors.state = stateRegex.test(this.address.state.trim().toUpperCase()) ? '' : 'State is required';
    const zipRegex = /^\d{5}(-\d{4})?$/;
    this.addressErrors.zipCode = zipRegex.test(this.address.zipCode.trim()) ? '' : 'Invalid Zip Code format';

  }

  async submitPayment() {
    if(!this.isFormValid || this.loading) return;

    this.loading = true;
    this.errorMessage = '';

    const { token, error } = await this.stripe.createToken(this.cardNumber, { 
      address_line1: this.address.street,
      address_city: this.address.city,
      address_state: this.address.state,
      address_zip: this.address.zipCode,
      address_country: 'US' 
    });

    if (error || !token) {
      this.loading = false;
      this.errorMessage = error.message || 'Payment failed';
      this.paymentError.emit(this.errorMessage);
      return;
    }
    
    this.paymentApi.makePayment(token.id).subscribe({
      next: (response) => {
        this.loading = false;
        if(response.status === 'success') {
          this.successMessage = 'Payment successful!';
          this.paymentSuccess.emit({
            tokenId: token.id,
            brand: token.card?.brand,
            last4: token.card?.last4
          });
          this.cardNumber.clear();
          this.cardExpiry.clear();
          this.cardCvc.clear();
          this.address = {
            street: '',
            city: '',
            state: '',
            zipCode: '',
          };
          this.cardState = {
            number: { complete: false, error: '' },
            expiry: { complete: false, error: '' },
            cvv: { complete: false, error: '' },
          };
        } else {
          this.errorMessage = 'Payment failed';
          this.paymentError.emit(this.errorMessage);
        }
      },
      error: (err) => {
        this.loading = false;
        const message = err.message || 'Payment failed';
        this.paymentError.emit(message);
      }
    });

  }

}
