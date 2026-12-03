import postgres from 'postgres';

// One client per serverless instance; pooled URLs (Neon/Supabase) need prepare:false.
const sql = (globalThis.__sql ??= postgres(process.env.DATABASE_URL, { prepare: false, max: 1 }));
export default sql;
