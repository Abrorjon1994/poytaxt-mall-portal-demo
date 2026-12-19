"""Generate the Atelier Nur modern fashion boutique in Blender 5.3 and export GLB.

Run headless (does not touch any open Blender GUI window):
  blender --background --python scripts/build_atelier_nur_boutique.py
"""

import math
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / "assets" / "blender" / "atelier_nur_boutique.blend"
GLB_OUT = ROOT / "frontend" / "public" / "models" / "atelier-nur-boutique.glb"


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


def add_garment_rack(prefix, cx, cy, mat_brass, mat_dark, fabric_mats, rot_z=0.0):
    length = 1.65
    height = 1.68
    cos_r = math.cos(rot_z)
    sin_r = math.sin(rot_z)

    def to_world(lx, ly, lz):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r, lz)

    # Frame uprights + top rail + wooden base shoe
    for sx in (-length / 2, length / 2):
        add_cylinder(f"{prefix}_Post_{sx}", 0.018, height, to_world(sx, 0, height / 2), mat_brass, vertices=12)
        add_box(f"{prefix}_Foot_{sx}", (0.06, 0.48, 0.03), to_world(sx, 0, 0.015), mat_dark, rot=(0, 0, rot_z))
    add_cylinder(
        f"{prefix}_Rail",
        0.02,
        length + 0.04,
        to_world(0, 0, height),
        mat_brass,
        vertices=14,
        rot=(0, math.pi / 2, rot_z),
    )

    # Hanging garments (coats/dresses/blazers)
    count = len(fabric_mats)
    for i, fm in enumerate(fabric_mats):
        gx = -length / 2 + 0.24 + i * ((length - 0.48) / max(count - 1, 1))
        g_h = 0.88 if i % 2 == 0 else 1.08
        # Hanger hook
        add_cylinder(f"{prefix}_Hook_{i}", 0.008, 0.12, to_world(gx, 0, height - 0.06), mat_brass, vertices=8)
        # Garment silhouette
        add_box(
            f"{prefix}_Garment_{i}",
            (0.08, 0.44, g_h),
            to_world(gx, 0, height - 0.12 - g_h / 2),
            fm,
            bevel=0.025,
            rot=(0, 0, rot_z),
        )


