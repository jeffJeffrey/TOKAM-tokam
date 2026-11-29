import { beforeEach, describe, expect, it } from 'vitest';
import { POST as postSync } from '@/app/api/sync/route';
import { POST as postConnexion } from '@/app/api/appareils/connexion/route';
import { demo } from '../demo/generateur';
import { paquetExemple } from '../sync/exemple';
import { lireRecues, viderMemoire } from '../sync/stockage';
import { activerParCode, CODE_DEMO, connecterAppareil, genererCode, listerAppareils, revoquerAppareil, verifierCle } from './appareils';
import { amorcer, comptesDemo, relaisDemoFoto } from './amorcage';
import { lireJournal } from './audit';
import {
  authentifier,
  changerActivation,
  changerMotDePasse,
  creerCompte,
  ErreurCompte,
  LIMITE_IDENTIFIANT,
  listerComptes,
  normaliserTelephone,
  publier,
  trouverParIdentifiant,
  type Utilisateur,
} from './comptes';
import { hacherMotDePasse, verifierMotDePasse } from './crypto';
import { viderDepotMemoire } from './depot';
import { dansPortee, filtrerJeu, peut, peutGerer, type Portee } from './roles';
import { creerSession, DECOUVERTE, DUREE_DECOUVERTE, supprimerSession, validerSession } from './sessions';

const MDP = 'phrase-de-passe-de-test-2026';
const IP = '203.0.113.7';

async function compte(email: string): Promise<Utilisateur> {
  const u = await trouverParIdentifiant(email);
  if (!u) throw new Error(email);
  return u;
}

beforeEach(async () => {
  viderDepotMemoire();
  viderMemoire();
  await amorcer({ motDePasseDemo: MDP, admin: { email: 'national@tokam.app', nom: 'Admin', motDePasse: MDP }, cout: 10 });
});

describe('mots de passe', () => {
  it('scrypt : verifie le bon mot de passe, refuse un autre, sans stocker le clair', async () => {
    const h = await hacherMotDePasse('correct horse battery', 10);
    expect(h).toMatch(/^scrypt\$10\$/);
    expect(h).not.toContain('correct');
    expect(await verifierMotDePasse('correct horse battery', h)).toBe(true);
    expect(await verifierMotDePasse('correct horse batterz', h)).toBe(false);
    expect(await verifierMotDePasse('x', 'md5$abc')).toBe(false);
  });
});

describe('authentification', () => {
  it('connecte par e-mail (insensible a la casse) et refuse un mauvais mot de passe', async () => {
    expect((await authentifier('Admin@Demo.Tokam.app', MDP, IP)).ok).toBe(true);
    expect(await authentifier('admin@demo.tokam.app', 'mauvais-mot-de-passe', IP)).toEqual({ ok: false, raison: 'identifiants' });
    expect(await authentifier('inconnu@demo.tokam.app', MDP, IP)).toEqual({ ok: false, raison: 'identifiants' });
  });

  it('bloque apres trop de tentatives, meme avec le bon mot de passe', async () => {
    for (let i = 0; i < LIMITE_IDENTIFIANT; i++) await authentifier('dschang@demo.tokam.app', 'faux-mot-de-passe', IP);
    expect(await authentifier('dschang@demo.tokam.app', MDP, IP)).toEqual({ ok: false, raison: 'limite' });
    expect((await lireJournal('menoua')).some((e) => e.action === 'connexion_limitee')).toBe(true);
  });

  it('refuse un compte desactive et journalise', async () => {
    const admin = publier(await compte('national@tokam.app'));
    const { utilisateur } = await creerCompte(admin, 'production', { email: 'r@exemple.cm', nom: 'Relais R', role: 'relais', region: 'Ouest', commune: 'Dschang' });
    await changerActivation(admin, 'production', utilisateur.id, false);
    const u = await compte('r@exemple.cm');
    expect(u.actif).toBe(false);
    const r = await authentifier('r@exemple.cm', 'nimporte-quoi-de-long', IP);
    expect(r.ok).toBe(false);
  });

  it('connecte un relais par son numero de telephone', async () => {
    const admin = publier(await compte('national@tokam.app'));
    const { motDePasse } = await creerCompte(admin, 'production', { email: 't@exemple.cm', nom: 'Relais T', telephone: '6 77 12 34 56', role: 'relais', region: 'Ouest', commune: 'Santchou' });
    expect(normaliserTelephone('+237 677 12 34 56')).toBe('237677123456');
    expect((await authentifier('+237677123456', motDePasse, IP)).ok).toBe(true);
  });
});

