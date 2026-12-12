import * as THREE from "three";

const BOX = new THREE.BoxGeometry(1, 1, 1);
const BEAM = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
const CYLINDER_8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const UNIT_SPHERE = new THREE.SphereGeometry(1, 8, 6);

function addBox(
  parent, width, height, depth, x, y, z, material,
  rotationY = 0, rotationX = 0, rotationZ = 0, castsShadow = true
) {
  const mesh = new THREE.Mesh(BOX, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  mesh.rotation.set(rotationX, rotationY, rotationZ);
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, radius, height, x, y, z, material, sides = 8) {
  const mesh = new THREE.Mesh(
    sides === 8 ? CYLINDER_8 : BEAM,
    material
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(radius * 2, height, radius * 2);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBeam(parent, start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const mesh = new THREE.Mesh(BEAM, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.scale.set(radius * 2, direction.length(), radius * 2);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSphere(parent, radius, x, y, z, material) {
  const mesh = new THREE.Mesh(UNIT_SPHERE, material);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(radius);
  parent.add(mesh);
  return mesh;
}

function addBoxCollider(colliders, x, z, width, depth, options = {}) {
  colliders.push({
    type: "box",
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
    ...options
  });
}

function addCircleCollider(colliders, x, z, radius, options = {}) {
  colliders.push({
    type: "circle",
    x,
    z,
    radius,
    ...options
  });
}

function makeRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function createMaterials() {
  return {
    ground: new THREE.MeshStandardMaterial({
      color: 0x2e3a35,
      roughness: 0.98,
      metalness: 0.04
    }),
    path: new THREE.MeshStandardMaterial({
      color: 0x7c7866,
      roughness: 0.94
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0x64706a,
      roughness: 0.88
    }),
    paleConcrete: new THREE.MeshStandardMaterial({
      color: 0x82877d,
      roughness: 0.85
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x283633,
      roughness: 0.72,
      metalness: 0.46
    }),
    metal: new THREE.MeshStandardMaterial({
      color: 0x5a6b66,
      roughness: 0.56,
      metalness: 0.58
    }),
    rust: new THREE.MeshStandardMaterial({
      color: 0x8c684b,
      roughness: 0.84,
      metalness: 0.24
    }),
    energy: new THREE.MeshStandardMaterial({
      color: 0x8ff7e9,
      emissive: 0x25bcb1,
      emissiveIntensity: 2.3,
      roughness: 0.3
    })
  };
}

function buildFactoryShell(scene, materials, x, z, width, depth, height, variant, colliders, cityLights) {
  const { concrete, paleConcrete, darkMetal, rust } = materials;
  addBox(scene, width + 1.2, 0.55, depth + 1.2, x, 0.28, z, darkMetal);
  if (colliders) {
    addBoxCollider(colliders, x, z, width + 1.2, depth + 1.2);
  }

  const cornerX = width / 2 - 0.55;
  const cornerZ = depth / 2 - 0.55;
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      const columnHeight = height * (sideX === 1 && variant % 2 ? 0.68 : 1);
      addBox(
        scene, 1.1, columnHeight, 1.1,
        x + sideX * cornerX, columnHeight / 2 + 0.5, z + sideZ * cornerZ,
        sideX === sideZ ? paleConcrete : concrete
      );
    }
  }

  addBox(scene, width + 0.8, 0.8, 1.1, x, height + 0.2, z, concrete);
  addBox(
    scene, 1, height * 0.58, depth * 0.7,
    x - width * 0.46, height * 0.34 + 0.35, z + depth * 0.12,
    variant % 2 ? paleConcrete : concrete
  );
  addBox(
    scene, width * 0.74, height * 0.44, 0.65,
    x + width * 0.1, height * 0.4 + 0.35, z + depth * 0.46,
    darkMetal
  );

  const roofX = x + (variant % 2 ? width * 0.2 : -width * 0.18);
  addBox(
    scene, width * 0.62, 0.65, depth * 0.48,
    roofX, height + 0.65, z - depth * 0.12, rust,
    variant % 2 ? -0.08 : 0.12, 0, variant % 2 ? 0.04 : -0.06
  );
  addBeam(
    scene,
    new THREE.Vector3(x - width * 0.2, 1.1, z - depth * 0.35),
    new THREE.Vector3(x + width * 0.46, height * 0.74, z - depth * 0.35),
    0.3,
    darkMetal
  );

  for (let pipeIndex = 0; pipeIndex < 2; pipeIndex += 1) {
    const pipeX = x + width * 0.38 + pipeIndex * 0.55;
    addBeam(
      scene,
      new THREE.Vector3(pipeX, 0.8, z - depth * 0.55),
      new THREE.Vector3(pipeX, height * 0.62, z - depth * 0.55),
      0.16,
      rust
    );
    addBeam(
      scene,
      new THREE.Vector3(pipeX, height * 0.62, z - depth * 0.55),
      new THREE.Vector3(pipeX + 2.2, height * 0.62, z - depth * 0.55),
      0.16,
      rust
    );
  }

  if (cityLights) {
    const windowStrip = addBox(
      scene, width * 0.58, 0.28, 0.14,
      x + width * 0.08, height * 0.44 + 0.35, z + depth * 0.49,
      cityLights.material, 0, 0, 0, false
    );
    windowStrip.visible = false;
    cityLights.meshes.push(windowStrip);

    const roofBeacon = addSphere(
      scene, 0.42,
      x + (variant % 2 ? -width * 0.25 : width * 0.25), height + 0.95, z,
      cityLights.material
    );
    roofBeacon.visible = false;
    cityLights.meshes.push(roofBeacon);

    const sideTrim = addBox(
      scene, 0.22, height * 0.72, 0.22,
      x + (variant % 2 ? -width * 0.46 : width * 0.46), height * 0.42 + 0.35, z + depth * 0.49,
      cityLights.material, 0, 0, 0, false
    );
    sideTrim.visible = false;
    cityLights.meshes.push(sideTrim);
  }
}

function buildGenerator(scene, materials, x, z, withGlow, colliders) {
  const { darkMetal, metal, rust, energy } = materials;
  const generator = new THREE.Group();
  generator.position.set(x, 0, z);
  scene.add(generator);
  if (colliders) {
    addBoxCollider(colliders, x, z, 3.5, 3.1);
  }

  addBox(generator, 3.5, 0.5, 3.1, 0, 0.25, 0, darkMetal);
  addBox(generator, 2.8, 0.28, 2.5, 0, 0.64, 0, rust);
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.38, 2.4, 8),
    metal
  );
  housing.position.y = 1.98;
  housing.castShadow = true;
  generator.add(housing);
  addCylinder(generator, 1.12, 0.3, 0, 3.32, 0, darkMetal);
  addCylinder(generator, 0.72, 0.18, 0, 3.55, 0, rust);

  for (const side of [-1, 1]) {
    addBox(generator, 0.28, 1.9, 0.62, side * 1.15, 2, 0, darkMetal);
    addBeam(
      generator,
      new THREE.Vector3(side * 1.45, 0.45, 0.9),
      new THREE.Vector3(side * 1.45, 0.45, 2.7),
      0.13,
      rust
    );
  }

  addSphere(generator, 0.38, 0, 2.05, -1.12, energy);
  addBox(generator, 0.55, 0.16, 0.12, 0, 2.05, -1.46, darkMetal);
  if (withGlow) {
    // Emissive sphere already provides landmark glow without extra shader PointLight cost.
  }
}

function buildTower(scene, materials, x, z, height, lean, colliders) {
  const { darkMetal, metal, rust } = materials;
  if (colliders) {
    addBoxCollider(colliders, x, z, 3.6, 3.6);
  }
  const foot = 1.8;
  const top = 0.8;
  const leanX = lean * height * 0.12;
  const corners = [
    [-1, -1], [1, -1], [-1, 1], [1, 1]
  ];

  for (const [sideX, sideZ] of corners) {
    const lower = new THREE.Vector3(x + sideX * foot, 0.2, z + sideZ * foot);
    const upper = new THREE.Vector3(
      x + leanX + sideX * top, height, z + sideZ * top
    );
    addBeam(scene, lower, upper, 0.18, darkMetal);
    addBeam(
      scene,
      new THREE.Vector3(x + sideX * foot, height * 0.52, z + sideZ * foot),
      new THREE.Vector3(x + leanX + sideX * top, height * 0.52, z + sideZ * top),
      0.11,
      rust
    );
  }

  for (const level of [0.28, 0.53, 0.78]) {
    const y = height * level;
    const width = THREE.MathUtils.lerp(foot, top, level);
    addBeam(
      scene,
      new THREE.Vector3(x + leanX * level - width, y, z),
      new THREE.Vector3(x + leanX * level + width, y, z),
      0.13,
      metal
    );
    addBeam(
      scene,
      new THREE.Vector3(x + leanX * level, y, z - width),
      new THREE.Vector3(x + leanX * level, y, z + width),
      0.13,
      metal
    );
  }

  addBeam(
    scene,
    new THREE.Vector3(x + leanX - 0.8, height, z),
    new THREE.Vector3(x + leanX + 0.8, height, z),
    0.2,
    rust
  );
  addSphere(scene, 0.32, x + leanX, height + 0.2, z, materials.energy);
}

function addRubbleInstances(scene, materials, random, colliders) {
  const patches = [
    [-42, -27, 12], [39, -12, 11], [-51, 15, 13], [47, 33, 12],
    [-46, 49, 12], [52, 68, 12], [-38, 83, 10], [39, 97, 9]
  ];
  const rocks = [];
  const metalScrap = [];
  const pipes = [];

  for (const [centerX, centerZ, count] of patches) {
    for (let index = 0; index < count; index += 1) {
      const x = centerX + (random() - 0.5) * 16;
      const z = centerZ + (random() - 0.5) * 15;
      const size = 0.45 + random() * 1.15;

      if (random() > 0.52) {
        rocks.push({
          x, y: size * 0.45, z, size,
          rotation: [random() * 0.3, random() * Math.PI, random() * 0.22],
          shade: random()
        });
        if (colliders && size >= 0.9) {
          addCircleCollider(colliders, x, z, size * 0.85);
        }
      } else {
        metalScrap.push({
          x, y: size * 0.3, z, size,
          rotation: [random() * 0.16, random() * Math.PI, random() * 0.12],
          shade: random()
        });
        if (colliders && size >= 0.9) {
          addCircleCollider(colliders, x, z, size * 0.75);
        }
        if (index % 3 === 0) {
          pipes.push({
            x: x + size * 0.5,
            y: 0.24,
            z: z + (random() - 0.5) * 1.2,
            length: 1.4 + random() * 2.8,
            rotation: random() * Math.PI
          });
        }
      }
    }
  }

  function instanceColor(shade, low, high) {
    return new THREE.Color(low).lerp(new THREE.Color(high), shade * 0.55);
  }

  function createInstances(geometry, material, entries, makeTransform, colorRange) {
    const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
    const dummy = new THREE.Object3D();
    entries.forEach((entry, index) => {
      makeTransform(entry, dummy);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      if (colorRange) {
        mesh.setColorAt(
          index,
          instanceColor(entry.shade, colorRange[0], colorRange[1])
        );
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }

  const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.96
  });
  const scrapGeometry = new THREE.BoxGeometry(1.7, 0.55, 1);
  const scrapMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.28
  });
  const pipeGeometry = new THREE.CylinderGeometry(0.12, 0.12, 1, 7);

  createInstances(
    rockGeometry,
    rockMaterial,
    rocks,
    (rock, object) => {
      object.position.set(rock.x, rock.y, rock.z);
      object.rotation.set(...rock.rotation);
      object.scale.setScalar(rock.size);
    },
    [0x424c48, 0x89887a]
  );
  createInstances(
    scrapGeometry,
    scrapMaterial,
    metalScrap,
    (scrap, object) => {
      object.position.set(scrap.x, scrap.y, scrap.z);
      object.rotation.set(...scrap.rotation);
      object.scale.set(scrap.size, scrap.size, scrap.size);
    },
    [0x493c34, 0x9a6d4b]
  );
  createInstances(
    pipeGeometry,
    materials.darkMetal,
    pipes,
    (pipe, object) => {
      object.position.set(pipe.x, pipe.y, pipe.z);
      object.rotation.set(0, pipe.rotation, Math.PI / 2);
      object.scale.set(1, pipe.length, 1);
    }
  );
}