def build():
    clear_scene()

    # Atelier Nur minimal fashion boutique palette
    mat_floor = make_mat("LightOakFloor", (0.78, 0.67, 0.56, 1.0), roughness=0.52)
    mat_wall = make_mat("LinenPlaster", (0.96, 0.94, 0.91, 1.0), roughness=0.90)
    mat_charcoal = make_mat("SoftCharcoal", (0.12, 0.13, 0.15, 1.0), roughness=0.48)
    mat_brass = make_mat("ChampagneBrass", (0.80, 0.67, 0.44, 1.0), roughness=0.28, metallic=0.86)
    mat_cream = make_mat("LinenCream", (0.91, 0.86, 0.79, 1.0), roughness=0.92)
    mat_terracotta = make_mat("TerracottaSilk", (0.64, 0.30, 0.22, 1.0), roughness=0.85)
    mat_sage = make_mat("SageWool", (0.38, 0.46, 0.40, 1.0), roughness=0.90)
    mat_navy = make_mat("TailoredNavy", (0.10, 0.14, 0.23, 1.0), roughness=0.88)
    mat_camel = make_mat("CamelCoat", (0.66, 0.49, 0.32, 1.0), roughness=0.86)
    mat_curtain = make_mat("FittingCurtain", (0.84, 0.79, 0.74, 1.0), roughness=0.95)
    mat_oak = make_mat("NaturalOak", (0.64, 0.49, 0.34, 1.0), roughness=0.58)
    mat_mirror = make_mat("FullMirror", (0.87, 0.90, 0.93, 1.0), roughness=0.05, metallic=0.95)
    mat_pot = make_mat("StonePot", (0.82, 0.79, 0.75, 1.0), roughness=0.72)
    mat_leaf = make_mat("OliveLeaf", (0.20, 0.34, 0.22, 1.0), roughness=0.68)
    mat_lamp = make_mat(
        "TrackSpotGlow",
        (1.0, 0.95, 0.86, 1.0),
        roughness=0.20,
        emission=(1.0, 0.92, 0.78, 1.0),
        emission_strength=3.6,
    )
    mat_sign_text = make_mat(
        "AtelierSignText",
        (0.99, 0.96, 0.92, 1.0),
        roughness=0.22,
        emission=(1.0, 0.95, 0.88, 1.0),
        emission_strength=1.6,
    )
    mat_glass = make_glass_mat("BoutiqueGlass")

    # Boutique dimensions: W=6.8m (X: -3.4..3.4), D=4.4m (Y: -2.2..2.2), H=3.2m
    W, D, H = 6.8, 4.4, 3.2
    wall_t = 0.16

    # Floor slab
    add_box("Floor", (W + 0.32, D + 0.32, 0.12), (0, 0, -0.06), mat_floor, bevel=0.01)

    # Walls
    add_box("Wall_Back", (W + 0.32, wall_t, H), (0, D / 2, H / 2), mat_wall)
    add_box("Wall_Left", (wall_t, D, H), (-W / 2 - wall_t / 2, 0, H / 2), mat_wall)
    add_box("Wall_Right", (wall_t, D, H), (W / 2 + wall_t / 2, 0, H / 2), mat_wall)

    # Fascia + brass trim + 3D "ATELIER NUR" sign
    add_box("Fascia_Charcoal", (W + 0.36, 0.28, 0.62), (0, -D / 2, H - 0.31), mat_charcoal, bevel=0.02)
    add_box("Fascia_BrassTrim", (W + 0.38, 0.30, 0.05), (0, -D / 2, H - 0.62), mat_brass)

    bpy.ops.object.text_add(location=(0, -D / 2 - 0.155, H - 0.33), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Sign_ATELIER_NUR"
    txt.data.body = "ATELIER NUR"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.36
    txt.data.space_character = 1.22
    txt.data.extrude = 0.025
    txt.data.materials.append(mat_sign_text)

    # Glass storefront flanking panels
    for side, sx in (("Left", -2.45), ("Right", 2.45)):
        add_box(f"Glass_{side}", (1.9, 0.04, H - 0.68), (sx, -D / 2, (H - 0.68) / 2), mat_glass)
        add_box(f"Frame_Top_{side}", (1.94, 0.07, 0.06), (sx, -D / 2, H - 0.68), mat_charcoal)
        add_box(f"Frame_Bot_{side}", (1.94, 0.07, 0.08), (sx, -D / 2, 0.04), mat_charcoal)

    # Left & back garment racks
    add_garment_rack(
        "Rack_Left",
        -2.05,
        0.15,
        mat_brass,
        mat_charcoal,
        [mat_cream, mat_camel, mat_terracotta, mat_sage, mat_navy, mat_cream],
        rot_z=math.pi / 2,
    )
    add_garment_rack(
        "Rack_Back",
        -0.15,
        D / 2 - 0.62,
        mat_brass,
        mat_charcoal,
        [mat_navy, mat_cream, mat_terracotta, mat_camel, mat_sage, mat_cream, mat_navy],
        rot_z=0.0,
    )

    # Center display table with neatly folded knitwear stacks
    add_box("Display_Base", (1.65, 0.90, 0.78), (-0.15, -0.35, 0.39), mat_oak, bevel=0.02)
    add_box("Display_Top", (1.72, 0.96, 0.05), (-0.15, -0.35, 0.805), mat_wall, bevel=0.01)
    fold_specs = [
        (-0.55, -0.35, [mat_cream, mat_camel, mat_cream]),
        (-0.08, -0.35, [mat_terracotta, mat_sage]),
        (0.38, -0.35, [mat_navy, mat_cream, mat_camel]),
    ]
    for si, (fx, fy, mats) in enumerate(fold_specs):
        for li, fm in enumerate(mats):
            add_box(f"Fold_{si}_{li}", (0.32, 0.38, 0.065), (fx, fy, 0.862 + li * 0.068), fm, bevel=0.018)

    # Fitting room area on right back corner (brass rail + pleated curtain)
    add_box("Fitting_Partition", (0.08, 1.85, 2.55), (1.75, D / 2 - 1.00, 1.28), mat_wall)
    add_cylinder("Fitting_Rod", 0.018, 1.55, (2.56, D / 2 - 1.85, 2.48), mat_brass, vertices=12, rot=(0, math.pi / 2, 0))
    for ci in range(5):
        cx = 1.98 + ci * 0.28
        add_box(f"Curtain_Fold_{ci}", (0.24, 0.10, 2.42), (cx, D / 2 - 1.85, 1.24), mat_curtain, bevel=0.035)

    # Checkout counter (left foreground)
    add_box("Counter_Base", (1.18, 0.58, 0.90), (-2.15, -1.35, 0.45), mat_charcoal, bevel=0.018)
    add_box("Counter_Top", (1.24, 0.62, 0.05), (-2.15, -1.35, 0.925), mat_oak, bevel=0.01)
    add_box("Counter_Tablet", (0.26, 0.03, 0.18), (-2.05, -1.40, 1.05), mat_charcoal, rot=(-0.25, 0, 0.2))

    # Full-length mirror near fitting rooms + linen ottoman
    add_box("Mirror_Frame", (0.05, 0.92, 2.08), (W / 2 - 0.03, -0.55, 1.12), mat_brass, bevel=0.01)
    add_box("Mirror_Glass", (0.02, 0.84, 1.98), (W / 2 - 0.05, -0.55, 1.12), mat_mirror)
    add_cylinder("Ottoman", 0.36, 0.40, (2.25, -0.55, 0.20), mat_cream, vertices=24)

    # Minimal track lighting rail + 4 spotlights
    add_box("Track_Rail", (4.6, 0.06, 0.05), (-0.1, -0.35, H - 0.22), mat_charcoal)
    for lx in (-1.9, -0.7, 0.5, 1.7):
        add_cylinder(f"Spot_{lx}", 0.065, 0.16, (lx, -0.35, H - 0.33), mat_charcoal, vertices=16)
        add_cylinder(f"SpotBulb_{lx}", 0.05, 0.03, (lx, -0.35, H - 0.415), mat_lamp, vertices=14)

    # Potted olive tree by right entrance
    add_cylinder("Plant_Pot", 0.22, 0.42, (2.72, -1.55, 0.21), mat_pot, vertices=20)
    add_cylinder("Plant_Stem", 0.026, 0.72, (2.72, -1.55, 0.74), mat_oak, vertices=10)
    for ox, oy, oz, rad in (
        (0.0, 0.0, 1.22, 0.28),
        (-0.15, 0.08, 1.06, 0.20),
        (0.15, -0.06, 1.10, 0.21),
    ):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(2.72 + ox, -1.55 + oy, oz))
        fol = bpy.context.active_object
        fol.name = f"Plant_Fol_{oz}"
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
