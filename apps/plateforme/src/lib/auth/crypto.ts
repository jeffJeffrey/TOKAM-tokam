/**
 * Primitives cryptographiques (node:crypto, aucune dependance) :
 *  - mots de passe : scrypt (N = 2^17, r = 8, p = 1, sel 16 octets), parametres OWASP ;
 *  - jetons de session et cles d'appareil : 32 octets aleatoires, stockes uniquement sous
 *    forme d'empreinte SHA-256 (une fuite de la base ne donne aucun jeton utilisable).
 */
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

export const COUT_SCRYPT = 17;
const LONGUEUR = 64;

function deriver(mdp: string, sel: Buffer, cout: number): Promise<Buffer> {
  const N = 2 ** cout;
  const options: ScryptOptions = { N, r: 8, p: 1, maxmem: 256 * N * 8 };
  return new Promise((ok, ko) => scrypt(mdp.normalize('NFKC'), sel, LONGUEUR, options, (e, cle) => (e ? ko(e) : ok(cle))));
}

export async function hacherMotDePasse(mdp: string, cout = COUT_SCRYPT): Promise<string> {
  const sel = randomBytes(16);
  const cle = await deriver(mdp, sel, cout);
  return `scrypt$${cout}$${sel.toString('base64url')}$${cle.toString('base64url')}`;
}

export async function verifierMotDePasse(mdp: string, stocke: string): Promise<boolean> {
  const [algo, cout, sel, cle] = stocke.split('$');
  if (algo !== 'scrypt' || !cout || !sel || !cle) return false;
  const n = Number(cout);
  if (!Number.isInteger(n) || n < 10 || n > 20) return false;
  const attendu = Buffer.from(cle, 'base64url');
  const calcule = await deriver(mdp, Buffer.from(sel, 'base64url'), n);
  return attendu.length === calcule.length && timingSafeEqual(attendu, calcule);
}

/** Verifier un compte inconnu coute autant qu'un vrai : pas d'enumeration par le temps. */
let factice: Promise<string> | null = null;
export async function verifierFactice(mdp: string): Promise<false> {
  factice ??= hacherMotDePasse('compte-inexistant');
  await verifierMotDePasse(mdp, await factice);
  return false;
}

export function jeton(octets = 32): string {
  return randomBytes(octets).toString('base64url');
}

export function empreinte(valeur: string): string {
  return createHash('sha256').update(valeur).digest('hex');
}

/** Alphabet sans caracteres ambigus (0/O, 1/I/L) : un code se dicte au telephone. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function codeLisible(groupes = 2, taille = 4): string {
  return Array.from({ length: groupes }, () =>
    Array.from({ length: taille }, () => ALPHABET[randomInt(ALPHABET.length)]).join(''),
  ).join('-');
}

/** Mot de passe provisoire : 4 groupes de 4 caracteres (~79 bits). */
export function motDePasseProvisoire(): string {
  return codeLisible(4, 4);
}

export function normaliserCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