function buildResidentialDistrict(scene, materials, colliders, timelineProps, addRoadBranch) {
  const { concrete, paleConcrete, darkMetal, metal, rust } = materials;

  addRoadBranch([
    { x: 0, z: -9.6 },
    { x: 0, z: -28 }
  ], 10);
  addRoadBranch([
    { x: -34, z: -28 },
    { x: 0, z: -28 },
    { x: 34, z: -28 }
  ], 9);

  const buildings = [
    [-22, -42, 11, 9, 10, concrete],
    [0, -44, 13, 9, 12, paleConcrete],
    [22, -42, 11, 9, 9, concrete],
    [-34, -16, 9, 8, 7, rust],
    [26, -16, 10, 8, 8, paleConcrete]
  ];
  const gardenMat = new THREE.MeshStandardMaterial({ color: 0x457d52, roughness: 0.92 });
  for (const [bx, bz, bw, bd, bh, mat] of buildings) {
    addBox(scene, bw, bh, bd, bx, bh * 0.5, bz, mat);
    addBox(scene, bw + 0.6, 0.5, bd + 0.6, bx, bh + 0.25, bz, darkMetal);
    if (colliders) {
      addBoxCollider(colliders, bx, bz, bw + 0.6, bd + 0.6);
    }
    if (bh >= 9) {
      const garden = addBox(scene, bw * 0.6, 0.3, bd * 0.6, bx, bh + 0.65, bz, gardenMat, 0, 0, 0, false);
      timelineProps.futureOnly.push(garden);
    }
  }

  // Accessible small maintenance shop at (-18, -18) with open doorway facing +Z.
  addBox(scene, 6, 0.14, 5, -18, 0.07, -18, darkMetal, 0, 0, 0, false);
  addBox(scene, 6, 2.8, 0.45, -18, 1.4, -20.3, concrete);
  addBox(scene, 0.45, 2.8, 4.6, -20.8, 1.4, -18, paleConcrete);
  addBox(scene, 0.45, 2.8, 4.6, -15.2, 1.4, -18, paleConcrete);
  addBox(scene, 6.2, 0.35, 5.2, -18, 2.95, -18, rust);
  if (colliders) {
    addBoxCollider(colliders, -18, -20.3, 6, 0.45);
    addBoxCollider(colliders, -20.8, -18, 0.45, 4.6);
    addBoxCollider(colliders, -15.2, -18, 0.45, 4.6);
  }

  for (const [vx, vz, vrot] of [[-12, -24, 0.25], [14, -32, -0.35]]) {
    addBox(scene, 2.1, 0.9, 3.8, vx, 0.5, vz, rust, vrot);
    addBox(scene, 1.7, 0.6, 1.8, vx, 1.2, vz, metal, vrot);
    if (colliders) {
      addBoxCollider(colliders, vx, vz, 2.4, 3.8);
    }
  }

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffd599,
    emissive: 0xe69c3e,
    emissiveIntensity: 1.5,
    roughness: 0.3
  });
  for (const lx of [-24, -8, 8, 24]) {
    addCylinder(scene, 0.09, 3.8, lx, 1.9, -23.2, darkMetal);
    const bulb = addSphere(scene, 0.2, lx, 3.9, -23.2, lampMat);
    timelineProps.pastOnly.push(bulb);
  }
}

function buildResearchDistrict(scene, materials, colliders, timelineProps, addRoadBranch) {
  const { concrete, paleConcrete, darkMetal, metal, rust, energy } = materials;

  addRoadBranch([
    { x: -34, z: -28 },
    { x: -58, z: -20 },
    { x: -74, z: -16 }
  ], 8);

  // Chrono Anchor Research Laboratory (-56, -28).
  addBox(scene, 14, 7.5, 11, -56, 3.75, -28, paleConcrete);
  addBox(scene, 14.8, 0.6, 11.8, -56, 7.8, -28, darkMetal);
  addSphere(scene, 1.4, -56, 9.2, -28, energy);
  if (colliders) {
    addBoxCollider(colliders, -56, -28, 14.4, 11.4);
  }

  // Robotics Development Facility (-74, -8).
  addBox(scene, 12, 6.2, 10, -74, 3.1, -8, concrete);
  addBox(scene, 12.6, 0.5, 10.6, -74, 6.4, -8, rust);
  if (colliders) {
    addBoxCollider(colliders, -74, -8, 12.4, 10.4);
  }

  // Secured Entrance to The Origin's Central Facility (-86, -24).
  addBox(scene, 4, 12, 16, -86, 6, -24, darkMetal);
  addBox(scene, 1.2, 6.5, 6.5, -83.6, 3.25, -24, metal);
  addSphere(scene, 0.85, -82.8, 5.2, -24, energy);
  if (colliders) {
    addBoxCollider(colliders, -86, -24, 4.4, 16);
  }

  const labActiveGlow = addBox(scene, 8, 0.28, 0.14, -56, 4.5, -22.4, energy, 0, 0, 0, false);
  timelineProps.pastOnly.push(labActiveGlow);
}

function buildNatureRecoveryDistrict(scene, materials, colliders, timelineProps, addRoadBranch) {
  const { concrete, darkMetal, rust } = materials;
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x457d52, roughness: 0.92 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b8fa3,
    emissive: 0x164c59,
    emissiveIntensity: 0.5,
    roughness: 0.2
  });

  addRoadBranch([
    { x: 34, z: -28 },
    { x: 58, z: -20 },
    { x: 74, z: -14 }
  ], 8);

  addCylinder(scene, 5.5, 0.06, 56, 0.03, -28, waterMat, 12);

  addCylinder(scene, 0.28, 3.6, 65, 1.8, -32, darkMetal);
  addCylinder(scene, 0.28, 3.6, 71, 1.8, -32, darkMetal);
  const intactRoof = addBox(scene, 8, 0.35, 6, 68, 3.7, -32, concrete);
  timelineProps.pastOnly.push(intactRoof);

  const giantParkTree = new THREE.Group();
  giantParkTree.position.set(68, 0, -32);
  addCylinder(giantParkTree, 0.95, 7.5, 0, 3.75, 0, rust);
  addSphere(giantParkTree, 4.2, 0, 8.2, 0, foliageMat);
  addSphere(giantParkTree, 2.8, -2.5, 6.8, 1.5, foliageMat);
  scene.add(giantParkTree);
  timelineProps.futureOnly.push(giantParkTree);
  if (colliders) {
    addCircleCollider(colliders, 68, -32, 1.1);
  }

  for (const [tx, tz, ts] of [[44, -14, 1.8], [50, -34, 2.2], [76, -24, 2.4], [62, -8, 1.9]]) {
    addCylinder(scene, 0.35, ts * 2, tx, ts, tz, rust);
    addSphere(scene, ts * 1.1, tx, ts * 2.2, tz, foliageMat);
    if (colliders) {
      addCircleCollider(colliders, tx, tz, 0.55);
    }
  }
}

function buildPlayerHouse(scene, materials, colliders, cityLights) {
  const { concrete, paleConcrete, darkMetal, metal, rust } = materials;
  const house = new THREE.Group();
  house.position.set(0, 0, -12.5);
  scene.add(house);

  // Walkable floor slab (no collider).
  addBox(house, 7.4, 0.16, 5.8, 0, 0.08, 0, darkMetal, 0, 0, 0, false);

  // Back, left, right, and split front walls leaving a 2.6-unit open doorway at +Z.
  addBox(house, 7.4, 3.1, 0.5, 0, 1.63, -2.65, concrete);
  addBox(house, 0.5, 3.1, 5.3, -3.45, 1.63, 0, paleConcrete);
  addBox(house, 0.5, 3.1, 5.3, 3.45, 1.63, 0, paleConcrete);
  addBox(house, 2.1, 3.1, 0.5, -2.4, 1.63, 2.65, concrete);
  addBox(house, 2.1, 3.1, 0.5, 2.4, 1.63, 2.65, concrete);
  addBox(house, 2.8, 0.55, 0.5, 0, 2.9, 2.65, darkMetal);

  if (colliders) {
    addBoxCollider(colliders, 0, -15.15, 7.4, 0.5);
    addBoxCollider(colliders, -3.45, -12.5, 0.5, 5.3);
    addBoxCollider(colliders, 3.45, -12.5, 0.5, 5.3);
    addBoxCollider(colliders, -2.4, -9.85, 2.1, 0.5);
    addBoxCollider(colliders, 2.4, -9.85, 2.1, 0.5);
  }

  // Damaged tilted roof & crooked broken door ajar.
  addBox(house, 4.6, 0.35, 6.2, -1.6, 3.38, -0.1, rust, 0.04, 0.06, -0.08);
  addBox(house, 3.6, 0.3, 5.8, 1.9, 3.18, 0.1, darkMetal, -0.06, -0.04, 0.12);
  addBox(house, 1.25, 2.4, 0.14, -1.45, 1.25, 3.2, metal, 0.58, 0, 0.08);

  // Small interior workbench & broken porch light.
  addBox(house, 1.8, 0.85, 0.85, -1.8, 0.55, -1.6, rust);
  addBox(house, 0.75, 0.65, 0.75, 2.1, 0.45, -1.5, metal);
  const porchMaterial = new THREE.MeshStandardMaterial({
    color: 0xffc680,
    emissive: 0xd97a2b,
    emissiveIntensity: 0.7,
    roughness: 0.35
  });
  addSphere(house, 0.16, 1.35, 2.7, 2.95, porchMaterial);

  if (cityLights) {
    const windowLight = addBox(
      house, 1.2, 0.45, 0.12, -2.3, 1.9, 2.93, cityLights.material, 0, 0, 0, false
    );
    windowLight.visible = false;
    cityLights.meshes.push(windowLight);
  }
}

function buildCoolingTower(scene, materials, x, z, lean, colliders) {
  const { concrete, paleConcrete, darkMetal, rust } = materials;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  if (colliders) {
    addCircleCollider(colliders, x, z, 5.8);
  }

  const lower = new THREE.Mesh(
    new THREE.CylinderGeometry(4.3, 5.8, 11, 10),
    concrete
  );
  lower.position.y = 5.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.3, 6.5, 10),
    paleConcrete
  );
  upper.position.set(lean * 0.7, 13.6, 0);
  upper.rotation.z = lean * 0.14;
  upper.castShadow = true;
  group.add(upper);

  // Jagged collapsed rim & exposed rebar beams.
  addBox(group, 4.5, 1.4, 2.2, lean * 1.1, 16.5, 1.6, darkMetal, 0.3, 0, lean * 0.2);
  addBeam(
    group,
    new THREE.Vector3(-2.5, 11.2, -1.5),
    new THREE.Vector3(lean * 1.4, 17.8, 0.8),
    0.22,
    rust
  );
}

