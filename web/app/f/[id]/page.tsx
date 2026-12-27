import { notFound } from 'next/navigation';
import { FundView } from '@/components/FundView';
import { validId } from '@/lib/chain';
export const generateMetadata = async ({ params }: { params: Promise<{ id: string }> }) => ({ title: `Fund ${(await params).id}` });
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!validId(id)) notFound(); return <FundView id={Number(id)} />; }
