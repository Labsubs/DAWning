#!/usr/bin/env python3
"""Render the md_oracle reference set (TRX/EFM/GND defaults + per-param sweeps) into ref/.

usage: gen_ref.py --rom ROM [--jobs 2] [--len 2.0]
"""
import argparse, json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ORACLE = os.path.join(HERE, "build", "md_oracle")
SWEEP = [0, 32, 64, 96, 127]
FAMILIES = ("TRX", "EFM", "GND")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rom", required=True)
    ap.add_argument("--jobs", type=int, default=2)
    ap.add_argument("--len", type=float, default=2.0)
    ap.add_argument("--out", default=os.path.join(HERE, "ref"))
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    lst = json.loads(subprocess.run([ORACLE, "--rom", a.rom, "--list", "--json"],
                                    check=True, capture_output=True, text=True).stdout)
    machines = [m for m in lst["machines"] if m["name"][:3] in FAMILIES and m["name"] != "GND--"]

    renders = []  # (machine, kind, param_index or None, value or None, file)
    for m in machines:
        renders.append((m["name"], "default", None, None, f"{m['name']}_default.wav"))
        renders.append((m["name"], "tabledefault", None, None, f"{m['name']}_tabledefault.wav"))
        for p, pname in enumerate(m["params"]):
            if not pname:
                continue  # parameter slot unused by this machine (no name in firmware table)
            for v in SWEEP:
                renders.append((m["name"], "sweep", p, v, f"{m['name']}_p{p+1}_{v:03d}.wav"))

    # Interleave by machine across jobs so both workers get similar loads.
    chunks = [renders[i::a.jobs] for i in range(a.jobs)]
    procs = []
    for j, chunk in enumerate(chunks):
        bf = os.path.join(a.out, f".batch{j}.txt")
        with open(bf, "w") as f:
            for (name, kind, p, v, fn) in chunk:
                line = f"--machine {name} --len {a.len} --out {os.path.join(a.out, fn)}"
                if kind == "sweep":
                    line += f" --p{p+1} {v}"
                if kind == "tabledefault":
                    line += "".join(f" --p{k+1} {x}" for k, x in enumerate(next(
                        mm for mm in machines if mm["name"] == name)["table_defaults"]))
                f.write(line + "\n")
        log = open(os.path.join(a.out, f".batch{j}.log"), "w")
        procs.append(subprocess.Popen([ORACLE, "--rom", a.rom, "--batch", bf],
                                      stdout=subprocess.PIPE, stderr=log, text=True))
    t0 = time.time()
    results = {}
    for pr in procs:
        out, _ = pr.communicate()
        for line in out.splitlines():
            r = json.loads(line)
            if r.get("ok"):
                results[os.path.basename(r["file"])] = r
            else:
                print("FAILED:", r, file=sys.stderr)
    wall = time.time() - t0

    index = {"rom_sha1": "a872a2f3527063673d6ea6d3080c4c62ef0cadc1",
             "os": "Machinedrum SPS-1UW OS 1.63",
             "sample_rate": 44100, "channels": 2, "format": "WAV float32",
             "length_s": a.len, "velocity": 127, "track": 1,
             "output": "main A/B (C..F silent)",
             "sweep_values": SWEEP,
             "neutral_track_params": lst["neutral"],
             "track_param_names": lst["track_params"],
             "render_wall_s": round(wall, 1), "machines": []}
    for m in machines:
        default_file = f"{m['name']}_default.wav"
        d = results.get(default_file)
        entry = {"machine": m["name"], "id": m["id"], "param_names": m["params"],
                 "table_defaults": m["table_defaults"],
                 "defaults": d["machine_defaults"] if d else None,
                 "default": None, "sweeps": {}}
        def summ(r, fn):
            return {"file": fn, "trigger_sample": r["trigger_sample"], "onset_sample": r["onset_sample"],
                    "peak": r["peak"], "tail_peak_last_100ms": r["tail_peak_last_100ms"],
                    "preroll_peak": r["preroll_peak"], "machine_params": r["machine_params"]}
        if d:
            entry["default"] = summ(d, default_file)
            if d["machine_defaults"] != m["table_defaults"]:
                fn = f"{m['name']}_tabledefault.wav"
                if fn in results:
                    entry["table_default_render"] = summ(results[fn], fn)
                    entry["note"] = ("ASSIGN MACHINE loads different values than the firmware machine "
                                     "table lists; *_tabledefault.wav uses the table values")
        for p, pname in enumerate(m["params"]):
            if not pname:
                continue
            sw = []
            for v in SWEEP:
                fn = f"{m['name']}_p{p+1}_{v:03d}.wav"
                r = results.get(fn)
                sw.append(dict(value=v, **summ(r, fn)) if r else {"value": v, "file": None})
            entry["sweeps"][f"p{p+1}"] = {"name": pname, "renders": sw}
        index["machines"].append(entry)
    with open(os.path.join(a.out, "index.json"), "w") as f:
        json.dump(index, f, indent=1)
    # keep *_tabledefault.wav only where it differs from what the machine loads with
    for m in machines:
        fn = f"{m['name']}_tabledefault.wav"
        d = results.get(f"{m['name']}_default.wav")
        if d and d["machine_defaults"] == m["table_defaults"] and os.path.exists(os.path.join(a.out, fn)):
            os.remove(os.path.join(a.out, fn))
    for j in range(a.jobs):
        for ext in ("txt", "log"):
            src = os.path.join(a.out, f".batch{j}.{ext}")
            if os.path.exists(src):
                os.replace(src, os.path.join(a.out, f"_render_job{j}.{ext}"))
    print(f"{len(results)}/{len(renders)} renders OK in {wall:.0f}s")

if __name__ == "__main__":
    main()