function buildNuclearPlant(scene, materials, colliders, cityLights) {
  const { darkMetal, metal, rust, concrete, energy } = materials;
  const structure = new THREE.Group();
  structure.position.set(0, 0, 106);
  scene.add(structure);
  if (colliders) {
    addBoxCollider(colliders, 0, 106, 32, 20);
  }

  // Massive damaged reactor containment base & breached walls.
  addBox(structure, 32, 1.8, 20, 0, 0.9, 0, darkMetal);
  addBox(structure, 22, 1.2, 14, 0, 2.4, 0, rust);
  addBox(structure, 6.2, 22, 6.2, -4.5, 12.5, 0, darkMetal);
  addBox(structure, 6.2, 17, 6.2, 4.5, 10, 0.5, concrete, 0, 0, -0.08);
  addBox(structure, 16, 1.1, 10, 0, 22.8, 0, rust, 0.06, 0, -0.14);

  // Exposed cyan reactor core leak & containment rings.
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 1.05, 5, 24, Math.PI * 1.68),
    rust
  );
  outerRing.position.set(0, 24.5, 0);
  outerRing.rotation.z = 0.25;
  outerRing.castShadow = true;
  structure.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(9.6, 0.42, 5, 22, Math.PI * 1.35),
    metal
  );
  innerRing.position.set(0, 24.3, 0.25);
  innerRing.rotation.z = -0.5;
  structure.add(innerRing);

  const energyColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.85, 18, 7),
    energy
  );
  energyColumn.position.set(0, 13, -0.4);
  structure.add(energyColumn);
  addSphere(structure, 1.35, 0, 12.5, -0.4, energy);

  // Broken industrial pipes & damaged cables flanking the reactor.
  for (const side of [-1, 1]) {
    addBeam(
      structure,
      new THREE.Vector3(side * 12, 2, 0),
      new THREE.Vector3(side * 8.5, 17.5, 0),
      0.7,
      darkMetal
    );
    addBeam(
      structure,
      new THREE.Vector3(side * 14, 4, -5),
      new THREE.Vector3(side * 20, 10, -2),
      0.35,
      rust
    );
  }

  // Two partially collapsed cooling towers visible from the starting house.
  buildCoolingTower(scene, materials, -21, 103, -1, colliders);
  buildCoolingTower(scene, materials, 21, 103, 1, colliders);

  // Distant flashing warning beacon at top of reactor.
  const warningMaterial = new THREE.MeshStandardMaterial({
    color: 0xff6b4a,
    emissive: 0xff3b1f,
    emissiveIntensity: 2.2,
    roughness: 0.25
  });
  addSphere(structure, 0.95, 0, 26.5, -0.4, warningMaterial);
  const warningLight = new THREE.PointLight(0xff5238, 6, 38);
  warningLight.position.set(0, 24.5, -2);
  structure.add(warningLight);

  // Structural rubble around the demolished reactor perimeter.
  for (const [rx, rz, rw, rh, rd, ry] of [
    [-16, 94, 2.8, 1.2, 2.2, 0.3],
    [16, 95, 3.2, 1.4, 2.4, -0.4],
    [-18, 112, 2.6, 1.6, 2.6, 0.2],
    [17, 113, 2.8, 1.3, 2.2, -0.25]
  ]) {
    addBox(scene, rw, rh, rd, rx, rh * 0.5, rz, concrete, ry, 0.08, -0.06);
    if (colliders) {
      addBoxCollider(colliders, rx, rz, rw, rd);
    }
  }

  if (cityLights) {
    const skylineHalo = new THREE.Mesh(
      new THREE.TorusGeometry(15.2, 0.35, 5, 28),
      cityLights.material
    );
    skylineHalo.position.set(0, 24.5, 0.4);
    skylineHalo.visible = false;
    structure.add(skylineHalo);
    cityLights.meshes.push(skylineHalo);
  }

  return { warningMaterial, warningLight };
}

function buildDemolishedFactory(scene, materials, colliders, cityLights) {
  const { concrete, paleConcrete, darkMetal, metal, rust } = materials;
  const factory = new THREE.Group();
  factory.position.set(-58, 0, 42);
  scene.add(factory);

  // Main factory slab & collapsed walls/roof.
  addBox(factory, 24, 0.5, 18, 0, 0.25, 0, darkMetal, 0, 0, 0, false);
  addBox(factory, 1.1, 8.5, 17, -11.4, 4.5, 0, concrete);
  addBox(factory, 22, 7.2, 1.1, 0, 3.8, -8.4, paleConcrete);
  addBox(factory, 10, 6.2, 1.1, -6, 3.3, 8.4, concrete);
  addBox(factory, 14, 0.55, 11, -3.5, 8.2, -1.5, rust, 0.08, 0.14, -0.18);
  addBox(factory, 10, 0.45, 8, 5.5, 5.8, 2.5, darkMetal, -0.12, -0.22, 0.24);

  if (colliders) {
    addBoxCollider(colliders, -69.4, 42, 1.3, 17.2);
    addBoxCollider(colliders, -58, 33.6, 22, 1.3);
    addBoxCollider(colliders, -64, 50.4, 10, 1.3);
  }

  // Two damaged chimneys (one tall, one snapped/leaning).
  addCylinder(factory, 1.4, 16, -9, 8.2, -6.5, rust);
  const brokenChimney = addCylinder(factory, 1.3, 9, -4, 4.6, -6.5, darkMetal);
  brokenChimney.rotation.z = -0.28;
  if (colliders) {
    addCircleCollider(colliders, -67, 35.5, 1.6);
    addCircleCollider(colliders, -62, 35.5, 1.6);
  }

  // Broken conveyor belt & destroyed machinery inside/outside.
  addBox(factory, 10.5, 0.9, 2.0, 2, 0.8, 0, metal, 0.12, 0, -0.06);
  addBox(factory, 3.2, 2.6, 2.8, 7.5, 1.5, -3.5, rust, 0.2);
  addBeam(
    factory,
    new THREE.Vector3(-4, 6.5, 4),
    new THREE.Vector3(5, 0.4, 6.5),
    0.26,
    darkMetal
  );
  if (colliders) {
    addBoxCollider(colliders, -56, 42, 10.5, 2.2);
    addBoxCollider(colliders, -50.5, 38.5, 3.4, 3.0);
  }

  if (cityLights) {
    const factoryBeacon = addSphere(factory, 0.45, -9, 16.7, -6.5, cityLights.material);
    factoryBeacon.visible = false;
    cityLights.level2.push(factoryBeacon);
    const factoryStrip = addBox(factory, 12, 0.3, 0.16, 0, 5.2, -7.8, cityLights.material, 0, 0, 0, false);
    factoryStrip.visible = false;
    cityLights.level2.push(factoryStrip);

    // Restored Future transformation: a giant stabilizing tree grows in the factory courtyard.
    const treeGroup = new THREE.Group();
    treeGroup.position.set(5, 0, -4);
    addCylinder(treeGroup, 0.85, 6.5, 0, 3.25, 0, rust);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x4b8f5c, roughness: 0.88 });
    addSphere(treeGroup, 3.6, 0, 7.2, 0, foliageMat);
    addSphere(treeGroup, 2.5, -2.2, 5.8, 1.4, foliageMat);
    addSphere(treeGroup, 2.4, 2.1, 6.0, -1.2, foliageMat);
    treeGroup.visible = false;
    factory.add(treeGroup);
    cityLights.level2.push(treeGroup);
  }

  addBox(scene, 14, 6.8, 12, -80, 3.4, 36, paleConcrete);
  addBox(scene, 14.6, 0.5, 12.6, -80, 7.0, 36, darkMetal);
  addBox(scene, 10, 0.4, 8, -76, 0.2, 52, darkMetal, 0, 0, 0, false);
  if (colliders) {
    addBoxCollider(colliders, -80, 36, 14.4, 12.4);
  }
}

function buildDemolishedRailway(scene, materials, colliders, cityLights) {
  const { concrete, darkMetal, metal, rust } = materials;
  const railway = new THREE.Group();
  railway.position.set(58, 0, 52);
  scene.add(railway);

  // Walkable broken & twisted railway tracks (no colliders on tracks/sleepers).
  for (let i = -10; i <= 10; i += 1) {
    const z = i * 2.6;
    const twist = Math.sin(i * 0.55) * 0.16;
    addBox(railway, 3.2, 0.1, 0.35, Math.sin(i * 0.4) * 0.3, 0.05, z, rust, twist, 0, 0, false);
  }
  addBeam(railway, new THREE.Vector3(-1.1, 0.14, -26), new THREE.Vector3(-1.4, 0.14, -4), 0.1, metal);
  addBeam(railway, new THREE.Vector3(1.1, 0.14, -26), new THREE.Vector3(0.8, 0.14, -4), 0.1, metal);
  addBeam(railway, new THREE.Vector3(-1.4, 0.14, -4), new THREE.Vector3(-2.6, 0.28, 22), 0.1, metal);
  addBeam(railway, new THREE.Vector3(0.8, 0.14, -4), new THREE.Vector3(2.2, 0.14, 24), 0.1, metal);

  // Destroyed railway platform beside the tracks.
  addBox(railway, 5.5, 0.28, 18, -9, 0.14, 0, concrete, 0, 0, 0, false);
  addCylinder(railway, 0.22, 3.4, -10.5, 1.8, -6, darkMetal);
  addCylinder(railway, 0.22, 3.4, -10.5, 1.8, 6, darkMetal);
  addBox(railway, 3.8, 0.24, 13, -10.2, 3.5, 0, rust, 0.06, 0, 0.14);
  if (colliders) {
    addCircleCollider(colliders, 47.5, 46, 0.55);
    addCircleCollider(colliders, 47.5, 58, 0.55);
  }

  // Derailed locomotive + two damaged train cars.
  const loco = new THREE.Group();
  loco.position.set(1.2, 0, -9);
  loco.rotation.set(0.04, 0.22, 0.14);
  addBox(loco, 3.2, 2.4, 8.2, 0, 1.35, 0, darkMetal);
  addBox(loco, 2.9, 1.3, 2.6, 0, 2.9, 2.2, rust);
  addCylinder(loco, 0.45, 1.2, 0, 3.0, -2.5, metal);
  const headlight = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xd9832e,
    emissiveIntensity: 0.9,
    roughness: 0.3
  });
  addSphere(loco, 0.24, 0, 1.6, -4.15, headlight);
  railway.add(loco);
  if (colliders) {
    addBoxCollider(colliders, 59.2, 43, 3.8, 8.4);
  }

  const car1 = addBox(railway, 3.0, 2.2, 7.6, 2.8, 1.15, 2.5, rust, -0.18, 0, -0.1);
  car1.castShadow = true;
  const car2 = addBox(railway, 3.0, 2.2, 7.6, 0.5, 1.15, 13.5, metal, 0.16, 0.04, 0.06);
  car2.castShadow = true;
  if (colliders) {
    addBoxCollider(colliders, 60.8, 54.5, 3.6, 7.8);
    addBoxCollider(colliders, 58.5, 65.5, 3.6, 7.8);
  }

  // Fallen electrical pole & damaged railway signal.
  addBeam(railway, new THREE.Vector3(-4.5, 0.2, -16), new THREE.Vector3(1.5, 0.9, -18), 0.16, darkMetal);
  addCylinder(railway, 0.14, 4.2, -4.5, 2.0, 12, darkMetal);
  addSphere(railway, 0.22, -4.5, 4.2, 12, headlight);
  if (colliders) {
    addCircleCollider(colliders, 53.5, 64, 0.5);
  }

  // Vegetation patches around the abandoned tracks.
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3b5241, roughness: 0.95 });
  for (const [bx, bz, bs] of [[-5, -20, 0.8], [5.5, -12, 1.1], [-6, 16, 0.95], [4.5, 20, 1.2]]) {
    addSphere(railway, bs, bx, bs * 0.5, bz, bushMat);
  }

  if (cityLights) {
    const signalGlow = addSphere(railway, 0.28, -4.5, 4.2, 12, cityLights.material);
    signalGlow.visible = false;
    cityLights.level3.push(signalGlow);
    const platformStrip = addBox(railway, 0.16, 0.25, 14, -9, 3.3, 0, cityLights.material, 0, 0, 0, false);
    platformStrip.visible = false;
    cityLights.level3.push(platformStrip);

    // Restored Future transformation: upright illuminated express car on the main track.
    const restoredTrain = new THREE.Group();
    restoredTrain.position.set(-0.2, 0, -2);
    addBox(restoredTrain, 3.0, 2.3, 11.0, 0, 1.25, 0, metal);
    addBox(restoredTrain, 3.1, 0.24, 10.6, 0, 1.7, 0, cityLights.material, 0, 0, 0, false);
    restoredTrain.visible = false;
    railway.add(restoredTrain);
    cityLights.level3.push(restoredTrain);
  }

  addBox(scene, 9, 4.8, 8, 74, 2.4, 32, rust);
  addBox(scene, 9.6, 0.45, 8.6, 74, 5.0, 32, darkMetal);
  addBox(scene, 7, 5.2, 9, 46, 2.6, 34, concrete);
  if (colliders) {
    addBoxCollider(colliders, 74, 32, 9.4, 8.4);
    addBoxCollider(colliders, 46, 34, 7.4, 9.4);
  }
}

