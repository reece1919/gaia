import { profiles, sources } from "./species-care-data.mjs?v=cw03-1";

const topicKeys = new Set(Object.keys(profiles.pothos.topics));
const profileForGuideKey = new Map([
  ["begonia", "rexBegonia"],
  ["purpleheart", "trailingTradescantia"],
  ["nanouk", "trailingTradescantia"],
  ["chrysophylla", "trailingTradescantia"],
  ["tradescantiagenus", "trailingTradescantia"],
]);
const conflicts = new Map([
  ["cissus", /radermachera|china doll/i],
  ["plectranthus", /coleus scutellarioides/i],
  ["scindapsus", /tradescantia/i],
  ["tradescantiagenus", /scindapsus/i],
]);
const limitedGenera = new Map([["hoya", "hoya"], ["guzmania", "guzmania"],
  ["phalaenopsis", "orchid"], ["aglaonema", "aglaonema"]]);
const labels = {
  species: "Species reference",
  genus: "Genus reference",
  "horticultural-group": "Horticultural group reference",
  "species-fallback": "Species guidance for this cultivar or trade label",
  "genus-fallback": "Genus guidance only; species or cultivar unverified",
  "group-fallback": "Rex-type group guidance; exact hybrid or cultivar unverified",
  "trailing-fallback": "Genus guidance for trailing Tradescantia only",
};
const notices = {
  unresolved: "Identification is unresolved or the references disagree. Confirm it before using taxon-specific care.",
  uncovered: "This subject has no reviewed Codex entry. Use the existing guide and research the specific question if needed.",
  "unsupported-topic": "Choose one of the six reviewed care topics.",
  "invalid-request": "Supply a catalog plant or an exact taxon label.",
};

const normalize = value => String(value ?? "").normalize("NFKC").trim().toLowerCase()
  .replace(/[‘’]/g, "'").replace(/\s+/g, " ");
const byLabel = new Map();
for (const [key, profile] of Object.entries(profiles)) {
  for (const name of [profile.subject.name, ...profile.aliases]) byLabel.set(normalize(name), key);
}

function resolveTaxon(label) {
  const name = normalize(label);
  const key = byLabel.get(name);
  if (key) {
    const { rank } = profiles[key].subject;
    const exact = normalize(profiles[key].subject.name) === name;
    if (key === "trailingTradescantia") return {key, match: "trailing-fallback"};
    const cultivarLabel = /'|marble queen|thai constellation/.test(name);
    return {key, match: !exact && cultivarLabel ? rank + "-fallback" : rank};
  }
  // Only the covered genera below have an intentionally broad reference.
  // A binomial-looking query does not establish a valid species or specimen ID.
  const genus = /^([a-z]+) (?:[a-z-]+|sp\.?)$/.exec(name)?.[1];
  const fallback = limitedGenera.get(genus);
  return fallback ? {key: fallback, match: "genus-fallback"} : {};
}

function resolvePlant(plant, guide) {
  const guideKey = guide?.byPlant?.[plant.id];
  if (!guideKey || /unresolved/.test(guideKey) || conflicts.get(guideKey)?.test(plant.species)) {
    return {status: "unresolved"};
  }
  const key = profileForGuideKey.get(guideKey) ?? guideKey;
  if (!Object.hasOwn(profiles, key)) return {};
  const {rank, name} = profiles[key].subject;
  if (key === "trailingTradescantia") return {key, match: "trailing-fallback"};
  if (rank === "horticultural-group") return {key, match: "group-fallback"};
  if (rank === "genus") return {key, match: "genus-fallback"};
  const label = normalize(plant.species);
  const qualified = /['·]|-type\b|variegated|marble queen|cultivar/i.test(label);
  const match = qualified && label !== normalize(name) ? "species-fallback" : "species";
  return {key, match};
}

/** Returns one reviewed topic or a status that requests clarification or research. */
export function lookupSpeciesCare({plant, taxon, topic} = {}, guide) {
  if (!topicKeys.has(topic)) return {status: "unsupported-topic", notice: notices["unsupported-topic"]};
  if (!!plant === !!normalize(taxon) || (plant && !/^\d{2,3}$/.test(plant.id))) {
    return {status: "invalid-request", notice: notices["invalid-request"]};
  }
  const {key, match, status = "uncovered"} = plant ? resolvePlant(plant, guide) : resolveTaxon(taxon);
  if (!key) return {status, notice: notices[status]};
  const profile = profiles[key];
  const {text, sourceIds, confidence, reviewedOn} = profile.topics[topic];
  return {
    status: "ok",
    subject: {...profile.subject},
    match,
    scope: labels[match],
    ...(plant ? {plantId: plant.id} : {}),
    topic, text, confidence, reviewedOn,
    sources: sourceIds.map(id => ({...sources[id]})),
  };
}
