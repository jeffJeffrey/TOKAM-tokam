/** Paquet conforme au contrat v1, partage par les tests. */
export const H = (n: number) => n.toString(16).padStart(64, 'a');

export function paquetExemple(): Record<string, unknown> {
  return {
    version: 1,
    appareilId: '3f0c6a1e-7c7e-4b5e-9a39-1f2d1c0b9a77',
    relaisId: H(1),
    commune: 'Dschang',
    departement: 'Menoua',
    region: 'Ouest',
    envoyeLe: '2026-11-28T10:00:00Z',
    groupes: [{ id: '5b1d0c7e-0000-4000-a000-000000000001', nom: 'GSP Foto 1', langue: 'ybb', creeLe: '2026-11-01T09:00:00Z' }],
    participants: [1, 2, 3].map((i) => ({
      idHache: H(100 + i),
      groupeId: '5b1d0c7e-0000-4000-a000-000000000001',
      sexe: i === 3 ? 'M' : 'F',
      role: i === 3 ? 'pere' : 'mere',
      trancheAgeEnfant: '3-5',
      langue: 'ybb',
      handicapDeclare: null,
      inscritLe: '2026-11-01T09:00:00Z',
    })),
    seances: [
      {
        id: '9d7e2f00-0000-4000-a000-000000000001',
        groupeId: '5b1d0c7e-0000-4000-a000-000000000001',
        moduleNumero: 8,
        debut: '2026-11-28T08:00:00.000',
        fin: '2026-11-28T10:00:00.000',
        dureeMinutes: 118,
        sequencesPrevues: 9,
        sequencesRealisees: 9,
        fidelite: 1,
        presents: [H(101), H(102)],
        devoirRevu: true,
        evaluation: { questions: 2, reponsesCorrectesMoyenne: 0.75 },
        audioJoue: ['m08-s02-science-ybb'],
      },
    ],
    certificats: [],
    alertes: [
      {
        id: 'c1a2b3c4-0000-4000-a000-000000000001',
        leve: '2026-11-28T09:30:00Z',
        niveau: 'preoccupation',
        commune: 'Dschang',
        transmiseA: 'centre_social',
        statut: 'transmise',
        delaiPriseEnChargeHeures: null,
      },
    ],
  };
}
