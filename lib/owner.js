import { cookies } from 'next/headers';

export const ownerCookie = (treeId) => `owner_${treeId}`;

// Only callable from a Server Action or Route Handler (cookies can't be set while rendering).
export async function setOwnerCookie(treeId, key) {
  (await cookies()).set(ownerCookie(treeId), key, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });
}
