// Private wishes unlock for the tree owner at 00:00 on 25/12 Vietnam time (UTC+7) of the tree's creation year.
export const opensAt = (createdAt) => new Date(Date.UTC(new Date(createdAt).getUTCFullYear(), 11, 24, 17));

export const canRead = (wish, isOwner, createdAt, now = new Date()) =>
  wish.is_public || (isOwner && now >= opensAt(createdAt));
