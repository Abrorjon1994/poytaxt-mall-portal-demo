"""Generate the Silk Road Coffee specialty cafe in Blender 5.3 and export GLB.

Run headless (does not touch any open Blender GUI window):
  blender --background --python scripts/build_silk_road_coffee.py
"""

import math
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / "assets" / "blender" / "silk_road_coffee.blend"
GLB_OUT = ROOT / "frontend" / "public" / "models" / "silk-road-coffee.glb"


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


def make_glass_mat(name, rgba=(0.88, 0.94, 0.96, 0.24)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = 0.06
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


def add_cup_set(prefix, loc, mat_cup, mat_coffee):
    x, y, z = loc
    add_cylinder(f"{prefix}_Saucer", 0.065, 0.012, (x, y, z + 0.006), mat_cup, vertices=18)
    add_cylinder(f"{prefix}_Cup", 0.042, 0.058, (x, y, z + 0.04), mat_cup, vertices=18)
    add_cylinder(f"{prefix}_Coffee", 0.036, 0.008, (x, y, z + 0.067), mat_coffee, vertices=16)


def add_bistro_set(prefix, cx, cy, mat_marble, mat_walnut, mat_brass, mat_sage, mat_cup, mat_coffee):
    # Round cafe table
    add_cylinder(f"{prefix}_Base", 0.24, 0.03, (cx, cy, 0.015), mat_brass, vertices=24)
    add_cylinder(f"{prefix}_Stem", 0.032, 0.70, (cx, cy, 0.37), mat_brass, vertices=14)
    add_cylinder(f"{prefix}_Top", 0.42, 0.035, (cx, cy, 0.74), mat_marble, vertices=28)

    # Coffee cups on table
    add_cup_set(f"{prefix}_Cup1", (cx - 0.14, cy + 0.08, 0.758), mat_cup, mat_coffee)
    add_cup_set(f"{prefix}_Cup2", (cx + 0.14, cy - 0.07, 0.758), mat_cup, mat_coffee)

    # Two facing chairs
    for ci, dx in enumerate((-0.62, 0.62)):
        chx = cx + dx
        yaw = 0.0 if dx < 0 else math.pi
        add_box(f"{prefix}_Ch{ci}_Seat", (0.40, 0.40, 0.06), (chx, cy, 0.45), mat_sage, bevel=0.02)
        for lx in (-0.16, 0.16):
            for ly in (-0.16, 0.16):
                add_cylinder(
                    f"{prefix}_Ch{ci}_Leg_{lx}_{ly}",
                    0.018,
                    0.43,
                    (chx + lx, cy + ly, 0.215),
                    mat_walnut,
                    vertices=10,
                )
        # Backrest facing inward toward table
        back_x = chx - 0.18 * math.cos(yaw)
        add_box(
            f"{prefix}_Ch{ci}_Back",
            (0.05, 0.38, 0.34),
            (back_x, cy, 0.65),
            mat_walnut,
            bevel=0.015,
        )


def add_plant(prefix, x, y, mat_pot, mat_stem, mat_leaf):
    add_cylinder(f"{prefix}_Pot", 0.23, 0.44, (x, y, 0.22), mat_pot, vertices=20)
    add_cylinder(f"{prefix}_Stem", 0.026, 0.68, (x, y, 0.72), mat_stem, vertices=10)
    for ox, oy, oz, rad in (
        (0.0, 0.0, 1.18, 0.27),
        (-0.15, 0.08, 1.02, 0.19),
        (0.15, -0.07, 1.06, 0.20),
    ):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(x + ox, y + oy, oz))
        fol = bpy.context.active_object
        fol.name = f"{prefix}_Fol_{oz}"
        fol.data.materials.append(mat_leaf)


