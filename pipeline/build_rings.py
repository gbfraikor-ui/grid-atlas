"""Build reference rings at each rule distance around data centers and substations.

Usage:
    uv run python pipeline/build_rings.py nova

Reads:  data/processed/<region>/data_centers.geojson, substations.geojson
        regions/<region>.yaml                         (rule_distances, slider_step_ft, flag_buildings_within_ft)
Writes: data/processed/<region>/rings.geojson         one merged shape per layer and distance
        data/processed/<region>/rings_steps.geojson   rings around data centers every slider_step_ft, for the slider

These are reference distances measured from mapped OSM features, not legal setbacks: ordinances
measure from lot lines or property boundaries; we measure from OSM outlines (a few are points).
"""

import argparse
from pathlib import Path

import geopandas as gpd
import yaml

ROOT = Path(__file__).resolve().parent.parent
FEET_TO_METERS = 0.3048
LAYERS = ["data_centers", "substations"]
SIMPLIFY_M = 3  # smooths buffer curves to keep the file small; far below what the map can show


def build(region_id: str) -> None:
    region = yaml.safe_load((ROOT / "regions" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    processed = ROOT / "data" / "processed" / region_id

    rows = []
    for layer in LAYERS:
        features = gpd.read_file(processed / f"{layer}.geojson")
        crs = features.estimate_utm_crs()
        projected = features.to_crs(crs)
        for d in region["rule_distances"]:
            zone = projected.buffer(d["feet"] * FEET_TO_METERS).union_all().simplify(SIMPLIFY_M)
            # The rules cited are data center rules; around substations they are only for comparison.
            label = d["label"] if layer == "data_centers" else "data center rule distance, for comparison"
            rows.append({"layer": layer, "distance_ft": d["feet"], "label": label, "kind": d["kind"],
                         "basis": ";".join(d["basis"]),
                         "geometry": gpd.GeoSeries([zone], crs=crs).to_crs(4326).iloc[0]})

    rings = gpd.GeoDataFrame(rows, crs=4326)
    out_file = processed / "rings.geojson"
    rings.to_file(out_file, driver="GeoJSON", COORDINATE_PRECISION=6)
    print(rings.drop(columns="geometry").to_string(index=False))
    print(f"Saved {out_file.relative_to(ROOT)} ({out_file.stat().st_size / 1e6:.1f} MB)")

    # The setback slider's rings: around data centers only, every slider_step_ft up to the buildings' reach.
    dcs = gpd.read_file(processed / "data_centers.geojson")
    crs = dcs.estimate_utm_crs()
    projected = dcs.to_crs(crs)
    step, reach = region["slider_step_ft"], region["flag_buildings_within_ft"]
    steps = [{"distance_ft": ft, "geometry": gpd.GeoSeries(
        [projected.buffer(ft * FEET_TO_METERS).union_all().simplify(SIMPLIFY_M)], crs=crs).to_crs(4326).iloc[0]}
        for ft in range(step, reach + 1, step)]
    steps_file = processed / "rings_steps.geojson"
    gpd.GeoDataFrame(steps, crs=4326).to_file(steps_file, driver="GeoJSON", COORDINATE_PRECISION=6)
    print(f"Saved {steps_file.relative_to(ROOT)} ({len(steps)} rings, {steps_file.stat().st_size / 1e6:.1f} MB)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("region", help="region id, e.g. nova")
    build(parser.parse_args().region)


if __name__ == "__main__":
    main()
