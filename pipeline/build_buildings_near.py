"""Count residential buildings and public schools near data centers and substations.

Usage:
    uv run python pipeline/build_buildings_near.py nova

Reads:  data/raw/usa_structures/<file>.zip                 FEMA USA Structures (from fetch.py)
        data/raw/nces_schools/<file>.zip                   NCES public school points (from fetch.py)
        data/processed/<region>/data_centers.geojson       (from build_data_centers.py)
        data/processed/<region>/substations.geojson        (from build_substations.py)
        regions/<region>.yaml                              (jurisdictions and rule_distances)
Writes: data/processed/<region>/buildings_near.csv   counts per layer, distance, and county
        data/processed/<region>/schools_near.csv     each school within the largest distance, by name
        data/processed/<region>/data_centers_near.csv  per data center: homes within each distance, nearest school

Method: for every residential building and school, the distance to the nearest data center
(or substation) is measured edge to edge in a local projection in meters, then compared with each
rule distance. Data centers and substations are OSM outlines (a few points only); schools are
address points, not school grounds; homes are FEMA footprints,
not lot lines (Fairfax measures to residential lot lines). A residential building counts once however
many homes it holds, so multi-family buildings are counted separately as well.
Street addresses in the FEMA file are never read.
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


def raw_path(source_id: str) -> Path:
    raw_dir = ROOT / "data" / "raw" / source_id
    record = json.loads((raw_dir / "_fetch.json").read_text(encoding="utf-8"))
    return raw_dir / record["file"]


def read_homes(region: dict, bbox: tuple) -> gpd.GeoDataFrame:
    """FEMA residential buildings in the region and inside bbox (lon/lat), without addresses."""
    geoids = ", ".join(f"'{region['state_fips']}{j['fips']}'" for j in region["jurisdictions"])
    return gpd.read_file(
        f"/vsizip/{raw_path('usa_structures')}/VA_Structures.gdb",
        layer="VA_Structures",
        columns=["OCC_CLS", "PRIM_OCC", "FIPS"],
        where=f"OCC_CLS = 'Residential' AND FIPS IN ({geoids})",
        bbox=bbox,
    ).rename(columns={"FIPS": "geoid"})


def read_schools(region: dict) -> gpd.GeoDataFrame:
    """NCES public school points in the region's jurisdictions."""
    geoids = ", ".join(f"'{region['state_fips']}{j['fips']}'" for j in region["jurisdictions"])
    path = f"/vsizip//vsizip/{raw_path('nces_schools')}/Shapefile_SCH.zip"
    return gpd.read_file(path, columns=["NCESSCH", "NAME", "CNTY"], where=f"CNTY IN ({geoids})").rename(
        columns={"CNTY": "geoid", "NAME": "name"})


def nearest_ft(things: gpd.GeoDataFrame, features: gpd.GeoDataFrame, max_m: float) -> pd.Series:
    """Edge-to-edge distance in feet from each row of `things` to the nearest feature (NaN if beyond max_m)."""
    joined = gpd.sjoin_nearest(things[["geometry"]], features[["geometry"]], max_distance=max_m, distance_col="m")
    meters = joined.groupby(level=0)["m"].min()  # ties produce duplicate rows; keep one
    return (meters / FEET_TO_METERS).reindex(things.index)


def per_data_center(homes: gpd.GeoDataFrame, schools: gpd.GeoDataFrame, dcs: gpd.GeoDataFrame, distances: list) -> pd.DataFrame:
    """For each mapped data center: residential buildings within each distance of it, and its nearest public school.
    A home near two data centers counts for both, since each row answers "how many homes are near this one"."""
    out = dcs[["osm_type", "osm_id"]].copy()
    for ft in distances:
        rings = gpd.GeoDataFrame(geometry=dcs.buffer(ft * FEET_TO_METERS), crs=dcs.crs)
        hits = gpd.sjoin(homes[["geometry"]], rings, predicate="intersects")
        out[f"homes_{ft}"] = hits.groupby("index_right").size().reindex(dcs.index, fill_value=0).astype(int)
    nearest = gpd.sjoin_nearest(dcs[["geometry"]], schools[["name", "geometry"]], distance_col="m")
    nearest = nearest[~nearest.index.duplicated()]  # ties: keep one school
    out["nearest_school"] = nearest["name"]
    out["nearest_school_ft"] = (nearest["m"] / FEET_TO_METERS).round(-1).astype(int)
    return out


