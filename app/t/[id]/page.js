import { notFound } from 'next/navigation';
import sql from '../../../lib/db';
import Tree from './Tree';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [tree] = await sql`SELECT name FROM trees WHERE id = ${id}`;
  return { title: tree ? `Cây của ${tree.name}` : 'Không tìm thấy cây' };
}

export default async function TreePage({ params }) {
  const { id } = await params;
  const [tree] = await sql`SELECT id, name FROM trees WHERE id = ${id}`;
  if (!tree) notFound();
  const wishes = await sql`SELECT id, author, message, ornament FROM wishes WHERE tree_id = ${id} ORDER BY id`;
  return <Tree tree={{ ...tree }} wishes={wishes.map((w) => ({ ...w }))} />;
}
