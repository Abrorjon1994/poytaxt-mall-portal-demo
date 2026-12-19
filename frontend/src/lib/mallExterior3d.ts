import * as THREE from "three";

export interface ExteriorOptions {
  plateW: number;
  plateD: number;
  atriumW: number;
  atriumD: number;
  floorHeight: number;
}

function createBrandSignTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 176;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#181E2B";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Thin copper top/bottom hairlines
    ctx.fillStyle = "#95594A";
    ctx.fillRect(0, 0, canvas.width, 6);
    ctx.fillRect(0, canvas.height - 6, canvas.width, 6);

    ctx.font = '600 92px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255, 224, 178, 0.45)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#FCF4E6";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addTree(parent: THREE.Group, x: number, z: number, scale = 1.0) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#5C3D2E", roughness: 0.9 });
  const leafDark = new THREE.MeshStandardMaterial({ color: "#3A5F36", roughness: 0.85 });
  const leafMid = new THREE.MeshStandardMaterial({ color: "#4D7A43", roughness: 0.85 });
  const leafLight = new THREE.MeshStandardMaterial({ color: "#689658", roughness: 0.85 });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.2 * scale, 1.8 * scale, 8),
    trunkMat
  );
  trunk.position.set(x, 0.9 * scale, z);
  trunk.castShadow = true;
  parent.add(trunk);

  const puffs: Array<[number, number, number, number, THREE.Material]> = [
    [0, 2.55, 0, 1.05, leafMid],
    [-0.65, 2.25, 0.35, 0.78, leafDark],
    [0.62, 2.30, -0.25, 0.82, leafLight],
    [0.25, 3.05, 0.28, 0.72, leafLight],
    [-0.28, 2.95, -0.32, 0.70, leafDark],
    [0.05, 2.15, -0.60, 0.68, leafMid],
  ];
  for (const [ox, oy, oz, r, m] of puffs) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), m);
    crown.position.set(x + ox * scale, oy * scale, z + oz * scale);
    crown.castShadow = true;
    parent.add(crown);
  }
}

function addPlanterBed(
  parent: THREE.Group,
  cx: number,
  cz: number,
  w: number,
  d: number,
  withBenchSide: 1 | -1
) {
  const stoneMat = new THREE.MeshStandardMaterial({ color: "#E8E0DA", roughness: 0.7 });
  const soilMat = new THREE.MeshStandardMaterial({ color: "#4A3A2E", roughness: 0.95 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: "#4F7942", roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: "#9C6B43", roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: "#1A212F", roughness: 0.4, metalness: 0.6 });

  const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d), stoneMat);
  curb.position.set(cx, 0.21, cz);
  curb.receiveShadow = true;
  curb.castShadow = true;
  parent.add(curb);

  const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.36, 0.44, d - 0.36), soilMat);
  soil.position.set(cx, 0.22, cz);
  parent.add(soil);

  // Two lush stylized trees + low shrubs
  addTree(parent, cx - w * 0.22, cz - 0.15, 1.05);
  addTree(parent, cx + w * 0.20, cz + 0.15, 0.85);
  for (let i = 0; i < 9; i++) {
    const sx = cx - w * 0.38 + (i / 8) * (w * 0.76);
    const sz = cz + (i % 2 === 0 ? 0.8 : -0.75);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + (i % 3) * 0.08, 1), shrubMat);
    bush.position.set(sx, 0.58, sz);
    parent.add(bush);
  }

  // Timber bench facing the plaza
  const bx = cx + withBenchSide * (w / 2 + 0.55);
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 2.8), woodMat);
  benchTop.position.set(bx, 0.48, cz);
  benchTop.castShadow = true;
  const legA = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.12), legMat);
  legA.position.set(bx, 0.22, cz - 1.1);
  const legB = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.12), legMat);
  legB.position.set(bx, 0.22, cz + 1.1);
  parent.add(benchTop, legA, legB);
}

