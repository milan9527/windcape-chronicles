"""Render a separate architectural model sheet from the saved .blend file."""
import bpy
from mathutils import Vector
import os
import sys

scene = bpy.context.scene
for light in bpy.data.lights:
    if light.type == 'AREA':
        light.energy = 0
    if light.type == 'SUN':
        light.energy = 2.6
for obj in scene.objects:
    if obj.type == 'MESH':
        obj.hide_render = obj.name not in ['Gate', 'House']

bpy.data.objects['Gate'].location = (3.7, 0, 0)
house = bpy.data.objects['House']
house.location = (-5.7, 0, 0)
house.rotation_euler.z = .58
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
floor = bpy.context.object
stone = bpy.data.materials.new("Backdrop")
stone.diffuse_color = (.52, .64, .76, 1)
floor.data.materials.append(stone)
cam = scene.camera
cam.location = (10, -38, 18)
cam.rotation_euler = (Vector((0, 0, 4.65)) - cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 21
cam.data.dof.use_dof = False
scene.render.resolution_x = 1760
scene.render.resolution_y = 1180
scene.cycles.samples = 28
if '--preview' in sys.argv:
    scene.render.resolution_percentage = 35
    scene.cycles.samples = 3
scene.render.filepath = os.path.abspath('art/Architecture.png')
bpy.ops.render.render(write_still=True)
