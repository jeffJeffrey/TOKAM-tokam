/**
 * Export CSV agrege « format MINPROFF » : une ligne par indicateur et par niveau
 * territorial, jamais une ligne par parent. Separateur `;` et BOM UTF-8 pour Excel en
 * francais. Les effectifs d'alertes inferieurs au seuil sont masques.
 */
import type { JeuDeDonnees } from './donnees';
import { desagreger, effectifMasque, parModule, restreindre, synthese, syntheseAlertes } from './indicateurs';
import { DIMENSIONS } from './tableau-dimensions';

const ENTETES = ['region', 'departement', 'commune', 'rubrique', 'indicateur', 'modalite', 'valeur', 'unite'] as const;

function cellule(v: string | number | null): string {
  if (v === null) return '';
  const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(4)) : v;
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exporterCsv(jeu: JeuDeDonnees, communes: readonly string[], espace: string, genereLe: string): string {
  const lignes: (string | number | null)[][] = [];
  const niveaux: (string | null)[] = [null, ...communes];
  for (const commune of niveaux) {
    const j = commune ? restreindre(jeu, { commune }) : jeu;
    if (commune && !j.participants.length && !j.alertes.length) continue;
    const c = commune ?? 'TOTAL';
    const unique = (x: (g: JeuDeDonnees['groupes'][number]) => string) => {
      const v = [...new Set(j.groupes.map(x))];
      return v.length === 1 ? v[0]! : '';
    };
    const region = unique((g) => g.region);
    const departement = unique((g) => g.departement);
    const L = (rubrique: string, indicateur: string, modalite: string, valeur: number | string | null, unite: string) =>
      lignes.push([region, departement, c, rubrique, indicateur, modalite, valeur, unite]);
    const s = synthese(j);
    L('couverture', 'parents_inscrits', '', s.parentsInscrits, 'nombre');
    L('couverture', 'parents_atteints', '', s.parentsAtteints, 'nombre');
    L('couverture', 'relais_formes', '', s.relaisFormes, 'nombre');
    L('couverture', 'relais_actifs_14j', '', s.relaisActifs, 'nombre');
    L('couverture', 'groupes', '', s.groupes, 'nombre');
    L('activite', 'seances_tenues', '', s.seancesTenues, 'nombre');
    L('activite', 'taux_assiduite', '', s.tauxAssiduite, 'ratio');
    L('activite', 'duree_moyenne_seance', '', s.dureeMoyenne, 'minutes');
    L('resultats', 'certificats_delivres', '', s.certificats, 'nombre');
    L('resultats', 'taux_certification', '', s.tauxCertification, 'ratio');
    L('qualite', 'fidelite_moyenne', '', s.fideliteMoyenne, 'ratio');
    L('qualite', 'score_evaluation_moyen', '', s.scoreEvaluation, 'ratio');
    for (const m of parModule(j)) {
      const mod = m.module === 11 ? 'fin' : String(m.module);
      L('modules', 'seances_tenues', `module_${mod}`, m.seances, 'nombre');
      L('modules', 'taux_completion', `module_${mod}`, m.completion, 'ratio');
      L('modules', 'fidelite_moyenne', `module_${mod}`, m.fidelite, 'ratio');
    }
    for (const d of DIMENSIONS) {
      for (const l of desagreger(j, d)) {
        L('desagregation', `inscrits_${d}`, l.modalite, l.inscrits, 'nombre');
        L('desagregation', `taux_certification_${d}`, l.modalite, l.tauxCertification, 'ratio');
      }
    }
    const a = syntheseAlertes(j.alertes);
    L('protection', 'alertes_levees', '', effectifMasque(a.total), 'nombre');
    L('protection', 'delai_median_prise_en_charge', '', a.delaiMedianHeures, 'heures');
    L('protection', 'part_prises_en_charge_24h', '', a.partSous24h, 'ratio');
  }
  const entete = [
    `# TOKAM — export agrege format MINPROFF ; espace=${espace} ; genere=${genereLe}`,
    '# Aucune donnee nominative. Effectifs d alertes < 3 masques.',
    ENTETES.join(';'),
  ];
  return '﻿' + [...entete, ...lignes.map((l) => l.map(cellule).join(';'))].join('\r\n') + '\r\n';
}
