import {SpriteCreature} from './creature.js';
import {
    RAD, angleDiff, clamp, decay, edgeSteer, random, stepFactor,
} from './util.js';

const ICON_SIZE = 30;

// Pointer closer than this always scares the ladybug.
const TOUCH_DISTANCE = 78;
// Within this range a fast approaching pointer does too.
const ALERT_DISTANCE = 170;
const ALERT_SPEED = 320;

const FLIGHT_MARGIN = 90;
const EDGE_INFLUENCE = 150;

function smootherstep(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function bezier(t, p0, p1, p2, p3) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

/**
 * A ladybug that strolls around, stops now and then, and takes off when
 * the pointer gets too close - or sometimes just because it feels like it.
 */
export class Ladybug extends SpriteCreature {
    constructor(world, frames) {
        super(world, 'ladybug', frames.walk[0], ICON_SIZE);

        this.collisionRadius = 17;

        this._frames = frames;
        this._state = 'walking';
        this._frame = 0;
        this._frameTimer = 0;

        this._speed = 1.05;
        this._targetSpeed = 1.25;
        this._turnRate = 0;
        this._drift = 0;
        this._driftTarget = 0;

        this._turnTimer = 0;
        this._speedTimer = 0;
        this._pauseTimer = 0;
        this._walkedFor = 0;

        this._flight = {
            x0: 0, y0: 0, x1: 0, y1: 0,
            c1x: 0, c1y: 0, c2x: 0, c2y: 0,
            progress: 0, duration: 0.4, angle: 0,
        };
    }

    update() {
        const {dt, k} = this.world;

        if (this._state === 'walking')
            this._decide(dt);

        this._animate(dt);

        switch (this._state) {
        case 'walking':
            this._walk(dt, k);
            break;
        case 'opening':
            this._creep(k);
            break;
        case 'flying':
            this._fly(dt);
            break;
        }
    }

    _decide(dt) {
        this._walkedFor += dt;

        if (this._threatened()) {
            this._takeOff(true);
        } else if (this._walkedFor > 12 && Math.random() < 0.035 * dt) {
            // Restless: hop to somewhere else for no particular reason.
            this._takeOff(false);
        }
    }

    _threatened() {
        const world = this.world;
        const dx = this.x - world.pointerX;
        const dy = this.y - world.pointerY;
        const distance = Math.hypot(dx, dy);

        if (distance < TOUCH_DISTANCE)
            return true;

        if (distance > ALERT_DISTANCE)
            return false;

        const closing = (world.pointerVX * dx + world.pointerVY * dy) / distance;
        return closing > ALERT_SPEED;
    }

    _takeOff(escape) {
        this._state = 'opening';
        this._frame = 0;
        this._frameTimer = 0;
        this.setFrame(this._frames.wings[0]);
        this._planFlight(escape);
    }

    _planFlight(escape) {
        const world = this.world;
        const monitor = world.monitor;
        const flight = this._flight;

        const minX = monitor.x + FLIGHT_MARGIN;
        const maxX = monitor.x + monitor.width - FLIGHT_MARGIN;
        const minY = monitor.y + FLIGHT_MARGIN;
        const maxY = monitor.y + monitor.height - FLIGHT_MARGIN;
        const centerX = monitor.x + monitor.width / 2;
        const centerY = monitor.y + monitor.height / 2;

        flight.x0 = this.x;
        flight.y0 = this.y;

        // Preferred direction: away from the pointer when escaping,
        // anywhere otherwise.
        let dirX;
        let dirY;

        if (escape) {
            dirX = this.x - world.pointerX;
            dirY = this.y - world.pointerY;
        } else {
            const angle = random(0, Math.PI * 2);
            dirX = Math.cos(angle);
            dirY = Math.sin(angle);
        }

        let length = Math.hypot(dirX, dirY);
        if (length < 0.001) {
            const angle = random(0, Math.PI * 2);
            dirX = Math.cos(angle);
            dirY = Math.sin(angle);
            length = 1;
        }
        dirX /= length;
        dirY /= length;

        // Stay clear of the edges and drift slightly towards the middle.
        let edgeX = 0;
        let edgeY = 0;
        const left = (this.x - minX) / EDGE_INFLUENCE;
        const right = (maxX - this.x) / EDGE_INFLUENCE;
        const top = (this.y - minY) / EDGE_INFLUENCE;
        const bottom = (maxY - this.y) / EDGE_INFLUENCE;

        if (left < 1)
            edgeX += (1 - left) ** 2;
        if (right < 1)
            edgeX -= (1 - right) ** 2;
        if (top < 1)
            edgeY += (1 - top) ** 2;
        if (bottom < 1)
            edgeY -= (1 - bottom) ** 2;

        const toCenterX = centerX - this.x;
        const toCenterY = centerY - this.y;
        const toCenter = Math.hypot(toCenterX, toCenterY) || 1;
        const wobble = random(0, Math.PI * 2);

        const pull = escape ? 0.12 : 0.3;
        const keep = escape ? 0.62 : 0.5;

        let aimX = dirX * keep + edgeX * 0.9 + toCenterX / toCenter * pull +
            Math.cos(wobble) * 0.24;
        let aimY = dirY * keep + edgeY * 0.9 + toCenterY / toCenter * pull +
            Math.sin(wobble) * 0.24;

        const aimLength = Math.hypot(aimX, aimY);
        if (aimLength > 0.001) {
            aimX /= aimLength;
            aimY /= aimLength;
        }

        const reach = escape ? random(340, 520) : random(220, 380);
        let targetX = clamp(this.x + aimX * reach, minX, maxX);
        let targetY = clamp(this.y + aimY * reach, minY, maxY);

        // Boxed in: fly towards the middle of the screen instead.
        if (Math.hypot(targetX - this.x, targetY - this.y) < 80) {
            const step = clamp(Math.min(monitor.width, monitor.height) * 0.25, 80, 220);

            targetX = clamp(this.x + toCenterX / toCenter * step, minX, maxX);
            targetY = clamp(this.y + toCenterY / toCenter * step, minY, maxY);
        }

        flight.x1 = targetX;
        flight.y1 = targetY;

        // Two control points give the flight a lazy S-shaped curve.
        const directX = targetX - this.x;
        const directY = targetY - this.y;
        const directLength = Math.hypot(directX, directY);

        let normalX = 0;
        let normalY = 0;
        if (directLength > 0.001) {
            normalX = -directY / directLength;
            normalY = directX / directLength;
        }

        const side = Math.random() < 0.5 ? -1 : 1;
        const bend1 = random(0.3, 0.6) *
            clamp(directLength * 0.52, 80, 230) * side;
        const bend2 = random(0.18, 0.4) *
            clamp(directLength * 0.34, 50, 170) * -side;

        const t1 = random(0.25, 0.35);
        const t2 = random(0.72, 0.82);

        flight.c1x = clamp(this.x + directX * t1 + normalX * bend1, minX, maxX);
        flight.c1y = clamp(this.y + directY * t1 + normalY * bend1, minY, maxY);
        flight.c2x = clamp(this.x + directX * t2 + normalX * bend2, minX, maxX);
        flight.c2y = clamp(this.y + directY * t2 + normalY * bend2, minY, maxY);

        flight.duration = escape ? random(0.34, 0.44) : random(0.5, 0.7);
        flight.progress = 0;
        flight.angle = Math.atan2(directY, directX) / RAD;
    }

    _startFlying() {
        this._state = 'flying';
        this._frame = 0;
        this._frameTimer = 0;
        this.setFrame(this._frames.flight[0]);
    }

    _creep(k) {
        // Wings opening: barely moving yet.
        const step = 0.16 * Math.min(1, k);

        this.x += Math.cos(this.heading * RAD) * step;
        this.y += Math.sin(this.heading * RAD) * step;
    }

    _fly(dt) {
        const flight = this._flight;

        flight.progress += dt / flight.duration;

        const t = smootherstep(Math.min(1, flight.progress));
        const ahead = smootherstep(Math.min(1, flight.progress + 0.035));

        const x = bezier(t, flight.x0, flight.c1x, flight.c2x, flight.x1);
        const y = bezier(t, flight.y0, flight.c1y, flight.c2y, flight.y1);
        const nextX = bezier(ahead, flight.x0, flight.c1x, flight.c2x, flight.x1);
        const nextY = bezier(ahead, flight.y0, flight.c1y, flight.c2y, flight.y1);

        const moveX = nextX - x;
        const moveY = nextY - y;

        if (Math.abs(moveX) + Math.abs(moveY) > 0.001) {
            const target = Math.atan2(moveY, moveX) / RAD;

            flight.angle += angleDiff(target, flight.angle) * 0.28;
            this.heading = flight.angle;
        }

        this.x = x;
        this.y = y;

        if (flight.progress >= 1)
            this._land();
    }

    _land() {
        const flight = this._flight;

        this.x = flight.x1;
        this.y = flight.y1;

        this._frameTimer = 0;

        if (this._threatened()) {
            // Still being chased, go again.
            this._state = 'opening';
            this._frame = 0;
            this.setFrame(this._frames.wings[0]);
            this._planFlight(true);
            return;
        }

        this._state = 'closing';
        this._frame = this._frames.wings.length - 1;
        this.setFrame(this._frames.wings[this._frame]);
    }

    _startWalking() {
        this._state = 'walking';
        this._frame = 0;
        this._frameTimer = 0;
        this.setFrame(this._frames.walk[0]);

        this.heading = (this.heading + (Math.random() - 0.5) * 70) % 360;
        this._targetSpeed = random(0.95, 1.7);
        this._driftTarget = 0;
        this._pauseTimer = 0;
        this._walkedFor = 0;
    }

    _walk(dt, k) {
        const world = this.world;

        this._turnTimer -= dt;
        if (this._turnTimer <= 0) {
            this._turnTimer = random(0.35, 1.1);
            this._driftTarget = (Math.random() - 0.5) * 2.4;

            if (Math.random() < 0.14)
                this._pauseTimer = random(0.5, 2.2);
        }

        const paused = this._pauseTimer > 0;
        if (paused)
            this._pauseTimer -= dt;

        this._speedTimer -= dt;
        if (this._speedTimer <= 0) {
            this._speedTimer = random(0.8, 2.6);
            this._targetSpeed = random(0.85, 1.75);
        }

        this._drift += (this._driftTarget - this._drift) * stepFactor(0.035, k);

        let steer = 0;
        if (!paused) {
            steer = this._drift +
                edgeSteer(this.x, this.y, this.heading, world.monitor, 110) * 0.22 +
                this.separation() * 0.06;
        }

        this._turnRate += (steer - this._turnRate) * stepFactor(0.12, k);
        this._turnRate = clamp(this._turnRate * decay(0.985, k), -4.5, 4.5);
        this.heading = (this.heading + this._turnRate * k) % 360;

        const target = paused ? 0 : this._targetSpeed;
        this._speed += (target - this._speed) * stepFactor(paused ? 0.1 : 0.035, k);

        const slowdown = 1 - Math.min(0.22, Math.abs(this._turnRate) / 22);
        const step = this._speed * slowdown * k;

        this.x += Math.cos(this.heading * RAD) * step;
        this.y += Math.sin(this.heading * RAD) * step;
    }

    _animate(dt) {
        const frames = this._frames;

        this._frameTimer += dt;

        switch (this._state) {
        case 'walking':
            if (this._speed < 0.08 || this._frameTimer < 0.048)
                return;

            this._frameTimer = 0;
            this._frame = (this._frame + 1) % frames.walk.length;
            this.setFrame(frames.walk[this._frame]);
            break;

        case 'opening':
            if (this._frameTimer < 0.032)
                return;

            this._frameTimer = 0;
            this._frame++;

            if (this._frame >= frames.wings.length)
                this._startFlying();
            else
                this.setFrame(frames.wings[this._frame]);
            break;

        case 'flying':
            if (this._frameTimer < 0.018)
                return;

            this._frameTimer = 0;
            this._frame = (this._frame + 1) % frames.flight.length;
            this.setFrame(frames.flight[this._frame]);
            break;

        case 'closing':
            if (this._frameTimer < 0.032)
                return;

            this._frameTimer = 0;
            this._frame--;

            if (this._frame < 0)
                this._startWalking();
            else
                this.setFrame(frames.wings[this._frame]);
            break;
        }
    }
}
