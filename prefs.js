import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const CREATURE_TYPES = ['fly', 'ladybug', 'both'];

export default class AmbedFlyPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        // Keep the settings object alive for as long as the window is.
        window._settings = settings;
        let countChangedId = 0;
        window.connect('close-request', () => {
            if (countChangedId)
                settings.disconnect(countChangedId);
            window._settings = null;
        });

        window.set_default_size(520, 420);

        const page = new Adw.PreferencesPage();
        window.add(page);

        const header = new Adw.PreferencesGroup();
        header.add(new Gtk.Label({
            label: 'Ambed Fly',
            css_classes: ['title-1'],
            halign: Gtk.Align.CENTER,
            margin_top: 12,
            margin_bottom: 6,
        }));
        page.add(header);

        const options = new Adw.PreferencesGroup();
        page.add(options);

        const countRow = new Adw.ActionRow({
            title: 'Number of creatures',
        });
        const countScale = new Gtk.Scale({
            orientation: Gtk.Orientation.HORIZONTAL,
            adjustment: new Gtk.Adjustment({
                lower: 1,
                upper: 40,
                step_increment: 1,
                page_increment: 5,
            }),
            digits: 0,
            draw_value: true,
            hexpand: true,
            width_request: 240,
        });
        countRow.add_suffix(countScale);
        countRow.set_activatable_widget(countScale);
        options.add(countRow);

        const typeRow = new Adw.ComboRow({
            title: 'Creature type',
            model: Gtk.StringList.new([
                'Fly',
                'Ladybug',
                'Fly and ladybug',
            ]),
        });
        options.add(typeRow);

        const syncCount = () => {
            countScale.set_value(settings.get_int('creature-count'));
        };
        countScale.connect('value-changed', () => {
            const count = Math.round(countScale.get_value());
            if (count !== settings.get_int('creature-count'))
                settings.set_int('creature-count', count);
        });
        countChangedId = settings.connect('changed::creature-count', syncCount);
        syncCount();

        const showType = () => {
            const configuredType = settings.get_string('creature-type');
            let index = CREATURE_TYPES.indexOf(configuredType);

            if (index < 0) {
                index = 0;
                settings.set_string('creature-type', CREATURE_TYPES[index]);
            }
            typeRow.selected = index;
        };

        typeRow.connect('notify::selected', () => {
            settings.set_string('creature-type', CREATURE_TYPES[typeRow.selected]);
        });

        showType();

    }
}
