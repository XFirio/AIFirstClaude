export type PaymentMethod = 'cash' | 'card';
export type PaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded' | 'cancelled';
export type PaymentProvider = 'stripe' | 'conekta' | 'cash';

export interface Payment {
  id: string;
  reservationId: string;
  customerId: string;
  washerId?: string;
  method: PaymentMethod;
  provider: PaymentProvider;
  amountMXN: number;
  currency: 'MXN';
  status: PaymentStatus;
  // Stripe fields
  stripePaymentIntentId?: string;
  stripeCustomerId?: string;
  stripePaymentMethodId?: string;
  // Cash confirmation
  confirmations: PaymentConfirmations;
  failureReason?: string;
  refundedAt?: Date;
  refundReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentConfirmations {
  clientConfirmedAt?: Date;
  washerConfirmedAt?: Date;
}

// Payment provider interface - allows adding Conekta later
export interface IPaymentProvider {
  createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntentResult>;
  capturePaymentIntent(paymentIntentId: string): Promise<void>;
  cancelPaymentIntent(paymentIntentId: string): Promise<void>;
  createSetupIntent(customerId: string): Promise<SetupIntentResult>;
  attachPaymentMethod(customerId: string, paymentMethodId: string): Promise<void>;
  createCustomer(email: string, name: string): Promise<string>;
  refund(paymentIntentId: string, amountMXN?: number): Promise<void>;
}

export interface CreatePaymentIntentParams {
  amountMXN: number;
  customerId: string;
  paymentMethodId?: string;
  reservationId: string;
  capture?: boolean;
}

export interface PaymentIntentResult {
  paymentIntentId: string;
  clientSecret: string;
  status: string;
}

export interface SetupIntentResult {
  setupIntentId: string;
  clientSecret: string;
}