/**
 * Builds the architectural POYTAXT exterior facade shell (ivory piers, copper louver fins,
 * tinted curtain walls, cantilevered entrance awning, glass atrium skylight roof,
 * rooftop solar/HVAC units, landscaped entrance plaza, fountain, trees & bollard lamps).
 */
export function buildMallExterior({
  plateW,
  plateD,
  atriumW,
  atriumD,
  floorHeight,
}: ExteriorOptions): {
  group: THREE.Group;
  disposables: THREE.Texture[];
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
} {
  const group = new THREE.Group();
  const disposables: THREE.Texture[] = [];

  const totalH = floorHeight * 3;
  const halfW = plateW / 2;
  const halfD = plateD / 2;
  const entranceW = atriumW;

  // Luxury POYTAXT architectural palette
  const ivoryMat = new THREE.MeshStandardMaterial({ color: "#F4EFEA", roughness: 0.72 });
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: "#1A212F", roughness: 0.38, metalness: 0.35 });
  const louverMat = new THREE.MeshStandardMaterial({ color: "#B8845A", roughness: 0.52, metalness: 0.18 });
  const copperMat = new THREE.MeshStandardMaterial({ color: "#95594A", roughness: 0.38, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#7BA5BC",
    transparent: true,
    opacity: 0.34,
    roughness: 0.10,
    metalness: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const skylightGlassMat = new THREE.MeshStandardMaterial({
    color: "#8EB4CA",
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: "#FFF3D6",
    emissive: "#FFCF86",
    emissiveIntensity: 1.5,
  });

  // 1) Horizontal slab cornice bands wrapping all 4 edges at every floor + roof parapet
  for (let f = 1; f <= 3; f++) {
    const y = f * floorHeight;
    const bandH = f === 3 ? 0.85 : 0.42;
    const northB = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.9, bandH, 0.55), ivoryMat);
    northB.position.set(0, y, -halfD - 0.12);
    const southB = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.9, bandH, 0.55), ivoryMat);
    southB.position.set(0, y, halfD + 0.12);
    const westB = new THREE.Mesh(new THREE.BoxGeometry(0.55, bandH, plateD + 0.9), ivoryMat);
    westB.position.set(-halfW - 0.12, y, 0);
    const eastB = new THREE.Mesh(new THREE.BoxGeometry(0.55, bandH, plateD + 0.9), ivoryMat);
    eastB.position.set(halfW + 0.12, y, 0);
    group.add(northB, southB, westB, eastB);
  }

  // 2) Full-height architectural corner & bay piers
  const pierGeo = new THREE.BoxGeometry(0.85, totalH + 0.7, 0.85);
  const pierXs = [-halfW, -entranceW / 2 - 0.4, entranceW / 2 + 0.4, halfW];
  for (const px of pierXs) {
    const fPier = new THREE.Mesh(pierGeo, ivoryMat);
    fPier.position.set(px, totalH / 2 + 0.2, halfD + 0.12);
    fPier.castShadow = true;
    const bPier = new THREE.Mesh(pierGeo, ivoryMat);
    bPier.position.set(px, totalH / 2 + 0.2, -halfD - 0.12);
    bPier.castShadow = true;
    group.add(fPier, bPier);
  }

  // 3) Side curtain walls (West & East) with vertical copper/timber louver fins
  for (const side of [-1, 1]) {
    const sx = side * (halfW + 0.08);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, totalH, plateD - 0.6), glassMat);
    sideGlass.position.set(sx, totalH / 2, 0);
    group.add(sideGlass);

    for (let iz = -3; iz <= 3; iz++) {
      const pz = iz * (plateD / 7.2);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, totalH + 0.5, 0.45), ivoryMat);
      col.position.set(sx + side * 0.14, totalH / 2 + 0.15, pz);
      col.castShadow = true;
      group.add(col);

      if (iz < 3) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, totalH - 0.2, 0.22), louverMat);
        fin.position.set(sx + side * 0.26, totalH / 2, pz + plateD / 14.4);
        group.add(fin);
      }
    }
  }

  // 4) Back curtain wall (-Z)
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(plateW - 0.8, totalH, 0.12), glassMat);
  backGlass.position.set(0, totalH / 2, -halfD - 0.08);
  group.add(backGlass);

  // 5) Front grand facade (+Z): side glass wings with vertical wood/copper louver screens
  const wingW = (plateW - entranceW) / 2 - 0.4;
  for (const side of [-1, 1]) {
    const wx = side * (entranceW / 2 + 0.4 + wingW / 2);
    const wingGlass = new THREE.Mesh(new THREE.BoxGeometry(wingW, totalH, 0.12), glassMat);
    wingGlass.position.set(wx, totalH / 2, halfD + 0.08);
    group.add(wingGlass);

    // Architectural vertical louver fins on flanking bays
    const finCount = 8;
    for (let f = 0; f < 3; f++) {
      const fy = f * floorHeight + floorHeight / 2;
      for (let i = 0; i < finCount; i++) {
        const fx = wx - wingW * 0.42 + (i / (finCount - 1)) * (wingW * 0.84);
        if (Math.abs(fx - wx) < wingW * 0.16) continue; // keep center window clear!
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, floorHeight - 0.45, 0.42), louverMat);
        fin.position.set(fx, fy, halfD + 0.26);
        fin.castShadow = true;
        group.add(fin);
      }
    }
  }

  // 6) Center grand glass curtain wall ABOVE the doorway + openable automatic sliding glass doors
  const doorH = 3.25;
  const doorOpenW = 5.6;
  const upperGlassH = totalH - 1.2 - doorH;
  const centerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(entranceW, upperGlassH, 0.12),
    glassMat
  );
  centerGlass.position.set(0, doorH + upperGlassH / 2, halfD + 0.05);
  group.add(centerGlass);

  // Flanking ground-floor fixed sidelight glass on left & right of the wide central doorway
  const sidelightW = Math.max((entranceW - doorOpenW) / 2, 0.4);
  for (const side of [-1, 1]) {
    const sx = side * (doorOpenW / 2 + sidelightW / 2);
    const sidePane = new THREE.Mesh(new THREE.BoxGeometry(sidelightW, doorH, 0.10), glassMat);
    sidePane.position.set(sx, doorH / 2, halfD + 0.05);
    group.add(sidePane);
  }

  // Mullion grid ABOVE doorway (keeps the entrance itself 100% unobstructed!)
  for (let i = -2; i <= 2; i++) {
    const mx = i * (entranceW / 5);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, upperGlassH, 0.22), trimDarkMat);
    mullion.position.set(mx, doorH + upperGlassH / 2, halfD + 0.12);
    group.add(mullion);
  }
  for (let f = 1; f <= 2; f++) {
    const transom = new THREE.Mesh(new THREE.BoxGeometry(entranceW, 0.14, 0.22), trimDarkMat);
    transom.position.set(0, f * floorHeight, halfD + 0.12);
    group.add(transom);
  }

  // Architectural doorway frame header + vertical jambs
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(doorOpenW + 0.36, 0.18, 0.26), trimDarkMat);
  doorHeader.position.set(0, doorH, halfD + 0.10);
  group.add(doorHeader);
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, doorH, 0.24), trimDarkMat);
    jamb.position.set(side * (doorOpenW / 2 + 0.08), doorH / 2, halfD + 0.10);
    group.add(jamb);
  }

  // Two real automatic sliding glass doors (animated open when the drone approaches)
  const doorLeafMat = new THREE.MeshStandardMaterial({
    color: "#B4D4E6",
    transparent: true,
    opacity: 0.42,
    roughness: 0.06,
    metalness: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const leafW = doorOpenW / 2 - 0.04;
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(leafW, doorH - 0.12, 0.08), doorLeafMat);
  leftDoor.position.set(-leafW / 2 - 0.02, (doorH - 0.12) / 2, halfD + 0.08);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(leafW, doorH - 0.12, 0.08), doorLeafMat);
  rightDoor.position.set(leafW / 2 + 0.02, (doorH - 0.12) / 2, halfD + 0.08);

  // Subtle vertical copper pull handles on each sliding door leaf
  const handleGeo = new THREE.BoxGeometry(0.06, 0.85, 0.14);
  const leftHandle = new THREE.Mesh(handleGeo, copperMat);
  leftHandle.position.set(leafW / 2 - 0.22, 0.0, 0.0);
  leftDoor.add(leftHandle);
  const rightHandle = new THREE.Mesh(handleGeo, copperMat);
  rightHandle.position.set(-leafW / 2 + 0.22, 0.0, 0.0);
  rightDoor.add(rightHandle);

  group.add(leftDoor, rightDoor);

  // Side louver flanks framing the main entrance sign
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const lx = side * (entranceW / 2 - 0.25 - i * 0.24);
      const tallFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, totalH - 1.8, 0.38), louverMat);
      tallFin.position.set(lx, (totalH - 1.8) / 2, halfD + 0.24);
      group.add(tallFin);
    }
  }

  // 7) Grand POYTAXT crown fascia sign above entrance curtain wall
  const signTex = createBrandSignTexture("POYTAXT MALL");
  disposables.push(signTex);
  const fasciaBox = new THREE.Mesh(
    new THREE.BoxGeometry(entranceW + 0.6, 1.9, 0.52),
    trimDarkMat
  );
  fasciaBox.position.set(0, totalH - 0.72, halfD + 0.34);
  fasciaBox.castShadow = true;
  group.add(fasciaBox);

  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(entranceW - 0.2, 1.65),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signPlane.position.set(0, totalH - 0.72, halfD + 0.61);
  group.add(signPlane);

  // 8) Cantilevered main entrance canopy / awning with warm soffit glow
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(entranceW + 0.4, 0.42, 3.6), trimDarkMat);
  canopy.position.set(0, 3.55, halfD + 1.85);
  canopy.castShadow = true;
  const canopyEdge = new THREE.Mesh(new THREE.BoxGeometry(entranceW + 0.42, 0.08, 0.14), copperMat);
  canopyEdge.position.set(0, 3.35, halfD + 3.62);
  const canopyLight = new THREE.Mesh(new THREE.BoxGeometry(entranceW - 0.6, 0.06, 0.18), glowMat);
  canopyLight.position.set(0, 3.32, halfD + 2.8);
  group.add(canopy, canopyEdge, canopyLight);

  // Entrance side columns supporting canopy
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.55, 0.45), louverMat);
    col.position.set(side * (entranceW / 2 - 0.15), 1.77, halfD + 3.35);
    col.castShadow = true;
    group.add(col);
  }

  // 9) Rooftop decks over left & right wings + glazed skylight roof over central atrium
  const roofY = totalH + 0.42;
  const roofSideW = (plateW - atriumW) / 2 + 0.4;
  for (const side of [-1, 1]) {
    const rx = side * (atriumW / 2 + roofSideW / 2 - 0.1);
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(roofSideW, 0.36, plateD + 0.8), ivoryMat);
    wingRoof.position.set(rx, roofY, 0);
    wingRoof.receiveShadow = true;
    wingRoof.castShadow = true;
    group.add(wingRoof);

    // 3 sleek solar / HVAC skylight units per wing roof
    for (let u = -1; u <= 1; u++) {
      const unitBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 2.2), ivoryMat);
      unitBase.position.set(rx, roofY + 0.42, u * 5.2);
      const solarTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.08, 1.8),
        new THREE.MeshStandardMaterial({ color: "#1E293B", roughness: 0.25, metalness: 0.7 })
      );
      solarTop.position.set(rx, roofY + 0.72, u * 5.2);
      group.add(unitBase, solarTop);
    }
  }

  // Glass atrium skylight roof with steel grid mullions
  const skyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(atriumW + 0.2, 0.14, plateD + 0.4),
    skylightGlassMat
  );
  skyGlass.position.set(0, roofY + 0.06, 0);
  group.add(skyGlass);

  for (let ix = -2; ix <= 2; ix++) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.24, plateD + 0.4),
      trimDarkMat
    );
    beam.position.set(ix * (atriumW / 4), roofY + 0.1, 0);
    group.add(beam);
  }
  for (let iz = -4; iz <= 4; iz++) {
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(atriumW + 0.2, 0.22, 0.14),
      trimDarkMat
    );
    cross.position.set(0, roofY + 0.1, iz * (plateD / 8.2));
    group.add(cross);
  }

  // 10) Landscaped entrance plaza extending forward (+Z)
  const plazaD = 8.4;
  const plazaZ = halfD + plazaD / 2 + 0.15;
  const plazaMat = new THREE.MeshStandardMaterial({ color: "#EDE6E0", roughness: 0.85 });
  const plazaWalkMat = new THREE.MeshStandardMaterial({ color: "#DFD3C8", roughness: 0.78 });

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(plateW + 1.4, 0.28, plazaD), plazaMat);
  plaza.position.set(0, -0.14, plazaZ);
  plaza.receiveShadow = true;
  group.add(plaza);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(entranceW * 0.78, 0.30, plazaD - 0.8), plazaWalkMat);
  walkway.position.set(0, -0.13, plazaZ - 0.2);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Left & Right landscaped planter beds with trees & benches (clear spacing from fountain!)
  addPlanterBed(group, -halfW + 3.5, halfD + 4.4, 6.4, 4.2, 1);
  addPlanterBed(group, halfW - 3.8, halfD + 4.4, 7.2, 4.2, -1);

  // Decorative blue fountain on left edge of plaza (shifted cleanly clear of left bench)
  const fx = -entranceW / 2 - 2.35;
  const fz = halfD + 6.45;
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.25, 0.42, 32),
    new THREE.MeshStandardMaterial({ color: "#ECE6E0", roughness: 0.6 })
  );
  basin.position.set(fx, 0.21, fz);
  basin.castShadow = true;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.85, 1.85, 0.12, 32),
    new THREE.MeshStandardMaterial({
      color: "#57B2D6",
      emissive: "#2B7A9E",
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.2,
    })
  );
  water.position.set(fx, 0.38, fz);
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: "#F1ECE6", roughness: 0.5 })
  );
  spout.position.set(fx, 0.62, fz);
  group.add(basin, water, spout);

  // Outdoor cafe seating on right side of plaza
  const tx = entranceW / 2 + 2.2;
  const tz = halfD + 5.2;
  const cafeTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.08, 20),
    louverMat
  );
  cafeTable.position.set(tx, 0.78, tz);
  const cafeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 0.74, 12), trimDarkMat);
  cafeStem.position.set(tx, 0.37, tz);
  group.add(cafeTable, cafeStem);
  for (const sx of [-1.0, 1.0]) {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.30, 0.48, 16),
      new THREE.MeshStandardMaterial({ color: "#68928C", roughness: 0.8 })
    );
    stool.position.set(tx + sx, 0.24, tz + 0.15);
    group.add(stool);
  }

  // 4 warm bollard lamps framing the entrance walkway
  for (const lx of [-entranceW * 0.36, entranceW * 0.36]) {
    for (const lz of [halfD + 4.0, halfD + 6.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 10), trimDarkMat);
      post.position.set(lx, 0.52, lz);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 10), glowMat);
      lamp.position.set(lx, 1.12, lz);
      group.add(post, lamp);
    }
  }

  return { group, disposables, leftDoor, rightDoor };
}
