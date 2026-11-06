export type ContactMethod = 'phone' | 'whatsapp' | 'sms' | 'email';

export interface Resident {
  fullName: string;
  phone: string;
  email?: string;
  preferredContact: ContactMethod;
}
