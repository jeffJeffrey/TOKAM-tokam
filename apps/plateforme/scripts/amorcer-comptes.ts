/**
 * Cree ou met a jour les comptes de demonstration (espace Menoua) et, si demande, le compte
 * d'administration de l'espace Production. Les mots de passe ne sont jamais ecrits dans le
 * depot : ils viennent de l'environnement.
 *
 *   TOKAM_MDP_DEMO=... [TOKAM_ADMIN_EMAIL=... TOKAM_ADMIN_NOM=... TOKAM_MDP_ADMIN=...] \
 *   [TOKAM_ALIAS_EMAIL=nom@gmail.com TOKAM_MDP_ALIAS=...] \
 *     pnpm --filter @tokam/plateforme comptes:amorcer
 *
 * La base visee est celle de DATABASE_URL (lue aussi dans .env.local).
 */
import fs from 'node:fs';
import path from 'node:path';
import { amorcer } from '../src/lib/auth/amorcage';
import { MDP_MIN } from '../src/lib/auth/comptes';

const fichier = path.join(import.meta.dirname, '..', '.env.local');
if (!process.env.DATABASE_URL && fs.existsSync(fichier)) {
  for (const ligne of fs.readFileSync(fichier, 'utf8').split('\n')) {
    const m = /^([A-Z_]+)="?(.*?)"?$/.exec(ligne.trim());
    if (m && m[1] === 'DATABASE_URL') process.env.DATABASE_URL = m[2];
  }
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL absent : rien a amorcer');

const motDePasseDemo = process.env.TOKAM_MDP_DEMO ?? '';
if (motDePasseDemo.length < MDP_MIN) throw new Error(`TOKAM_MDP_DEMO : ${MDP_MIN} caracteres au moins`);
const mdpAdmin = process.env.TOKAM_MDP_ADMIN;
if (mdpAdmin !== undefined && mdpAdmin.length < MDP_MIN) throw new Error(`TOKAM_MDP_ADMIN : ${MDP_MIN} caracteres au moins`);

const mdpAlias = process.env.TOKAM_MDP_ALIAS;
if (mdpAlias !== undefined && mdpAlias.length < MDP_MIN) throw new Error(`TOKAM_MDP_ALIAS : ${MDP_MIN} caracteres au moins`);

const faits = await amorcer({
  alias: mdpAlias && process.env.TOKAM_ALIAS_EMAIL ? { email: process.env.TOKAM_ALIAS_EMAIL, motDePasse: mdpAlias } : undefined,
  motDePasseDemo,
  admin: mdpAdmin && process.env.TOKAM_ADMIN_EMAIL
    ? { email: process.env.TOKAM_ADMIN_EMAIL, nom: process.env.TOKAM_ADMIN_NOM ?? 'Administration nationale', motDePasse: mdpAdmin }
    : undefined,
});
console.log(`Comptes amorces : ${faits.join(', ')}`);
