/**
 * Correspondances métro ↔ bus.
 *
 * Chaque entrée mappe un ID de station métro vers le(s) ID(s) de station bus
 * les plus proches (même arrêt physique ou à distance de marche).
 *
 * Le poids de correspondance (`weight`) représente le coût en "nombre de
 * stations équivalent" pour simuler le temps de marche / attente lors d'un
 * changement de réseau.  Une correspondance au même arrêt = 2, un arrêt
 * proche à pied = 3.
 */

export interface TransferLink {
  metroStationId: string;
  busStationId: string;
  /** Coût de la correspondance (en unités de "stations") */
  weight: number;
}

/**
 * Table de correspondances métro ↔ bus.
 * On privilégie un seul bus stop par station métro (le plus proche / même nom).
 * Quand plusieurs bus stops existent, on prend le "principal".
 */
export const TRANSFER_LINKS: TransferLink[] = [
  // ── Ligne A ──────────────────────────────────────────────
  { metroStationId: "perrache",         busStationId: "perrache_33778",                     weight: 2 },
  { metroStationId: "bellecour",        busStationId: "bellecour_a_poncet_11518",            weight: 2 },
  { metroStationId: "bellecour",        busStationId: "bellecour_st_exupery_48376",          weight: 2 },
  { metroStationId: "cordeliers",       busStationId: "cordeliers_48351",                    weight: 2 },
  { metroStationId: "hotel_de_ville",   busStationId: "m_houel_hotel_de_ville_39914",        weight: 2 },
  { metroStationId: "foch",             busStationId: "foch_931",                            weight: 2 },
  { metroStationId: "charpennes",       busStationId: "charpennes_charles_hernu_46642",      weight: 2 },
  { metroStationId: "republique",       busStationId: "hlm_republique_48246",                weight: 3 },
  { metroStationId: "cusset",           busStationId: "cusset_48336",                        weight: 2 },
  { metroStationId: "laurent_bonnevay", busStationId: "laurent_bonnevay_48197",              weight: 2 },
  { metroStationId: "la_soie",          busStationId: "vaulx_en_velin_la_soie_46960",        weight: 2 },

  // ── Ligne B ──────────────────────────────────────────────
  { metroStationId: "saxe_gambetta",    busStationId: "saxe_gambetta_2700",                  weight: 2 },
  { metroStationId: "jean_mace",        busStationId: "jean_mace_1253",                      weight: 2 },
  { metroStationId: "jean_jaures",      busStationId: "place_jean_jaures_41974",             weight: 2 },
  { metroStationId: "monplaisir",       busStationId: "monplaisir_lumiere_10191",            weight: 2 },
  { metroStationId: "grange_blanche",   busStationId: "grange_blanche_50339",               weight: 2 },
  { metroStationId: "mermoz",           busStationId: "mermoz_pinel_47600",                  weight: 2 },
  { metroStationId: "parilly",          busStationId: "parilly_univ_hippodrome_50351",       weight: 3 },
  { metroStationId: "st_genis_laval",   busStationId: "st_genis_laval_hop_sud_48088",        weight: 2 },

  // ── Ligne C ──────────────────────────────────────────────
  { metroStationId: "henon",            busStationId: "henon_43454",                         weight: 2 },
  { metroStationId: "croix_rousse",     busStationId: "croix_rousse_2367",                   weight: 2 },
  { metroStationId: "cuire",            busStationId: "cuire_42236",                         weight: 2 },

  // ── Ligne D ──────────────────────────────────────────────
  { metroStationId: "vieux_lyon",       busStationId: "vieux_lyon_cat_st_jean_10386",        weight: 2 },
  { metroStationId: "guillotiere",      busStationId: "guillotiere_gabriel_peri_10696",      weight: 2 },
  { metroStationId: "garibaldi",        busStationId: "garibaldi_gambetta_11444",            weight: 2 },
  { metroStationId: "part_dieu",        busStationId: "gare_part_dieu_vmerle_50167",         weight: 2 },
  { metroStationId: "part_dieu",        busStationId: "part_dieu_renaudel_2212",             weight: 2 },
  { metroStationId: "brotteaux",        busStationId: "brotteaux_281",                       weight: 2 },
  { metroStationId: "valmy",            busStationId: "valmy_10607",                         weight: 2 },
];

// ── Helpers ────────────────────────────────────────────────────────────────

/** Tous les IDs de bus présents dans les correspondances */
export const transferBusIds = new Set(TRANSFER_LINKS.map(t => t.busStationId));

/** Tous les IDs de métro présents dans les correspondances */
export const transferMetroIds = new Set(TRANSFER_LINKS.map(t => t.metroStationId));

/** Map rapide : metroId → liste de TransferLink */
export const transfersByMetro: Record<string, TransferLink[]> = {};
TRANSFER_LINKS.forEach(t => {
  if (!transfersByMetro[t.metroStationId]) transfersByMetro[t.metroStationId] = [];
  transfersByMetro[t.metroStationId].push(t);
});

/** Map rapide : busId → liste de TransferLink */
export const transfersByBus: Record<string, TransferLink[]> = {};
TRANSFER_LINKS.forEach(t => {
  if (!transfersByBus[t.busStationId]) transfersByBus[t.busStationId] = [];
  transfersByBus[t.busStationId].push(t);
});
