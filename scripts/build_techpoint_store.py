"""Generate the TechPoint modern electronics & services store in Blender 5.3 and export GLB.

Run headless (does not touch any open Blender GUI window):
  blender --background --python scripts/build_techpoint_store.py
"""

import math
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / "assets" / "blender" / "techpoint_store.blend"
GLB_OUT = ROOT / "frontend" / "public" / "models" / "techpoint-store.glb"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.6, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_glass_mat(name, rgba=(0.86, 0.92, 0.98, 0.22)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = 0.05
    bsdf.inputs["Alpha"].default_value = 0.22
    if hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat


def add_box(name, size, loc, mat, bevel=0.0, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    obj.data.materials.append(mat)
    return obj


def add_cylinder(name, radius, depth, loc, mat, vertices=24, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_laptop(prefix, loc, mat_alu, mat_screen, rot_z=0.0):
    x, y, z = loc
    add_box(f"{prefix}_Base", (0.34, 0.23, 0.016), (x, y, z + 0.008), mat_alu, bevel=0.004, rot=(0, 0, rot_z))
    off_x = -0.105 * math.sin(rot_z)
    off_y = 0.105 * math.cos(rot_z)
    add_box(
        f"{prefix}_Lid",
        (0.34, 0.014, 0.22),
        (x + off_x, y + off_y, z + 0.115),
        mat_alu,
        bevel=0.003,
        rot=(-0.18, 0, rot_z),
    )
    add_box(
        f"{prefix}_Screen",
        (0.31, 0.016, 0.19),
        (x + off_x * 0.96, y + off_y * 0.96, z + 0.118),
        mat_screen,
        rot=(-0.18, 0, rot_z),
    )


def add_phone_stand(prefix, loc, mat_alu, mat_screen):
    x, y, z = loc
    add_box(f"{prefix}_Stand", (0.06, 0.08, 0.015), (x, y, z + 0.0075), mat_alu)
    add_box(f"{prefix}_Body", (0.075, 0.014, 0.145), (x, y, z + 0.082), mat_alu, bevel=0.003, rot=(-0.22, 0, 0))
    add_box(f"{prefix}_Screen", (0.066, 0.016, 0.132), (x, y - 0.001, z + 0.083), mat_screen, rot=(-0.22, 0, 0))


def build():
    clear_scene()

    # TechPoint modern minimal electronics palette
    mat_floor = make_mat("ConcreteFloor", (0.83, 0.84, 0.86, 1.0), roughness=0.42)
    mat_wall = make_mat("CrispGreyWall", (0.94, 0.95, 0.96, 1.0), roughness=0.82)
    mat_graphite = make_mat("GraphiteFascia", (0.09, 0.11, 0.14, 1.0), roughness=0.38, metallic=0.18)
    mat_slate = make_mat("SlateAccent", (0.14, 0.19, 0.27, 1.0), roughness=0.52)
    mat_oak = make_mat("NordicOak", (0.72, 0.59, 0.44, 1.0), roughness=0.54)
    mat_alu = make_mat("BrushedAlu", (0.78, 0.80, 0.83, 1.0), roughness=0.22, metallic=0.90)
    mat_dark = make_mat("AnodizedBlack", (0.07, 0.08, 0.10, 1.0), roughness=0.35, metallic=0.40)
    mat_box_white = make_mat("ProductBoxWhite", (0.96, 0.97, 0.98, 1.0), roughness=0.55)
    mat_box_blue = make_mat("ProductBoxBlue", (0.18, 0.36, 0.58, 1.0), roughness=0.50)
    mat_pot = make_mat("MattePot", (0.28, 0.30, 0.33, 1.0), roughness=0.65)
    mat_leaf = make_mat("FicusLeaf", (0.18, 0.36, 0.24, 1.0), roughness=0.65)
    mat_cyan = make_mat(
        "CyanAccentLED",
        (0.35, 0.80, 0.98, 1.0),
        roughness=0.20,
        emission=(0.28, 0.76, 0.98, 1.0),
        emission_strength=3.2,
    )
    mat_screen = make_mat(
        "DisplayScreen",
        (0.18, 0.32, 0.50, 1.0),
        roughness=0.12,
        emission=(0.24, 0.52, 0.84, 1.0),
        emission_strength=1.4,
    )
    mat_led_bar = make_mat(
        "LinearLED",
        (0.96, 0.98, 1.0, 1.0),
        roughness=0.18,
        emission=(0.94, 0.97, 1.0, 1.0),
        emission_strength=3.8,
    )
    mat_sign_text = make_mat(
        "TechSignText",
        (0.97, 0.99, 1.0, 1.0),
        roughness=0.20,
        emission=(0.90, 0.96, 1.0, 1.0),
        emission_strength=1.9,
    )
    mat_glass = make_glass_mat("TechGlass")

    # Store dimensions: W=6.8m (X: -3.4..3.4), D=4.4m (Y: -2.2..2.2), H=3.2m
    W, D, H = 6.8, 4.4, 3.2
    wall_t = 0.16

    # Floor & walls
    add_box("Floor", (W + 0.32, D + 0.32, 0.12), (0, 0, -0.06), mat_floor, bevel=0.01)
    add_box("Wall_Back", (W + 0.32, wall_t, H), (0, D / 2, H / 2), mat_wall)
    add_box("Wall_Left", (wall_t, D, H), (-W / 2 - wall_t / 2, 0, H / 2), mat_wall)
    add_box("Wall_Right", (wall_t, D, H), (W / 2 + wall_t / 2, 0, H / 2), mat_wall)

    # Fascia + cyan LED trim + 3D "TECHPOINT" signage
    add_box("Fascia_Graphite", (W + 0.36, 0.28, 0.62), (0, -D / 2, H - 0.31), mat_graphite, bevel=0.02)
    add_box("Fascia_LEDTrim", (W + 0.38, 0.30, 0.045), (0, -D / 2, H - 0.62), mat_cyan)

    bpy.ops.object.text_add(location=(0, -D / 2 - 0.155, H - 0.33), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Sign_TECHPOINT"
    txt.data.body = "TECHPOINT"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.38
    txt.data.space_character = 1.24
    txt.data.extrude = 0.025
    txt.data.materials.append(mat_sign_text)

    # Glass storefront flanking panels
    for side, sx in (("Left", -2.45), ("Right", 2.45)):
        add_box(f"Glass_{side}", (1.9, 0.04, H - 0.68), (sx, -D / 2, (H - 0.68) / 2), mat_glass)
        add_box(f"Frame_Top_{side}", (1.94, 0.07, 0.06), (sx, -D / 2, H - 0.68), mat_graphite)
        add_box(f"Frame_Bot_{side}", (1.94, 0.07, 0.08), (sx, -D / 2, 0.04), mat_graphite)

    # Back wall slate feature panel + illuminated shelves
    add_box("Back_Feature", (4.8, 0.05, 2.55), (0.0, D / 2 - 0.10, 1.32), mat_slate)
    add_box("Back_LEDTop", (4.82, 0.07, 0.04), (0.0, D / 2 - 0.11, 2.59), mat_cyan)
    add_box("Back_ShelfBase", (4.6, 0.45, 0.62), (0.0, D / 2 - 0.32, 0.31), mat_graphite, bevel=0.015)

    for si, sz in enumerate((1.08, 1.62, 2.12)):
        add_box(f"WallShelf_{si}", (4.2, 0.30, 0.04), (0.0, D / 2 - 0.28, sz), mat_oak, bevel=0.006)
        for bi, bx in enumerate((-1.55, -0.78, 0.0, 0.78, 1.55)):
            bm = mat_box_white if (si + bi) % 2 == 0 else mat_box_blue
            add_box(f"ProdBox_{si}_{bi}", (0.28, 0.18, 0.26), (bx, D / 2 - 0.28, sz + 0.15), bm, bevel=0.008)

    # Demo Table 1 (Laptops)
    add_box("DemoTable1_Top", (2.15, 0.88, 0.06), (-1.15, -0.45, 0.88), mat_oak, bevel=0.015)
    for lx in (-2.05, -0.25):
        for ly in (-0.75, -0.15):
            add_box(f"DT1_Leg_{lx}_{ly}", (0.05, 0.05, 0.85), (lx, ly, 0.425), mat_graphite)
    add_laptop("Laptop_1", (-1.70, -0.45, 0.91), mat_alu, mat_screen, rot_z=0.0)
    add_laptop("Laptop_2", (-1.15, -0.45, 0.91), mat_dark, mat_screen, rot_z=0.0)
    add_laptop("Laptop_3", (-0.60, -0.45, 0.91), mat_alu, mat_screen, rot_z=0.0)

    # Demo Table 2 (Smartphones & tablets)
    add_box("DemoTable2_Top", (1.85, 0.88, 0.06), (1.35, -0.45, 0.88), mat_oak, bevel=0.015)
    for lx in (0.60, 2.10):
        for ly in (-0.75, -0.15):
            add_box(f"DT2_Leg_{lx}_{ly}", (0.05, 0.05, 0.85), (lx, ly, 0.425), mat_graphite)
    for pi, px in enumerate((0.82, 1.18, 1.54, 1.90)):
        add_phone_stand(f"Phone_{pi}", (px, -0.48, 0.91), mat_alu if pi % 2 == 0 else mat_dark, mat_screen)

    # Service & Checkout bar on left back side
    add_box("Service_Base", (1.28, 0.56, 0.92), (-2.35, 0.72, 0.46), mat_graphite, bevel=0.015)
    add_box("Service_Top", (1.34, 0.62, 0.05), (-2.35, 0.72, 0.945), mat_oak, bevel=0.01)
    add_box("Service_Monitor", (0.48, 0.03, 0.30), (-2.35, 0.78, 1.18), mat_dark, bevel=0.006)
    add_box("Service_Screen", (0.44, 0.034, 0.26), (-2.35, 0.77, 1.18), mat_screen)

    # Two suspended linear LED bars
    for bx in (-1.15, 1.25):
        add_cylinder(f"BarCordL_{bx}", 0.008, 0.45, (bx - 0.7, -0.45, H - 0.225), mat_alu, vertices=8)
        add_cylinder(f"BarCordR_{bx}", 0.008, 0.45, (bx + 0.7, -0.45, H - 0.225), mat_alu, vertices=8)
        add_box(f"LEDBar_{bx}", (1.85, 0.08, 0.05), (bx, -0.45, H - 0.46), mat_led_bar, bevel=0.01)

    # Sleek planter by right entrance
    add_cylinder("Pot", 0.21, 0.44, (2.72, -1.52, 0.22), mat_pot, vertices=20)
    add_cylinder("Stem", 0.025, 0.72, (2.72, -1.52, 0.76), mat_graphite, vertices=10)
    for ox, oy, oz, rad in ((0.0, 0.0, 1.22, 0.26), (-0.14, 0.07, 1.06, 0.19), (0.14, -0.06, 1.10, 0.20)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(2.72 + ox, -1.52 + oy, oz))
        fol = bpy.context.active_object
        fol.name = f"Fol_{oz}"
        fol.data.materials.append(mat_leaf)

    # Save .blend source file
    BLEND_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

    # Export clean GLB
    GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_OUT),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )

    print(f"DONE: saved {BLEND_OUT} and {GLB_OUT} ({GLB_OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    build()
