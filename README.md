# Ambed Fly

<p align="center">
  <strong>Animated flies and ladybugs for the GNOME desktop.</strong>
</p>

<p align="center">
  Watch flies and ladybugs wander around your desktop and react to pointer movement.
</p>

<p align="center">
  <a href="https://extensions.gnome.org/extension/10787/ambed-fly/">
    <img src="https://img.shields.io/badge/Install%20from%20GNOME%20Extensions-4A86CF?style=for-the-badge&logo=gnome&logoColor=white" alt="Install Ambed Fly from GNOME Extensions">
  </a>
</p>

<p align="center">
  <img src="assets/screenshot.png" alt="Ambed Fly running on the GNOME desktop" width="720">
</p>

---

## About

Ambed Fly adds animated flies and ladybugs to your GNOME desktop.

They wander around the screen, change direction smoothly, and react to nearby pointer movement. Flies also respond to moving windows.

Choose flies, ladybugs, or a mixture of both, and set how many appear in the preferences.

---

## Features

* Animated flies and ladybugs
* Natural wandering and smooth direction changes
* Pointer interaction
* Flies react to moving windows
* Adjustable creature type and count from 1 to 40
* Subtle contact shadows add depth beneath each creature
* Lightweight and unobtrusive
* Minimal design
* Native GNOME Shell extension

---

## Compatibility

Ambed Fly supports **GNOME Shell 45–51**.

It is designed to work across Linux distributions using a compatible version of GNOME Shell.

<p align="center">
  <img src="https://img.shields.io/badge/GNOME%20Shell-45%20to%2051-4A86CF?style=flat-square&logo=gnome&logoColor=white" alt="GNOME Shell 45–51">
  <img src="https://img.shields.io/badge/Linux-Compatible-333333?style=flat-square&logo=linux&logoColor=white" alt="Linux">
</p>

---

## Installation

### GNOME Extensions

The recommended and easiest way to install Ambed Fly is through the official GNOME Extensions website.

<p align="center">
  <a href="https://extensions.gnome.org/extension/10787/ambed-fly/">
    <img src="https://img.shields.io/badge/Install%20Ambed%20Fly-4A86CF?style=for-the-badge&logo=gnome&logoColor=white" alt="Install Ambed Fly">
  </a>
</p>

Open the page, click **Install**, and enable the extension.

No terminal or manual installation is required.

### Manual Installation

These steps install the latest source version from GitHub. You need GNOME Shell
45–51, Git, and the GLib schema compiler (`glib-compile-schemas`).

1. Open a terminal.
2. Install Git and the GLib tools for your distribution if they are not already
   installed:

   **Ubuntu or Debian**

   ```bash
   sudo apt install git libglib2.0-bin
   ```

   **Fedora**

   ```bash
   sudo dnf install git glib2
   ```

   **Arch Linux**

   ```bash
   sudo pacman -S git glib2
   ```

3. Download the project and run its installer:

   ```bash
   git clone https://github.com/walid-rouibah/ambed-fly.git
   cd ambed-fly
   bash install.sh
   ```

4. **Log out of your GNOME session and log back in.** This lets GNOME Shell
   discover the newly installed extension.
5. Open the **Extensions** app, find **Ambed Fly**, and switch it on.

The installer places the extension in your user account, so administrator
permissions are not needed for installation. It compiles the settings schema
automatically. If the installer reports that `glib-compile-schemas` is missing,
install the GLib tools package listed for your distribution and run
`bash install.sh` again from the `ambed-fly` directory.

### Build a GNOME Extensions package

With `gnome-extensions` installed, create the upload bundle from the project
root:

```bash
gnome-extensions pack . \
  --extra-source=creature.js \
  --extra-source=fly.js \
  --extra-source=ladybug.js \
  --extra-source=util.js \
  --extra-source=assets \
  --extra-source=LICENSE \
  --out-dir=dist \
  --force
```

Upload `dist/ambed-fly@walid.shell-extension.zip` from your GNOME Extensions
developer account. The package includes the runtime modules, artwork, and
license; the generated schema cache is not included.

---

## License

Ambed Fly is open-source software licensed under the **GNU General Public License v3.0**.

See the [LICENSE](LICENSE) file for the full license text.

---

## Creature Count

The default is one fly. Use the count slider in the extension preferences to
choose any number from 1 to 40.

## Author

<p align="center">
  <strong>Walid Rouibah</strong>
</p>

<p align="center">
  <i>Curiosity is the pulse of discovery.</i>
</p>
