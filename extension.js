import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {Fly} from './fly.js';
import {Ladybug} from './ladybug.js';
import {clamp, forEachNearbyCreature} from './util.js';

const TICK_MS = 16;
const MAX_CREATURES = 40;
const MAX_FAILURES = 5;
const CREATURE_CELL_SIZE = 64;

export default class AmbedFlyExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._frames = null;
        this._creatures = [];
        this._failures = 0;
        this._firstKind = Math.random() < 0.5 ? 'fly' : 'ladybug';
        this._lastWindow = null;

        const now = GLib.get_monotonic_time() / 1e6;
        this._world = {
            monitor: null,
            creatures: this._creatures,
            creatureGrid: new Map(),
            creatureCellSize: CREATURE_CELL_SIZE,
            now,
            dt: 0.016,
            k: 1,
            pointerX: 0,
            pointerY: 0,
            pointerVX: 0,
            pointerVY: 0,
            pointerSpeed: 0,
            windowMoved: false,
            windowRect: {x: 0, y: 0, width: 0, height: 0},
        };

        const [x, y] = global.get_pointer();
        this._world.pointerX = x;
        this._world.pointerY = y;

        this._settingsId = this._settings.connect('changed', (_settings, key) => {
            this._syncCreatures();
        });

        this._syncCreatures();

        this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, TICK_MS, () => this._tick());
        GLib.Source.set_name_by_id(this._timeoutId, '[ambed-fly] tick');
    }

    disable() {
        if (this._timeoutId) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = 0;
        }

        if (this._settingsId) {
            this._settings.disconnect(this._settingsId);
            this._settingsId = 0;
        }

        for (const creature of this._creatures)
            creature.destroy();

        this._creatures = null;
        this._frames = null;
        this._world = null;
        this._settings = null;
        this._lastWindow = null;
    }

    _tick() {
        if (!this._creatures) {
            this._timeoutId = 0;
            return GLib.SOURCE_REMOVE;
        }

        try {
            this._step();
            this._failures = 0;
        } catch (e) {
            console.error(e);

            // A broken update would otherwise throw sixty times a second.
            if (++this._failures >= MAX_FAILURES) {
                this._timeoutId = 0;
                return GLib.SOURCE_REMOVE;
            }
        }

        return GLib.SOURCE_CONTINUE;
    }

    _step() {
        if (!this._updateWorld())
            return;

        if (this._creatures.length === 0 && !this._syncCreatures())
            return;

        this._buildCreatureGrid();

        for (const creature of this._creatures)
            creature.update();

        this._buildCreatureGrid();
        this._resolveCollisions();

        for (const creature of this._creatures) {
            creature.keepInside();
            creature.applyPosition();
        }
    }

    _updateWorld() {
        const monitor = Main.layoutManager.primaryMonitor;
        if (!monitor)
            return false;

        const world = this._world;
        const now = GLib.get_monotonic_time() / 1e6;
        const dt = clamp(now - world.now, 0.008, 0.035);

        world.monitor = monitor;
        world.now = now;
        world.dt = dt;
        world.k = dt * 60;

        // Pointer position and a smoothed velocity in pixels per second.
        const [x, y] = global.get_pointer();

        world.pointerVX = (x - world.pointerX) / dt * 0.35 + world.pointerVX * 0.65;
        world.pointerVY = (y - world.pointerY) / dt * 0.35 + world.pointerVY * 0.65;
        world.pointerSpeed = Math.hypot(world.pointerVX, world.pointerVY);
        world.pointerX = x;
        world.pointerY = y;

        this._trackWindow(world);

        return true;
    }

    // Flies get excited when the focused window is dragged around.
    _trackWindow(world) {
        world.windowMoved = false;

        if (!this._creatures.some(creature => creature.kind === 'fly'))
            return;

        const window = global.display.focus_window;
        if (!window || window.minimized) {
            this._lastWindow = null;
            return;
        }

        const rect = window.get_frame_rect();
        const last = this._lastWindow;

        if (last && (Math.abs(rect.x - last.x) > 1 || Math.abs(rect.y - last.y) > 1))
            world.windowMoved = true;

        this._lastWindow = {x: rect.x, y: rect.y};
        world.windowRect.x = rect.x;
        world.windowRect.y = rect.y;
        world.windowRect.width = rect.width;
        world.windowRect.height = rect.height;
    }

    _kindForIndex(index, type) {
        if (type === 'ladybug')
            return 'ladybug';
        if (type === 'both')
            return index % 2 === 0 ? this._firstKind : this._otherKind();
        return 'fly';
    }

    _otherKind() {
        return this._firstKind === 'fly' ? 'ladybug' : 'fly';
    }

    /**
     * Brings the creatures in line with the settings. Existing creatures
     * are kept as long as their kind still matches, so changing the count
     * only adds or removes the ones at the end.
     */
    _syncCreatures() {
        const type = this._settings.get_string('creature-type');
        const count = clamp(this._settings.get_int('creature-count'), 1, MAX_CREATURES);
        const desiredKinds = Array.from({length: count}, (_, index) =>
            this._kindForIndex(index, type));

        let keep = 0;

        while (keep < desiredKinds.length && keep < this._creatures.length &&
               this._creatures[keep].kind === desiredKinds[keep])
            keep++;

        for (const creature of this._creatures.splice(keep))
            creature.destroy();

        if (keep === desiredKinds.length)
            return true;

        if (!this._world.monitor)
            this._world.monitor = Main.layoutManager.primaryMonitor;

        if (!this._world.monitor)
            return false;

        for (let i = keep; i < desiredKinds.length; i++)
            this._creatures.push(this._spawn(desiredKinds[i]));

        return true;
    }

    _spawn(kind) {
        const world = this._world;

        switch (kind) {
        case 'ladybug':
            return new Ladybug(world, this._loadFrames());
        default:
            return new Fly(world, this._loadFrames().fly);
        }
    }

    _buildCreatureGrid() {
        const grid = this._world.creatureGrid;
        grid.clear();

        for (let i = 0; i < this._creatures.length; i++) {
            const creature = this._creatures[i];
            creature._spatialIndex = i;

            const cellX = Math.floor(creature.x / CREATURE_CELL_SIZE);
            const cellY = Math.floor(creature.y / CREATURE_CELL_SIZE);
            const key = `${cellX},${cellY}`;
            let bucket = grid.get(key);

            if (!bucket) {
                bucket = [];
                grid.set(key, bucket);
            }

            bucket.push(creature);
        }
    }

    // The frames are shared by every creature, so each file is loaded once.
    _loadFrames() {
        if (this._frames)
            return this._frames;

        const assets = this.dir.get_child('assets');
        const load = (folder, names) => names.map(
            name => Gio.FileIcon.new(assets.get_child(folder).get_child(name)));

        this._frames = {
            fly: load('fly_frame', ['fly_frame1.png', 'fly_frame2.png', 'fly_frame3.png']),
            walk: load('ladybugs_1', ['ladybug_1.png', 'ladybug_2.png', 'ladybug_3.png']),
            flight: load('ladybugs_2', ['ladybug_1.png', 'ladybug_2.png', 'ladybug_3.png']),
            wings: load('ladybugs_2', ['ladybug_01.png', 'ladybug_02.png', 'ladybug_03.png']),
        };

        return this._frames;
    }

    _resolveCollisions() {
        const creatures = this._creatures;
        const world = this._world;

        if (creatures.length < 2)
            return;

        for (let i = 0; i < creatures.length; i++) {
            const a = creatures[i];

            forEachNearbyCreature(world, a.x, a.y, a.collisionRadius + 18, b => {
                if (b._spatialIndex <= i)
                    return;

                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const distance = Math.hypot(dx, dy);
                const minimum = a.collisionRadius + b.collisionRadius;

                if (distance >= minimum)
                    return;

                let nx;
                let ny;

                if (distance > 0.001) {
                    nx = dx / distance;
                    ny = dy / distance;
                } else {
                    const angle = Math.random() * Math.PI * 2;
                    nx = Math.cos(angle);
                    ny = Math.sin(angle);
                }

                const push = (minimum - distance) * 0.55;

                a.x -= nx * push;
                a.y -= ny * push;
                b.x += nx * push;
                b.y += ny * push;
            });
        }
    }
}
