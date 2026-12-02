import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {performance} from "node:perf_hooks";
import test from "node:test";
import vm from "node:vm";
import {profiles, sources} from "../species-care-data.mjs";
import {lookupSpeciesCare} from "../species-care.mjs";

const read = filename => readFileSync(new URL("../" + filename, import.meta.url), "utf8");
const catalog = JSON.parse(read("plants.json")).plants;
const plants = new Map(catalog.map(plant => [plant.id, plant]));
const window = {};
const legacySource = read("species-guide.js");
vm.runInNewContext(legacySource, {window});
const guide = window.GAIA_SPECIES_GUIDE;

// Each fixture asks for one independently reviewed care fact or a safe failure.
const cases = [
  ["70", "propagation", "Epipremnum aureum", "species", /node/, "pothos", "Can a golden pothos leaf without a node make another vine?"],
  ["16", "light", "Epipremnum aureum", "species-fallback", /filtered.*variegated/, "pothos", "What light helps a Marble Queen keep contrast?"],
  ["24", "propagation", "Philodendron hederaceum", "species", /node.*alone/, "heartleaf", "Can Phil be propagated from a single detached leaf?"],
  ["50", "watering", "Monstera deliciosa", "species", /quarter to third/, "monstera", "How much of the mix of a typical Monstera should dry?"],
  ["36", "light", "Monstera deliciosa", "species-fallback", /variegated.*brighter/i, "monstera", "How does Thai Constellation light compare with the green species?"],
  ["18", "watering", "Phalaenopsis", "genus-fallback", /crown/, "orchids", "Should water sit in a moth orchid crown?"],
  ["69", "fertilization", "Phalaenopsis", "genus-fallback", /dilute/, "orchidHome", "When should a typical moth orchid be fed?"],
  ["06", "watering", "Guzmania", "genus-fallback", /cup.*flush/, "bromeliads", "How do I water a tank-forming Guzmania?"],
  ["23", "problems", "Guzmania", "genus-fallback", /after flowering/, "guzmania", "Can Guzmania decline after flowering without a disease?"],
  ["29", "watering", "Dracaena sanderiana", "species", /water weekly/, "lucky", "How often should water-grown lucky bamboo water be changed?"],
  ["68", "problems", "Dracaena fragrans", "species-fallback", /fluoride.*salt/, "corn", "What else besides watering can brown a corn plant's tips?"],
  ["43", "substrate", "Aglaonema", "genus-fallback", /draining.*saturated/, "aglaonema", "What mix suits an Aglaonema like Siam Aurora?"],
  ["42", "problems", "Tradescantia zebrina", "species", /fading.*low light/, "zebrina", "Why might a zebra inch plant fade and get bare?"],
  ["77", "propagation", "Tradescantia", "trailing-fallback", /node/, "tradescantia", "How do I root a trailing Tradescantia like Georgia without deciding its exact species?"],
  ["46", "fertilization", "Tradescantia", "trailing-fallback", /lightly/, "feed", "Should Nanouk get extra fertilizer if growth slows?"],
  ["94", "substrate", "Hoya", "genus-fallback", /airy/, "hoya", "What kind of medium works for an indoor epiphytic Hoya?"],
  ["95", "problems", "Hoya", "genus-fallback", /spurs/, "hoya", "Should a spent Hoya flower stalk be removed?"],
  ["85", "propagation", "Begonia Rex Cultorum Group", "group-fallback", /vein.*plantlets/, "rex", "Can a rex-type Begonia propagate from a leaf?"],
  ["93", "problems", "Begonia Rex Cultorum Group", "group-fallback", /mildew.*ventilation/, "rexHome", "What should I check for mildew on rex-type foliage?"],
  ["25", "light", "Crassothonna capensis", "species", /ruby color/, "ruby", "Can light bring out Ruby Necklace's color?"],
];
const get = (id, topic) => lookupSpeciesCare({plant: plants.get(id), topic}, guide);
const size = value => Buffer.byteLength(JSON.stringify(value));
const bySize = values => [...values].sort((a, b) => a - b);
const median = values => (bySize(values)[Math.floor((values.length - 1) / 2)] + bySize(values)[Math.floor(values.length / 2)]) / 2;

