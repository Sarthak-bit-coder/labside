"""Title card, 4 seconds. Run from the project folder: blender -b -P scripts/video/blender/title.py"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from common import bar, color, flat, flat_camera, fonts, new_scene, render, text

scene = new_scene(4, color("ground"))
font = fonts()
ink, teal = flat("ink", color("ink")), flat("teal", color("teal"))
text("LabSide", -6, 0.25, 2.3, font["bold"], ink)
bar(-5.9, -0.45, 2.2, 0.13, teal)
text("Run the lab yourself, one step at a time", -6, -1.5, 0.68, font["regular"], ink)
flat_camera(scene)
render(scene, "title")
