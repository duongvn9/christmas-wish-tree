import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import sql from '../../../lib/db';
import { ownerCookie } from '../../../lib/owner';
import { canRead } from '../../../lib/privacy.mjs';
import { ornamentOf } from '../../catalog';
import Tree from './Tree';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [tree] = await sql`SELECT name FROM trees WHERE id = ${id}`;
  return { title: tree ? `Cây của ${tree.name} · Cây Lời Chúc` : 'Không tìm thấy cây' };
}

export default async function TreePage({ params, searchParams }) {
  const { id } = await params;
  const { view, sent } = await searchParams;
  const [tree] = await sql`SELECT id, name, style, topper, scene, owner_key, created_at FROM trees WHERE id = ${id}`;
  if (!tree) notFound();
  const isOwner = (await cookies()).get(ownerCookie(id))?.value === tree.owner_key;
  const rows = await sql`SELECT id, author, message, ornament, is_public FROM wishes WHERE tree_id = ${id} ORDER BY id`;
  // Never send a message body the viewer may not read.
  const wishes = rows.map((w) => ({
    id: w.id,
    author: w.author,
    ornament: ornamentOf(w.ornament),
    message: canRead(w, isOwner, tree.created_at) ? w.message : null,
  }));
  return (
    <Tree
      tree={{ id: tree.id, name: tree.name, style: tree.style, topper: tree.topper, scene: tree.scene }}
      wishes={wishes}
      isOwner={isOwner}
      ownerKey={isOwner ? tree.owner_key : null}
      initialView={view === '2d' ? '2d' : '3d'}
      sent={sent === '1'}
    />
  );
}