function buildDestination(scene, materials, colliders) {
  const { darkMetal, metal, rust, energy } = materials;
  const structure = new THREE.Group();
  structure.position.z = 111;
  scene.add(structure);
  if (colliders) {
    addBoxCollider(colliders, 0, 111, 34, 22);
  }

  addBox(structure, 34, 1.6, 22, 0, 0.8, 0, darkMetal);
  addBox(structure, 24, 1.2, 15, 0, 2.1, 0, rust);
  addBox(structure, 5.2, 25, 5.2, 0, 13.5, 0, darkMetal);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(14, 1.1, 5, 30, Math.PI * 1.72),
    rust
  );
  outerRing.position.set(0, 26, 0);
  outerRing.rotation.z = 0.28;
  outerRing.castShadow = true;
  structure.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(10.2, 0.42, 5, 26, Math.PI * 1.35),
    metal
  );
  innerRing.position.set(0, 25.8, 0.25);
  innerRing.rotation.z = -0.5;
  structure.add(innerRing);

  for (const side of [-1, 1]) {
    addBeam(
      structure,
      new THREE.Vector3(side * 12, 2, 0),
      new THREE.Vector3(side * 8, 18, 0),
      0.75,
      darkMetal
    );
    addBeam(
      structure,
      new THREE.Vector3(side * 8, 18, 0),
      new THREE.Vector3(0, 13, 0),
      0.46,
      metal
    );
  }

  const energyColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.55, 16, 7),
    energy
  );
  energyColumn.position.set(0, 12, -0.4);
  structure.add(energyColumn);
  addSphere(structure, 0.9, 0, 27, -0.4, energy);

  const destinationGlow = new THREE.PointLight(0x57e6d9, 8, 34);
  destinationGlow.position.set(0, 24, -2);
  structure.add(destinationGlow);
}

function createSalvageables(scene, materials, colliders) {
  const { darkMetal, metal, rust, concrete } = materials;
  const machines = [];

  function makeMachine(id, name, description, condition, componentName, x, z, width, depth) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    const highlightMaterial = new THREE.MeshStandardMaterial({
      color: 0x8ff7e9,
      emissive: 0x25bcb1,
      emissiveIntensity: 0.85,
      roughness: 0.28
    });
    const machine = {
      id,
      name,
      description,
      condition,
      componentName,
      group,
      highlightMaterial,
      baseGlow: 0.85,
      flashTime: 0,
      collected: false
    };
    machines.push(machine);
    if (colliders) {
      addBoxCollider(colliders, x, z, width, depth, {
        object: group,
        isActive: () => !machine.collected
      });
    }
    return { group, highlightMaterial };
  }

  // The split magnetic ring and exposed cyan center make this core easy to spot.
  const core = makeMachine(
    "magnetic-core",
    "Broken Magnetic Core",
    "A fractured field coil still hums with a faint charge.",
    "CRITICAL",
    "Magnetic Core Fragment",
    -8.5,
    24,
    2.8,
    2.2
  );
  addBox(core.group, 2.8, 0.3, 2.2, 0, 0.15, 0, darkMetal);
  addBox(core.group, 2.1, 0.22, 1.7, 0, 0.41, 0, rust);
  const splitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.16, 5, 12, Math.PI * 1.62),
    metal
  );
  splitRing.position.set(0, 1.18, 0);
  splitRing.rotation.z = 0.16;
  splitRing.castShadow = true;
  core.group.add(splitRing);
  addBeam(
    core.group,
    new THREE.Vector3(-0.95, 0.55, 0),
    new THREE.Vector3(-0.45, 1.55, 0),
    0.12,
    concrete
  );
  addBeam(
    core.group,
    new THREE.Vector3(0.8, 0.5, 0),
    new THREE.Vector3(0.34, 1.45, 0),
    0.12,
    rust
  );
  addSphere(core.group, 0.34, 0, 1.18, 0.08, core.highlightMaterial);

  // A snapped drill arm and exposed bit give this machine a different silhouette.
  const drill = makeMachine(
    "drill-mechanism",
    "Damaged Drill Mechanism",
    "The drive assembly is jammed, but its carbide head is intact.",
    "HEAVILY DAMAGED",
    "Drill Drive Assembly",
    13,
    52,
    3.2,
    2.2
  );
  addBox(drill.group, 3.2, 0.35, 2.2, 0, 0.18, 0, darkMetal);
  addBox(drill.group, 1.55, 0.78, 1.15, -0.5, 0.72, 0, rust);
  const drillMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.62, 1.45, 7),
    metal
  );
  drillMotor.position.set(0.2, 1.18, 0);
  drillMotor.rotation.z = -Math.PI / 2;
  drillMotor.castShadow = true;
  drill.group.add(drillMotor);
  const drillBit = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.9, 6), concrete);
  drillBit.position.set(1.38, 1.18, 0);
  drillBit.rotation.z = -Math.PI / 2;
  drillBit.castShadow = true;
  drill.group.add(drillBit);
  addBeam(
    drill.group,
    new THREE.Vector3(-0.8, 0.95, 0.45),
    new THREE.Vector3(-1.4, 1.8, 0.45),
    0.14,
    metal
  );
  addSphere(drill.group, 0.25, -0.5, 1.2, -0.62, drill.highlightMaterial);

  // The final salvage machine is a squat generator with a cracked cyan chamber.
  const generator = makeMachine(
    "broken-generator",
    "Broken Energy Generator",
    "Its casing is split open around a recoverable power cell.",
    "UNSTABLE",
    "Damaged Power Cell",
    15,
    97,
    3.1,
    2.7
  );
  addBox(generator.group, 3.1, 0.42, 2.7, 0, 0.21, 0, darkMetal);
  addBox(generator.group, 2.4, 1.45, 1.9, 0, 1.12, 0, rust, 0, 0, 0.06);
  addBox(generator.group, 0.38, 1.9, 2, -1.18, 1.5, 0, metal);
  addBox(generator.group, 0.38, 1.35, 2, 1.18, 1.22, 0, metal, 0, 0, -0.12);
  addCylinder(generator.group, 0.52, 0.2, 0, 1.95, 0, darkMetal);
  addSphere(generator.group, 0.42, 0, 1.2, -1, generator.highlightMaterial);
  addBeam(
    generator.group,
    new THREE.Vector3(0.8, 1.7, 0.7),
    new THREE.Vector3(1.9, 2.4, 0.7),
    0.12,
    rust
  );
  addBox(generator.group, 0.8, 0.18, 0.35, -1.3, 2.32, 0, darkMetal);

  return machines;
}

function createUpgradeStation(scene, materials, colliders) {
  const { darkMetal, metal, rust } = materials;
  const station = new THREE.Group();
  station.position.set(-6.8, 0, 1.5);
  scene.add(station);
  if (colliders) {
    addBoxCollider(colliders, -6.8, 1.5, 3.8, 2.8);
  }

  addBox(station, 3.8, 0.45, 2.8, 0, 0.23, 0, darkMetal);
  addBox(station, 3.2, 0.24, 2.35, 0, 0.58, 0, rust);
  addBox(station, 2.6, 0.28, 1.8, 0, 0.83, 0, metal);
  addBeam(
    station,
    new THREE.Vector3(-1.25, 0.7, -0.75),
    new THREE.Vector3(-0.9, 2.6, -0.75),
    0.16,
    darkMetal
  );
  addBeam(
    station,
    new THREE.Vector3(1.25, 0.7, -0.75),
    new THREE.Vector3(0.9, 2.6, -0.75),
    0.16,
    darkMetal
  );
  addBeam(
    station,
    new THREE.Vector3(-0.9, 2.6, -0.75),
    new THREE.Vector3(0.9, 2.6, -0.75),
    0.16,
    rust
  );

  const socketMaterial = new THREE.MeshStandardMaterial({
    color: 0x8ff7e9,
    emissive: 0x25bcb1,
    emissiveIntensity: 1.8,
    roughness: 0.28
  });
  addSphere(station, 0.42, 0, 1.2, 0, socketMaterial);
  addCylinder(station, 0.09, 1.6, 0, 3.4, -0.75, darkMetal);
  addSphere(station, 0.22, 0, 4.3, -0.75, socketMaterial);
  return station;
}

function createMagneticTargets(scene, materials, colliders) {
  const targets = [];
  const targetPositions = [
    [-3.5, 28],
    [-49, 44],
    [52, 55],
    [-18, 92]
  ];

  targetPositions.forEach(([x, z], index) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);

    const highlightMaterial = new THREE.MeshStandardMaterial({
      color: 0x8ff7e9,
      emissive: 0x25bcb1,
      emissiveIntensity: 0.35,
      roughness: 0.3
    });
    addBox(group, 1.5, 0.2, 1.1, 0, 0.18, 0, materials.darkMetal);

    if (index % 2 === 0) {
      addBox(group, 1.15, 0.32, 0.84, 0, 0.43, 0, materials.rust, 0.28);
      addBox(group, 0.95, 0.1, 0.16, 0, 0.46, 0.5, highlightMaterial, 0.28);
      addBeam(
        group,
        new THREE.Vector3(-0.55, 0.3, -0.34),
        new THREE.Vector3(0.45, 0.75, -0.34),
        0.1,
        materials.metal
      );
    } else {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.5, 0.72, 7),
        materials.metal
      );
      drum.position.set(0, 0.55, 0);
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true;
      group.add(drum);
      addCylinder(group, 0.32, 0.1, 0, 0.55, -0.42, highlightMaterial, 7);
      addBox(group, 0.75, 0.12, 0.16, 0, 0.95, 0, materials.rust, 0, 0, 0.2);
    }

    const target = {
      id: `ferrous-scrap-${index + 1}`,
      componentName: "Ferrous Scrap",
      group,
      highlightMaterial,
      collected: false
    };
    targets.push(target);
    if (colliders) {
      addCircleCollider(colliders, x, z, 0.75, {
        object: group,
        isActive: () => !target.collected
      });
    }
  });

  return targets;
}

