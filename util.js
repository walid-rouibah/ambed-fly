export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;

export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function random(min, max) {
    return min + Math.random() * (max - min);
}

/** Shortest signed difference between two angles, in degrees. */
export function angleDiff(target, current) {
    const diff = (target - current) % 360;
    if (diff > 180)
        return diff - 360;
    if (diff < -180)
        return diff + 360;
    return diff;
}

export function bearing(fromX, fromY, toX, toY) {
    return Math.atan2(toY - fromY, toX - fromX) * DEG;
}

/**
 * The movement constants in this extension are tuned per 60 Hz frame.
 * These helpers rescale them for the real elapsed time, where k is the
 * number of 60 Hz frames that passed since the previous update.
 */
export function stepFactor(factor, k) {
    return 1 - Math.pow(1 - factor, k);
}

export function decay(factor, k) {
    return Math.pow(factor, k);
}

export function forEachNearbyCreature(world, x, y, radius, callback) {
    const grid = world.creatureGrid;
    const cellSize = world.creatureCellSize;

    if (!grid || !cellSize) {
        for (const creature of world.creatures)
            callback(creature);
        return;
    }

    const minCellX = Math.floor((x - radius) / cellSize);
    const maxCellX = Math.floor((x + radius) / cellSize);
    const minCellY = Math.floor((y - radius) / cellSize);
    const maxCellY = Math.floor((y + radius) / cellSize);

    for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
        for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
            const bucket = grid.get(`${cellX},${cellY}`);
            if (!bucket)
                continue;

            for (const creature of bucket)
                callback(creature);
        }
    }
}

/**
 * Steering angle (degrees, relative to the heading) that points away
 * from the monitor edges. Zero while the position is clear of them.
 */
export function edgeSteer(x, y, heading, monitor, margin) {
    const left = x - monitor.x;
    const right = monitor.x + monitor.width - x;
    const top = y - monitor.y;
    const bottom = monitor.y + monitor.height - y;

    let forceX = 0;
    let forceY = 0;

    if (left < margin)
        forceX += ((margin - left) / margin) ** 2;
    if (right < margin)
        forceX -= ((margin - right) / margin) ** 2;
    if (top < margin)
        forceY += ((margin - top) / margin) ** 2;
    if (bottom < margin)
        forceY -= ((margin - bottom) / margin) ** 2;

    if (forceX === 0 && forceY === 0)
        return 0;

    return angleDiff(Math.atan2(forceY, forceX) * DEG, heading);
}
