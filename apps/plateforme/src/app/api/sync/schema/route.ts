import { json } from '@/lib/api';
import { schemaJson, schemaJsonVoix } from '@/lib/sync/schema';

export const dynamic = 'force-static';

/** JSON Schema du paquet de synchronisation (et, en annexe, d'un evenement Voix). */
export function GET() {
  return json({ ...schemaJson(), 'x-tokam-evenement-voix': schemaJsonVoix() });
}