def build():
    clear_scene()

    # Warm artisan cafe palette (harmonized with Poytaxt mall)
    mat_floor = make_mat("WarmTerrazzo", (0.89, 0.85, 0.81, 1.0), roughness=0.48)
    mat_plaster = make_mat("CreamPlaster", (0.95, 0.93, 0.89, 1.0), roughness=0.88)
    mat_forest = make_mat("EspressoGreen", (0.09, 0.17, 0.14, 1.0), roughness=0.45, metallic=0.06)
    mat_walnut = make_mat("RichWalnut", (0.28, 0.17, 0.11, 1.0), roughness=0.52)
    mat_marble = make_mat("CarraraMarble", (0.95, 0.94, 0.92, 1.0), roughness=0.28)
    mat_brass = make_mat("BrushedBrass", (0.76, 0.60, 0.34, 1.0), roughness=0.28, metallic=0.85)
    mat_steel = make_mat("EspressoSteel", (0.78, 0.80, 0.82, 1.0), roughness=0.20, metallic=0.92)
    mat_espresso = make_mat("EspressoDark", (0.08, 0.06, 0.05, 1.0), roughness=0.42)
    mat_sage = make_mat("SageCushion", (0.34, 0.44, 0.37, 1.0), roughness=0.88)
    mat_cup = make_mat("PorcelainCup", (0.97, 0.96, 0.94, 1.0), roughness=0.22)
    mat_coffee = make_mat("CoffeeCrema", (0.32, 0.18, 0.09, 1.0), roughness=0.35)
    mat_pastry = make_mat("CroissantGold", (0.76, 0.50, 0.22, 1.0), roughness=0.72)
    mat_berry = make_mat("TartBerry", (0.58, 0.16, 0.18, 1.0), roughness=0.65)
    mat_pot = make_mat("TerracottaPot", (0.68, 0.42, 0.30, 1.0), roughness=0.75)
    mat_leaf = make_mat("CafeLeaf", (0.18, 0.34, 0.21, 1.0), roughness=0.68)
    mat_menu = make_mat("MenuBoard", (0.08, 0.09, 0.10, 1.0), roughness=0.75)
    mat_lamp = make_mat(
        "CafeLampGlow",
        (1.0, 0.92, 0.76, 1.0),
        roughness=0.18,
        emission=(1.0, 0.86, 0.64, 1.0),
        emission_strength=4.2,
    )
    mat_sign_text = make_mat(
        "CafeSignText",
        (0.99, 0.95, 0.88, 1.0),
        roughness=0.22,
        emission=(1.0, 0.93, 0.82, 1.0),
        emission_strength=1.7,
    )
    mat_glass = make_glass_mat("CafeGlass")

    # Cafe dimensions: W=6.8m (X: -3.4..3.4), D=4.6m (Y: -2.3..2.3), H=3.2m
    W, D, H = 6.8, 4.6, 3.2
    wall_t = 0.16

    # Floor slab
    add_box("Floor", (W + 0.32, D + 0.32, 0.12), (0, 0, -0.06), mat_floor, bevel=0.01)

    # Back, left, right walls
    add_box("Wall_Back", (W + 0.32, wall_t, H), (0, D / 2, H / 2), mat_plaster)
    add_box("Wall_Left", (wall_t, D, H), (-W / 2 - wall_t / 2, 0, H / 2), mat_plaster)
    add_box("Wall_Right", (wall_t, D, H), (W / 2 + wall_t / 2, 0, H / 2), mat_plaster)

    # Back wall vertical walnut wood slats behind coffee bar
    for i in range(-12, 13):
        sx = i * 0.24
        add_box(f"BackSlat_{i}", (0.09, 0.05, 2.75), (sx, D / 2 - 0.10, 1.38), mat_walnut, bevel=0.008)

    # Storefront fascia (deep forest green + brass trim + 3D "SILK ROAD" sign)
    add_box("Fascia_Green", (W + 0.36, 0.28, 0.62), (0, -D / 2, H - 0.31), mat_forest, bevel=0.02)
    add_box("Fascia_BrassTrim", (W + 0.38, 0.30, 0.05), (0, -D / 2, H - 0.62), mat_brass)

    bpy.ops.object.text_add(location=(0, -D / 2 - 0.155, H - 0.33), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Sign_SILKROAD"
    txt.data.body = "SILK ROAD"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.40
    txt.data.space_character = 1.24
    txt.data.extrude = 0.025
    txt.data.materials.append(mat_sign_text)

    # Glass storefront flanking panels (wide open entrance)
    for side, sx in (("Left", -2.45), ("Right", 2.45)):
        add_box(f"Glass_{side}", (1.9, 0.04, H - 0.68), (sx, -D / 2, (H - 0.68) / 2), mat_glass)
        add_box(f"Frame_Top_{side}", (1.94, 0.07, 0.06), (sx, -D / 2, H - 0.68), mat_forest)
        add_box(f"Frame_Bot_{side}", (1.94, 0.07, 0.08), (sx, -D / 2, 0.04), mat_forest)

    # Menu boards on back wall (2 framed dark chalkboards)
    for mi, mx in enumerate((-1.15, 0.55)):
        add_box(f"Menu_Frame_{mi}", (1.42, 0.04, 0.88), (mx, D / 2 - 0.15, 2.22), mat_brass)
        add_box(f"Menu_Board_{mi}", (1.32, 0.05, 0.78), (mx, D / 2 - 0.16, 2.22), mat_menu)

    # Back bar counter + shelving
    add_box("BackBar_Base", (4.8, 0.55, 0.90), (-0.3, D / 2 - 0.42, 0.45), mat_forest, bevel=0.015)
    add_box("BackBar_Top", (4.86, 0.58, 0.05), (-0.3, D / 2 - 0.42, 0.925), mat_marble, bevel=0.01)
    add_box("BackBar_Shelf", (3.6, 0.28, 0.04), (-0.3, D / 2 - 0.24, 1.48), mat_walnut, bevel=0.008)
    for bi, bx in enumerate((-1.4, -0.7, 0.0, 0.7)):
        add_cylinder(f"BeanJar_{bi}", 0.075, 0.22, (bx, D / 2 - 0.24, 1.61), mat_brass if bi % 2 == 0 else mat_walnut, vertices=16)

    # Main espresso bar counter (centered-left, inviting open front)
    bar_y = 0.75
    add_box("Bar_Base", (4.1, 0.76, 0.94), (-0.6, bar_y, 0.47), mat_walnut, bevel=0.02)
    add_box("Bar_Top", (4.24, 0.88, 0.06), (-0.6, bar_y, 0.97), mat_marble, bevel=0.015)
    add_cylinder("Bar_Footrail", 0.02, 3.85, (-0.6, bar_y - 0.48, 0.18), mat_brass, vertices=14, rot=(0, math.pi / 2, 0))

    # Espresso machine (steel + dark trim)
    add_box("Espresso_Body", (0.76, 0.48, 0.44), (-1.45, bar_y + 0.06, 1.22), mat_steel, bevel=0.025)
    add_box("Espresso_TopTrim", (0.78, 0.50, 0.06), (-1.45, bar_y + 0.06, 1.47), mat_espresso, bevel=0.01)
    add_box("Espresso_Drip", (0.72, 0.20, 0.05), (-1.45, bar_y - 0.22, 1.025), mat_steel, bevel=0.008)
    for gx in (-1.62, -1.28):
        add_cylinder(f"Group_{gx}", 0.055, 0.07, (gx, bar_y - 0.18, 1.22), mat_espresso, vertices=16)
        add_cylinder(f"Portafilter_{gx}", 0.018, 0.18, (gx, bar_y - 0.30, 1.19), mat_walnut, vertices=12, rot=(math.pi / 2, 0, 0))
    # Stacked cups on warmer
    for ci, cx in enumerate((-1.65, -1.45, -1.25)):
        add_cylinder(f"WarmCup_{ci}", 0.042, 0.065, (cx, bar_y + 0.08, 1.535), mat_cup, vertices=16)

    # Coffee grinder next to espresso machine
    add_box("Grinder_Base", (0.20, 0.24, 0.34), (-0.82, bar_y + 0.05, 1.17), mat_espresso, bevel=0.015)
    add_cylinder("Grinder_Hopper", 0.095, 0.22, (-0.82, bar_y + 0.05, 1.45), mat_glass, vertices=18)

    # Order tablet / POS
    add_box("POS_Tablet", (0.28, 0.03, 0.20), (-0.15, bar_y - 0.05, 1.12), mat_espresso, rot=(-0.28, 0, 0.12))

    # Glass pastry display case (right side of main bar)
    add_box("Pastry_Base", (1.05, 0.62, 0.06), (0.72, bar_y, 1.03), mat_espresso, bevel=0.01)
    add_box("Pastry_Glass", (1.02, 0.58, 0.42), (0.72, bar_y, 1.27), mat_glass)
    add_box("Pastry_Shelf", (0.94, 0.48, 0.025), (0.72, bar_y, 1.24), mat_marble)
    for pi, px in enumerate((0.42, 0.72, 1.02)):
        add_box(f"Pastry_Bot_{pi}", (0.16, 0.11, 0.06), (px, bar_y - 0.04, 1.09), mat_pastry, bevel=0.02)
        add_cylinder(f"Tart_Top_{pi}", 0.07, 0.05, (px, bar_y - 0.02, 1.28), mat_berry if pi == 1 else mat_pastry, vertices=16)

    # Two bistro seating sets in front zone
    add_bistro_set("Table_Left", -1.45, -1.10, mat_marble, mat_walnut, mat_brass, mat_sage, mat_cup, mat_coffee)
    add_bistro_set("Table_Right", 1.55, -1.05, mat_marble, mat_walnut, mat_brass, mat_sage, mat_cup, mat_coffee)

    # 3 warm globe pendant lamps over espresso bar
    for px in (-1.7, -0.55, 0.65):
        add_cylinder(f"Lamp_Cord_{px}", 0.012, 0.72, (px, bar_y, H - 0.36), mat_espresso, vertices=10)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.14, location=(px, bar_y, H - 0.78))
        globe = bpy.context.active_object
        globe.name = f"Lamp_Globe_{px}"
        globe.data.materials.append(mat_lamp)

    # 2 potted indoor plants framing the cafe
    add_plant("Plant_Left", -2.78, -1.55, mat_pot, mat_walnut, mat_leaf)
    add_plant("Plant_Right", 2.75, 1.35, mat_pot, mat_walnut, mat_leaf)

    # Save .blend source file
    BLEND_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

    # Export clean GLB for web (Three.js)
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