test("pilot profiles cover six distinct topics with dated, confidence-tagged source provenance", () => {
  assert.equal(Object.keys(profiles).length, 13);
  const expected = Object.keys(guide.careTopics).sort();
  const aliases = new Set();
  for (const profile of Object.values(profiles)) {
    assert.deepEqual(Object.keys(profile.topics).sort(), expected);
    for (const label of [profile.subject.name, ...profile.aliases]) {
      const normalized = label.normalize("NFKC").toLowerCase().replace(/[‘’]/g, "'");
      assert.ok(!aliases.has(normalized), label + " overlaps a different profile");
      aliases.add(normalized);
    }
    for (const item of Object.values(profile.topics)) {
      assert.ok(item.text.length > 45);
      assert.match(item.confidence, /^(high|moderate)$/);
      assert.match(item.reviewedOn, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(item.sourceIds.length > 0);
      for (const id of item.sourceIds) {
        assert.match(sources[id]?.url ?? "", /^https:/);
        assert.ok(sources[id]?.publisher);
      }
    }
  }
});

test("collection lookup returns only the requested sourced topic and preserves scope", () => {
  for (const [id, topic, subject, match, expected, source, question] of cases) {
    const result = get(id, topic);
    assert.equal(result.status, "ok", question);
    assert.equal(result.subject.name, subject, question);
    assert.equal(result.match, match, question);
    assert.equal(result.topic, topic, question);
    assert.equal(result.plantId, id, question);
    assert.match(result.text, expected, question);
    assert.ok(result.sources.some(item => item.url === sources[source].url), question);
    assert.ok(size(result) < 1150, question);
    assert.ok(!result.topics && !result.observations && !result.history && !result.sections, question);
  }
});

test("specimen failures preserve unidentified records and block known mapping conflicts", () => {
  for (const id of ["33", "44", "57", "64", "87", "92", "107", "108", "110", "111"]) {
    assert.equal(get(id, "watering").status, "unresolved", id);
  }
  for (const id of ["04", "13", "31", "102"]) {
    assert.equal(get(id, "watering").status, "uncovered", id);
  }
  const specimen = {...plants.get("25"), name: "Specimen sentinel", history: {secret: "history sentinel"}};
  const result = lookupSpeciesCare({plant: specimen, topic: "light"}, guide);
  assert.doesNotMatch(JSON.stringify(result), /sentinel/);
  assert.equal(get("25", "everything").status, "unsupported-topic");
  assert.equal(lookupSpeciesCare({plant: {id: "7"}, topic: "light"}, guide).status, "invalid-request");
});

test("direct taxon lookup handles exact synonyms, cultivars and explicitly scoped genus fallback", () => {
  const ask = taxon => lookupSpeciesCare({taxon, topic: "watering"}, guide);
  assert.equal(ask(" Othonna  capensis ").subject.name, "Crassothonna capensis");
  assert.equal(ask("Monstera deliciosa ‘Thai Constellation’").match, "species-fallback");
  assert.equal(ask("Hoya carnosa").match, "genus-fallback");
  assert.equal(ask("Tradescantia").match, "trailing-fallback");
  assert.equal(ask("Begonia").status, "uncovered");
  assert.equal(ask("Tradescantia spathacea").status, "uncovered");
  assert.equal(ask("African violet").status, "uncovered");
  assert.equal(ask("Orchidaceae").status, "uncovered");
  assert.equal(lookupSpeciesCare({plant: plants.get("25"), taxon: "Hoya", topic: "light"}, guide).status, "invalid-request");
});

test("coverage audit and warm lookup benchmark", () => {
  let coveredCount = 0;
  for (const plant of catalog) if (get(plant.id, "light").status === "ok") coveredCount++;
  const fullProfiles = cases.map(([id]) => size(profiles[Object.keys(profiles).find(key => {
    const profile = profiles[key];
    const result = get(id, "light");
    return result.subject?.name === profile.subject.name;
  })]));
  const scoped = cases.map(([id, topic]) => size(get(id, topic)));
  const cardTopics = {
    light: /^(LIGHT|GROW LIGHT)$/i, watering: /^WATER/i, substrate: /^SOIL|^SUBSTRATE/i,
    fertilization: /^FERTIL/i, propagation: /^PROPAGAT/i, problems: /^WATCH|^COMMON PROBLEMS/i,
  };
  // A matching legacy section does not establish exact answer or citation parity.
  const legacyAnchors = cases.map(([id, topic]) => Number(
    plants.get(id).sections.some(section => cardTopics[topic].test(section.label)) ||
    topic === "propagation" && !!guide.taxa[guide.byPlant[id]]?.propagation
  )).reduce((sum, value) => sum + value, 0);
  const timings = [];
  for (let i = 0; i < 2000; i++) {
    const [id, topic] = cases[i % cases.length];
    const start = performance.now();
    get(id, topic);
    timings.push((performance.now() - start) * 1000);
  }
  console.log("CW03 " + JSON.stringify({
    catalog: catalog.length, mapped: Object.keys(guide.byPlant).length, coveredCount,
    profileCount: Object.keys(profiles).length, cases: cases.length, legacyAnchors,
    legacyGuideFileBytes: Buffer.byteLength(legacySource), careModuleBytes: Buffer.byteLength(read("species-care.mjs")),
    careDataBytes: Buffer.byteLength(read("species-care-data.mjs")),
    fullProfileMedianBytes: median(fullProfiles), scopedMedianBytes: median(scoped),
    scopedLargestBytes: Math.max(...scoped), warmSamples: timings.length,
    warmMedianMicroseconds: median(timings), warmP95Microseconds: bySize(timings)[Math.ceil(timings.length * 0.95) - 1],
    recurrentExternalRequests: 0,
  }));
});
