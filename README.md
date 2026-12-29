# april

A Discord mod for Windows with its own launcher: thousands of themes, a full look editor, message history and a set of small tools. Themed on *Your Lie in April*. It's a fork of [Vencord](https://github.com/Vendicated/Vencord).

## Install

1. Download `April.exe` from the [latest release](https://github.com/greedylastwish/fatal/releases/latest).
2. Close Discord, open `April.exe` and press **Install**.
3. In Discord, click the april logo in the server list. Everything is in that window.

Windows may warn you about the file, because it isn't signed. You can also build it yourself, see below.

When a new version is out, april says so when you open it. Press **Update now** and it updates itself and Discord. You keep the same file, and your settings stay.

To remove it, open `April.exe` and press **Uninstall**. Your settings stay on your PC in case you come back.

## What's in it

- **Themes**: still and moving backgrounds, filtered by color, type, anime or game, and genre. You can add your own.
- **Personalize**: fonts, corners, outlines, icons, pointers, layouts and whole looks to start from.
- **Plugins**: everything starts switched off, and Discord looks the way it comes until you pick a theme.
- **Deleted Messages and Message History**: two plugins that keep deleted and edited messages, only on your PC.
- **Tools**: notes, focus timer, reminders, countdowns and more.
- **Discord's own look**: one switch for plain Discord, without uninstalling.

## Good to know

- april was called Fatal until version 1.0.27. An older `Fatal.exe` keeps working and updates like before.
- Client mods are against Discord's terms of service. Use it at your own risk.
- april isn't affiliated with Discord or Vencord.
- The backgrounds and their previews are other people's art. The license covers the code, not the pictures.

## Build

```sh
npm install -g esbuild@0.28.2
./build.sh
```

You need Node 22 or later and Go 1.22 or later. `discord/` is the part that runs inside Discord, `launcher/` is the program that installs it.

## Releasing

Change the version in `launcher/ui/version.json` on `main`. GitHub builds april, tests it and publishes the release by itself (`.github/workflows/release.yml`), and everyone's launcher offers the update.

## License

GPL-3.0-or-later, the same as Vencord. See [LICENSE](LICENSE) and `discord/scripts/build/CREDITS.txt`.
