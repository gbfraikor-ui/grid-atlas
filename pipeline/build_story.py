"""Build a guided story for one region: compute its facts from the processed data and fill them into the text.

Usage:
    uv run python pipeline/build_story.py nova

Reads:  stories/<region>.yaml                          steps, text with {fact} tokens, fact definitions
        data/processed/<region>/*.geojson, *_near.csv  (from the layer builders)
        policy/<region>.csv                            to check and describe each cited policy
Writes: data/processed/<region>/story.json

Fact kinds (all computed here, never typed into the text):
  count               number of features in a layer
  share_within        share of a layer's features within `feet` of another layer (lines at `min_kv` and up)
  land_share_within   share of the region's land within `feet` of a layer (lines at `min_kv` and up)
  near                region total from the near-data-center tables at one distance
  closest_school      the public school closest to a layer, with its distance
"""

import argparse
import json
import re
from pathlib import Path

import geopandas as gpd
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parent.parent
FEET_TO_METERS = 0.3048


def layer(processed: Path, name: str, crs=None) -> gpd.GeoDataFrame:
    frame = gpd.read_file(processed / f"{name}.geojson")
    return frame.to_crs(crs) if crs is not None else frame


def lines_at(frame: gpd.GeoDataFrame, min_kv) -> gpd.GeoDataFrame:
    return frame if min_kv is None else frame[frame["max_kv"] >= min_kv]


def compute(kind: str, spec: dict, processed: Path, crs) -> tuple[str, str]:
    """Return (display value, how it was computed) for one fact."""
    if kind == "count":
        n = len(layer(processed, spec))
        return f"{n:,}", f"features in {spec}.geojson"
    if kind == "share_within":
        things = layer(processed, spec["features"], crs)
        target = lines_at(layer(processed, spec["of"], crs), spec.get("min_kv"))
        zone = target.buffer(spec["feet"] * FEET_TO_METERS).union_all()
        share = things.intersects(zone).mean()
        return f"{share:.0%}", f"share of {spec['features']} within {spec['feet']} ft of {spec['of']} at {spec.get('min_kv', 'any')} kV and up"
    if kind == "land_share_within":
        region = layer(processed, "counties", crs).union_all()
        target = lines_at(layer(processed, spec["of"], crs), spec.get("min_kv"))
        zone = target.buffer(spec["feet"] * FEET_TO_METERS).union_all().intersection(region)
        return f"{zone.area / region.area:.0%}", f"share of region land within {spec['feet']} ft of {spec['of']} at {spec.get('min_kv', 'any')} kV and up"
    if kind == "near":
        table = pd.concat([pd.read_csv(processed / "population_near.csv"), pd.read_csv(processed / "buildings_near.csv")])
        rows = table[(table["layer"] == spec["layer"]) & (table["distance_ft"] == spec["distance_ft"])]
        value = rows[spec["field"]].sum()
        if spec.get("round"):
            value = round(value / spec["round"]) * spec["round"]
        return f"{int(value):,}", f"region total of {spec['field']} within {spec['distance_ft']} ft of {spec['layer']}"
    if kind == "closest_school":
        schools = pd.read_csv(processed / "schools_near.csv")
        top = schools.sort_values(f"{spec['layer']}_ft").iloc[0]
        return (f"{top['name']} ({top['county']}), {int(top[spec['layer'] + '_ft']):,} feet from a mapped data center",
                f"nearest NCES public school to {spec['layer']}")
    raise SystemExit(f"Unknown fact kind: {kind}")


def build(region_id: str) -> None:
    story = yaml.safe_load((ROOT / "stories" / f"{region_id}.yaml").read_text(encoding="utf-8"))
    processed = ROOT / "data" / "processed" / region_id
    policy = pd.read_csv(ROOT / "policy" / f"{region_id}.csv", dtype=str, keep_default_na=False)
    crs = layer(processed, "data_centers").estimate_utm_crs()  # a local projection in meters

    facts = {}
    for name, definition in story["facts"].items():
        (kind, spec), = definition.items()
        value, method = compute(kind, spec, processed, crs)
        facts[name] = {"value": value, "method": method}
        print(f"{name}: {value}")

    steps = []
    for step in story["steps"]:
        tokens = set(re.findall(r"\{(\w+)\}", step["text"]))
        unknown = tokens - set(facts)
        if unknown:
            raise SystemExit(f"Step '{step['title']}' uses undefined facts: {sorted(unknown)}")
        cites = []
        for pid in step.get("cites", []):
            rows = policy[policy["policy_id"] == pid]
            if rows.empty:
                raise SystemExit(f"Step '{step['title']}' cites {pid}, which is not in policy/{region_id}.csv")
            last = rows.sort_values("date").iloc[-1]
            cites.append({"policy_id": pid, "jurisdiction": last["jurisdiction"], "source_title": last["source_title"],
                          "source_url": last["source_url"], "source_type": last["source_type"]})
        steps.append({
            "title": step["title"],
            "text": re.sub(r"\{(\w+)\}", lambda m: facts[m.group(1)]["value"], step["text"]),
            "layers": step["layers"],
            "view": step.get("view"),
            "cites": cites,
            "facts": sorted(tokens),
        })

    out = {"id": story["id"], "title": story["title"], "steps": steps, "facts": facts}
    out_file = processed / "story.json"
    out_file.write_text(json.dumps(out, indent=2), encoding="utf-8", newline="\n")
    for i, s in enumerate(steps, 1):
        print(f"\n{i}. {s['title']}\n   {s['text']}")
    print(f"\nSaved {out_file.relative_to(ROOT)} ({len(steps)} steps, {len(facts)} facts)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("region", help="region id, e.g. nova")
    build(parser.parse_args().region)


if __name__ == "__main__":
    main()
