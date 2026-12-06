import {SpriteCreature} from './creature.js';
import {
    RAD, angleDiff, bearing, clamp, decay, edgeSteer, random, stepFactor,
} from './util.js';

const ICON_SIZE = 35;

/**
 * A fly that only walks. Each one has its own temperament: curious flies
 * like to follow a calm pointer around, timid ones bolt as soon as the
 * pointer heads their way.
 */
export class Fly extends SpriteCreature {
    constructor(world, frames) {
        super(world, 'fly', frames[0], ICON_SIZE);

        this.collisionRadius = 16;

        this._frames = frames;
        this._frame = 0;
        this._frameTimer = 0;

        this._curiosity = random(0.25, 1);
        this._timidity = random(0.35, 1);

        this._speed = 1.5;
        this._targetSpeed = 2;
        this._turnRate = 0;
        this._drift = 0;

        this._mode = 'wander';
        this._modeEnd = world.now + random(2, 5);
        this._calmUntil = 0;
        this._standoff = 90;
        this._fleeHeading = 0;
        this._fleeBias = 0;
        this._windowSlot = 0.5;
    }

    update() {
        const {now, dt, k} = this.world;

        this._think(now);
        this._move(k);
        this._animate(dt);
    }

    _think(now) {
        const world = this.world;

        const dx = this.x - world.pointerX;
        const dy = this.y - world.pointerY;
        const distance = Math.hypot(dx, dy);

        // How fast the pointer is travelling towards the fly.
        const closing = distance > 1
            ? (world.pointerVX * dx + world.pointerVY * dy) / distance
            : 0;

        const reach = 120 + 100 * this._timidity;
        const threatened = distance < 46 ||
            (distance < reach && closing > 190 - 80 * this._timidity);

        if (threatened) {
            if (this._mode !== 'flee') {
                this._mode = 'flee';
                this._fleeBias = random(-35, 35);
                this._modeEnd = now + random(0.5, 1);
                this._calmUntil = now + random(4, 9);
            }

            this._fleeHeading = Math.atan2(dy, dx) / RAD + this._fleeBias;
            this._modeEnd = Math.max(this._modeEnd, now + 0.35);
            return;
        }

        if (world.windowMoved) {
            if (this._mode !== 'window')
                this._windowSlot = random(0.2, 0.8);

            this._mode = 'window';
            this._modeEnd = now + 0.65;
            return;
        }

        if (now >= this._modeEnd)
            this._chooseMode(now, distance);
    }

    _chooseMode(now, distance) {
        const calm = this.world.pointerSpeed < 220;

        if (this._mode === 'wander') {
            const roll = Math.random();

            if (roll < 0.3) {
                this._mode = 'pause';
                this._modeEnd = now + random(0.4, 1.8);
                return;
            }

            const interested = now > this._calmUntil && calm &&
                distance > 150 && distance < 900;

            if (interested && roll < 0.3 + 0.5 * this._curiosity) {
                const duration = random(2.5, 5.5);

                this._mode = 'approach';
                this._modeEnd = now + duration;
                this._calmUntil = now + duration + random(4, 10);
                this._standoff = random(75, 125);
                return;
            }
        }

        this._mode = 'wander';
        this._modeEnd = now + random(1.5, 4);
        this._targetSpeed = random(0.7, 3.9);
    }

    _move(k) {
        const world = this.world;

        let steer = 0;
        let boost = 0;
        let jitter = 0.55;
        let response = 0.035;

        switch (this._mode) {
        case 'flee':
            steer = angleDiff(this._fleeHeading, this.heading) * 0.12;
            this._targetSpeed = 4.6;
            response = 0.14;
            break;

        case 'approach': {
            const dx = world.pointerX - this.x;
            const dy = world.pointerY - this.y;
            const distance = Math.hypot(dx, dy);
            let aim = Math.atan2(dy, dx) / RAD;

            if (distance < this._standoff) {
                // Close enough: stand there and watch the pointer.
                steer = angleDiff(aim, this.heading) * 0.04;
                this._targetSpeed = 0;
                response = 0.1;
                jitter = 0.15;
            } else {
                if (distance < 140)
                    aim += Math.sin(this.heading * RAD) * 35;

                steer = angleDiff(aim, this.heading) * 0.055;
                this._targetSpeed = clamp(distance / 90, 0.9, 2.8);
            }
            break;
        }

        case 'window': {
            const rect = world.windowRect;
            const aim = bearing(
                this.x, this.y,
                rect.x + rect.width * this._windowSlot, rect.y - 15);

            steer = angleDiff(aim, this.heading) * 0.06;
            boost = 1.2;
            break;
        }

        case 'pause':
            this._targetSpeed = 0;
            response = 0.1;
            jitter = 0.12;
            break;

        default:
            this._drift = clamp(
                (this._drift + (Math.random() - 0.5) * 0.55 * k) * decay(0.96, k),
                -2.2, 2.2);
            steer = this._drift;

            if (Math.random() < 0.008 * k)
                this._targetSpeed = random(0.7, 3.9);
        }

        // Never sit right under the pointer.
        const awayX = this.x - world.pointerX;
        const awayY = this.y - world.pointerY;
        const pointerDistance = Math.hypot(awayX, awayY);

        if (pointerDistance < 48 && pointerDistance > 0.001) {
            const away = Math.atan2(awayY, awayX) / RAD;
            steer += angleDiff(away, this.heading) * 0.12 * (48 - pointerDistance) / 48;
        }

        steer += edgeSteer(this.x, this.y, this.heading, world.monitor, 110) * 0.13;
        steer += this.separation() * 0.05;

        this._turnRate = clamp(
            (this._turnRate + ((Math.random() - 0.5) * jitter + steer) * k) * decay(0.91, k),
            -6, 6);
        this.heading = (this.heading + this._turnRate * k) % 360;

        this._speed += (this._targetSpeed - this._speed) * stepFactor(response, k);

        const slowdown = 1 - Math.min(0.3, Math.abs(this._turnRate) / 22);
        const step = (this._speed + boost) * slowdown * k;

        this.x += Math.cos(this.heading * RAD) * step;
        this.y += Math.sin(this.heading * RAD) * step;
    }

    _animate(dt) {
        if (this._speed < 0.15)
            return;

        this._frameTimer += dt;

        const interval = 0.025 + Math.max(0, 2.2 - this._speed) * 0.02;
        if (this._frameTimer < interval)
            return;

        this._frameTimer = 0;
        this._frame = (this._frame + 1) % this._frames.length;
        this.setFrame(this._frames[this._frame]);
    }
}
