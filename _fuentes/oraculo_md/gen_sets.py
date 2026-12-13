#!/usr/bin/env python3
"""Render the track-parameter (ref_track/) and E12 (ref_e12/) reference sets with md_oracle.

usage: gen_sets.py --rom ROM [--set track|e12|all] [--jobs 2]
"""
import argparse, json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ORACLE = os.path.join(HERE, "build", "md_oracle")
V9 = [0, 16, 32, 48, 64, 80, 96, 112, 127]

def run_batch(rom, jobs, outdir, workers):
    """jobs: list of dicts {file, args(list of str)}. Returns {file: result-json} and wall time."""
    os.makedirs(outdir, exist_ok=True)
    chunks = [jobs[i::workers] for i in range(workers)]
    procs = []
    for j, chunk in enumerate(chunks):
        bf = os.path.join(outdir, f"_render_job{j}.txt")
        with open(bf, "w") as f:
            for job in chunk:
                f.write(" ".join(job["args"] + ["--out", os.path.join(outdir, job["file"])]) + "\n")
        log = open(os.path.join(outdir, f"_render_job{j}.log"), "w")
        procs.append(subprocess.Popen([ORACLE, "--rom", rom, "--batch", bf],
                                      stdout=subprocess.PIPE, stderr=log, text=True))
    t0 = time.time()
    res = {}
    for p in procs:
        out, _ = p.communicate()
        for line in out.splitlines():
            r = json.loads(line)
            if r.get("ok"):
                res[os.path.basename(r["file"])] = r
            else:
                print("FAILED:", r, file=sys.stderr)
    return res, time.time() - t0

def summ(r):
    keep = ("file", "machine", "vel", "machine_params", "track_params", "trigger_sample",
            "onset_sample", "peak", "rms", "tail_peak_last_100ms", "preroll_peak", "clipped")
    d = {k: r[k] for k in keep if k in r}
    d["file"] = os.path.basename(d["file"])
    return d

def track_set(lst):
    srcs = {
        "NS": {"machine": "GND-NS", "args": ["--machine", "GND-NS", "--p1", "127"],
               "desc": "GND-NS white noise, DEC 127"},
        "SN": {"machine": "GND-SN", "args": ["--machine", "GND-SN", "--p1", "64", "--p2", "127"],
               "desc": "GND-SN sine, PTCH 64, DEC 127"},
    }
    sweeps = [  # (id, swept flag, fixed extra args, description)
        ("amd", "amd", [], "AMD"),
        ("amf", "amf", ["--amd", "64"], "AMF with AMD=64"),
        ("eqf_g127", "eqf", ["--eqg", "127"], "EQF with EQG=127"),
        ("eqf_g000", "eqf", ["--eqg", "0"], "EQF with EQG=0"),
        ("eqg", "eqg", ["--eqf", "64"], "EQG with EQF=64"),
        ("flf", "flf", ["--flw", "127"], "FLTF with FLTW=127"),
        ("flw", "flw", ["--flf", "0"], "FLTW with FLTF=0"),
        ("flq_f32w64", "flq", ["--flf", "32", "--flw", "64"], "FLTQ with FLTF=32, FLTW=64"),
        ("flq_f64w16", "flq", ["--flf", "64", "--flw", "16"], "FLTQ with FLTF=64, FLTW=16"),
        ("srr", "srr", [], "SRR"),
        ("dst", "dst", [], "DIST"),
    ]
    jobs, groups = [], []
    for sk, src in srcs.items():
        for sid, flag, fixed, desc in sweeps:
            g = {"source": sk, "source_desc": src["desc"], "sweep": sid, "param": flag,
                 "desc": desc, "fixed": fixed, "len_s": 1.5, "files": []}
            for v in V9:
                fn = f"{sk}_{sid}_{v:03d}.wav"
                jobs.append({"file": fn, "args": src["args"] + fixed + [f"--{flag}", str(v), "--len", "1.5"]})
                g["files"].append((v, fn))
            groups.append(g)
    # machine-param laws
    ptch = list(range(0, 128, 8)) + [127]
    g = {"source": "SN", "source_desc": "GND-SN, DEC 127", "sweep": "ptch", "param": "p1 (PTCH)",
         "desc": "GND-SN PTCH sweep (pitch law)", "fixed": ["--p2", "127"], "len_s": 1.5, "files": []}
    for v in ptch:
        fn = f"SN_ptch_{v:03d}.wav"
        jobs.append({"file": fn, "args": ["--machine", "GND-SN", "--p1", str(v), "--p2", "127", "--len", "1.5"]})
        g["files"].append((v, fn))
    groups.append(g)
    dec = list(range(0, 128, 16)) + [127]
    for sk, mach, pidx, fixed in (("SN", "GND-SN", 2, ["--p1", "64"]), ("NS", "GND-NS", 1, [])):
        g = {"source": sk, "source_desc": mach, "sweep": "dec", "param": f"p{pidx} (DEC)",
             "desc": f"{mach} DEC sweep (decay law)", "fixed": fixed, "len_s": 4.0, "files": []}
        for v in dec:
            fn = f"{sk}_dec_{v:03d}.wav"
            jobs.append({"file": fn, "args": ["--machine", mach] + fixed + [f"--p{pidx}", str(v), "--len", "4"]})
            g["files"].append((v, fn))
        groups.append(g)
    return jobs, groups

