"""Verificación de ida y vuelta contra la geometría original, en Blender."""
import bpy, json, numpy as np
from pathlib import Path
src=Path(bpy.data.filepath)
key={'AS_IS2':'as-is','TO_BE7':'to-be','TO_BE7_muse':'to-be','TO_BE10_SaltTek':'salttek'}[src.stem]
out=Path(__file__).resolve().parents[1]/'documentacion'/'mediciones'
rows=json.loads((out/(key+'.json')).read_text(encoding='utf8'))
def bounds(o,dg):
    e=o.evaluated_get(dg)
    m=e.to_mesh()
    p=np.empty(len(m.vertices)*3,dtype=np.float32)
    m.vertices.foreach_get('co',p)
    mat=np.array(e.matrix_world)
    v=(p.reshape(-1,3)@mat[:3,:3].T+mat[:3,3])*1000
    e.to_mesh_clear()
    return np.array([v.min(0),v.max(0)])
assert bpy.app.background
if key == 'as-is':
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from tramo_frontal import separar_tramo_frontal
    separar_tramo_frontal()
dg=bpy.context.evaluated_depsgraph_get()
original={o.name:bounds(o,dg) for o in bpy.context.scene.objects if o.visible_get() and o.type in ('MESH','CURVE','FONT')}
assert set(original)=={r['nombre'] for r in rows.values()}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/(key+'.glb')))
dg=bpy.context.evaluated_depsgraph_get()
items=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(items)==len(rows) and {o['id'] for o in items}==set(rows)
errors={}
for o in items:
    row=rows[o['id']]
    assert o['sistema']==row['sistema']
    errors[o.name]=float(abs(bounds(o,dg)-original[row['nombre']]).max())
print('CONTROL',key,len(items),sorted(errors.items(),key=lambda x:-x[1])[:6],flush=True)
assert max(errors.values())<0.5
(out/(key+'-control.json')).write_text(json.dumps(errors),encoding='utf8')