describe('sessions', () => {
  it('cree, valide, prolonge puis supprime une session', async () => {
    const u = await compte('region.ouest@demo.tokam.app');
    const { jeton } = await creerSession(u.id);
    const v = await validerSession(jeton);
    expect(v?.utilisateur.email).toBe('region.ouest@demo.tokam.app');
    expect(v?.utilisateur).not.toHaveProperty('hash');
    expect(await validerSession(`${jeton.slice(0, -1)}A`)).toBeNull();
    await supprimerSession(jeton);
    expect(await validerSession(jeton)).toBeNull();
  });

  it('la decouverte est en lecture seule et expire apres 2 heures', async () => {
    const t0 = Date.parse('2026-11-28T10:00:00Z');
    const { jeton } = await creerSession(DECOUVERTE.id, true, t0);
    const v = await validerSession(jeton, t0 + 60_000);
    expect(v?.utilisateur.lectureSeule).toBe(true);
    expect(v?.session.lectureSeule).toBe(true);
    expect(await validerSession(jeton, t0 + DUREE_DECOUVERTE + 1)).toBeNull();
    await expect(creerCompte(DECOUVERTE, 'menoua', { email: 'x@y.cm', nom: 'X', role: 'relais', region: 'Ouest', commune: 'Dschang' })).rejects.toThrow(ErreurCompte);
  });

  it('desactiver un compte ferme ses sessions', async () => {
    const admin = publier(await compte('national@tokam.app'));
    const { utilisateur } = await creerCompte(admin, 'production', { email: 's@exemple.cm', nom: 'Sup', role: 'commune', region: 'Ouest', commune: 'Dschang' });
    const { jeton } = await creerSession(utilisateur.id);
    await changerActivation(admin, 'production', utilisateur.id, false);
    expect(await validerSession(jeton)).toBeNull();
  });
});

