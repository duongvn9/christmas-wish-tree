import { cache } from 'react';
import { notFound } from 'next/navigation';
import sql from '../../../../lib/db';
import PageFade from '../../../components/PageFade';
import WishWizard from './WishWizard';

// Metadata and the page share one query per request.
const getTree = cache(async (id) => (await sql`SELECT id, name, style, topper FROM trees WHERE id = ${id}`)[0]);

export async function generateMetadata({ params }) {
  const { id } = await params;
  const tree = await getTree(id);
  return { title: tree ? `Lời chúc cho ${tree.name}` : 'Không tìm thấy cây' };
}

export default async function WishPage({ params }) {
  const { id } = await params;
  const tree = await getTree(id);
  if (!tree) notFound();
  return <PageFade><WishWizard tree={{ ...tree }} /></PageFade>;
}
