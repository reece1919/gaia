# Botanical Codex pilot

The Codex adds reviewed care topics to GAIA’s species guide. Open a plant’s original card, expand **About this species**, then choose a **Botanical Codex** topic. The guide also exposes `GAIA_SPECIES_GUIDE.lookupCare({plant, topic})` and `lookupCare({taxon, topic})`. A response contains one topic, its resolved rank and applicability, the advice, confidence, review date and linked evidence. Programmatic taxon lookup takes an exact name or documented alias. Requests for some species receive explicitly labeled genus guidance where there is a broad, suitable profile.

## Collection audit · December 2, 2026

Base snapshot `e86f5c6626d3a98f0f038b22eb34141842debde6` contains 110 stable plant records. The old guide maps 108 IDs to botanical entries, primarily identity, growth habit and propagation. The card system already offers specimen-level care and observations, and the academy provides care-group guidance. They remain the first place for the actual setup, reported history and actions. Gaps include consistent source attribution and review dates, single-topic retrieval, and guards where a proposed identity is too weak for specific care. On the pilot’s 20 questions, 19 have a related legacy card topic or propagation field. This is topic presence, not evidence that the old field answers the exact question or supplies a citation.

Priorities reflect collection representation and recent care questions, including water culture, grow-light response, substrate, leaf propagation and uncertain orchids. They are editorial priorities, since per-taxon query logs were unavailable.

| Scope | Pilot profiles | Collection relevance |
| --- | --- | --- |
| Species | Epipremnum aureum, Philodendron hederaceum, Monstera deliciosa | Golden and Marble Queen pothos, heartleaf vine, standard and variegated Monstera |
| Species | Dracaena sanderiana, Dracaena fragrans | Water-grown versus potted lucky bamboo and corn plant |
| Species | Tradescantia zebrina, Crassothonna capensis | Zebra inch plants and Ruby Necklace |
| Genus | Phalaenopsis, Guzmania, Aglaonema, Hoya | Moth orchids, tank bromeliads, Chinese evergreen and wax plant propagation |
| Genus with trailing scope | Tradescantia | Trailing and provisional forms such as Nanouk and Georgia |
| Horticultural group | Begonia Rex Cultorum Group | Rex-type leaf propagation without upgrading hybrid or cultivar certainty |

These 13 profiles supply 78 sourced topic entries and safe matches for 31 catalog records. The remaining 79 lack a usable pilot match. This includes established guide subjects like Tillandsia and Peperomia, and explicit family-only or unresolved records such as Kronk, Puck and Zoidberg. African violets were raised separately but do not appear as a verified taxon in the inspected catalog. Confirm catalog identity before mapping them. Existing disagreements between catalog label and guide mapping for #33, #44, #57 and #64 are recorded as lookup exceptions, not repaired by guessing. Requests for uncovered or unresolved records fall back to clarification or targeted research.

### Relationship to existing guidance

- The older Monstera card gives a top-inch and pot-weight cue. The Codex gives NC State’s proportional dry-down starting point. Use the observed pot and growing conditions for an individual plant.
- The Hoya cards use resting and startup cues for particular plants. The RHS genus reference applies to active growth in typical indoor media and cannot establish whether a particular cutting is ready to water or transplant.
- Existing Phalaenopsis cards already describe bark and silver-root checks. The Codex supplies named evidence for crown drainage and differing drying behavior in sphagnum. The separate provisional sympodial orchid has no Phalaenopsis fallback.
- A cultivar, nursery label, or node-bearing propagation claim does not establish specimen identity. The Codex cannot determine whether the owner has actually performed care.

## Reproduce the measurements

Run `node --test tests/species-care.test.mjs` for the labeled comparison and timing output. Run `node --test tests/*.test.cjs tests/*.test.mjs` for the offline regression suite. The browser smoke test exercises the actual lazy-loaded card response with remote requests blocked. The new module and data make two same-origin static file loads on first use. Later lookups make no requests.

The 20-question suite checks the content, taxonomy scope and supporting source for each one-topic answer. The evidence was reviewed when seeding the guide. In warm replay, 20/20 questions were answered from those references, with zero external searches. Compared with a fresh evidence lookup per question, that is 20 avoidable lookups in this test; it is not an estimate of real search reduction, since legacy content already answered some needs and shared sources could be batched. Unknowns and uncovered questions still require clarification or scoped research. No usage or credit records were sampled.

The median topic response was 620 UTF-8 bytes, compared with 1,493 bytes for the corresponding unexpanded full profile (58.5% smaller); the largest topic response was 724 bytes. That figure excludes the one-time browser module and data download. Node warm timings are local function timings with 2,000 repetitions. They exclude browser startup, file transfer, DOM rendering and any live deployment. There is no model-based inference in the retrieval path.

## Reuse in Grimoire

Use a stable, scoped subject identifier independently of its display name. Represent one actionable topic at a time, tied to named evidence, confidence and a review date. Define allowed parent or group fallbacks explicitly. Distinguish general evidence from owner records, and serve the narrowest applicable result with a clear failure status. Update the evidence at its source, while leaving observations and private writes in their existing systems.

| Area | Example subject and topic | Boundary |
| --- | --- | --- |
| Hearth | Ingredient or technique and substitution | Separate working recipe observations from general technique and safety evidence |
| Sanctum | Tradition and correspondence | Label symbolic provenance and distinguish it from observational astronomy |
| Study | Concept and definition | Preserve disciplinary scope and cite the edition or source |
| Workshop | Tool or service and operational procedure | Bind guidance to version and authority, and keep credentials and live state separate |

This pilot adds a static extension to GAIA, using the existing taxon and specimen mappings. It adds no database, export, account requirement, network service or general Grimoire schema. Production acceptance should cover a signed-in smoke test, owner review of the pilot sources and the existing publication approval process. Apply any future identity corrections separately.