describe('roles et perimetres', () => {
  const national: Portee = { role: 'admin', region: null, departement: null, commune: null, relaisId: null };
  const ouest: Portee = { role: 'region', region: 'Ouest', departement: null, commune: null, relaisId: null };
  const dschang: Portee = { role: 'commune', region: 'Ouest', departement: 'Menoua', commune: 'Dschang', relaisId: null };

  it('matrice des permissions', () => {
    expect(peut('admin', 'utilisateurs')).toBe(true);
    expect(peut('region', 'utilisateurs')).toBe(false);
    expect(peut('commune', 'appareils')).toBe(true);
    expect(peut('relais', 'appareils')).toBe(false);
    expect(peut('relais', 'export')).toBe(false);
    expect(peut('relais', 'pilotage')).toBe(true);
  });

  it('chaque role ne voit que son perimetre', () => {
    const jeu = demo();
    expect(filtrerJeu(jeu, national)).toBe(jeu);
    expect(filtrerJeu(jeu, ouest).groupes).toHaveLength(jeu.groupes.length);
    const commune = filtrerJeu(jeu, dschang);
    expect(commune.groupes.length).toBeGreaterThan(0);
    expect(commune.groupes.every((g) => g.commune === 'Dschang')).toBe(true);
    expect(commune.alertes.every((a) => a.commune === 'Dschang')).toBe(true);
    const relaisId = relaisDemoFoto();
    const relais = filtrerJeu(jeu, { ...dschang, role: 'relais', relaisId });
    expect(relais.groupes.length).toBe(2);
    expect(relais.groupes.every((g) => g.relaisId === relaisId)).toBe(true);
    const ids = new Set(relais.groupes.map((g) => g.id));
    expect(relais.seances.every((s) => ids.has(s.groupeId))).toBe(true);
    expect(relais.alertes).toHaveLength(0);
    expect(relais.voix).toHaveLength(0);
    expect(dansPortee(dschang, { commune: 'dschang' })).toBe(true);
    expect(dansPortee(dschang, { commune: 'Santchou' })).toBe(false);
  });

  it('un superviseur ne gere que les relais de sa commune', () => {
    const relaisIci: Portee = { ...dschang, role: 'relais', relaisId: 'rl1' };
    expect(peutGerer(dschang, relaisIci)).toBe(true);
    expect(peutGerer(dschang, { ...relaisIci, commune: 'Santchou' })).toBe(false);
    expect(peutGerer(dschang, ouest)).toBe(false);
    expect(peutGerer(ouest, dschang)).toBe(true);
  });

  it('les comptes listes respectent le perimetre et l espace', async () => {
    const sup = publier(await compte('dschang@demo.tokam.app'));
    const vus = await listerComptes(sup, 'menoua');
    expect(vus.map((u) => u.email).sort()).toEqual(['dschang@demo.tokam.app', 'relais.foto@demo.tokam.app']);
    const admin = publier(await compte('national@tokam.app'));
    expect((await listerComptes(admin, 'production')).map((u) => u.email)).toEqual(['national@tokam.app']);
  });

  it('les comptes de demonstration sont proteges', async () => {
    const admin = publier(await compte('admin@demo.tokam.app'));
    const relais = await compte('relais.foto@demo.tokam.app');
    await expect(changerActivation(admin, 'menoua', relais.id, false)).rejects.toMatchObject({ code: 'protege' });
    await expect(changerMotDePasse(publier(relais), 'menoua', MDP, 'nouveau-mot-de-passe-long')).rejects.toMatchObject({ code: 'protege' });
    expect(comptesDemo().map((c) => c.role)).toEqual(['admin', 'region', 'commune', 'relais']);
  });

  it('un compte ne se gere que depuis son espace d origine', async () => {
    const demoAdmin = publier(await compte('admin@demo.tokam.app'));
    const reel = await compte('national@tokam.app');
    expect((await listerComptes(demoAdmin, 'menoua')).some((u) => u.id === reel.id)).toBe(false);
    await expect(changerActivation(demoAdmin, 'menoua', reel.id, false)).rejects.toMatchObject({ code: 'introuvable' });
    await expect(creerCompte(demoAdmin, 'production', { email: 'z@z.cm', nom: 'Intrus', role: 'admin' })).rejects.toMatchObject({ code: 'refuse' });
  });

  it('un superviseur ne cree pas de compte hors de sa commune', async () => {
    const sup = publier(await compte('dschang@demo.tokam.app'));
    await expect(creerCompte(sup, 'menoua', { email: 'a@b.cm', nom: 'Hors', role: 'relais', region: 'Ouest', commune: 'Santchou' })).rejects.toMatchObject({ code: 'refuse' });
    await expect(creerCompte(sup, 'menoua', { email: 'a@b.cm', nom: 'Admin', role: 'admin' })).rejects.toMatchObject({ code: 'refuse' });
    const { utilisateur } = await creerCompte(sup, 'menoua', { email: 'a@b.cm', nom: 'Ici', role: 'relais', region: 'Ouest', commune: 'Dschang' });
    expect(utilisateur.relaisId).toMatch(/^rl/);
  });
});

