'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import sql from '../lib/db';
import { setOwnerCookie } from '../lib/owner';
import { ORNAMENTS, SCENES, TOPPERS, TREE_STYLES } from './catalog';

const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const oneOf = (list, v) => (list.includes(v) ? v : list[0]);

export async function createTree(formData) {
  const name = clean(formData.get('name'), 30);
  if (!name) return;
  const style = oneOf(TREE_STYLES.map((s) => s.id), formData.get('style'));
  const topper = oneOf(TOPPERS, formData.get('topper'));
  const scene = oneOf(SCENES.map((s) => s.id), formData.get('scene'));
  const id = randomBytes(5).toString('base64url'); // 7 chars
  const ownerKey = randomBytes(16).toString('base64url');
  await sql`INSERT INTO trees (id, name, style, topper, scene, owner_key)
            VALUES (${id}, ${name}, ${style}, ${topper}, ${scene}, ${ownerKey})`;
  await setOwnerCookie(id, ownerKey);
  redirect(`/t/${id}`);
}

export async function addWish(treeId, _prev, formData) {
  const author = clean(formData.get('author'), 30);
  const message = clean(formData.get('message'), 1000);
  const ornament = formData.get('ornament');
  if (!author || !message) return { error: 'Vui lòng nhập lời chúc và tên của bạn.' };
  if (!ORNAMENTS.some((o) => o.emoji === ornament)) return { error: 'Hãy chọn một món trang trí.' };
  const [tree] = await sql`SELECT 1 FROM trees WHERE id = ${treeId}`;
  if (!tree) return { error: 'Cây không tồn tại.' };
  const shownAuthor = formData.get('hide') === 'on' ? 'Ẩn danh' : author;
  const isPublic = formData.get('public') === 'on';
  await sql`INSERT INTO wishes (tree_id, author, message, ornament, is_public)
            VALUES (${treeId}, ${shownAuthor}, ${message}, ${ornament}, ${isPublic})`;
  revalidatePath(`/t/${treeId}`);
  redirect(`/t/${treeId}?sent=1`);
}
