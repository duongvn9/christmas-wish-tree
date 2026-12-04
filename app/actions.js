'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import sql from '../lib/db';
import { clearSession, getSession, setSession, verifyFirebaseToken } from '../lib/session';
import { ORNAMENTS, SCENES, TOPPERS, TREE_STYLES } from './catalog';

const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const oneOf = (list, v) => (list.includes(v) ? v : list[0]);

// Exchanges a Firebase ID token (from Google sign-in in the browser) for our session cookie.
export async function signIn(idToken) {
  let user;
  try {
    user = await verifyFirebaseToken(String(idToken));
  } catch {
    return { error: 'Đăng nhập không thành công, thử lại nhé.' };
  }
  await sql`INSERT INTO users (uid, email, name, picture) VALUES (${user.uid}, ${user.email}, ${user.name}, ${user.picture})
            ON CONFLICT (uid) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, picture = EXCLUDED.picture`;
  await setSession(user);
  return { ok: true };
}

export async function signOut() {
  await clearSession();
  redirect('/');
}

// Validated tree fields from the create/edit wizard, or null without a name.
function treeFields(formData) {
  const name = clean(formData.get('name'), 30);
  if (!name) return null;
  const style = oneOf(TREE_STYLES.map((s) => s.id), formData.get('style'));
  // Snowmen wear two charms (ornaments, "left,right") on their arms instead of a topper; same column.
  const charms = ORNAMENTS.map((o) => o.emoji);
  const topper = style === 'snowman'
    ? [0, 1].map((i) => oneOf(charms, String(formData.get('topper') ?? '').split(',')[i])).join(',')
    : oneOf(TOPPERS, formData.get('topper'));
  const scene = oneOf(SCENES.map((s) => s.id), formData.get('scene'));
  return { name, style, topper, scene };
}

export async function createTree(formData) {
  const me = await getSession();
  if (!me) redirect('/create');
  const t = treeFields(formData);
  if (!t) return;
  const id = randomBytes(5).toString('base64url'); // 7 chars
  await sql`INSERT INTO trees (id, name, style, topper, scene, owner_uid)
            VALUES (${id}, ${t.name}, ${t.style}, ${t.topper}, ${t.scene}, ${me.uid})`;
  redirect(`/t/${id}`);
}

// Same link, new look: only the signed-in owner can change name, tree, topper/charms and scene. Wishes stay.
export async function updateTree(id, formData) {
  const me = await getSession();
  const t = treeFields(formData);
  if (me && t) {
    await sql`UPDATE trees SET name = ${t.name}, style = ${t.style}, topper = ${t.topper}, scene = ${t.scene}
              WHERE id = ${String(id)} AND owner_uid = ${me.uid}`;
  }
  redirect(`/t/${encodeURIComponent(String(id))}`);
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
