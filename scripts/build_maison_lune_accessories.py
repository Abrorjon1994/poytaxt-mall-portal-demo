"""Generate the Maison Lune bags & accessories boutique in Blender 5.3 and export GLB.

Run headless (does not touch any open Blender GUI window):
  blender --background --python scripts/build_maison_lune_accessories.py
"""

import math
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / "assets" / "blender" / "maison_lune_accessories.blend"
GLB_OUT = ROOT / "frontend" / "public" / "models" / "maison-lune-accessories.glb"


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


def make_glass_mat(name, rgba=(0.90, 0.94, 0.97, 0.24)):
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


def add_handbag(prefix, loc, mat_leather, mat_brass, scale=1.0):
    x, y, z = loc
    w, d, h = 0.24 * scale, 0.11 * scale, 0.19 * scale
    add_box(f"{prefix}_Body", (w, d, h), (x, y, z + h / 2), mat_leather, bevel=0.015 * scale)
    # Clasp
    add_box(f"{prefix}_Clasp", (0.04 * scale, 0.02 * scale, 0.03 * scale), (x, y - d / 2 - 0.005, z + h * 0.62), mat_brass)
    # Top handles
    for sx in (-0.055 * scale, 0.055 * scale):
        add_cylinder(
            f"{prefix}_Post_{sx}",
            0.008 * scale,
            0.08 * scale,
            (x + sx, y, z + h + 0.035 * scale),
            mat_brass,
            vertices=10,
        )
    add_cylinder(
        f"{prefix}_Handle",
        0.008 * scale,
        0.125 * scale,
        (x, y, z + h + 0.075 * scale),
        mat_brass,
        vertices=10,
        rot=(0, math.pi / 2, 0),
    )


