import { AccesRefuse } from '@/components/compte/AccesRefuse';
import { sessionCourante } from '@/lib/auth/serveur';
import { contexte } from '@/lib/i18n/serveur';

export default async function Interdit() {
  const { d } = await contexte();
  const c = await sessionCourante();
  return <AccesRefuse d={d} role={c?.utilisateur.role ?? 'relais'} />;
}
