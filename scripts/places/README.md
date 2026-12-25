# Places on the maps

`kz.py` and `world.py` describe buildings and wonders of nature with the shapes and paints of `kit.py`; no outside pictures or models are used.
`build.py` paints one small picture per place, bakes soft shadows (Blender as a Python module, `pip install bpy numpy scipy pillow scikit-image fast-simplification`) and writes `src/assets/places/<id>.bin` and `.webp`, which `src/three/places.ts` reads.

    python build.py            # everything
    python build.py --show /tmp 61 FR   # two places, with pictures to look at
