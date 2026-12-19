"""Generate the Passo luxury Italian footwear boutique in Blender 5.3 and export GLB.

Run headless (does not touch any open Blender GUI window):
  blender --background --python scripts/build_passo_boutique.py
"""

import math
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / "assets" / "blender" / "passo_boutique.blend"
GLB_OUT = ROOT / "frontend" / "public" / "models" / "passo-boutique.glb"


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


def make_glass_mat(name, rgba=(0.88, 0.93, 0.97, 0.25)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = 0.08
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


def add_shoe_pair(prefix, loc, mat_upper, mat_sole, rot_z=0.0):
    x, y, z = loc
    for side, dx in (("L", -0.095), ("R", 0.095)):
        # Rotate offset around Z
        ox = dx * math.cos(rot_z)
        oy = dx * math.sin(rot_z)
        # Sole
        add_box(
            f"{prefix}_{side}_sole",
            (0.095, 0.24, 0.024),
            (x + ox, y + oy, z + 0.012),
            mat_sole,
            bevel=0.008,
            rot=(0.0, 0.0, rot_z),
        )
        # Upper front
        add_box(
            f"{prefix}_{side}_upper",
            (0.088, 0.16, 0.055),
            (x + ox - 0.02 * math.sin(rot_z), y + oy + 0.02 * math.cos(rot_z), z + 0.048),
            mat_upper,
            bevel=0.016,
            rot=(0.0, 0.0, rot_z),
        )
        # Heel block
        add_box(
            f"{prefix}_{side}_heel",
            (0.082, 0.085, 0.085),
            (x + ox + 0.068 * math.sin(rot_z), y + oy - 0.068 * math.cos(rot_z), z + 0.062),
            mat_upper,
            bevel=0.014,
            rot=(0.0, 0.0, rot_z),
        )


def build():
    clear_scene()

    # Poytaxt luxury palette materials
    mat_floor = make_mat("TravertineFloor", (0.91, 0.87, 0.84, 1.0), roughness=0.45)
    mat_plinth = make_mat("PlasterWall", (0.96, 0.94, 0.92, 1.0), roughness=0.88)
    mat_navy = make_mat("NavyBrand", (0.045, 0.06, 0.10, 1.0), roughness=0.45, metallic=0.1)
    mat_copper = make_mat("CopperAccent", (0.48, 0.20, 0.14, 1.0), roughness=0.35, metallic=0.65)
    mat_oak = make_mat("WarmOak", (0.58, 0.41, 0.27, 1.0), roughness=0.58)
    mat_velvet = make_mat("VelvetCopper", (0.34, 0.12, 0.09, 1.0), roughness=0.92)
    mat_dark_leather = make_mat("DarkLeather", (0.09, 0.06, 0.05, 1.0), roughness=0.4)
    mat_cognac = make_mat("CognacLeather", (0.44, 0.19, 0.08, 1.0), roughness=0.38)
    mat_cream_shoe = make_mat("CreamLeather", (0.85, 0.79, 0.72, 1.0), roughness=0.42)
    mat_sole = make_mat("RubberSole", (0.08, 0.08, 0.09, 1.0), roughness=0.75)
    mat_brass = make_mat("BrushedBrass", (0.76, 0.60, 0.36, 1.0), roughness=0.3, metallic=0.85)
    mat_lamp = make_mat(
        "WarmLampGlow",
        (1.0, 0.92, 0.78, 1.0),
        roughness=0.2,
        emission=(1.0, 0.88, 0.68, 1.0),
        emission_strength=4.0,
    )
    mat_sign_text = make_mat(
        "SignText",
        (0.98, 0.95, 0.92, 1.0),
        roughness=0.25,
        emission=(1.0, 0.95, 0.88, 1.0),
        emission_strength=1.5,
    )
    mat_mirror = make_mat("MirrorSurface", (0.86, 0.90, 0.93, 1.0), roughness=0.05, metallic=0.95)
    mat_leaf = make_mat("OliveLeaf", (0.20, 0.33, 0.21, 1.0), roughness=0.7)
    mat_pot = make_mat("CeramicPot", (0.84, 0.77, 0.73, 1.0), roughness=0.65)
    mat_glass = make_glass_mat("StorefrontGlass")

    # Boutique dimensions: W=6.6m (X: -3.3..3.3), D=4.2m (Y: -2.1..2.1), H=3.2m
    W, D, H = 6.6, 4.2, 3.2
    wall_t = 0.16

    # Floor slab
    add_box("Floor", (W + 0.32, D + 0.32, 0.12), (0, 0, -0.06), mat_floor, bevel=0.01)

    # Back, left, right walls
    add_box("Wall_Back", (W + 0.32, wall_t, H), (0, D / 2, H / 2), mat_plinth)
    add_box("Wall_Left", (wall_t, D, H), (-W / 2 - wall_t / 2, 0, H / 2), mat_plinth)
    add_box("Wall_Right", (wall_t, D, H), (W / 2 + wall_t / 2, 0, H / 2), mat_plinth)

    # Navy storefront fascia header + copper trim line
    add_box("Fascia_Navy", (W + 0.36, 0.28, 0.62), (0, -D / 2, H - 0.31), mat_navy, bevel=0.02)
    add_box("Fascia_CopperTrim", (W + 0.38, 0.30, 0.05), (0, -D / 2, H - 0.62), mat_copper)

    # 3D extruded "PASSO" signage text on front fascia (facing -Y)
    bpy.ops.object.text_add(location=(0, -D / 2 - 0.155, H - 0.33), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Sign_PASSO"
    txt.data.body = "PASSO"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.42
    txt.data.space_character = 1.28
    txt.data.extrude = 0.025
    txt.data.materials.append(mat_sign_text)

    # Glass storefront flanking panels (wide open doorway in center)
    for side, sx in (("Left", -2.35), ("Right", 2.35)):
        add_box(f"Glass_{side}", (1.9, 0.04, H - 0.68), (sx, -D / 2, (H - 0.68) / 2), mat_glass)
        add_box(f"Frame_Top_{side}", (1.94, 0.07, 0.06), (sx, -D / 2, H - 0.68), mat_navy)
        add_box(f"Frame_Bot_{side}", (1.94, 0.07, 0.08), (sx, -D / 2, 0.04), mat_navy)

    # Back wall oak shelving display unit (3 shelves + vertical brass dividers)
    shelf_y = D / 2 - 0.28
    for sz in (0.95, 1.50, 2.05):
        add_box(f"Shelf_{sz}", (4.4, 0.40, 0.05), (0.0, shelf_y, sz), mat_oak, bevel=0.008)
    for bx in (-2.05, -0.70, 0.70, 2.05):
        add_box(f"Shelf_Post_{bx}", (0.04, 0.04, 2.35), (bx, shelf_y - 0.14, 1.18), mat_brass)

    # Display shoes on shelves (varied Italian leather colors)
    shoe_mats = [mat_dark_leather, mat_cognac, mat_cream_shoe, mat_navy]
    for si, sz in enumerate((0.975, 1.525, 2.075)):
        for xi, px in enumerate((-1.55, -0.35, 0.35, 1.55)):
            m = shoe_mats[(si + xi) % len(shoe_mats)]
            add_shoe_pair(f"ShelfShoe_{si}_{xi}", (px, shelf_y, sz), m, mat_sole, rot_z=0.18 if xi % 2 == 0 else -0.18)

    # Back wall arched accent panel behind shelves
    add_box("Back_Accent", (4.6, 0.04, 2.55), (0, D / 2 - 0.09, 1.28), mat_navy)

    # Center travertine display island plinth + hero pair
    add_box("Island_Plinth", (1.6, 0.85, 0.78), (0.2, -0.25, 0.39), mat_floor, bevel=0.02)
    add_box("Island_Trim", (1.64, 0.89, 0.04), (0.2, -0.25, 0.79), mat_copper)
    add_shoe_pair("HeroShoe_1", (-0.18, -0.25, 0.81), mat_cognac, mat_sole, rot_z=0.25)
    add_shoe_pair("HeroShoe_2", (0.58, -0.25, 0.81), mat_dark_leather, mat_sole, rot_z=-0.22)

    # Checkout counter (left side)
    add_box("Counter_Base", (1.25, 0.62, 0.92), (-2.15, 0.25, 0.46), mat_oak, bevel=0.018)
    add_box("Counter_Top", (1.30, 0.66, 0.05), (-2.15, 0.25, 0.945), mat_floor, bevel=0.01)
    add_box("Counter_Tablet", (0.28, 0.03, 0.20), (-2.05, 0.18, 1.07), mat_navy, rot=(-0.25, 0, 0.25))

    # Velvet trying bench (right side) + tall wall mirror
    add_box("Bench_Cushion", (1.35, 0.46, 0.14), (2.05, 0.25, 0.42), mat_velvet, bevel=0.04)
    for lx in (1.48, 2.62):
        for ly in (0.08, 0.42):
            add_cylinder(f"Bench_Leg_{lx}_{ly}", 0.022, 0.36, (lx, ly, 0.18), mat_navy, vertices=12)

    add_box("Mirror_Frame", (0.05, 0.95, 2.1), (W / 2 - 0.03, 0.25, 1.1), mat_brass, bevel=0.01)
    add_box("Mirror_Glass", (0.02, 0.86, 2.0), (W / 2 - 0.05, 0.25, 1.1), mat_mirror)

    # 3 hanging pendant lamps
    for px in (-1.6, 0.2, 1.8):
        add_cylinder(f"Lamp_Cord_{px}", 0.012, 0.65, (px, -0.25, H - 0.32), mat_navy, vertices=10)
        add_cylinder(f"Lamp_Shade_{px}", 0.18, 0.12, (px, -0.25, H - 0.68), mat_brass, vertices=24)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.09, location=(px, -0.25, H - 0.74))
        bulb = bpy.context.active_object
        bulb.name = f"Lamp_Bulb_{px}"
        bulb.data.materials.append(mat_lamp)

    # Potted plant by right entrance
    add_cylinder("Pot", 0.24, 0.46, (2.65, -1.52, 0.23), mat_pot, vertices=20)
    add_cylinder("Plant_Stem", 0.028, 0.72, (2.65, -1.52, 0.75), mat_oak, vertices=10)
    for ox, oy, oz, rad in (
        (0.0, 0.0, 1.24, 0.28),
        (-0.16, 0.08, 1.08, 0.20),
        (0.15, -0.06, 1.12, 0.21),
    ):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(2.65 + ox, -1.52 + oy, oz))
        fol = bpy.context.active_object
        fol.name = f"Plant_Foliage_{oz}"
        fol.data.materials.append(mat_leaf)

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
