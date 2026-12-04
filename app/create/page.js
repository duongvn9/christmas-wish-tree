import CreateWizard from './CreateWizard';

export const metadata = { title: 'Cây mới · Cây Lời Chúc' };

export default async function CreatePage({ searchParams }) {
  const { style } = await searchParams;
  return <CreateWizard initialStyle={style} />;
}
