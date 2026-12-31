# april

A Discord mod for Windows with its own launcher: thousands of themes, a full look editor, message history and a set of small tools. Themed on *Your Lie in April*. It's a fork of [Vencord](https://github.com/Vendicated/Vencord).

## Install

1. Download `April.Launcher.exe` from the [latest release](https://github.com/greedylastwish/april/releases/latest).
2. Close Discord, open `April.Launcher.exe` and press **Install**.
3. In Discord, click the april logo in the server list. Everything is in that window.

Windows may warn you about the file, because it isn't signed. You can also build it yourself, see below.

When a new version is out, april says so when you open it. Press **Update now** and it updates itself and Discord. You keep the same file, and your settings stay.

There is also `April.Discord.exe`, which has no window. It puts april in Discord if it isn't there yet, and opens Discord. Updates are downloaded for the next time you open it.

To remove it, open `April.Launcher.exe` and press **Uninstall**. Your settings stay on your PC in case you come back.

## April: Macro

The launcher also has a **Macro** page. It downloads, updates and opens April: Macro, a separate program that records your setup in Anime Guardians X (or any other game) and plays it for you, with auto rejoin. You can also get only the macro [here](https://github.com/greedylastwish/april/raw/macro/April%20Macro.exe).

## What's in it

- **Themes**: still and moving backgrounds, filtered by color, type, anime or game, and genre. You can add your own.
- **Your own look**: colors, fonts, icons, cursors, layouts, menus and whole looks to start from, each on its own page with previews.
- **Performance**: three modes, from everything on to nothing moving.
- **Plugins**: nearly everything starts switched off, and Discord looks the way it comes until you pick a theme.
- **Safety**: files are looked at before you download them, with warnings for known scams, look-alike links and secrets you're about to send.
- **Music and video**: a Spotify player you can put anywhere, and the YouTube video you're watching as your activity.
- **Deleted messages**: keeps deleted and edited messages, only on your PC.
- **Link Protection and Translate**: cleaner links, warnings about dangerous ones, and messages in your language.
- **Discord's own look**: one switch for plain Discord, without uninstalling.

## Good to know

- Launchers from before version 1.0.27 keep working and update like before.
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
