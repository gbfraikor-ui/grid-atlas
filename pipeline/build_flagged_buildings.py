"""Pick out the buildings near data centers, with their use type, for the map.

Usage:
    uv run python pipeline/build_flagged_buildings.py nova

Reads:  data/raw/usa_structures/<file>.zip                 FEMA USA Structures (from fetch.py)
        data/processed/<region>/data_centers.geojson       (from build_data_centers.py)
        regions/<region>.yaml                              (rule_distances, flag_buildings_within_ft)
Writes: data/processed/<region>/buildings_flagged.geojson  one outline per building

Each building keeps only its shape, FEMA use class (OCC_CLS), primary use (PRIM_OCC), the
distance to the nearest mapped data center, and the smallest rule distance it falls inside.
Street addresses are never read. Buildings that touch a mapped data center outline are left out,
since they are most likely the data center itself.
"""

import argparse
import json
from pathlib import Path

import geopandas as gpd
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parent.parent
FEET_TO_METERS = 0.3048
SIMPLIFY_M = 0.5  # drops redundant corner points; well under a building's width


def build(region_id: str) -> None:
    region = yaml.safe_load((ROOT / "regions" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    processed = ROOT / "data" / "processed" / region_id
    max_ft = region["flag_buildings_within_ft"]
    rings = sorted(d["feet"] for d in region["rule_distances"] if d["feet"] <= max_ft)

    dcs = gpd.read_file(processed / "data_centers.geojson")
    crs = dcs.estimate_utm_crs()
    dcs = dcs.to_crs(crs)
    zone = dcs.buffer(max_ft * FEET_TO_METERS).union_all()

    raw_dir = ROOT / "data" / "raw" / "usa_structures"
    record = json.loads((raw_dir / "_fetch.json").read_text(encoding="utf-8"))
    bbox = tuple(gpd.GeoSeries([zone], crs=crs).to_crs(4326).total_bounds)
    buildings = gpd.read_file(
        f"/vsizip/{raw_dir / record['file']}/VA_Structures.gdb", layer="VA_Structures",
        columns=["OCC_CLS", "PRIM_OCC"], bbox=bbox,
    ).to_crs(crs)
    near = buildings.iloc[buildings.sindex.query(zone, predicate="intersects")].copy()

    joined = gpd.sjoin_nearest(near[["geometry"]], dcs[["geometry"]], distance_col="m")
    near["distance_ft"] = (joined.groupby(level=0)["m"].min() / FEET_TO_METERS).round(-1).astype(int)
    touching = near["distance_ft"] == 0
    near = near[~touching]
    # The smallest rule distance each building falls inside (200, 500, or 750 ft).
    near["ring_ft"] = pd.cut(near["distance_ft"], bins=[-1, *rings], labels=rings).astype(int)

    near["geometry"] = near.geometry.simplify(SIMPLIFY_M)
    out = near.rename(columns={"OCC_CLS": "use", "PRIM_OCC": "primary_use"})[
        ["use", "primary_use", "distance_ft", "ring_ft", "geometry"]].to_crs(4326)
    out_file = processed / "buildings_flagged.geojson"
    out.to_file(out_file, driver="GeoJSON", COORDINATE_PRECISION=6)

    print(f"Kept {len(out)} buildings within {max_ft} ft of a mapped data center "
          f"(left out {int(touching.sum())} touching a data center outline)")
    print(pd.crosstab(out["use"], out["ring_ft"], margins=True).to_string())
    print(f"Saved {out_file.relative_to(ROOT)} ({out_file.stat().st_size / 1e6:.1f} MB)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("region", help="region id, e.g. nova")
    build(parser.parse_args().region)


if __name__ == "__main__":
    main()