def build():
    clear_scene()

    # Maison Lune luxury leather & jewelry palette
    mat_floor = make_mat("IvoryTravertine", (0.93, 0.90, 0.86, 1.0), roughness=0.32)
    mat_wall = make_mat("WarmTaupeWall", (0.94, 0.91, 0.88, 1.0), roughness=0.88)
    mat_espresso = make_mat("EspressoBrown", (0.14, 0.09, 0.07, 1.0), roughness=0.42, metallic=0.06)
    mat_brass = make_mat("ChampagneBrass", (0.81, 0.66, 0.40, 1.0), roughness=0.26, metallic=0.88)
    mat_marble = make_mat("SandMarble", (0.96, 0.94, 0.91, 1.0), roughness=0.25)
    mat_cognac = make_mat("CognacBag", (0.48, 0.22, 0.10, 1.0), roughness=0.42)
    mat_cream_bag = make_mat("CreamBag", (0.88, 0.82, 0.74, 1.0), roughness=0.45)
    mat_noir_bag = make_mat("NoirBag", (0.08, 0.08, 0.09, 1.0), roughness=0.38)
    mat_burgundy = make_mat("BurgundyBag", (0.36, 0.10, 0.13, 1.0), roughness=0.44)
    mat_velvet = make_mat("TaupeVelvet", (0.58, 0.50, 0.46, 1.0), roughness=0.92)
    mat_mirror = make_mat("BrassMirror", (0.88, 0.90, 0.93, 1.0), roughness=0.05, metallic=0.95)
    mat_pot = make_mat("TravertineVase", (0.87, 0.82, 0.77, 1.0), roughness=0.58)
    mat_leaf = make_mat("SageBranch", (0.28, 0.37, 0.27, 1.0), roughness=0.72)
    mat_lamp = make_mat(
        "MaisonLampGlow",
        (1.0, 0.94, 0.82, 1.0),
        roughness=0.18,
        emission=(1.0, 0.90, 0.74, 1.0),
        emission_strength=3.8,
    )
    mat_sign_text = make_mat(
        "MaisonSignText",
        (0.99, 0.96, 0.90, 1.0),
        roughness=0.22,
        emission=(1.0, 0.94, 0.86, 1.0),
        emission_strength=1.6,
    )
    mat_glass = make_glass_mat("MaisonGlass")

    # Boutique dimensions: W=6.2m (X: -3.1..3.1), D=4.2m (Y: -2.1..2.1), H=3.2m
    W, D, H = 6.2, 4.2, 3.2
    wall_t = 0.16

    # Floor & walls
    add_box("Floor", (W + 0.32, D + 0.32, 0.12), (0, 0, -0.06), mat_floor, bevel=0.01)
    add_box("Wall_Back", (W + 0.32, wall_t, H), (0, D / 2, H / 2), mat_wall)
    add_box("Wall_Left", (wall_t, D, H), (-W / 2 - wall_t / 2, 0, H / 2), mat_wall)
    add_box("Wall_Right", (wall_t, D, H), (W / 2 + wall_t / 2, 0, H / 2), mat_wall)

    # Fascia + brass trim + 3D "MAISON LUNE" sign
    add_box("Fascia_Espresso", (W + 0.36, 0.28, 0.62), (0, -D / 2, H - 0.31), mat_espresso, bevel=0.02)
    add_box("Fascia_BrassTrim", (W + 0.38, 0.30, 0.05), (0, -D / 2, H - 0.62), mat_brass)

    bpy.ops.object.text_add(location=(0, -D / 2 - 0.155, H - 0.33), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Sign_MAISON_LUNE"
    txt.data.body = "MAISON LUNE"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.33
    txt.data.space_character = 1.22
    txt.data.extrude = 0.024
    txt.data.materials.append(mat_sign_text)

    # Glass storefront panels
    for side, sx in (("Left", -2.18), ("Right", 2.18)):
        add_box(f"Glass_{side}", (1.82, 0.04, H - 0.68), (sx, -D / 2, (H - 0.68) / 2), mat_glass)
        add_box(f"Frame_Top_{side}", (1.86, 0.07, 0.06), (sx, -D / 2, H - 0.68), mat_espresso)
        add_box(f"Frame_Bot_{side}", (1.86, 0.07, 0.08), (sx, -D / 2, 0.04), mat_espresso)

    # Back wall handbag gallery (3 bays with floating shelves + leather bags)
    shelf_y = D / 2 - 0.28
    bag_mats = [mat_cognac, mat_noir_bag, mat_cream_bag, mat_burgundy]
    for bi, bx in enumerate((-1.68, 0.0, 1.68)):
        add_box(f"Bay_Panel_{bi}", (1.36, 0.04, 2.38), (bx, D / 2 - 0.10, 1.35), mat_espresso)
        add_box(f"Bay_TrimL_{bi}", (0.04, 0.06, 2.40), (bx - 0.68, D / 2 - 0.11, 1.35), mat_brass)
        add_box(f"Bay_TrimR_{bi}", (0.04, 0.06, 2.40), (bx + 0.68, D / 2 - 0.11, 1.35), mat_brass)
        add_box(f"Bay_Base_{bi}", (1.40, 0.44, 0.56), (bx, shelf_y - 0.06, 0.28), mat_marble, bevel=0.015)

        for si, sz in enumerate((0.98, 1.52, 2.06)):
            add_box(f"Shelf_{bi}_{si}", (1.32, 0.30, 0.04), (bx, shelf_y, sz), mat_marble, bevel=0.008)
            for fi, dx in enumerate((-0.34, 0.34)):
                bm = bag_mats[(bi + si + fi) % len(bag_mats)]
                add_handbag(f"Bag_{bi}_{si}_{fi}", (bx + dx, shelf_y - 0.02, sz + 0.02), bm, mat_brass, scale=1.0)

    # Center glass-topped jewelry vitrine island
    add_box("Vitrine_Base", (1.65, 0.78, 0.80), (0.0, -0.32, 0.40), mat_espresso, bevel=0.02)
    add_box("Vitrine_BrassFrame", (1.70, 0.82, 0.05), (0.0, -0.32, 0.82), mat_brass)
    add_box("Vitrine_VelvetBed", (1.56, 0.68, 0.03), (0.0, -0.32, 0.855), mat_velvet)
    add_box("Vitrine_GlassHood", (1.64, 0.76, 0.28), (0.0, -0.32, 0.99), mat_glass)

    # Display busts / jewelry boxes inside vitrine
    for jx, jm in ((-0.45, mat_cognac), (0.0, mat_brass), (0.45, mat_burgundy)):
        add_cylinder(f"Bust_{jx}", 0.065, 0.14, (jx, -0.32, 0.94), jm, vertices=18)
    add_handbag("Hero_Bag", (0.0, -0.32, 1.13), mat_cream_bag, mat_brass, scale=1.18)

    # Checkout counter (left)
    add_box("Counter_Base", (1.18, 0.56, 0.90), (-2.10, 0.15, 0.45), mat_marble, bevel=0.018)
    add_box("Counter_Band", (1.20, 0.58, 0.07), (-2.10, 0.15, 0.06), mat_brass)
    add_box("Counter_Tablet", (0.26, 0.03, 0.18), (-2.00, 0.10, 1.02), mat_espresso, rot=(-0.25, 0, 0.25))

    # Round velvet stool & tall mirror (right)
    add_cylinder("Stool_Base", 0.28, 0.05, (1.88, -0.50, 0.025), mat_brass, vertices=24)
    add_cylinder("Stool_Seat", 0.30, 0.40, (1.88, -0.50, 0.25), mat_velvet, vertices=24)
    add_box("Mirror_Frame", (0.05, 0.94, 2.08), (W / 2 - 0.03, 0.22, 1.12), mat_brass, bevel=0.01)
    add_box("Mirror_Glass", (0.02, 0.85, 1.98), (W / 2 - 0.05, 0.22, 1.12), mat_mirror)

    # 3 drop pendant globes
    for px in (-1.50, 0.0, 1.50):
        add_cylinder(f"Lamp_Cord_{px}", 0.01, 0.65, (px, -0.32, H - 0.325), mat_brass, vertices=10)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.11, location=(px, -0.32, H - 0.72))
        bulb = bpy.context.active_object
        bulb.name = f"Lamp_Globe_{px}"
        bulb.data.materials.append(mat_lamp)

    # Sculptural vase with branch by right entrance
    add_cylinder("Vase", 0.21, 0.48, (2.48, -1.48, 0.24), mat_pot, vertices=20)
    add_cylinder("Branch", 0.018, 0.78, (2.48, -1.48, 0.82), mat_espresso, vertices=8)
    for ox, oy, oz, rad in ((0.0, 0.0, 1.24, 0.22), (-0.12, 0.06, 1.08, 0.16), (0.12, -0.05, 1.12, 0.17)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(2.48 + ox, -1.48 + oy, oz))
        fol = bpy.context.active_object
        fol.name = f"Foliage_{oz}"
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
