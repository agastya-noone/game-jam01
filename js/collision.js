export const ROBOT_RADIUS = 0.55;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isColliderActive(collider) {
  if (collider.isActive && !collider.isActive()) {
    return false;
  }
  if (collider.object && !collider.object.visible) {
    return false;
  }
  return true;
}

function resolveCircleVsBox(position, radius, collider) {
  const closestX = clamp(position.x, collider.minX, collider.maxX);
  const closestZ = clamp(position.z, collider.minZ, collider.maxZ);
  const dx = position.x - closestX;
  const dz = position.z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return false;
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    position.x += (dx / dist) * overlap;
    position.z += (dz / dist) * overlap;
    return true;
  }

  // Robot center is inside the box; push out through the nearest face.
  const leftPenetration = position.x - collider.minX;
  const rightPenetration = collider.maxX - position.x;
  const frontPenetration = position.z - collider.minZ;
  const backPenetration = collider.maxZ - position.z;
  const minPenetration = Math.min(
    leftPenetration,
    rightPenetration,
    frontPenetration,
    backPenetration
  );

  if (minPenetration === leftPenetration) {
    position.x = collider.minX - radius;
  } else if (minPenetration === rightPenetration) {
    position.x = collider.maxX + radius;
  } else if (minPenetration === frontPenetration) {
    position.z = collider.minZ - radius;
  } else {
    position.z = collider.maxZ + radius;
  }
  return true;
}

function resolveCircleVsCircle(position, radius, collider) {
  const cx = collider.object ? collider.object.position.x : collider.x;
  const cz = collider.object ? collider.object.position.z : collider.z;
  const dx = position.x - cx;
  const dz = position.z - cz;
  const minDistance = radius + collider.radius;
  const distSq = dx * dx + dz * dz;

  if (distSq >= minDistance * minDistance) {
    return false;
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const overlap = minDistance - dist;
    position.x += (dx / dist) * overlap;
    position.z += (dz / dist) * overlap;
    return true;
  }

  position.x = cx + minDistance;
  return true;
}

export function resolveCollisions(position, colliders, radius = ROBOT_RADIUS) {
  if (!colliders || colliders.length === 0) {
    return;
  }

  // Two passes resolve corner and multi-collider contacts smoothly.
  for (let pass = 0; pass < 2; pass += 1) {
    let moved = false;
    for (const collider of colliders) {
      if (!isColliderActive(collider)) {
        continue;
      }
      if (collider.type === "circle") {
        if (resolveCircleVsCircle(position, radius, collider)) {
          moved = true;
        }
      } else if (resolveCircleVsBox(position, radius, collider)) {
        moved = true;
      }
    }
    if (!moved) {
      break;
    }
  }
}