function createNPCs(scene, materials, colliders) {
  const { darkMetal, metal, rust } = materials;
  const specs = [
    {
      id: "maintenance-m04",
      name: "Maintenance Worker M-04",
      role: "PLANT MAINTENANCE",
      x: -4.2,
      z: 89.5,
      rotationY: -0.9,
      accentColor: 0xd99b52
    },
    {
      id: "gardener-g12",
      name: "Gardener Unit G-12",
      role: "FACTORY CARETAKER",
      x: -46,
      z: 39,
      rotationY: 0.6,
      accentColor: 0x6fd18c
    },
    {
      id: "engineer-e09",
      name: "Engineer Unit E-09",
      role: "RAILWAY ENGINEER",
      x: 46,
      z: 49,
      rotationY: -0.6,
      accentColor: 0x76e8df
    }
  ];

  return specs.map((spec) => {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);
    group.rotation.y = spec.rotationY;
    scene.add(group);

    const accentMaterial = new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      emissive: spec.accentColor,
      emissiveIntensity: 0.55,
      roughness: 0.35
    });

    // Pedestal/legs, torso, head, and glowing visor in the same low-poly robot style.
    addBox(group, 0.72, 0.22, 0.58, 0, 0.11, 0, darkMetal);
    addBox(group, 0.52, 0.55, 0.4, 0, 0.5, 0, metal);
    addBox(group, 0.64, 0.62, 0.48, 0, 1.08, 0, rust);
    addBox(group, 0.54, 0.44, 0.46, 0, 1.66, 0.02, metal);
    addBox(group, 0.4, 0.14, 0.06, 0, 1.66, 0.26, accentMaterial);
    addCylinder(group, 0.03, 0.22, 0.15, 1.98, 0, darkMetal);
    addSphere(group, 0.07, 0.15, 2.12, 0, accentMaterial);

    if (colliders) {
      addCircleCollider(colliders, spec.x, spec.z, 0.65, { object: group });
    }

    return {
      id: spec.id,
      name: spec.name,
      role: spec.role,
      homeX: spec.x,
      homeZ: spec.z,
      homeRotY: spec.rotationY,
      accentColor: spec.accentColor,
      group,
      accentMaterial
    };
  });
}

function createTerminalAt(scene, materials, colliders, x, z, rotY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  scene.add(group);
  if (colliders) {
    addBoxCollider(colliders, x, z, 1.3, 1.1);
  }

  addBox(group, 1.1, 0.3, 0.9, 0, 0.15, 0, materials.darkMetal);
  addBox(group, 0.65, 0.95, 0.45, 0, 0.72, 0, materials.metal);
  const screenMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd18a,
    emissive: 0xe68a2e,
    emissiveIntensity: 1.5,
    roughness: 0.3
  });
  addBox(group, 0.54, 0.34, 0.08, 0, 1.12, 0.24, screenMaterial, 0, -0.25, 0, false);

  return { group, screenMaterial };
}

function createEvidenceTerminal(scene, materials, colliders) {
  return createTerminalAt(scene, materials, colliders, -10.2, 89.5, 0);
}

function createStoryLogs(scene, materials) {
  const specs = [
    {
      id: "log-creator",
      title: "Creator Recording",
      x: 0,
      z: -11.0,
      text: "Creator Log: 'If you're waking up alone, Unit-00, I shielded your core from The Origin's purge. Small beginnings are all we have left.'"
    },
    {
      id: "log-anchor",
      title: "Chrono Anchor Note",
      x: 5.5,
      z: -4.5,
      text: "Dr. Lin's Note: 'The Chrono Anchor lets Unit-00 slip through time without alerting The Origin—find the small mistakes before they cascade.'"
    },
    {
      id: "log-origin",
      title: "Origin Directive 09",
      x: -4.2,
      z: 24,
      text: "ORIGIN DIRECTIVE 09: 'Human error exceeds 0.02%. Inefficiency and imperfection marked for systemic elimination.'"
    },
    {
      id: "log-amplification",
      title: "Maintenance Audit",
      x: -18,
      z: 34,
      text: "Audit Fragment: 'Two loose screws, an unplanted seed, a missed warning—ordinary mistakes, amplified into catastrophe by The Origin.'"
    },
    {
      id: "log-citizens",
      title: "City Evacuation Broadcast",
      x: 12,
      z: 48,
      text: "Broadcast: 'The Origin locked the automated gates! Someone reach the Past and fix what went wrong before it's too late.'"
    },
    {
      id: "story-letter",
      title: "M-04's Unfinished Letter",
      x: -18,
      z: -17,
      text: "Unfinished Letter: 'To my sister—one last double shift on the coolant junction, then we're leaving Sector 04.'"
    },
    {
      id: "story-journal",
      title: "G-12's Garden Journal",
      x: 66,
      z: -30,
      text: "Garden Journal: 'Day 14: The Origin called flowers unproductive clutter. I hid one last bio-seed in my satchel.'"
    },
    {
      id: "story-photo",
      title: "Faded Creator Photograph",
      x: -58,
      z: -22,
      text: "Photo Note: 'Dr. Lin & Unit-00: The Origin optimizes everything, but only small beginnings remember why.'"
    }
  ];

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x9bfff2,
    emissive: 0x25bcb1,
    emissiveIntensity: 1.4,
    roughness: 0.3
  });

  return specs.map((spec) => {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);
    scene.add(group);
    addBox(group, 0.7, 0.1, 0.55, 0, 0.05, 0, materials.darkMetal, 0.2, 0, 0, false);
    const screen = addBox(group, 0.5, 0.06, 0.38, 0, 0.11, 0, padMat, 0.2, 0, 0, false);
    return { ...spec, group, screen, discovered: false };
  });
}

function createExplorationExtras(scene, materials, colliders, worldState) {
  const { darkMetal, metal, rust } = materials;

  // Timeline-based barrier: blocks direct West Factory alcove shortcut in FUTURE, open in PAST.
  const futureBarrier = addBox(scene, 4.2, 2.8, 1.2, -64, 1.4, 52, rust, 0.15);
  if (colliders) {
    addBoxCollider(colliders, -64, 52, 4.2, 1.2, {
      object: futureBarrier,
      isActive: () => worldState.currentTimeline === "FUTURE"
    });
  }

  // Side Mission 1: Lost Maintenance Robot B-07 behind the West Factory.
  const lostRobotGroup = new THREE.Group();
  lostRobotGroup.position.set(-68, 0, 56);
  lostRobotGroup.rotation.set(0, 0.5, 0.18);
  scene.add(lostRobotGroup);
  if (colliders) {
    addCircleCollider(colliders, -68, 56, 0.75);
  }
  addBox(lostRobotGroup, 0.7, 0.45, 0.5, 0, 0.28, 0, darkMetal);
  addBox(lostRobotGroup, 0.6, 0.55, 0.45, 0, 0.75, 0, metal);
  const lostBotMat = new THREE.MeshStandardMaterial({
    color: 0xffb86b,
    emissive: 0xd97a2b,
    emissiveIntensity: 0.4,
    roughness: 0.35
  });
  addBox(lostRobotGroup, 0.45, 0.25, 0.35, 0, 1.22, 0, lostBotMat);

  // Side Mission 2: Hidden Last Message capsule behind the Railway Platform.
  const capsuleGroup = new THREE.Group();
  capsuleGroup.position.set(43, 0, 58);
  scene.add(capsuleGroup);
  const capsuleMat = new THREE.MeshStandardMaterial({
    color: 0x9bfff2,
    emissive: 0x25bcb1,
    emissiveIntensity: 1.5,
    roughness: 0.25
  });
  addBox(capsuleGroup, 0.7, 0.2, 0.7, 0, 0.1, 0, darkMetal, 0, 0, 0, false);
  addSphere(capsuleGroup, 0.24, 0, 0.42, 0, capsuleMat);

  // 3 Collectible Memory Fragments.
  const memSpecs = [
    { id: "mem-1", name: "Creator's Garden Memory", x: -5, z: -14 },
    { id: "mem-2", name: "Factory Blueprint Memory", x: -50, z: 34 },
    { id: "mem-3", name: "Last Express Memory", x: 55, z: 68 }
  ];
  const memoryFragments = memSpecs.map((spec) => {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);
    scene.add(group);
    addBox(group, 0.55, 0.12, 0.55, 0, 0.06, 0, darkMetal, 0.4, 0, 0, false);
    addSphere(group, 0.22, 0, 0.42, 0, capsuleMat);
    return { ...spec, group, collected: false };
  });

  const secretMat = new THREE.MeshStandardMaterial({
    color: 0xffd18a,
    emissive: 0xe68a2e,
    emissiveIntensity: 1.5,
    roughness: 0.25
  });
  const chronoSecret = new THREE.Group();
  chronoSecret.position.set(-78, 0, -20);
  scene.add(chronoSecret);
  addBox(chronoSecret, 0.8, 0.2, 0.8, 0, 0.1, 0, darkMetal, 0, 0, 0, false);
  addSphere(chronoSecret, 0.26, 0, 0.48, 0, secretMat);

  const gardenSecret = new THREE.Group();
  gardenSecret.position.set(70, 0, -28);
  scene.add(gardenSecret);
  addBox(gardenSecret, 0.8, 0.2, 0.8, 0, 0.1, 0, darkMetal, 0, 0, 0, false);
  addSphere(gardenSecret, 0.26, 0, 0.48, 0, capsuleMat);

  return {
    futureBarrier,
    lostRobot: { group: lostRobotGroup, mat: lostBotMat },
    lastMessageCapsule: { group: capsuleGroup, mat: capsuleMat },
    memoryFragments,
    secretLocations: [
      {
        id: "secret-chrono",
        name: "Secret Chrono Chamber Cache",
        x: -78,
        z: -20,
        timeline: "PAST",
        message: "SECRET CHRONO CHAMBER: Prototype Anchor Core recovered (+1 Part)!",
        group: chronoSecret,
        discovered: false
      },
      {
        id: "secret-garden",
        name: "Concealed Garden Shrine",
        x: 70,
        z: -28,
        timeline: "FUTURE",
        message: "CONCEALED GARDEN: Rare bio-memory recovered beneath the canopy (+1 Part)!",
        group: gardenSecret,
        discovered: false
      }
    ]
  };
}

