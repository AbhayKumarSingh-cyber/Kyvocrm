import { redirect } from 'next/navigation';

export default function BillingSubPage() {
  redirect('/billing/revenue?tab=customers');
}
