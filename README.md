# Ambed Fly

<p align="center">
  <strong>Animated flies and ladybugs for the GNOME desktop.</strong>
</p>

<p align="center">
  Watch them wander around your screen and react to your mouse.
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

Ambed Fly adds small animated flies and ladybugs to your GNOME desktop.

They wander around the screen, turn smoothly, and react when your mouse pointer gets close. Flies also react to moving windows.

You can choose flies, ladybugs, or a mix of both, and decide how many appear.

---

## Features

* Animated flies and ladybugs
* Natural wandering and smooth turns
* Reacts to your mouse pointer
* Flies react to moving windows
* Choose the type and the number (1 to 40) in the settings
* Soft shadows under each creature
* Lightweight and unobtrusive
* Native GNOME Shell extension

---

## Compatibility

Works with **GNOME Shell 45 to 51** on any Linux distribution that uses GNOME (Ubuntu, Fedora, Debian, Arch, and others).

<p align="center">
  <img src="https://img.shields.io/badge/GNOME%20Shell-45%20to%2051-4A86CF?style=flat-square&logo=gnome&logoColor=white" alt="GNOME Shell 45 to 51">
  <img src="https://img.shields.io/badge/Linux-Compatible-333333?style=flat-square&logo=linux&logoColor=white" alt="Linux">
</p>

---

## Installation

### Option 1: Easy way (recommended)

1. Open the extension page: **[Ambed Fly on GNOME Extensions](https://extensions.gnome.org/extension/10787/ambed-fly/)**
2. Turn the switch to **ON** (or click **Install**).
3. Done. No terminal needed.

> If the switch does not appear, install the **GNOME Shell integration** browser add-on when the page asks for it, then refresh the page.

### Option 2: Manual way (from GitHub)

Use this only if Option 1 does not work for you.

**Step 1.** Open a terminal and install the needed tools. Copy the line that matches your system:

| System | Command |
| --- | --- |
| Ubuntu / Debian | `sudo apt install git libglib2.0-bin` |
| Fedora | `sudo dnf install git glib2` |
| Arch Linux | `sudo pacman -S git glib2` |

> Not sure which one? If you use Ubuntu, take the first line.

**Step 2.** Download the extension and install it:

```bash
git clone https://github.com/walid-rouibah/ambed-fly.git
cd ambed-fly
bash install.sh
```

**Step 3.** Restart your GNOME session so it can find the new extension:

* **Most systems (Wayland):** log out, then log back in.
* **X11 only:** press `Alt + F2`, type `r`, then press `Enter`.

**Step 4.** Open the **Extensions** app (or **Extension Manager**), find **Ambed Fly**, and switch it **ON**.

> Having a problem? If the installer says `glib-compile-schemas` is missing, go back to Step 1, install the tools, and run `bash install.sh` again from the `ambed-fly` folder.

---

## Settings

Open the **Extensions** app, click the settings icon next to **Ambed Fly**, and choose:

* The type: flies, ladybugs, or both
* The number of creatures, from 1 to 40 (the default is 1)

---

## License

Ambed Fly is open-source software licensed under the **GNU General Public License v3.0**.

See the [LICENSE](LICENSE) file for details.

---

## Author

<p align="center">
  <strong>Walid Rouibah</strong>
</p>

<p align="center">
  <i>Curiosity is the pulse of discovery.</i>
</p>

---

## For Developers

To build the package for the GNOME Extensions website, run this from the project folder (requires `gnome-extensions`):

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

Then upload `dist/ambed-fly@walid.shell-extension.zip` to your GNOME Extensions developer account.