def build(region_id: str) -> None:
    region = yaml.safe_load((ROOT / "regions" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    processed = ROOT / "data" / "processed" / region_id
    distances = sorted(d["feet"] for d in region["rule_distances"])
    labels = {d["feet"]: d["label"] for d in region["rule_distances"]}
    max_m = distances[-1] * FEET_TO_METERS

    features = {layer: gpd.read_file(processed / f"{layer}.geojson") for layer in LAYERS}
    crs = features["data_centers"].estimate_utm_crs()  # local projection in meters
    features = {k: v.to_crs(crs) for k, v in features.items()}

    # Only buildings within the largest distance of some feature matter, so read just that area.
    reach = gpd.GeoSeries([pd.concat(features.values()).buffer(max_m).union_all()], crs=crs)
    bbox = tuple(reach.to_crs(4326).total_bounds)
    print("Reading FEMA residential buildings (a few minutes)...", flush=True)
    homes = read_homes(region, bbox).to_crs(crs)
    schools = read_schools(region).to_crs(crs)
    print(f"Read {len(homes):,} residential buildings and {len(schools)} public schools")

    names = {region["state_fips"] + j["fips"]: j["name"] for j in region["jurisdictions"]}
    multi = homes["PRIM_OCC"] == "Multi - Family Dwelling"
    rows = []
    for layer, feats in features.items():
        homes[layer] = nearest_ft(homes, feats, max_m)
        schools[layer] = nearest_ft(schools, feats, max_m)
        for ft in distances:
            near_home, near_school = homes[layer] <= ft, schools[layer] <= ft
            counts = pd.DataFrame({
                "residential_buildings": near_home.groupby(homes["geoid"]).sum(),
                "multi_family_buildings": (near_home & multi).groupby(homes["geoid"]).sum(),
                "public_schools": near_school.groupby(schools["geoid"]).sum(),
            }).fillna(0).astype(int)
            for geoid, r in counts[counts.sum(axis=1) > 0].iterrows():
                rows.append({"layer": layer, "distance_ft": ft, "distance_label": labels[ft],
                             "geoid": geoid, "name": names[geoid], **r.to_dict()})

    out = pd.DataFrame(rows).sort_values(["layer", "distance_ft", "geoid"])
    out.to_csv(processed / "buildings_near.csv", index=False)

    near = schools[schools[LAYERS].notna().any(axis=1)].copy()
    near["county"] = near["geoid"].map(names)
    near = near.rename(columns={l: f"{l}_ft" for l in LAYERS}).round({f"{l}_ft": 0 for l in LAYERS})
    near = near[["NCESSCH", "name", "geoid", "county"] + [f"{l}_ft" for l in LAYERS]]
    near.sort_values("data_centers_ft").to_csv(processed / "schools_near.csv", index=False)

    per_dc = per_data_center(homes, schools, features["data_centers"], distances)
    per_dc.to_csv(processed / "data_centers_near.csv", index=False)

    totals = out.groupby(["layer", "distance_ft"])[["residential_buildings", "multi_family_buildings", "public_schools"]].sum()
    print("Region totals within each distance:")
    print(totals.to_string())
    print("Public schools closest to a mapped data center:")
    print(near.sort_values("data_centers_ft").head(10)[["name", "county", "data_centers_ft"]].to_string(index=False))
    print("Data centers with the most homes within 750 ft:")
    print(per_dc.sort_values("homes_750", ascending=False).head(5).drop(columns="osm_type").to_string(index=False))
    print(f"Saved buildings_near.csv ({len(out)} rows), schools_near.csv ({len(near)} schools), and "
          f"data_centers_near.csv ({len(per_dc)} data centers) in {processed.relative_to(ROOT)}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("region", help="region id, e.g. nova")
    build(parser.parse_args().region)


if __name__ == "__main__":
    main()
