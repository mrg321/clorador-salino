"""Ejecutar en una sesión de Blender en segundo plano, sin guardar el .blend."""
import bpy, hashlib, json, re, unicodedata, sys
from pathlib import Path
import numpy as np

root=Path(__file__).resolve().parents[1]
src=Path(bpy.data.filepath)
key={'AS_IS2':'as-is','TO_BE7':'to-be','TO_BE7_muse':'to-be','TO_BE10_SaltTek':'salttek'}[src.stem]
assert bpy.app.background and bpy.context.scene.unit_settings.scale_length==1
def layer(o):
    n=o.name.lower()
    if n.startswith('flujo'): return 'flujo'
    if n.startswith('rótulo') or n.endswith('· rótulo'): return 'etiquetas'
    if n.startswith(('cable','corrugado','neoteck','ei² iq · cable')): return 'electricidad'
    if n.startswith(('ei² iq · sonda','ei² iq · conector','ei² iq · cabezal')): return 'analisis'
    return {'Arqueta':'arqueta','Paredes':'arqueta','Válvulas':'valvulas','Equipos':'equipos',
            'Tuberías':'hidraulica','Cuadro':'electricidad','Microdos':'analisis','EMEC':'analisis',
            'SEKO':'dosificacion','Zodiac':'electrolisis','PoolClear':'electrolisis',
            'Aqmatic':'analisis','Sondas':'analisis','Derivación':'analisis','Conexiones':'analisis','Portaelectrodos':'electrolisis',
            'Rótulos':'etiquetas'}[o.users_collection[0].name.split()[0]]

def slug(s):
    return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',re.sub(r' -(?=\d)', ' menos ', s)).encode('ascii','ignore').decode().lower()).strip('-')

materials={}
def material(m):
    if m.name in materials:return materials[m.name]
    col=list(m.diffuse_color)
    mat=bpy.data.materials.new('Web '+m.name)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=col
    shader.inputs['Alpha'].default_value=col[3]
    shader.inputs['Roughness'].default_value=m.roughness
    shader.inputs['Metallic'].default_value=m.metallic
    if col[3]<1:mat.surface_render_method='BLENDED'
    materials[m.name]=mat
    return mat

sc=bpy.context.scene
if key == 'as-is':
    sys.path.insert(0, str(root/'scripts'))
    from tramo_frontal import separar_tramo_frontal
    separar_tramo_frontal()
objects=[o for o in sc.objects if o.visible_get() and o.type in ('MESH','CURVE','FONT')]
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
rows={}
new=[]
for o in objects:
    name=o.name
    ident=slug(name)
    if ident in rows:ident+='-'+hashlib.sha1(name.encode()).hexdigest()[:7]
    assert ident not in rows
    e=o.evaluated_get(dg)
    m=bpy.data.meshes.new_from_object(e,depsgraph=dg)
    if not m.polygons:raise ValueError(name)
    m.transform(e.matrix_world)
    if e.matrix_world.is_negative:m.flip_normals()
    m.name=ident
    for i,mat in enumerate(m.materials):
        if mat:m.materials[i]=material(mat)
    xyz=np.empty(len(m.vertices)*3,dtype=np.float32)
    m.vertices.foreach_get('co',xyz)
    xyz=xyz.reshape(-1,3)
    bounds=np.round(np.array([xyz.min(0),xyz.max(0)])*1000,3).astype(float).round(3).tolist()
    digest=hashlib.sha256(np.rint(xyz*100000).astype('i4').tobytes()+str([x.name for x in m.materials]).encode()).hexdigest()
    rows[ident]=dict(nombre=name,sistema=layer(o),limites_mm=bounds,firma=digest)
    if o.type=='FONT':rows[ident]['texto']=o.data.body
    if o.get('Referencia'):rows[ident]['referencia']=str(o['Referencia'])
    item=bpy.data.objects.new(ident,m)
    item['id']=ident
    item['sistema']=layer(o)
    new.append(item)
for item in new:
    sc.collection.objects.link(item)
    item.select_set(True)
bpy.context.view_layer.update()
assert len(bpy.context.selected_objects)==len(new)
out=root/'documentacion'/'mediciones'
(out/(key+'.json')).write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
target=out/(key+'.glb')
res=bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
 export_extras=True,export_animations=False,export_texcoords=False,export_yup=True,
 export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,
 export_draco_position_quantization=16,export_draco_normal_quantization=12)
assert 'FINISHED' in res
print('GLB',key,len(rows),target.stat().st_size)


