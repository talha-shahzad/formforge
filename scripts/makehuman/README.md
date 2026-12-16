# MakeHuman source files

The 3D figure's body is built from these files by `scripts/build-mannequin.mjs`.

They come unchanged from the MakeHuman project, <https://github.com/makehumancommunity/makehuman>
(`makehuman/data/3dobjs`, `makehuman/data/rigs` and `makehuman/data/targets/macrodetails`), downloaded
on 9 December 2026. MakeHuman released its assets under CC0 1.0 in September 2020; each file carries
that notice in its header.

| File | What it is |
|---|---|
| `base.obj` | The base body mesh and its joint markers |
| `default.mhskel` | The skeleton: which markers place each joint |
| `default_weights.mhw` | How much each bone moves each vertex |
| `caucasian-male-young.target` | Body shape: adult male |
| `universal-male-young-maxmuscle-averageweight.target` | Body shape: muscular |
| `male-young-maxmuscle-averageweight-idealproportions.target` | Body shape: broader shoulders, narrower waist |
| `universal-male-young-averagemuscle-averageweight.target` | Not used (empty baseline) |
