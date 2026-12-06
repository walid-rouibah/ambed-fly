import Cairo from 'gi://cairo';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {
    DEG, angleDiff, clamp, forEachNearbyCreature, random,
} from './util.js';

const CHROME = {};

function createShadow(size) {
    const width = size + 8;
    const height = Math.ceil(size * 0.55);
    const area = new St.DrawingArea({
        width,
        height,
        reactive: false,
    });

    area.connect('repaint', () => {
        const [surfaceWidth, surfaceHeight] = area.get_surface_size();
        const cr = area.get_context();
        const cx = surfaceWidth / 2;
        const cy = surfaceHeight / 2;
        const rx = surfaceWidth * 0.46;
        const ry = surfaceHeight * 0.46;

        cr.setOperator(Cairo.Operator.CLEAR);
        cr.paint();
        cr.setOperator(Cairo.Operator.OVER);

        cr.save();
        cr.translate(cx, cy);
        cr.scale(rx, ry);
        cr.arc(0, 0, 1, 0, 2 * Math.PI);
        cr.clip();

        const gradient = new Cairo.RadialGradient(0, 0, 0, 0, 0, 1);
        gradient.addColorStopRGBA(0, 0, 0, 0, 0.24);
        gradient.addColorStopRGBA(0.32, 0, 0, 0, 0.18);
        gradient.addColorStopRGBA(0.68, 0, 0, 0, 0.07);
        gradient.addColorStopRGBA(1, 0, 0, 0, 0);
        cr.setSource(gradient);
        cr.paint();
        cr.restore();
        cr.$dispose();
    });

    return area;
}

/**
 * Base class for everything that walks around the desktop. Positions
 * are the centre of the creature, in stage coordinates.
 */
export class Creature {
    constructor(world, kind) {
        const monitor = world.monitor;

        this.world = world;
        this.kind = kind;
        this.extent = 16;
        this.collisionRadius = 16;
        this.heading = random(0, 360);

        const insetX = Math.min(100, monitor.width / 2);
        const insetY = Math.min(100, monitor.height / 2);
        this.x = monitor.x + insetX + Math.random() * (monitor.width - 2 * insetX);
        this.y = monitor.y + insetY + Math.random() * (monitor.height - 2 * insetY);
    }

    /** Steering angle that keeps the creature away from its neighbours. */
    separation() {
        let steer = 0;
        const searchRange = this.collisionRadius + 18 + 28;

        forEachNearbyCreature(this.world, this.x, this.y, searchRange, other => {
            if (other === this)
                return;

            const dx = this.x - other.x;
            const dy = this.y - other.y;
            const range = this.collisionRadius + other.collisionRadius + 28;
            const distance = Math.hypot(dx, dy);

            if (distance >= range || distance < 0.001)
                return;

            const away = Math.atan2(dy, dx) * DEG;
            steer += angleDiff(away, this.heading) * (1 - distance / range);
        });

        return steer;
    }

    keepInside() {
        const monitor = this.world.monitor;
        const padX = Math.min(this.extent + 8, monitor.width / 2);
        const padY = Math.min(this.extent + 8, monitor.height / 2);

        this.x = clamp(this.x, monitor.x + padX, monitor.x + monitor.width - padX);
        this.y = clamp(this.y, monitor.y + padY, monitor.y + monitor.height - padY);
    }

    destroy() {
        this.world = null;
    }
}

/** A creature drawn from a handful of pre-rendered frames. */
export class SpriteCreature extends Creature {
    constructor(world, kind, gicon, iconSize) {
        super(world, kind);

        this.extent = iconSize / 2;
        this._shadowWidth = iconSize + 8;
        this._shadowHeight = Math.ceil(iconSize * 0.55);
        this.shadow = createShadow(iconSize);
        Main.layoutManager.addChrome(this.shadow, CHROME);
        this._gicon = gicon;

        this.icon = new St.Icon({
            gicon,
            icon_size: iconSize,
            reactive: false,
        });
        this.icon.set_pivot_point(0.5, 0.5);
        Main.layoutManager.addChrome(this.icon, CHROME);
    }

    setFrame(gicon) {
        if (gicon === this._gicon)
            return;

        this._gicon = gicon;
        this.icon.set_gicon(gicon);
    }

    applyPosition() {
        this.shadow.set_position(
            this.x - this._shadowWidth / 2,
            this.y - this._shadowHeight / 2 + 2);
        this.icon.set_position(this.x - this.extent, this.y - this.extent);
        this.icon.rotation_angle_z = this.heading + 90;
    }

    destroy() {
        this.icon.destroy();
        this.icon = null;
        this.shadow.destroy();
        this.shadow = null;
        super.destroy();
    }
}
