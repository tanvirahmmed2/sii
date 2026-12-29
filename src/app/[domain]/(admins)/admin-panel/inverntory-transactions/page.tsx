import { redirect } from 'next/navigation';

export default async function InverntoryTransactionsRedirect({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  redirect(`/${domain}/admin-panel/inventory-transactions`);
}
