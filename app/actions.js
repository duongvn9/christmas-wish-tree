'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import sql from '../lib/db';
import { ORNAMENTS } from './ornaments';

const clean = (v, max) => String(v ?? '').trim().slice(0, max);

export async function createTree(formData) {
  const name = clean(formData.get('name'), 40);
  if (!name) return;
  const id = randomBytes(5).toString('base64url'); // 7 chars
  await sql`INSERT INTO trees (id, name) VALUES (${id}, ${name})`;
  redirect(`/t/${id}`);
}

export async function addWish(treeId, _prev, formData) {
  const author = clean(formData.get('author'), 40);
  const message = clean(formData.get('message'), 500);
  const ornament = formData.get('ornament');
  if (!author || !message) return { error: 'Vui lòng nhập tên và lời chúc.' };
  if (!ORNAMENTS.includes(ornament)) return { error: 'Hãy chọn một món trang trí.' };
  const [tree] = await sql`SELECT 1 FROM trees WHERE id = ${treeId}`;
  if (!tree) return { error: 'Cây không tồn tại.' };
  await sql`INSERT INTO wishes (tree_id, author, message, ornament) VALUES (${treeId}, ${author}, ${message}, ${ornament})`;
  revalidatePath(`/t/${treeId}`);
  return { ok: true };
}
