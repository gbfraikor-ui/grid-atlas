# Backlog

Ideas not in v1. v1 = Northern Virginia: counties + policy, transmission, substations,
data centers, minimal map. Anything here needs a named data source before it moves into scope.

## Demand side: how the built environment uses energy
- Other large-load building types (labs, hospitals, industrial, campuses).
- Residential energy use and burden by neighborhood.
- Transportation electrification (EV charging, transit, freight depots).

## Supply side: how energy shapes cities
- Existing generation by fuel type, including renewables.
- New generation: utility-scale solar and wind, storage, SMRs, fusion.
  Most SMR and all fusion projects are proposals, not built plants, so this layer would
  hold announcements with dates and sources (like policy), not infrastructure geometry.

## Events layer (projects, not rules)
- Table of project-level events: rezonings, special exceptions, court rulings, withdrawals.
  Uses the same stages as policy, including `voided`.
- First entries: PW Digital Gateway rezonings REZ2022-00032, -00033, -00036 (approved Dec 2023;
  voided after Court of Appeals order 2026-07-29), per https://www.pwcva.gov/department/planning-office/pw-digital-gateway.
  Exact approval date and votes still need a primary source.
- Frederick County: Winchester Gateway CUP #03-26 denied 2026-10-28; Virginia Technology Park withdrawn,
  per https://www.fcva.us/services/information-hub/data-centers.
- Stafford County: Accokeek Center rezoning (Ord. O26-16) and substation CUP (Res. R26-128), approved 4-3
  on 2026-10-07 per Potomac Local (reporting); Potomac Creek Campus deferred 2026-07-07 over a family
  cemetery. County records not yet read.
- Town of Warrenton: Amazon data center special use permit approved 4-3 in February 2023 (Blackwell Road);
  lawsuit by Citizens for Fauquier County argues the 2021 zoning amendment was improperly adopted. Final
  arguments 2026-06-15, no ruling as of 2026-08-03 per reporting. Check for a ruling.
- Town boundaries as map shapes (Census places), so town rules can be drawn, not only listed.
- Possible transmission line events: Frederick County's resolution opposing Valley Link's Valley North
  line, per https://www.fcva.us/Home/Components/News/News/1703/. Meeting date still needs a source.

## Map: "rules in force" view
- The v1 map shades each county by its latest policy row. That shows Loudoun as "proposed"
  (2026 pause) even though an adopted rule (end of by-right, 2025) is in force. Add a second
  view: strongest rule currently in force per county, once several counties have rows. Needed soon:
  Frederick's removal of data centers and Fairfax's zoning standards currently shade the same color.

## Data center profiles (what each one is, how much power)
Goal: click a data center and see who runs it, what kind it is, its status, and its power, each with a source.
- Fields: operator, type (hyperscale, colocation, enterprise, crypto), status (operating, under construction,
  approved, proposed), capacity in MW, serving utility, approval case number, year.
- A hand-researched table like policy/ (e.g. facilities/<region>.csv), keyed to OSM ids, with source_url,
  source_type (primary | reporting | none), and as_of on every row. Blank means not found, never estimated.
- Candidate sources, none checked yet:
  - OSM tags already in our extract: name, operator (uneven).
  - Virginia DEQ air permits for backup generators: generator count and rated output per site. Public and
    primary, but rated generator output is not the same as grid load; label it as such.
  - County rezoning and special exception files: building area, sometimes MW, case numbers.
  - Company announcements and news: reporting only, uneven.
  - Commercial trackers: not usable (license).
- Never estimate MW from building footprint. Overlaps "Circles sized by data center capacity" below.

## Map: zoning and land use layer
Goal: see how residential, commercial, industrial, and other uses sit against the grid and data centers.
Zoning (what the rules allow) and land use (what is on the ground) are different layers; both matter here.
- Official zoning: each county, city, and town publishes its own GIS (14 jurisdictions plus towns), with
  different district names, formats, and licenses. Needs a source and license check per jurisdiction and a
  crosswalk from local districts to a few shared categories. A project of its own.
- Land use from OSM `landuse=*` polygons: same dated Geofabrik extract and ODbL license as the other layers,
  one builder. Shows current use, not what zoning permits, and OSM coverage is uneven.
- Possible first slice: only the districts where data centers are allowed (e.g. Loudoun's, Culpeper town's
  Data Center Overlay), since those tie directly to the policy rows.
- Overlaps v2 step 3 (homes and schools near data centers).

## Map: individual building footprints
- The v1 basemap stops at zoom 14 (86 MB), where buildings are merged blocks. Zoom 15 has separate
  footprints but is too large for a single file in the repo (161 MB for the counties alone, measured
  2026-11-02). Would need hosting outside the repo. Goes with the site-card view with hatched parcels.

## Policy table extensions
- `deadline` column for directives with due dates (e.g. EO 22's 180-day agency reports).
- `vote` column for board decisions (e.g. 6–3).
- Non-geographic bodies (SCC, PJM): decisions that don't map to one county.

## v3: how cities change and grow with energy infrastructure
Everything in v1 and v2 is a snapshot; showing change needs data over time. Candidates to evaluate
(source, license, and coverage still to check):
- National Land Cover Database: land cover change since 2001 (e.g. farmland to industrial), public domain.
- Census population change by decade, by block group or tract.
- County permit records or parcel year-built fields: most precise, but different in every county.
Questions it should answer: did data centers and substations come before or after nearby growth, and
where did new transmission follow development versus lead it.

## Map and analysis ideas (not v1)
v1 adds layer toggles, the "rules in force" view, and data center locations. These come later:
- Circles sized by data center capacity (MW or GW). Needs a sourced capacity per facility; announced
  figures from reporting are uneven, so don't imply measured demand.
- Other critical technology infrastructure, such as semiconductor plants.
- Building energy use. Needs an open building-level dataset; none identified for Virginia yet.
- Population vs. energy use (Census population is easy; energy use by area is the missing piece).
- 3D view (limited by the basemap stopping at zoom 14).
- Interactive "what if we build here" scenarios for grid impact. A modeling project of its own.

## Expansion
- Additional regions beyond Northern Virginia.