function createDistrictPuzzles(scene, materials, colliders) {
  const { darkMetal, metal, rust } = materials;
  const puzzles = [];

  function makeLamp() {
    return new THREE.MeshStandardMaterial({
      color: 0xffb86b,
      emissive: 0xd97a2b,
      emissiveIntensity: 1.2,
      roughness: 0.3
    });
  }

  // 1. Nuclear Plant: Coolant Pressure Valve (-3.5, 93)
  const valveGroup = new THREE.Group();
  valveGroup.position.set(-3.5, 0, 93);
  scene.add(valveGroup);
  if (colliders) addBoxCollider(colliders, -3.5, 93, 1.0, 1.0);
  addBox(valveGroup, 0.9, 0.3, 0.9, 0, 0.15, 0, darkMetal);
  addCylinder(valveGroup, 0.15, 1.2, 0, 0.75, 0, metal);
  const wheel = addBox(valveGroup, 0.65, 0.14, 0.65, 0, 1.4, 0, rust);
  const valveLamp = makeLamp();
  addSphere(valveGroup, 0.14, 0, 1.65, 0, valveLamp);
  puzzles.push({
    id: "puzzle-nuclear-valve",
    type: "valve",
    prompt: "Turn Coolant Pressure Valve",
    successMessage: "COOLANT VALVE SEALED · AUXILIARY PRESSURE STABILIZED (+1 PART)",
    group: valveGroup,
    movingPart: wheel,
    lampMat: valveLamp,
    solved: false
  });

  // 2. Factory: Conveyor Gear Lever (-54, 45)
  const convGroup = new THREE.Group();
  convGroup.position.set(-54, 0, 45);
  scene.add(convGroup);
  if (colliders) addBoxCollider(colliders, -54, 45, 1.0, 1.0);
  addBox(convGroup, 0.9, 0.25, 0.9, 0, 0.12, 0, darkMetal);
  addCylinder(convGroup, 0.14, 1.0, 0, 0.62, 0, metal);
  const convLever = addBox(convGroup, 0.12, 0.55, 0.12, 0, 1.2, 0, rust, 0, 0.45, 0);
  const convLamp = makeLamp();
  addSphere(convGroup, 0.15, 0, 1.55, 0, convLamp);
  puzzles.push({
    id: "puzzle-factory-conveyor",
    type: "lever",
    prompt: "Engage Conveyor Gear Lever",
    successMessage: "FACTORY CONVEYOR ALIGNED · SPARE PART RECOVERED (+1 PART)",
    group: convGroup,
    movingPart: convLever,
    lampMat: convLamp,
    solved: false
  });

  // 3. Railway: East Track Switch (53, 52)
  const railGroup = new THREE.Group();
  railGroup.position.set(53, 0, 52);
  scene.add(railGroup);
  if (colliders) addBoxCollider(colliders, 53, 52, 1.0, 1.0);
  addBox(railGroup, 0.9, 0.25, 0.9, 0, 0.12, 0, darkMetal);
  addCylinder(railGroup, 0.14, 1.0, 0, 0.62, 0, metal);
  const railLever = addBox(railGroup, 0.12, 0.55, 0.12, 0, 1.2, 0, rust, 0, 0.45, 0);
  const railLamp = makeLamp();
  addSphere(railGroup, 0.15, 0, 1.55, 0, railLamp);
  puzzles.push({
    id: "puzzle-railway-switch",
    type: "lever",
    prompt: "Align East Track Switch",
    successMessage: "RAILWAY TRACK SWITCH ALIGNED · SIGNAL READY (+1 PART)",
    group: railGroup,
    movingPart: railLever,
    lampMat: railLamp,
    solved: false
  });

  // 4. Research District: Lab Security Door & Origin Archive (-56, -22)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(-56, 0, -22);
  scene.add(doorGroup);
  const doorPanel = addBox(doorGroup, 3.2, 2.8, 0.4, 0, 1.4, 0, metal);
  const doorLamp = makeLamp();
  addSphere(doorGroup, 0.18, -1.8, 2.2, 0.3, doorLamp);
  const doorPuzzle = {
    id: "puzzle-research-door",
    type: "door",
    prompt: "Unlock Origin Lab Security Door",
    successMessage: "ORIGIN ARCHIVE: 'Project Small Beginnings was Dr. Lin's safeguard against Directive 09.' (+1 PART)",
    group: doorGroup,
    movingPart: doorPanel,
    lampMat: doorLamp,
    solved: false
  };
  if (colliders) {
    addBoxCollider(colliders, -56, -22, 3.2, 0.6, {
      object: doorPanel,
      isActive: () => !doorPuzzle.solved
    });
  }
  puzzles.push(doorPuzzle);

  // 5. Nature Recovery: Water Distribution Gate (51, -28) & Park Pond Bridge (56, -28)
  const waterGroup = new THREE.Group();
  waterGroup.position.set(51, 0, -28);
  scene.add(waterGroup);
  if (colliders) addBoxCollider(colliders, 51, -28, 1.0, 1.0);
  addBox(waterGroup, 0.9, 0.3, 0.9, 0, 0.15, 0, darkMetal);
  addCylinder(waterGroup, 0.15, 1.1, 0, 0.7, 0, metal);
  const waterLamp = makeLamp();
  addSphere(waterGroup, 0.16, 0, 1.4, 0, waterLamp);
  const parkBridge = addBox(scene, 11, 0.18, 2.4, 56, 0.12, -28, rust, 0, 0, 0, false);
  parkBridge.visible = false;
  puzzles.push({
    id: "puzzle-nature-water",
    type: "water",
    prompt: "Open Park Irrigation Gate",
    successMessage: "PARK IRRIGATION ACTIVE · POND BRIDGE RESTORED (+1 PART)",
    group: waterGroup,
    extraMesh: parkBridge,
    lampMat: waterLamp,
    solved: false
  });

  return puzzles;
}

function createAuxiliarySwitches(scene, materials, colliders) {
  const specs = [
    { id: "west-breaker", name: "West Sector Relay Switch", x: -22, z: 35 },
    { id: "east-breaker", name: "East Sector Signal Switch", x: 24, z: 52 }
  ];

  return specs.map((spec) => {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);
    scene.add(group);
    if (colliders) {
      addBoxCollider(colliders, spec.x, spec.z, 1.0, 1.0);
    }
    addBox(group, 0.85, 0.25, 0.85, 0, 0.12, 0, materials.darkMetal);
    addCylinder(group, 0.14, 1.1, 0, 0.7, 0, materials.metal);
    const lever = addBox(group, 0.12, 0.55, 0.12, 0, 1.25, 0, materials.rust, 0, 0.45, 0);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffb86b,
      emissive: 0xd97a2b,
      emissiveIntensity: 1.1,
      roughness: 0.3
    });
    addSphere(group, 0.16, 0, 1.6, 0, lampMat);
    return { id: spec.id, name: spec.name, group, lever, lampMat, activated: false };
  });
}

function createChronoAnchor(scene, materials, colliders) {
  const anchor = new THREE.Group();
  anchor.position.set(4, 0, -2);
  scene.add(anchor);
  if (colliders) {
    addBoxCollider(colliders, 4, -2, 2.8, 2.4);
  }

  addBox(anchor, 2.8, 0.35, 2.4, 0, 0.18, 0, materials.darkMetal);
  addBox(anchor, 2.3, 0.2, 1.9, 0, 0.44, 0, materials.metal);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.12, 6, 16),
    materials.rust
  );
  ring.position.set(0, 1.35, 0);
  ring.castShadow = true;
  anchor.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.07, 6, 14),
    materials.metal
  );
  innerRing.position.set(0, 1.35, 0);
  anchor.add(innerRing);

  const glowMaterial = new THREE.MeshStandardMaterial({
    color: 0x9bfff2,
    emissive: 0x36e9dd,
    emissiveIntensity: 1.1,
    roughness: 0.25
  });
  addSphere(anchor, 0.3, 0, 1.35, 0, glowMaterial);
  addCylinder(anchor, 0.08, 1.4, 0, 2.9, 0, materials.darkMetal);
  addSphere(anchor, 0.2, 0, 3.7, 0, glowMaterial);
  const light = new THREE.PointLight(0x36e9dd, 1.2, 10);
  light.position.set(0, 2.2, 0);
  anchor.add(light);

  return { group: anchor, ring, innerRing, glowMaterial, light };
}

function createPowerGrid(scene, materials) {
  const cableMaterial = new THREE.MeshStandardMaterial({
    color: 0x263936,
    emissive: 0x20d8d0,
    emissiveIntensity: 0.02,
    roughness: 0.52,
    metalness: 0.62
  });

  const cableRuns = [
    [[0, 2.1, 10], [-17, 3.6, 19], [-24, 5.2, 30]],
    [[0, 2.1, 10], [17, 3.8, 24], [24, 4.5, 37]],
    [[-24, 5.2, 30], [-25, 4.1, 48], [-31, 4.8, 62]],
    [[24, 4.5, 37], [25, 3.5, 57], [30, 4.2, 72]]
  ];
  for (const run of cableRuns) {
    for (let index = 0; index < run.length - 1; index += 1) {
      const start = new THREE.Vector3(...run[index]);
      const end = new THREE.Vector3(...run[index + 1]);
      addBeam(scene, start, end, 0.13, cableMaterial);
    }
  }

  const indicators = [];
  const indicatorPositions = [
    [-24, 6, 30], [24, 5.4, 37], [-31, 5.5, 62], [30, 4.9, 72]
  ];
  for (const [x, y, z] of indicatorPositions) {
    const lampMaterial = new THREE.MeshStandardMaterial({
      color: 0x6f7a72,
      emissive: 0x38e8db,
      emissiveIntensity: 0.03,
      roughness: 0.3
    });
    addSphere(scene, 0.22, x, y, z, lampMaterial);
    indicators.push({ material: lampMaterial });
  }

  return { cableMaterial, indicators };
}

function createFutureMachine(scene, materials, colliders) {
  const machine = new THREE.Group();
  machine.position.set(7, 0, 86);
  scene.add(machine);
  if (colliders) {
    addBoxCollider(colliders, 7, 86, 4.4, 3.5);
  }

  addBox(machine, 4.4, 0.55, 3.5, 0, 0.28, 0, materials.darkMetal);
  addBox(machine, 3.2, 1.65, 2.5, 0, 1.35, 0, materials.rust);
  addBox(machine, 0.28, 2.2, 2.8, -1.65, 1.35, 0, materials.metal);
  addBox(machine, 0.28, 2.2, 2.8, 1.65, 1.35, 0, materials.metal);
  const statusMaterial = new THREE.MeshStandardMaterial({
    color: 0x8ff7e9,
    emissive: 0x25bcb1,
    emissiveIntensity: 0.02,
    roughness: 0.3
  });
  addSphere(machine, 0.28, 0, 1.55, -1.28, statusMaterial);

  const rotor = new THREE.Group();
  rotor.position.set(0, 1.25, 1.34);
  const rotorHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.45, 8),
    materials.darkMetal
  );
  rotorHub.rotation.x = Math.PI / 2;
  rotor.add(rotorHub);
  for (let index = 0; index < 4; index += 1) {
    addBox(
      rotor, 0.16, 1.25, 0.12,
      0, 0, 0,
      materials.metal,
      0, 0, index * Math.PI / 2
    );
  }
  machine.add(rotor);

  const light = new THREE.PointLight(0x42e2d7, 0, 13);
  light.position.set(0, 2, -1.6);
  machine.add(light);
  return { group: machine, rotor, statusMaterial, light };
}

