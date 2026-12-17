"""Contrasta las firmas distintas midiendo la distancia entre las dos mallas."""
import bpy, json, hashlib
from pathlib import Path
from mathutils.bvhtree import BVHTree

assert bpy.app.background
out=Path(__file__).resolve().parents[1]/'documentacion'/'mediciones'
proposals=['to-be','salttek']
results_by_model={}
for proposal in proposals:
    keys=['as-is',proposal]
    rows=[json.loads((out/(key+'.json')).read_text(encoding='utf8')) for key in keys]
    a,b=rows
    candidates={k for k in a.keys() & b.keys() if a[k]['firma']!=b[k]['firma']
                and a[k]['sistema'] not in ('etiquetas','flujo')}
    def read(key):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(out/(key+'.glb')))
        items={}
        for o in bpy.context.scene.objects:
            k=o.get('id')
            if k not in candidates:continue
            vs=[o.matrix_world@v.co for v in o.data.vertices]
            fs=[list(f.vertices) for f in o.data.polygons]
            items[k]=(vs,BVHTree.FromPolygons(vs,fs),[m.name for m in o.data.materials])
        return items

    old,new=map(read,keys)
    def gap(source,target):
        return max(target[1].find_nearest(v)[3] for v in source[0])*1000
    results={}
    for k in sorted(candidates):
        distance=max(gap(old[k],new[k]),gap(new[k],old[k]))
        results[k]=dict(mm=round(distance,4),sameMaterial=old[k][2]==new[k][2])
        print("DIST",k,results[k],flush=True)
    results_by_model[proposal]=results
files={k:hashlib.sha256((out/(k+'.glb')).read_bytes()).hexdigest() for k in ['as-is',*proposals]}
(out/'comparacion.json').write_text(json.dumps(dict(files=files,results=results_by_model)),encoding='utf8')