describe('appareils et synchronisation', () => {
  const appareil = '3f0c6a1e-7c7e-4b5e-9a39-1f2d1c0b9a77';

  it('connexion de l application : relais accepte, autre role refuse', async () => {
    const r = await connecterAppareil('relais.foto@demo.tokam.app', MDP, appareil, IP);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.cle).toMatch(/^tkd_/);
    expect(r.profil).toMatchObject({ commune: 'Dschang', espace: 'menoua', demonstration: true, relaisId: relaisDemoFoto() });
    expect(await connecterAppareil('admin@demo.tokam.app', MDP, appareil, IP)).toEqual({ ok: false, raison: 'role' });
    expect(await connecterAppareil('relais.foto@demo.tokam.app', 'faux-mot-de-passe', appareil, IP)).toEqual({ ok: false, raison: 'identifiants' });
  });

  it('code d activation : usage unique, perimetre du superviseur', async () => {
    const admin = publier(await compte('national@tokam.app'));
    const { utilisateur } = await creerCompte(admin, 'production', { email: 'p@exemple.cm', nom: 'Relais P', role: 'relais', region: 'Ouest', commune: 'Penka-Michel' });
    const { code } = await genererCode(admin, 'production', utilisateur.id);
    const r = await activerParCode(code.toLowerCase().replace(/-/g, ' '), appareil, IP);
    expect(r.ok && r.profil.espace).toBe('production');
    expect(await activerParCode(code, appareil, IP)).toEqual({ ok: false, raison: 'code' });
    const sup = publier(await compte('dschang@demo.tokam.app'));
    await expect(genererCode(sup, 'production', utilisateur.id)).rejects.toThrow();
  });

  it('le code de demonstration relie au relais de Foto', async () => {
    const r = await activerParCode(CODE_DEMO, appareil, IP);
    expect(r.ok && r.profil.email).toBe('relais.foto@demo.tokam.app');
  });

  it('/api/sync exige une cle valide et range le paquet dans l espace de la cle', async () => {
    const corps = JSON.stringify(paquetExemple());
    const sans = await postSync(new Request('http://x/api/sync', { method: 'POST', body: corps }));
    expect(sans.status).toBe(401);
    const faux = await postSync(new Request('http://x/api/sync', { method: 'POST', body: corps, headers: { Authorization: `Bearer tkd_${'a'.repeat(43)}` } }));
    expect(faux.status).toBe(401);

    const admin = publier(await compte('national@tokam.app'));
    const { utilisateur, motDePasse } = await creerCompte(admin, 'production', { email: 'k@exemple.cm', nom: 'Relais K', role: 'relais', region: 'Ouest', departement: 'Menoua', commune: 'Santchou' });
    const connexion = await postConnexion(new Request('http://x/api/appareils/connexion', { method: 'POST', body: JSON.stringify({ identifiant: 'k@exemple.cm', motDePasse, appareilId: appareil }) }));
    expect(connexion.status).toBe(200);
    const { cle } = (await connexion.json()) as { cle: string };

    const ok = await postSync(new Request('http://x/api/sync', { method: 'POST', body: corps, headers: { Authorization: `Bearer ${cle}` } }));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ recu: 1, doublons: 0, espace: 'production' });
    const prod = await lireRecues('production');
    expect(prod.jeu.seances).toHaveLength(1);
    // Rattache au compte, pas a ce que declare le paquet (Dschang).
    expect(prod.jeu.groupes[0]).toMatchObject({ commune: 'Santchou', relaisId: utilisateur.relaisId });
    expect((await lireRecues('menoua')).jeu.seances).toHaveLength(0);

    const [cleListee] = await listerAppareils(admin, 'production');
    expect(cleListee?.paquets).toBe(1);
    await revoquerAppareil(admin, 'production', cleListee!.id);
    expect((await verifierCle(`Bearer ${cle}`)).ok).toBe(false);
    const apres = await postSync(new Request('http://x/api/sync', { method: 'POST', body: corps, headers: { Authorization: `Bearer ${cle}` } }));
    expect(apres.status).toBe(401);
  });

  it('un compte desactive ne synchronise plus (403)', async () => {
    const r = await connecterAppareil('relais.foto@demo.tokam.app', MDP, appareil, IP);
    if (!r.ok) throw new Error('connexion');
    const admin = publier(await compte('national@tokam.app'));
    const { utilisateur, motDePasse } = await creerCompte(admin, 'production', { email: 'd@exemple.cm', nom: 'Relais D', role: 'relais', region: 'Ouest', commune: 'Dschang' });
    const c = await connecterAppareil('d@exemple.cm', motDePasse, appareil, IP);
    if (!c.ok) throw new Error('connexion');
    await changerActivation(admin, 'production', utilisateur.id, false);
    const rep = await postSync(new Request('http://x/api/sync', { method: 'POST', body: JSON.stringify(paquetExemple()), headers: { Authorization: `Bearer ${c.cle}` } }));
    expect(rep.status).toBe(403);
  });
});
