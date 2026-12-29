import { redirect } from 'next/navigation';

export default async function AdmissionSpamsRedirect({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  redirect(`/${domain}/admin-panel/admission-spam`);
}
