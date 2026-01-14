import { Injectable } from '@angular/core';
import { Observable, of, throwError, delay } from 'rxjs';
// import { delay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class PaymentApiService {

  constructor() { }

  makePayment(tokenId: string): Observable<{status: 'success'}> {

    console.log('Simulating payment with token:', tokenId);

    const isSuccess = Math.random() > 0.2;

    if(isSuccess) {
      return of({ status: 'success' } as const).pipe(delay(1000));
    } else {
      return throwError(() => new Error('Payment failed due to insufficient funds')).pipe(delay(1000));
    }
  }
}
