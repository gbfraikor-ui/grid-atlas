"""Export one region's processed data for the website.

Usage:
    uv run python pipeline/export.py nova

Reads:  data/processed/<region>/counties.geojson   (from build_counties.py)
        policy/<region>.csv                        (hand-researched policy log)
        data/raw/counties/_fetch.json              (provenance)
Writes: site/data/<region>/counties.geojson        counties + a summary of their policy rows
        site/data/<region>/policy.json             every policy row, for the sidebar
        site/data/<region>/in_force.json           rules in force per jurisdiction (policy/<region>_in_force.csv)
        site/data/<region>/transmission.geojson    power lines, if build_transmission.py has run
        site/data/<region>/substations.geojson     substations, if build_substations.py has run
        site/data/<region>/data_centers*.geojson   data center buildings, if build_data_centers.py has run
        site/data/<region>/basemap.pmtiles         background map, if build_basemap.py has run
        site/data/<region>/region.json             name, bounds, layer list with sources
"""

import argparse
import filecmp
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

import geopandas as gpd
import pandas as pd
import yaml

from build_transmission import MIN_KV

ROOT = Path(__file__).resolve().parent.parent

DIRECTIONS = {"tightens", "loosens", "neutral", "unclear"}  # policy/README.md

# Layers the map will eventually have. Anything not built yet is shown as "pending".
PLANNED_LAYERS = ["basemap", "counties", "policy", "transmission", "substations", "data_centers", "rings", "buildings", "near", "story"]


def latest_rows(policy: pd.DataFrame) -> pd.DataFrame:
    """Each jurisdiction's most recent policy row (by date; file order breaks ties)."""
    ordered = policy.reset_index().sort_values(["date", "index"])
    return ordered.groupby("geoid").tail(1).set_index("geoid")


def source_record(source_id: str) -> dict:
    """Title, URL, license, and retrieval date of a fetched source, for the site's credits."""
    config = yaml.safe_load((ROOT / "sources" / f"{source_id}.yaml").read_text(encoding="utf-8"))
    record = json.loads((ROOT / "data" / "raw" / source_id / "_fetch.json").read_text(encoding="utf-8"))
    return {"title": config["title"], "url": record["url"], "license": record["license"],
            "retrieved_at": record["retrieved_at"]}


