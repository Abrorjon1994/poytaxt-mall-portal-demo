"""Generate the Nota luxury perfumery boutique in Blender 5.3 and export GLB.

Run headless (does not touch any open Blender GUI window):
  blender --background --python scripts/build_nota_perfumery.py
"""

import math
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / "assets" / "blender" / "nota_perfumery.blend"
GLB_OUT = ROOT / "frontend" / "public" / "models" / "nota-perfumery.glb"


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


def make_glass_mat(name, rgba=(0.90, 0.94, 0.97, 0.22)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = 0.05
    bsdf.inputs["Alpha"].default_value = 0.24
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


def add_perfume_bottle(prefix, loc, mat_body, mat_cap, scale=1.0, round_shape=False):
    x, y, z = loc
    h = 0.14 * scale
    if round_shape:
        add_cylinder(f"{prefix}_Body", 0.042 * scale, h, (x, y, z + h / 2), mat_body, vertices=20)
    else:
        add_box(f"{prefix}_Body", (0.072 * scale, 0.052 * scale, h), (x, y, z + h / 2), mat_body, bevel=0.008 * scale)
    # Neck + cap
    add_cylinder(f"{prefix}_Neck", 0.014 * scale, 0.025 * scale, (x, y, z + h + 0.012 * scale), mat_cap, vertices=14)
    add_cylinder(f"{prefix}_Cap", 0.024 * scale, 0.042 * scale, (x, y, z + h + 0.042 * scale), mat_cap, vertices=16)


def build():
    clear_scene()

    # Luxury perfumery palette
    mat_floor = make_mat("BlushMarbleFloor", (0.94, 0.90, 0.89, 1.0), roughness=0.22)
    mat_wall = make_mat("AlabasterWall", (0.97, 0.95, 0.94, 1.0), roughness=0.84)
    mat_plum = make_mat("DeepPlumFascia", (0.16, 0.09, 0.13, 1.0), roughness=0.40, metallic=0.10)
    mat_gold = make_mat("BrushedGold", (0.82, 0.66, 0.36, 1.0), roughness=0.25, metallic=0.88)
    mat_marble = make_mat("CreamMarble", (0.96, 0.94, 0.92, 1.0), roughness=0.24)
    mat_velvet = make_mat("DustyRoseVelvet", (0.62, 0.38, 0.42, 1.0), roughness=0.92)
    mat_amber = make_mat("AmberFlacon", (0.78, 0.45, 0.18, 1.0), roughness=0.14)
    mat_rose = make_mat("RoseFlacon", (0.82, 0.46, 0.52, 1.0), roughness=0.14)
    mat_emerald = make_mat("EmeraldFlacon", (0.20, 0.48, 0.38, 1.0), roughness=0.14)
    mat_noir = make_mat("NoirFlacon", (0.09, 0.08, 0.10, 1.0), roughness=0.16)
    mat_mirror = make_mat("GoldMirror", (0.88, 0.90, 0.93, 1.0), roughness=0.05, metallic=0.95)
    mat_dark = make_mat("CharcoalTrim", (0.10, 0.09, 0.11, 1.0), roughness=0.50)
    mat_pot = make_mat("WhiteCeramic", (0.95, 0.94, 0.93, 1.0), roughness=0.35)
    mat_leaf = make_mat("OrchidLeaf", (0.20, 0.36, 0.22, 1.0), roughness=0.65)
    mat_blossom = make_mat("WhiteOrchid", (0.99, 0.97, 0.98, 1.0), roughness=0.55)
    mat_backlight = make_mat(
        "ShelfBacklight",
        (1.0, 0.94, 0.85, 1.0),
        roughness=0.25,
        emission=(1.0, 0.92, 0.80, 1.0),
        emission_strength=2.4,
    )
    mat_lamp = make_mat(
        "HaloGlow",
        (1.0, 0.95, 0.86, 1.0),
        roughness=0.18,
        emission=(1.0, 0.91, 0.78, 1.0),
        emission_strength=3.8,
    )
    mat_sign_text = make_mat(
        "NotaSignText",
        (0.99, 0.96, 0.90, 1.0),
        roughness=0.20,
        emission=(1.0, 0.95, 0.86, 1.0),
        emission_strength=1.8,
    )
    mat_glass = make_glass_mat("PerfumeryGlass")

    # Boutique dimensions: W=6.2m (X: -3.1..3.1), D=4.2m (Y: -2.1..2.1), H=3.2m
    W, D, H = 6.2, 4.2, 3.2
    wall_t = 0.16

    # Floor slab
    add_box("Floor", (W + 0.32, D + 0.32, 0.12), (0, 0, -0.06), mat_floor, bevel=0.01)

    # Back, left, right walls
    add_box("Wall_Back", (W + 0.32, wall_t, H), (0, D / 2, H / 2), mat_wall)
    add_box("Wall_Left", (wall_t, D, H), (-W / 2 - wall_t / 2, 0, H / 2), mat_wall)
    add_box("Wall_Right", (wall_t, D, H), (W / 2 + wall_t / 2, 0, H / 2), mat_wall)

    # Deep plum fascia + brushed gold trim + 3D "NOTA" signage
    add_box("Fascia_Plum", (W + 0.36, 0.28, 0.62), (0, -D / 2, H - 0.31), mat_plum, bevel=0.02)
    add_box("Fascia_GoldTrim", (W + 0.38, 0.30, 0.05), (0, -D / 2, H - 0.62), mat_gold)

    bpy.ops.object.text_add(location=(0, -D / 2 - 0.155, H - 0.33), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Sign_NOTA"
    txt.data.body = "NOTA"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.44
    txt.data.space_character = 1.36
    txt.data.extrude = 0.025
    txt.data.materials.append(mat_sign_text)

    # Glass storefront flanking panels
    for side, sx in (("Left", -2.18), ("Right", 2.18)):
        add_box(f"Glass_{side}", (1.82, 0.04, H - 0.68), (sx, -D / 2, (H - 0.68) / 2), mat_glass)
        add_box(f"Frame_Top_{side}", (1.86, 0.07, 0.06), (sx, -D / 2, H - 0.68), mat_gold)
        add_box(f"Frame_Bot_{side}", (1.86, 0.07, 0.08), (sx, -D / 2, 0.04), mat_gold)

    # Backlit fragrance display wall (3 recessed glowing bays)
    shelf_y = D / 2 - 0.25
    for bi, bx in enumerate((-1.65, 0.0, 1.65)):
        add_box(f"Bay_Backlight_{bi}", (1.32, 0.04, 2.25), (bx, D / 2 - 0.11, 1.40), mat_backlight)
        add_box(f"Bay_FrameL_{bi}", (0.05, 0.28, 2.32), (bx - 0.68, shelf_y, 1.40), mat_gold)
        add_box(f"Bay_FrameR_{bi}", (0.05, 0.28, 2.32), (bx + 0.68, shelf_y, 1.40), mat_gold)
        add_box(f"Bay_Top_{bi}", (1.41, 0.30, 0.05), (bx, shelf_y, 2.55), mat_gold)
        add_box(f"Bay_Base_{bi}", (1.41, 0.42, 0.56), (bx, shelf_y - 0.06, 0.28), mat_plum, bevel=0.015)

        flacons = [mat_amber, mat_rose, mat_emerald, mat_noir]
        for si, sz in enumerate((0.96, 1.44, 1.92)):
            add_box(f"Shelf_{bi}_{si}", (1.32, 0.26, 0.035), (bx, shelf_y, sz), mat_marble, bevel=0.006)
            for fi, dx in enumerate((-0.44, -0.15, 0.15, 0.44)):
                fm = flacons[(bi + si + fi) % len(flacons)]
                add_perfume_bottle(
                    f"Flacon_{bi}_{si}_{fi}",
                    (bx + dx, shelf_y - 0.02, sz + 0.018),
                    fm,
                    mat_gold,
                    scale=0.95 + 0.15 * ((fi + si) % 2),
                    round_shape=(fi % 2 == 1),
                )

    # Round marble fragrance testing island in center
    add_cylinder("Island_Base", 0.62, 0.84, (0.0, -0.25, 0.42), mat_plum, vertices=32)
    add_cylinder("Island_Trim", 0.64, 0.04, (0.0, -0.25, 0.84), mat_gold, vertices=32)
    add_cylinder("Island_Top", 0.68, 0.05, (0.0, -0.25, 0.88), mat_marble, vertices=32)
    add_cylinder("Island_Riser", 0.24, 0.10, (0.0, -0.25, 0.955), mat_gold, vertices=24)

    # Hero testers on island
    add_perfume_bottle("Hero_1", (0.0, -0.25, 1.005), mat_amber, mat_gold, scale=1.45, round_shape=True)
    add_perfume_bottle("Hero_2", (-0.34, -0.12, 0.905), mat_rose, mat_gold, scale=1.18, round_shape=False)
    add_perfume_bottle("Hero_3", (0.35, -0.14, 0.905), mat_emerald, mat_gold, scale=1.18, round_shape=True)
    add_perfume_bottle("Hero_4", (-0.20, -0.58, 0.905), mat_noir, mat_gold, scale=1.15, round_shape=False)
    add_perfume_bottle("Hero_5", (0.22, -0.58, 0.905), mat_amber, mat_gold, scale=1.15, round_shape=True)

    # Checkout desk (left side)
    add_box("Counter_Base", (1.20, 0.56, 0.90), (-2.05, 0.20, 0.45), mat_marble, bevel=0.018)
    add_box("Counter_Band", (1.22, 0.58, 0.08), (-2.05, 0.20, 0.08), mat_gold)
    add_box("Counter_Tablet", (0.26, 0.03, 0.18), (-1.95, 0.15, 1.02), mat_dark, rot=(-0.25, 0, 0.28))

    # Velvet round pouf (right foreground)
    add_cylinder("Pouf_Base", 0.36, 0.06, (1.85, -0.55, 0.03), mat_gold, vertices=24)
    add_cylinder("Pouf_Seat", 0.38, 0.38, (1.85, -0.55, 0.25), mat_velvet, vertices=24)

    # Tall mirror on right wall
    add_box("Mirror_Frame", (0.05, 0.96, 2.05), (W / 2 - 0.03, 0.25, 1.12), mat_gold, bevel=0.01)
    add_box("Mirror_Glass", (0.02, 0.86, 1.94), (W / 2 - 0.05, 0.25, 1.12), mat_mirror)

    # 3 halo pendant rings
    for px in (-1.55, 0.0, 1.55):
        add_cylinder(f"Lamp_Cord_{px}", 0.01, 0.62, (px, -0.25, H - 0.31), mat_gold, vertices=10)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.22,
            minor_radius=0.022,
            major_segments=28,
            minor_segments=10,
            location=(px, -0.25, H - 0.64),
        )
        ring = bpy.context.active_object
        ring.name = f"Lamp_Halo_{px}"
        ring.data.materials.append(mat_lamp)

    # White orchid in ceramic pot by left entrance
    add_cylinder("Orchid_Pot", 0.19, 0.34, (-2.50, -1.45, 0.17), mat_pot, vertices=20)
    add_cylinder("Orchid_Stem", 0.014, 0.62, (-2.50, -1.45, 0.60), mat_leaf, vertices=8)
    for ox, oy, oz in ((0.0, 0.0, 0.92), (-0.09, 0.04, 0.80), (0.09, -0.04, 0.84)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.09, location=(-2.50 + ox, -1.45 + oy, oz))
        fl = bpy.context.active_object
        fl.name = f"Orchid_Bloom_{oz}"
        fl.data.materials.append(mat_blossom)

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
