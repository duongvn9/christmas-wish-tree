import { redirect } from 'next/navigation';
import sql from '../../../../lib/db';
import { setOwnerCookie } from '../../../../lib/owner';

// Owner recovery link: /t/<id>/claim?key=<owner_key> restores ownership on another device.
export async function GET(req, { params }) {
  const { id } = await params;
  const key = req.nextUrl.searchParams.get('key');
  const [tree] = await sql`SELECT owner_key FROM trees WHERE id = ${id}`;
  if (tree && key && key === tree.owner_key) await setOwnerCookie(id, key);
  redirect(`/t/${id}`);
}