def e12_set(lst):
    ms = [m for m in lst["machines"] if m["name"].startswith("E12")]
    jobs, groups = [], []
    for m in ms:
        g = {"machine": m["name"], "id": m["id"], "param_names": m["params"],
             "table_defaults": m["table_defaults"], "pitch_param": "p1", "len_s": 4.0, "files": []}
        assert m["params"][0] == "PTCH", m
        fn = f"{m['name']}_default.wav"
        jobs.append({"file": fn, "args": ["--machine", m["name"], "--len", "4"]})
        g["files"].append(("default", fn))
        for v in (0, 64, 127):
            fn = f"{m['name']}_ptch_{v:03d}.wav"
            jobs.append({"file": fn, "args": ["--machine", m["name"], "--p1", str(v), "--len", "4"]})
            g["files"].append((v, fn))
        groups.append(g)
    return jobs, groups

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rom", required=True)
    ap.add_argument("--set", default="all", choices=["track", "e12", "all"])
    ap.add_argument("--jobs", type=int, default=2)
    a = ap.parse_args()
    lst = json.loads(subprocess.run([ORACLE, "--rom", a.rom, "--list", "--json"], check=True,
                                    capture_output=True, text=True).stdout)
    common = {"rom_sha1": "a872a2f3527063673d6ea6d3080c4c62ef0cadc1", "os": "Machinedrum SPS-1UW OS 1.63",
              "sample_rate": 44100, "channels": 2, "format": "WAV float32", "velocity": 127, "track": 1,
              "output": "main A/B", "trigger": "MIDI note 36 ch 1 at trigger_sample (2048)",
              "neutral_track_params": lst["neutral"], "track_param_names": lst["track_params"]}
    todo = []
    if a.set in ("track", "all"):
        todo.append(("ref_track", track_set))
    if a.set in ("e12", "all"):
        todo.append(("ref_e12", e12_set))
    for dirname, fn in todo:
        out = os.path.join(HERE, dirname)
        jobs, groups = fn(lst)
        res, wall = run_batch(a.rom, jobs, out, a.jobs)
        for g in groups:
            g["renders"] = []
            for v, f in g.pop("files"):
                r = res.get(f)
                g["renders"].append(dict(value=v, **summ(r)) if r else {"value": v, "file": None, "failed": True})
        idx = dict(common, render_wall_s=round(wall, 1), renders_ok=len(res), renders_total=len(jobs),
                   groups=groups)
        with open(os.path.join(out, "index.json"), "w") as f:
            json.dump(idx, f, indent=1)
        print(f"{dirname}: {len(res)}/{len(jobs)} OK in {wall:.0f}s", flush=True)

if __name__ == "__main__":
    main()