def region_step(region_id: str) -> int:
    """The setback slider's step in feet, from the region config."""
    region = yaml.safe_load((ROOT / "regions" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    return region["slider_step_ft"]


def export_near(region_id: str, out_dir: Path) -> dict:
    """Rings and near-counts (build_rings, build_population_near, build_buildings_near), if all have run."""
    processed = ROOT / "data" / "processed" / region_id
    files = [processed / f for f in ["rings.geojson", "population_near.csv", "buildings_near.csv", "schools_near.csv"]]
    if not all(f.exists() for f in files):
        return {}
    shutil.copyfile(files[0], out_dir / "rings.geojson")
    steps = processed / "rings_steps.geojson"  # the setback slider's rings, loaded only when the slider is used
    if steps.exists():
        shutil.copyfile(steps, out_dir / "rings_steps.geojson")

    keys = ["layer", "distance_ft", "geoid"]
    population = pd.read_csv(files[1], dtype={"geoid": str})
    buildings = pd.read_csv(files[2], dtype={"geoid": str})
    counts = population[keys + ["people", "housing_units"]].merge(
        buildings[keys + ["residential_buildings", "multi_family_buildings", "public_schools"]], on=keys, how="outer")
    counts = counts.fillna(0).astype({c: int for c in counts.columns if c not in ("layer", "geoid")})
    schools = pd.read_csv(files[3], dtype={"geoid": str, "NCESSCH": str}).rename(columns={"NCESSCH": "nces_id"})

    near = {
        "methods": {
            "people": "Census 2020 population in blocks touched by the ring, times the share of each block's area "
                      "inside it. Assumes people are spread evenly across a block, so it overcounts at short distances "
                      "where data centers sit in large blocks; use building counts there.",
            "residential_buildings": "FEMA residential building footprints whose nearest edge is within the distance. "
                                     "One building counts once however many homes it holds.",
            "public_schools": "NCES public school address points within the distance (the point, not the grounds).",
            "distances": "Measured from OSM data center and substation outlines (a few are points only), not from lot lines. "
                         "Reference distances, not legal setbacks.",
        },
        "sources": {s: source_record(s) for s in ["census_blocks", "usa_structures", "nces_schools"]},
        "counts": counts.to_dict(orient="records"),
        # Through pandas' own JSON writer, so a missing distance becomes null (plain NaN is not valid JSON).
        "schools": json.loads(schools.to_json(orient="records")),
    }
    (out_dir / "near.json").write_text(json.dumps(near, indent=2), encoding="utf-8", newline="\n")
    return {
        "rings": {"status": "built", "file": "rings.geojson",
                  **({"steps_file": "rings_steps.geojson", "step_ft": region_step(region_id)} if steps.exists() else {}),
                  "note": "Reference distances from mapped features, not legal setbacks."},
        "near": {"status": "built", "file": "near.json", "rows": len(counts), "schools": len(schools)},
    }


def export(region_id: str) -> None:
    region = yaml.safe_load((ROOT / "regions" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    out_dir = ROOT / "site" / "data" / region_id
    out_dir.mkdir(parents=True, exist_ok=True)

    counties = gpd.read_file(ROOT / "data" / "processed" / region_id / "counties.geojson")
    policy = pd.read_csv(ROOT / "policy" / f"{region_id}.csv", dtype=str, keep_default_na=False)
    # Every row needs a hand-coded direction (policy/README.md); stop rather than publish a blank or a typo.
    bad = policy[~policy["direction"].isin(DIRECTIONS)]
    if len(bad):
        raise SystemExit(f"policy rows with a missing or unknown direction: {bad['policy_id'].tolist()}")

    # Join a short policy summary onto each county. Statewide rows (2-digit geoid) are not
    # attached to counties; the sidebar shows them separately. Town rows are left out too, since
    # a town's rule covers only the town, not the county it sits in.
    local = policy[(policy["geoid"].str.len() == 5) & (policy["town"] == "")]
    latest = latest_rows(local)
    counties["policy_rows"] = counties["geoid"].map(local["geoid"].value_counts()).fillna(0).astype(int)
    counties["latest_stage"] = counties["geoid"].map(latest["stage"]).fillna("not_researched")
    counties["latest_action"] = counties["geoid"].map(latest["action"]).fillna("")
    counties["latest_date"] = counties["geoid"].map(latest["date"]).fillna("")

    # Rules in force: our reading of each jurisdiction's current rules, with the policy rows it rests on.
    in_force_file = ROOT / "policy" / f"{region_id}_in_force.csv"
    in_force = pd.read_csv(in_force_file, dtype=str, keep_default_na=False) if in_force_file.exists() else pd.DataFrame(
        columns=["geoid", "town", "category", "basis", "summary"])
    cited = {pid for basis in in_force["basis"] for pid in basis.split(";")}
    missing = cited - set(policy["policy_id"])
    if missing:
        raise SystemExit(f"{in_force_file.name} cites policy_ids not in the policy table: {sorted(missing)}")
    county_level = in_force[in_force["town"] == ""].set_index("geoid")
    counties["in_force"] = counties["geoid"].map(county_level["category"]).fillna("not_researched")
    counties.to_file(out_dir / "counties.geojson", driver="GeoJSON")
    (out_dir / "in_force.json").write_text(
        json.dumps(in_force.to_dict(orient="records"), indent=2), encoding="utf-8", newline="\n"
    )

    (out_dir / "policy.json").write_text(
        json.dumps(policy.to_dict(orient="records"), indent=2), encoding="utf-8", newline="\n"
    )

    fetch_record = json.loads((ROOT / "data" / "raw" / "counties" / "_fetch.json").read_text(encoding="utf-8"))
    built = {
        "counties": {
            "status": "built",
            "file": "counties.geojson",
            "source_url": fetch_record["url"],
            "license": fetch_record["license"],
            "retrieved_at": fetch_record["retrieved_at"],
        },
        "policy": {
            "status": "built",
            "file": "policy.json",
            "rows": len(policy),
            "note": "Hand-researched; each row carries its own source_url, source_type and as_of.",
        },
    }
    # Optional layers: exported if their builder has run, otherwise they stay "pending".
    osm_notes = {
        "transmission": "Volunteer-mapped OpenStreetMap data, not an official record of the grid.",
        "substations": "Volunteer-mapped OpenStreetMap data, not an official record of the grid.",
        "data_centers": "Data center buildings mapped in OpenStreetMap: mostly built ones, rarely approved or planned "
                        "projects, and one campus can be several buildings. Not a facility count; no capacity.",
    }
    for layer, note in osm_notes.items():
        layer_file = ROOT / "data" / "processed" / region_id / f"{layer}.geojson"
        if not layer_file.exists():
            continue
        source = yaml.safe_load((ROOT / "sources" / f"{region['osm_source']}.yaml").read_text(encoding="utf-8"))
        osm_record = json.loads((ROOT / "data" / "raw" / source["id"] / "_fetch.json").read_text(encoding="utf-8"))
        per_feature = ROOT / "data" / "processed" / region_id / f"{layer}_near.csv"
        if per_feature.exists():
            # Attach per-feature counts (build_buildings_near.py) so a click can show them without a second file.
            shapes = gpd.read_file(layer_file)
            counts = pd.read_csv(per_feature, dtype={"osm_id": str})
            shapes["osm_id"] = shapes["osm_id"].astype(str)
            shapes.merge(counts, on=["osm_type", "osm_id"], how="left").to_file(out_dir / layer_file.name, driver="GeoJSON")
        else:
            shutil.copyfile(layer_file, out_dir / layer_file.name)
        points_file = layer_file.with_name(f"{layer}_points.geojson")  # zoomed-out companion, if the builder made one
        if points_file.exists():
            shutil.copyfile(points_file, out_dir / points_file.name)
        built[layer] = {
            "status": "built",
            "file": layer_file.name,
            "source_title": source["title"],
            "source_url": osm_record["url"],
            "license": osm_record["license"],
            "license_url": source["license_url"],
            "retrieved_at": osm_record["retrieved_at"],
            "min_kv": MIN_KV,
            "note": note,
        }
        if points_file.exists():
            built[layer]["points_file"] = points_file.name

    built.update(export_near(region_id, out_dir))

    # The guided story (build_story.py): steps with their facts already filled in.
    story = ROOT / "data" / "processed" / region_id / "story.json"
    if story.exists():
        shutil.copyfile(story, out_dir / "story.json")
        built["story"] = {"status": "built", "file": "story.json", "steps": len(json.loads(story.read_text(encoding="utf-8"))["steps"])}

    # Buildings near data centers, colored by use on the map (build_flagged_buildings.py).
    flagged = ROOT / "data" / "processed" / region_id / "buildings_flagged.geojson"
    if flagged.exists():
        shutil.copyfile(flagged, out_dir / "buildings.geojson")
        built["buildings"] = {
            "status": "built", "file": "buildings.geojson", "within_ft": region["flag_buildings_within_ft"],
            **{f"source_{k}": v for k, v in source_record("usa_structures").items()},
            "note": "FEMA USA Structures footprints over 450 sq ft, with FEMA's use class (partly derived from "
                    "parcel data). Buildings touching a mapped data center are not drawn, as likely the data center itself, "
                    "but are still counted, so the slider matches the tables.",
        }

    basemap_file = ROOT / "data" / "processed" / region_id / "basemap.pmtiles"
    if basemap_file.exists():
        # 86 MB and rarely changes: only copy when the site's copy differs.
        site_copy = out_dir / basemap_file.name
        if not (site_copy.exists() and filecmp.cmp(basemap_file, site_copy, shallow=False)):
            shutil.copyfile(basemap_file, site_copy)
        record = json.loads(basemap_file.with_suffix(".json").read_text(encoding="utf-8"))
        built["basemap"] = {"status": "built", "file": basemap_file.name, **record}

    west, south, east, north = counties.total_bounds
    region_json = {
        "id": region["id"],
        "name": region["name"],
        "bounds": [round(west, 4), round(south, 4), round(east, 4), round(north, 4)],
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "layers": {name: built.get(name, {"status": "pending"}) for name in PLANNED_LAYERS},
    }
    (out_dir / "region.json").write_text(json.dumps(region_json, indent=2), encoding="utf-8", newline="\n")

    print(f"Exported {region['name']} to {out_dir.relative_to(ROOT)}")
    print(counties[["geoid", "name", "policy_rows", "latest_stage", "latest_date", "in_force"]].to_string(index=False))
    print("Layers:", {k: v["status"] for k, v in region_json["layers"].items()})


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("region", help="region id, e.g. nova")
    export(parser.parse_args().region)


if __name__ == "__main__":
    main()
