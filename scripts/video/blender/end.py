"""End card, 5 seconds. Run from the project folder: blender -b -P scripts/video/blender/end.py"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from common import bar, color, flat, flat_camera, fonts, new_scene, render, text

scene = new_scene(5, color("ground"))
font = fonts()
ink, teal = flat("ink", color("ink")), flat("teal", color("teal"))
text("labside.vercel.app", -6, 1.45, 1.3, font["bold"], ink)
bar(-5.95, 0.85, 2.2, 0.13, teal)
text("github.com/Sarthak-bit-coder/labside", -6, 0, 0.62, font["regular"], ink)
text("Free · No accounts · Runs in your browser", -6, -1.0, 0.62, font["regular"], ink)
text("Built for AI for Humanity 2026.", -6, -2.0, 0.62, font["regular"], ink)
flat_camera(scene)
render(scene, "end")