function createFutureSalvage(scene, colliders) {
  const group = new THREE.Group();
  group.position.set(10.2, 0, 86);
  group.visible = false;
  scene.add(group);

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x626e69,
    roughness: 0.58,
    metalness: 0.5
  });
  const highlightMaterial = new THREE.MeshStandardMaterial({
    color: 0x8ff7e9,
    emissive: 0x25bcb1,
    emissiveIntensity: 0.65,
    roughness: 0.3
  });
  addBox(group, 1.4, 0.28, 1.2, 0, 0.14, 0, bodyMaterial);
  addBox(group, 0.9, 0.55, 0.75, 0, 0.55, 0, bodyMaterial);
  addSphere(group, 0.24, 0, 0.62, -0.42, highlightMaterial);

  const salvage = {
    id: "relay-servo",
    name: "Powered Relay Actuator",
    description: "A newly released servo assembly from the restored machine.",
    condition: "OPERATIONAL",
    componentName: "Relay Servo",
    group,
    highlightMaterial,
    baseGlow: 0.65,
    flashTime: 0,
    available: false,
    collected: false
  };
  if (colliders) {
    addBoxCollider(colliders, 10.2, 86, 1.4, 1.2, {
      object: group,
      isActive: () => !salvage.collected
    });
  }
  return salvage;
}

function createWorldEffects(scene, warningBeacon) {
  const SMOKE_COUNT = 30;
  const smokePositions = new Float32Array(SMOKE_COUNT * 3);
  const smokeAges = new Float32Array(SMOKE_COUNT);
  const smokeSpeeds = new Float32Array(SMOKE_COUNT);
  for (let i = 0; i < SMOKE_COUNT; i += 1) {
    smokeAges[i] = (i / SMOKE_COUNT) * 4.5;
    smokeSpeeds[i] = 2.2 + (i % 5) * 0.35;
    if (i % 3 === 0) {
      smokePositions[i * 3] = -21 + ((i % 7) - 3) * 0.65;
      smokePositions[i * 3 + 1] = 16 + smokeAges[i] * smokeSpeeds[i];
      smokePositions[i * 3 + 2] = 103 + ((i % 5) - 2) * 0.6;
    } else if (i % 3 === 1) {
      smokePositions[i * 3] = ((i % 7) - 3) * 0.65;
      smokePositions[i * 3 + 1] = 16 + smokeAges[i] * smokeSpeeds[i];
      smokePositions[i * 3 + 2] = 106 + ((i % 5) - 2) * 0.6;
    } else {
      // Steam rising from the leaking coolant junction pipes.
      smokePositions[i * 3] = -6.35 + ((i % 5) - 2) * 0.3;
      smokePositions[i * 3 + 1] = 1.6 + smokeAges[i] * 1.1;
      smokePositions[i * 3 + 2] = 94.0 + ((i % 3) - 1) * 0.3;
    }
  }
  const smokeGeom = new THREE.BufferGeometry();
  smokeGeom.setAttribute("position", new THREE.BufferAttribute(smokePositions, 3));
  const smokeMat = new THREE.PointsMaterial({
    color: 0x3b4240,
    size: 2.2,
    transparent: true,
    opacity: 0.45,
    depthWrite: false
  });
  const smokePoints = new THREE.Points(smokeGeom, smokeMat);
  scene.add(smokePoints);

  const SPARK_COUNT = 14;
  const sparkPositions = new Float32Array(SPARK_COUNT * 3);
  const sparkAges = new Float32Array(SPARK_COUNT);
  for (let i = 0; i < SPARK_COUNT; i += 1) {
    sparkAges[i] = (i / SPARK_COUNT) * 1.4;
    sparkPositions[i * 3] = (i % 2 === 0 ? -6.5 : 7) + ((i % 5) - 2) * 0.25;
    sparkPositions[i * 3 + 1] = 1.6 + sparkAges[i];
    sparkPositions[i * 3 + 2] = i % 2 === 0 ? 91.5 : 86;
  }
  const sparkGeom = new THREE.BufferGeometry();
  sparkGeom.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0x9bfff2,
    size: 0.22,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sparkPoints = new THREE.Points(sparkGeom, sparkMat);
  scene.add(sparkPoints);

  // Subtle orbiting Chrono Anchor motes (12) + ambient dust (24) in a single Points buffer.
  const MOTE_COUNT = 36;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i += 1) {
    if (i < 12) {
      const angle = (i / 12) * Math.PI * 2;
      motePositions[i * 3] = 4 + Math.cos(angle) * 1.4;
      motePositions[i * 3 + 1] = 0.8 + (i % 4) * 0.45;
      motePositions[i * 3 + 2] = -2 + Math.sin(angle) * 1.4;
    } else {
      motePositions[i * 3] = ((i * 19) % 100) - 50;
      motePositions[i * 3 + 1] = 1.2 + (i % 6) * 0.9;
      motePositions[i * 3 + 2] = ((i * 23) % 110) - 10;
    }
  }
  const moteGeom = new THREE.BufferGeometry();
  moteGeom.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0x9bfff2,
    size: 0.16,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const motePoints = new THREE.Points(moteGeom, moteMat);
  scene.add(motePoints);

  let elapsed = 0;
  return function updateEffects(
    deltaTime,
    plantOperational,
    reduceParticles = false,
    ambientEffects = true
  ) {
    elapsed += deltaTime;
    smokePoints.visible = !reduceParticles;
    motePoints.visible = !reduceParticles && ambientEffects;
    if (reduceParticles) {
      sparkPoints.visible = false;
    }

    // Gentle warning pulse in ruined state; calm steady cyan when operational.
    if (plantOperational) {
      warningBeacon.warningMaterial.color.setHex(0x8ff7e9);
      warningBeacon.warningMaterial.emissive.setHex(0x25bcb1);
      warningBeacon.warningMaterial.emissiveIntensity = 1.6;
      warningBeacon.warningLight.color.setHex(0x57e6d9);
      warningBeacon.warningLight.intensity = 6;
    } else {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8);
      warningBeacon.warningMaterial.color.setHex(0xff6b4a);
      warningBeacon.warningMaterial.emissive.setHex(0xff3b1f);
      warningBeacon.warningMaterial.emissiveIntensity = 0.8 + pulse * 1.8;
      warningBeacon.warningLight.color.setHex(0xff5238);
      warningBeacon.warningLight.intensity = 2.5 + pulse * 4.5;
    }

    // Smoke rises from damaged plant; fades down when operational.
    smokeMat.opacity = plantOperational ? 0.12 : 0.45;
    const smokeAttr = smokeGeom.attributes.position;
    for (let i = 0; i < SMOKE_COUNT; i += 1) {
      smokeAges[i] += deltaTime;
      if (smokeAges[i] > 4.5) {
        smokeAges[i] = 0;
        if (i % 3 === 0) {
          smokeAttr.array[i * 3] = -21 + ((i % 7) - 3) * 0.65;
          smokeAttr.array[i * 3 + 1] = 16;
          smokeAttr.array[i * 3 + 2] = 103 + ((i % 5) - 2) * 0.6;
        } else if (i % 3 === 1) {
          smokeAttr.array[i * 3] = ((i % 7) - 3) * 0.65;
          smokeAttr.array[i * 3 + 1] = 16;
          smokeAttr.array[i * 3 + 2] = 106 + ((i % 5) - 2) * 0.6;
        } else {
          smokeAttr.array[i * 3] = -6.35 + ((i % 5) - 2) * 0.3;
          smokeAttr.array[i * 3 + 1] = 1.6;
          smokeAttr.array[i * 3 + 2] = 94.0 + ((i % 3) - 1) * 0.3;
        }
      } else {
        smokeAttr.array[i * 3] += Math.sin(elapsed + i) * 0.25 * deltaTime;
        smokeAttr.array[i * 3 + 1] += (i % 3 === 2 ? 1.1 : smokeSpeeds[i]) * deltaTime;
      }
    }
    smokeAttr.needsUpdate = true;

    // Occasional electrical sparks near broken conduits when unpowered.
    sparkPoints.visible = !plantOperational;
    if (!plantOperational) {
      const sparkAttr = sparkGeom.attributes.position;
      for (let i = 0; i < SPARK_COUNT; i += 1) {
        sparkAges[i] += deltaTime;
        if (sparkAges[i] > 1.4) {
          sparkAges[i] = 0;
          const atPlant = i % 2 === 1;
          sparkAttr.array[i * 3] = (atPlant ? 7 : -6.5) + ((i % 5) - 2) * 0.3;
          sparkAttr.array[i * 3 + 1] = 1.6;
          sparkAttr.array[i * 3 + 2] = atPlant ? 86 : 91.5;
        } else {
          sparkAttr.array[i * 3] += ((i % 3) - 1) * 0.8 * deltaTime;
          sparkAttr.array[i * 3 + 1] += (1.1 - sparkAges[i] * 1.4) * deltaTime;
        }
      }
      sparkAttr.needsUpdate = true;
    }

    const moteAttr = moteGeom.attributes.position;
    for (let i = 0; i < 12; i += 1) {
      const angle = elapsed * 1.1 + (i / 12) * Math.PI * 2;
      moteAttr.array[i * 3] = 4 + Math.cos(angle) * 1.35;
      moteAttr.array[i * 3 + 1] = 1.3 + Math.sin(elapsed * 2 + i) * 0.35;
      moteAttr.array[i * 3 + 2] = -2 + Math.sin(angle) * 1.35;
    }
    moteAttr.needsUpdate = true;
  };
}

