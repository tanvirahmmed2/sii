import { redirect } from 'next/navigation';

export default async function LibraryStudnetIssueRedirect({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  redirect(`/${domain}/admin-panel/library-student-issue`);
}
