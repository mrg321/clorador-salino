"""Separar en memoria la parte conservada del retorno para el visor."""
import bpy


def separar_tramo_frontal():
    nombre = 'Retorno piscina · tramo frontal existente'
    if nombre in bpy.context.scene.objects:
        return
    tubo = bpy.context.scene.objects['Retorno piscina — salida hacia los impulsores']
    # En AS IS 2 son las dos rectas entre el racor, la T y la pared.
    def frontal(s):
        return len(s.points) == 2 and all(
            abs(p.co.x - .436) < .00001 and abs(p.co.z - .560) < .00001
            and p.co.y < .2 for p in s.points
        )

    assert sum(map(frontal, tubo.data.splines)) == 2
    tramo = tubo.copy()
    tramo.name = nombre
    tramo.data = tubo.data.copy()
    tubo.users_collection[0].objects.link(tramo)
    for objeto in (tubo, tramo):
        for s in reversed(list(objeto.data.splines)):
            if frontal(s) != (objeto == tramo):
                objeto.data.splines.remove(s)
    bpy.context.view_layer.update()
