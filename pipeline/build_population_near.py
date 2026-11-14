"""Count Census 2020 population and housing units near data centers and substations.

Usage:
    uv run python pipeline/build_population_near.py nova

Reads:  data/raw/census_blocks/<file>.zip                  (from fetch.py)
        data/processed/<region>/data_centers.geojson       (from build_data_centers.py)
        data/processed/<region>/substations.geojson        (from build_substations.py)
        regions/<region>.yaml                              (jurisdictions and rule_distances)
Writes: data/processed/<region>/population_near.csv        one row per layer, distance, and county

Method (area share): each layer's features are buffered by each distance and merged, so nobody is
counted twice. A block cut by the buffer contributes POP20 and HOUSING20 times the share of its area
inside. That assumes people are spread evenly across a block, which is roughest for large rural
blocks and at short distances.
Limits: data centers are measured from their OSM building outlines (a few are points); substations
are single points, so distances run from a point inside the site, not from the fence line. Only
features and blocks inside the region are used. Census block counts carry deliberate privacy noise;
the totals here sum many blocks.
"""

import argparse
import json
from pathlib import Path

import geopandas as gpd
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parent.parent
FEET_TO_METERS = 0.3048
LAYERS = ["data_centers", "substations"]


def read_blocks(region: dict) -> gpd.GeoDataFrame:
    """Read the region's Census blocks from the statewide zip, keeping only the fields we use."""
    raw_dir = ROOT / "data" / "raw" / "census_blocks"
    record = json.loads((raw_dir / "_fetch.json").read_text(encoding="utf-8"))
    fips = ", ".join(f"'{j['fips']}'" for j in region["jurisdictions"])
    blocks = gpd.read_file(
        f"zip://{raw_dir / record['file']}",
        columns=["STATEFP20", "COUNTYFP20", "GEOID20", "POP20", "HOUSING20"],
        where=f"STATEFP20 = '{region['state_fips']}' AND COUNTYFP20 IN ({fips})",
    )
    blocks["geoid"] = blocks["STATEFP20"] + blocks["COUNTYFP20"]
    return blocks


def count_near(blocks: gpd.GeoDataFrame, features: gpd.GeoDataFrame, meters: float) -> pd.DataFrame:
    """Population and housing units within `meters` of any feature, by county (area share)."""
    zone = features.buffer(meters).union_all()
    hit = blocks.iloc[blocks.sindex.query(zone, predicate="intersects")].copy()
    hit["share"] = hit.geometry.intersection(zone).area / hit["area_m2"]
    hit["people"] = hit["POP20"] * hit["share"]
    hit["housing_units"] = hit["HOUSING20"] * hit["share"]
    return hit.groupby("geoid")[["people", "housing_units"]].sum()


def build(region_id: str) -> None:
    region = yaml.safe_load((ROOT / "regions" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    processed = ROOT / "data" / "processed" / region_id

    blocks = read_blocks(region)
    crs = blocks.estimate_utm_crs()  # a local projection in meters, so buffers and areas are true
    blocks = blocks.to_crs(crs)
    blocks["area_m2"] = blocks.geometry.area
    print(f"Read {len(blocks)} blocks, {int(blocks['POP20'].sum()):,} people, projected to {crs.name}")

    names = {region["state_fips"] + j["fips"]: j["name"] for j in region["jurisdictions"]}
    rows = []
    for layer in LAYERS:
        features = gpd.read_file(processed / f"{layer}.geojson").to_crs(crs)
        print(f"{layer}: {len(features)} features")
        for d in region["rule_distances"]:
            by_county = count_near(blocks, features, d["feet"] * FEET_TO_METERS)
            for geoid, r in by_county.iterrows():
                rows.append({"layer": layer, "distance_ft": d["feet"], "distance_label": d["label"],
                             "geoid": geoid, "name": names[geoid],
                             "people": round(r["people"]), "housing_units": round(r["housing_units"])})

    out = pd.DataFrame(rows).sort_values(["layer", "distance_ft", "geoid"])
    out_file = processed / "population_near.csv"
    out.to_csv(out_file, index=False)

    totals = out.groupby(["layer", "distance_ft"])[["people", "housing_units"]].sum()
    print("Region totals (people and housing units within each distance):")
    print(totals.to_string())
    print(f"Saved {out_file.relative_to(ROOT)} ({len(out)} rows)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("region", help="region id, e.g. nova")
    build(parser.parse_args().region)


if __name__ == "__main__":
    main()
