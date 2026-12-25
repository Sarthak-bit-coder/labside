"""Shared helpers for the three Blender cards. Colors come from app/globals.css and the
typeface from the site's own build, so the cards match the site."""
import glob
import os
import re
import sys

import bpy

FPS = 30
CSS = open("app/globals.css", encoding="utf8").read()


def color(name):
    """A site color such as "teal", as the linear RGBA that Blender uses."""
    hex_code = re.search(rf"--{name}: #([0-9a-f]{{6}})", CSS).group(1)
    return from_hex(hex_code)


def from_hex(hex_code):
    channels = [int(hex_code[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1]


def fonts():
    """The regular and bold Atkinson Hyperlegible files that `npm run build` puts in out/."""
    found = {}
    for path in glob.glob("out/_next/static/media/*.p.*.woff2"):  # ".p." marks the Latin letters
        font = bpy.data.fonts.load(os.path.abspath(path), check_existing=True)
        found["bold" if "Bold" in font.name else "regular"] = font
    if len(found) != 2:
        raise SystemExit("Could not find both fonts. Run `npm run build` first.")
    return found


def flat(name, rgba):
    """A material that shows exactly this color, with no shading."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    glow = nodes.new("ShaderNodeEmission")
    glow.inputs["Color"].default_value = rgba
    output = nodes.new("ShaderNodeOutputMaterial")
    material.node_tree.links.new(glow.outputs[0], output.inputs[0])
    return material


def text(words, x, y, size, font, material, align="LEFT"):
    curve = bpy.data.curves.new(words, "FONT")
    curve.body = words
    curve.font = font
    curve.size = size
    curve.align_x = align
    item = bpy.data.objects.new(words, curve)
    item.location = (x, y, 0)
    item.data.materials.append(material)
    bpy.context.collection.objects.link(item)
    return item


def bar(x, y, width, height, material):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x + width / 2, y, 0))
    item = bpy.context.object
    item.scale = (width, height, 1)
    item.data.materials.append(material)
    return item


def new_scene(seconds, background):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples = 16
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 1, seconds * FPS
    scene.view_settings.view_transform = "Standard"  # keep the site's colors exact
    scene.render.image_settings.file_format = "PNG"
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = background
    scene.world = world
    return scene


def flat_camera(scene):
    """Looks straight at the card, 16 units wide, and pushes in slowly."""
    camera = bpy.data.cameras.new("Camera")
    camera.type = "ORTHO"
    item = bpy.data.objects.new("Camera", camera)
    item.location = (0, 0, 10)
    scene.collection.objects.link(item)
    scene.camera = item
    for frame, width in ((1, 16), (scene.frame_end, 15.2)):
        camera.ortho_scale = width
        camera.keyframe_insert("ortho_scale", frame=frame)


def render(scene, name):
    """Renders every frame, or only the frames given after "--" as a test."""
    folder = os.path.abspath(f"submission/video/raw/{name}")
    scene.render.filepath = os.path.join(folder, "")
    only = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not only:
        bpy.ops.render.render(animation=True)
    for frame in map(int, only):
        scene.frame_set(frame)
        scene.render.filepath = os.path.join(folder, f"test-{frame:04d}.png")
        bpy.ops.render.render(write_still=True)
