"""Illustration, 6 seconds: a beaker's color fades while rings pulse faster and higher.
It is a drawing of the idea, not the app and not a real lab. assemble.mjs adds the "Illustration" label.
Run from the project folder: blender -b -P scripts/video/blender/illustration.py"""
import math
import os
import sys

import bpy

sys.path.append(os.path.dirname(__file__))
from common import FPS, color, flat, from_hex, new_scene, render

scene = new_scene(6, color("tint"))
SECONDS = 6
last = scene.frame_end


def smooth_color(socket, start, end, first, final):
    for frame, rgba in ((first, start), (final, end)):
        socket.default_value = rgba
        socket.keyframe_insert("default_value", frame=frame)


def cylinder(radius, height, z, material):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=height, location=(-1.7, 0, z + height / 2))
    item = bpy.context.object
    bpy.ops.object.shade_smooth_by_angle()
    item.data.materials.append(material)
    return item


def see_through(material, strength):
    """Lets the picture behind show through a flat material. `strength` is a number, or a node output."""
    nodes, links = material.node_tree.nodes, material.node_tree.links
    clear, mix = nodes.new("ShaderNodeBsdfTransparent"), nodes.new("ShaderNodeMixShader")
    if isinstance(strength, float):
        mix.inputs[0].default_value = strength
    else:
        links.new(strength, mix.inputs[0])
    links.new(clear.outputs[0], mix.inputs[1])
    links.new(nodes["Emission"].outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], next(n for n in nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
    material.surface_render_method = "BLENDED"


# The white card behind the beaker.
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1.5, 1.42), rotation=(math.radians(84), 0, 0))
bpy.context.object.scale = (8.8, 4.7, 1)
bpy.context.object.data.materials.append(flat("card", color("paper")))

# Liquid: blue-black to nearly colorless, with a slightly lighter top so it looks round.
for name, start, final, height, z in (("liquid", "1a2447", "dfe8ea", 1.7, 0.03), ("surface", "3a4670", "eef4f5", 0.01, 1.73)):
    material = flat(name, from_hex(start))
    smooth_color(material.node_tree.nodes["Emission"].inputs["Color"], from_hex(start), from_hex(final), 15, last - 20)
    cylinder(1.0, height, z, material)

# Glass: a see-through wall, with a solid rim and base so the shape is clear.
glass = flat("glass", from_hex("7fa9ae"))
see_through(glass, 0.07)
cylinder(1.08, 2.7, 0, glass)
edge = flat("edge", color("ink"))
for z in (0, 2.7):
    bpy.ops.mesh.primitive_torus_add(major_radius=1.08, minor_radius=0.02, major_segments=96, location=(-1.7, 0, z))
    bpy.context.object.data.materials.append(edge)

# Rings: each one grows and fades. They come sooner and start higher as the color fades.
# Never more than two a second, so nothing flashes quickly.
teal = flat("ring", color("teal"))
see_through(teal, teal.node_tree.nodes.new("ShaderNodeObjectInfo").outputs["Alpha"])

born = 0.3
while born < SECONDS - 0.4:
    progress = born / SECONDS
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.75, minor_radius=0.03, major_segments=96,
        location=(1.9, 0, 0.95 + 1.35 * progress), rotation=(math.pi / 2, 0, 0),
    )
    ring = bpy.context.object
    ring.data.materials.append(teal)
    start = 1 + born * FPS
    for frame, size, alpha in ((start - 1, 0.15, 0), (start + 5, 0.4, 0.9), (start + 36, 1.25, 0)):
        ring.scale = (size, size, 1)
        ring.color = (1, 1, 1, alpha)
        ring.keyframe_insert("scale", frame=frame)
        ring.keyframe_insert("color", frame=frame)
    born += 1.1 - 0.6 * progress

camera = bpy.data.cameras.new("Camera")
camera.lens = 50
item = bpy.data.objects.new("Camera", camera)
item.location = (0, -13, 2.75)
item.rotation_euler = (math.radians(84), 0, 0)
scene.collection.objects.link(item)
scene.camera = item
render(scene, "illustration")