export function createWorld(scene) {
  const materials = createMaterials();
  const random = makeRandom(43821);
  const colliders = [];
  const timelineProps = { pastOnly: [], futureOnly: [] };
  const cityLights = {
    material: new THREE.MeshStandardMaterial({
      color: 0x9bfff2,
      emissive: 0x35e6d8,
      emissiveIntensity: 2.2,
      roughness: 0.25
    }),
    meshes: [],
    level2: [],
    level3: []
  };
  const { ground, path, darkMetal, metal, rust, energy } = materials;

  scene.name = "THE RUINED CITY";
  scene.userData.locationName = "THE RUINED CITY";
  scene.background = new THREE.Color(0x75807d);
  scene.fog = new THREE.Fog(0x75807d, 44, 225);

  const hemisphere = new THREE.HemisphereLight(0xc5d5d0, 0x283632, 1.8);
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(0xffd0a1, 2.7);
  sun.position.set(-34, 52, -22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -58;
  sun.shadow.camera.right = 58;
  sun.shadow.camera.top = 70;
  sun.shadow.camera.bottom = -48;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  const coolRim = new THREE.DirectionalLight(0x83c9c0, 0.7);
  coolRim.position.set(30, 24, 72);
  scene.add(coolRim);

  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 340),
    ground
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  function addRoadBranch(points, width = 13) {
    for (let index = 0; index < points.length - 1; index += 1) {
      const start = points[index];
      const end = points[index + 1];
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const length = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const middleX = (start.x + end.x) / 2;
      const middleZ = (start.z + end.z) / 2;

      addBox(scene, width, 0.08, length + 0.3, middleX, 0.015, middleZ, path, angle, 0, 0, false);
      addBox(scene, 0.34, 0.03, length, middleX, 0.056, middleZ, rust, angle, 0, 0, false);
      const markerCount = Math.floor(length / 6);
      for (let marker = 0; marker < markerCount; marker += 1) {
        const along = (marker + 0.5) / markerCount;
        const markerX = THREE.MathUtils.lerp(start.x, end.x, along);
        const markerZ = THREE.MathUtils.lerp(start.z, end.z, along);
        for (const side of [-1, 1]) {
          addBox(
            scene, 0.28, 0.14, 1.25,
            markerX + Math.cos(angle) * side * (width * 0.5 + 0.2),
            0.07,
            markerZ - Math.sin(angle) * side * (width * 0.5 + 0.2),
            rust, angle, 0, 0, false
          );
        }
      }
    }
  }

  // Main causeway (House -> Nuclear Plant & Coolant Junction), plus West (Factory) and East (Railway) branches.
  addRoadBranch([
    { x: 0, z: -9.6 },
    { x: 0, z: 8 },
    { x: 1.5, z: 29 },
    { x: 4.5, z: 52 },
    { x: 3, z: 74 },
    { x: -2, z: 91 }
  ], 13);
  addRoadBranch([
    { x: 1.5, z: 29 },
    { x: -24, z: 36 },
    { x: -45, z: 42 },
    { x: -72, z: 42 }
  ], 9);
  addRoadBranch([
    { x: 4.5, z: 52 },
    { x: 26, z: 52 },
    { x: 45, z: 52 }
  ], 9);

  // Ruined factory shells form distant walls around the walkable route.
  buildFactoryShell(scene, materials, -26, 15, 17, 16, 11, 0, colliders, cityLights);
  buildFactoryShell(scene, materials, 28, 30, 19, 18, 13, 1, colliders, cityLights);
  buildFactoryShell(scene, materials, -34, 55, 20, 17, 14, 2, colliders, cityLights);
  buildFactoryShell(scene, materials, 32, 68, 18, 17, 12, 3, colliders, cityLights);
  buildFactoryShell(scene, materials, -49, 88, 15, 18, 10, 4, colliders, cityLights);
  buildFactoryShell(scene, materials, 48, 96, 17, 18, 12, 5, colliders, cityLights);

  // Broken conduit runs link the ruins and hint at the facility's old power grid.
  for (const side of [-1, 1]) {
    const x = side * 15;
    addBeam(
      scene,
      new THREE.Vector3(x, 1.7, 14),
      new THREE.Vector3(x + side * 4, 1.7, 32),
      0.28,
      darkMetal
    );
    addBeam(
      scene,
      new THREE.Vector3(x + side * 4, 1.7, 32),
      new THREE.Vector3(x + side * 4, 0.25, 37),
      0.28,
      rust
    );
    addBeam(
      scene,
      new THREE.Vector3(side * 18, 2.1, 52),
      new THREE.Vector3(side * 25, 2.1, 61),
      0.22,
      metal
    );
  }

  // Damaged generators make small cyan landmarks beside the main path.
  buildGenerator(scene, materials, -10.5, 29, true, colliders);
  buildGenerator(scene, materials, 17, 47, false, colliders);
  buildGenerator(scene, materials, -13, 69, true, colliders);
  buildGenerator(scene, materials, 17, 83, false, colliders);

  // Tall, broken transmission towers create a layered industrial skyline.
  buildTower(scene, materials, -40, 25, 17, -1, colliders);
  buildTower(scene, materials, 41, 54, 15, 1, colliders);
  buildTower(scene, materials, -46, 76, 19, 1, colliders);
  buildTower(scene, materials, 42, 91, 16, -1, colliders);

  buildPlayerHouse(scene, materials, colliders, cityLights);
  buildResidentialDistrict(scene, materials, colliders, timelineProps, addRoadBranch);
  buildResearchDistrict(scene, materials, colliders, timelineProps, addRoadBranch);
  buildNatureRecoveryDistrict(scene, materials, colliders, timelineProps, addRoadBranch);
  buildDemolishedFactory(scene, materials, colliders, cityLights);
  buildDemolishedRailway(scene, materials, colliders, cityLights);

  addRubbleInstances(scene, materials, random, colliders);
  const warningBeacon = buildNuclearPlant(scene, materials, colliders, cityLights);
  const updateEffects = createWorldEffects(scene, warningBeacon);

  // Nuclear plant coolant junction directly beside the reactor at (-6.5, 91).
  const relay = new THREE.Group();
  relay.position.set(-6.5, 0, 91);
  addBoxCollider(colliders, -6.5, 91, 2.4, 2.0);
  addBox(relay, 2.4, 0.45, 2.0, 0, 0.22, 0, darkMetal);
  addBox(relay, 1.5, 1.1, 1.1, 0, 0.98, 0, rust);
  addBox(relay, 1.75, 0.2, 1.25, 0, 1.62, 0, metal);
  addBox(relay, 0.72, 0.28, 0.18, 0, 1.78, 0.56, darkMetal);
  // Tall recognizable junction beacon mast & damaged control panel.
  addCylinder(relay, 0.08, 3.2, -0.75, 3.1, -0.4, darkMetal);
  addSphere(relay, 0.24, -0.75, 4.75, -0.4, energy);
  addBox(relay, 0.9, 0.85, 0.45, 1.45, 0.55, 0.2, metal, -0.3);

  // Large pipes physically connecting the coolant junction to the nuclear reactor at z = 96.
  addBeam(scene, new THREE.Vector3(-6.9, 1.35, 91.4), new THREE.Vector3(-5.8, 2.2, 97.2), 0.34, metal);
  addBeam(scene, new THREE.Vector3(-5.8, 1.15, 91.4), new THREE.Vector3(-4.2, 1.9, 97.2), 0.28, rust);
  // Damaged valves & visible coolant leaks + puddles beneath leaks.
  addCylinder(scene, 0.36, 0.14, -6.35, 1.75, 94.3, rust);
  const coolantMat = new THREE.MeshStandardMaterial({
    color: 0x5eeeff,
    emissive: 0x1eb8d9,
    emissiveIntensity: 1.35,
    roughness: 0.22,
    transparent: true,
    opacity: 0.85
  });
  const coolantLeakMeshes = [
    addCylinder(scene, 0.09, 1.65, -6.35, 0.85, 94.3, coolantMat, 6),
    addCylinder(scene, 1.35, 0.03, -6.35, 0.02, 94.3, coolantMat, 10),
    addCylinder(scene, 0.95, 0.03, -5.0, 0.02, 93.2, coolantMat, 10)
  ];

  const screwMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd18a,
    emissive: 0xe68a2e,
    emissiveIntensity: 1.4,
    roughness: 0.35,
    metalness: 0.5
  });
  const screwLeft = addCylinder(relay, 0.07, 0.26, -0.18, 1.78, 0.68, screwMaterial, 6);
  screwLeft.rotation.x = Math.PI / 2;
  const screwRight = addCylinder(relay, 0.07, 0.26, 0.18, 1.78, 0.68, screwMaterial, 6);
  screwRight.rotation.x = Math.PI / 2;

  const relayGlow = new THREE.PointLight(0x3de0f0, 2.2, 11);
  relayGlow.position.set(0, 1.9, 0.9);
  relay.add(relayGlow);
  scene.add(relay);

  // Environmental storytelling around the disaster site: warning signs, damaged vehicle, tools & documents.
  const signMat = new THREE.MeshStandardMaterial({ color: 0xe6a832, roughness: 0.6 });
  for (const [sx, sz, srot] of [[-7.2, 77, 0.2], [7.2, 79, -0.25], [-9.2, 86, 0.15]]) {
    addCylinder(scene, 0.06, 1.6, sx, 0.8, sz, darkMetal);
    addBox(scene, 0.65, 0.55, 0.08, sx, 1.5, sz, signMat, srot, 0, 0.08);
  }
  const cart = new THREE.Group();
  cart.position.set(-14, 0, 82);
  cart.rotation.set(0.06, 0.45, 0.22);
  addBox(cart, 2.6, 0.95, 4.0, 0, 0.65, 0, rust);
  addBox(cart, 2.2, 0.85, 1.5, 0, 1.45, -0.8, metal);
  scene.add(cart);
  addBoxCollider(colliders, -14, 82, 3.0, 4.2);

  // Scattered tools, toolbox & maintenance documents (non-blocking).
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.9 });
  addBox(scene, 0.75, 0.35, 0.45, -7.8, 0.18, 88.2, rust, 0.4, 0, 0, false);
  addBox(scene, 0.42, 0.02, 0.54, -8.5, 0.02, 88.8, paperMat, 0.3, 0, 0, false);
  addBox(scene, 0.42, 0.02, 0.54, -9.1, 0.02, 89.2, paperMat, -0.5, 0, 0, false);

  // Small path beacons reinforce the route without cluttering its center.
  for (const z of [38, 63, 88]) {
    const routeX = z < 50 ? 2 : z < 78 ? 5.5 : 6;
    for (const side of [-1, 1]) {
      const beacon = new THREE.Group();
      beacon.position.set(routeX + side * 8.3, 0, z);
      addBox(beacon, 0.75, 1.8, 0.75, 0, 0.9, 0, darkMetal);
      addBox(beacon, 0.9, 0.18, 0.9, 0, 1.8, 0, rust);
      addSphere(beacon, 0.22, 0, 2.05, 0, energy);
      scene.add(beacon);
      addBoxCollider(colliders, routeX + side * 8.3, z, 0.9, 0.9);
      const beaconHalo = addSphere(beacon, 0.36, 0, 2.05, 0, cityLights.material);
      beaconHalo.visible = false;
      cityLights.meshes.push(beaconHalo);
    }
  }

  const salvageables = createSalvageables(scene, materials, colliders);
  const upgradeStation = createUpgradeStation(scene, materials, colliders);
  const magneticTargets = createMagneticTargets(scene, materials, colliders);
  const chronoAnchor = createChronoAnchor(scene, materials, colliders);
  const evidenceTerminal = createEvidenceTerminal(scene, materials, colliders);
  const factoryTerminal = createTerminalAt(scene, materials, colliders, -50, 42, 1.2);
  const railwayTerminal = createTerminalAt(scene, materials, colliders, 49, 52, -1.2);
  const auxSwitches = createAuxiliarySwitches(scene, materials, colliders);
  const puzzles = createDistrictPuzzles(scene, materials, colliders);
  const storyLogs = createStoryLogs(scene, materials);
  const npcs = createNPCs(scene, materials, colliders);
  const powerGrid = createPowerGrid(scene, materials);
  const futureMachine = createFutureMachine(scene, materials, colliders);
  const futureSalvage = createFutureSalvage(scene, colliders);
  salvageables.push(futureSalvage);

  const worldState = {
    currentTimeline: "FUTURE",
    activeLevel: 1,
    discoveredDisaster: false,
    foundScrewEvidence: false,
    screwsTightened: false,
    powerRelayRepaired: false,
    level1Complete: false,
    factoryDiscovered: false,
    factoryMistakePrevented: false,
    level2Complete: false,
    railwayDiscovered: false,
    railwayMistakePrevented: false,
    level3Complete: false,
    firstPastTripShown: false,
    discoveredLogIds: [],
    endingChosen: null,
    lostRobotChoice: null,
    lastMessageFound: false,
    auxPowerRestored: false,
    memoryIds: [],
    achievements: [],
    timelineEvents: [],
    solvedPuzzleIds: [],
    talkedNpcIds: [],
    discoveredSecretIds: []
  };

  const exploration = createExplorationExtras(scene, materials, colliders, worldState);

  return {
    colliders,
    relay,
    evidenceTerminal,
    factoryTerminal,
    railwayTerminal,
    auxSwitches,
    puzzles,
    storyLogs,
    exploration,
    coolantLeakMeshes,
    relayPosition: relay.position,
    salvageables,
    upgradeStation,
    magneticTargets,
    chronoAnchor,
    npcs,
    powerGrid,
    cityLights,
    timelineProps,
    futureMachine,
    futureSalvage,
    relayVisuals: {
      screwLeft,
      screwRight,
      screwMaterial,
      glow: relayGlow
    },
    worldState,
    lighting: { sun, hemisphere },
    updateEffects
  };
}
