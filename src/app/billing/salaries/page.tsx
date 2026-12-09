import { redirect } from 'next/navigation';

export default function BillingSalariesPage() {
  redirect('/billing/revenue?tab=salaries');
}