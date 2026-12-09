import { redirect } from 'next/navigation';

export default function BillingDashboardPage() {
  redirect('/billing/revenue?tab=dashboard');
}