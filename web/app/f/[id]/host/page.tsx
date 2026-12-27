import { notFound } from 'next/navigation';
import { HostView } from '@/components/HostView';
import { validId } from '@/lib/chain';
export const metadata = { title: 'Host the files' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!validId(id)) notFound(); return <HostView id={Number(id)} />; }
