import { notFound, redirect } from 'next/navigation';
import sql from '../../../../lib/db';
import { getSession } from '../../../../lib/session';
import { updateTree } from '../../../actions';
import PageFade from '../../../components/PageFade';
import CreateWizard from '../../../create/CreateWizard';

export const metadata = { title: 'Sửa cây · Cây Lời Chúc' };

// Owner-only: the create wizard prefilled with the tree; saving keeps the same link and all wishes.
export default async function EditTreePage({ params }) {
  const { id } = await params;
  const [tree] = await sql`SELECT id, name, style, topper, scene, owner_uid FROM trees WHERE id = ${id}`;
  if (!tree) notFound();
  const me = await getSession();
  if (!me || me.uid !== tree.owner_uid) redirect(`/t/${id}`);
  return (
    <PageFade>
      <CreateWizard
        tree={{ id: tree.id, name: tree.name, style: tree.style, topper: tree.topper, scene: tree.scene }}
        action={updateTree.bind(null, tree.id)}
      />
    </PageFade>
  );
}
