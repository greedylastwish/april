/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { execFile } from "child_process";
import { desktopCapturer } from "electron";

/*
 * Discord can't see your browser, but Windows knows what's playing, the same way it does for the buttons over the volume.
 * From open windows only their titles are read, and from the address bar only the number of a YouTube video. Every other
 * address stays where it is: it isn't even handed to april
 */
export interface Playing { title: string; by: string; playing: boolean; /** Seconds */ at: number; length: number; id?: string; music?: boolean; live?: boolean; }

/** Costs next to nothing, so this can be asked often. True if a browser window has a YouTube tab in front */
export async function inFront(): Promise<string | undefined> {
    const all = await desktopCapturer.getSources({ types: ["window"], thumbnailSize: { width: 0, height: 0 }, fetchWindowIcons: false }).catch(() => []);
    return all.find(w => / [-|\u2013\u2014] YouTube(?: Music)?(?: |$)/.test(w.name))?.name;
}

const ASK = `
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Wait-For($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if ($t.Wait(4000)) { $t.Result } }
$M = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$P = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$list = @()
foreach ($s in (Wait-For ($M::RequestAsync()) $M).GetSessions()) {
  if ($s.SourceAppUserModelId -notmatch 'chrome|edge|firefox|brave|opera|vivaldi|308046B0AF4A39CB|arc|zen|thorium|librewolf') { continue }
  $i = Wait-For ($s.TryGetMediaPropertiesAsync()) $P; $t = $s.GetTimelineProperties(); $on = [string]$s.GetPlaybackInfo().PlaybackStatus -eq 'Playing'
  $at = $t.Position.TotalSeconds; if ($on -and $t.LastUpdatedTime.Year -gt 2000) { $at += ([DateTimeOffset]::Now - $t.LastUpdatedTime).TotalSeconds }
  $list += @{ title = $i.Title; by = $i.Artist; playing = $on; at = $at; length = $t.EndTime.TotalSeconds }
}
$video = ''; $music = $false; $front = ''
if ($env:APRIL_FIND -eq '1') {
  Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
  $A = [System.Windows.Automation.AutomationElement]; $walk = [System.Windows.Automation.TreeWalker]::ControlViewWalker; $T = [System.Windows.Automation.ControlType]
  foreach ($w in $A::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
    if ($w.Current.Name -notmatch ' [-|\\u2013\\u2014] YouTube') { continue }
    $todo = New-Object System.Collections.Queue; $todo.Enqueue($w); $n = 0
    while ($todo.Count -and $n -lt 500 -and -not $video) {
      $e = $todo.Dequeue(); $n++; $kind = $e.Current.ControlType
      if ($kind -eq $T::Document) { continue }
      if ($kind -eq $T::Edit) { $v = $null; if ($e.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$v) -and $v.Current.Value -match '^(?:https?://)?(?:www\\.|m\\.)?(music\\.)?youtube\\.com/(?:watch\\?(?:[^#]*&)?v=|shorts/|live/)([\\w-]{11})') { $video = $Matches[2]; $music = [bool]$Matches[1]; $front = $w.Current.Name } }
      $c = $walk.GetFirstChild($e); while ($c) { $todo.Enqueue($c); $c = $walk.GetNextSibling($c) }
    }
    if ($video) { break }
  }
}
@{ list = $list; video = $video; music = $music; front = $front } | ConvertTo-Json -Compress -Depth 4
`;
const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
/** What's playing on YouTube. `known` is the title it had last time, for when its tab isn't the one in front anymore */
export async function playing(_: Electron.IpcMainInvokeEvent, known: string, find: boolean): Promise<Playing | null> {
    if (process.platform !== "win32") return null;
    const title = await inFront();
    const text = await new Promise<string>((done, no) => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", "-"], { timeout: 20_000, windowsHide: true, maxBuffer: 1e6, env: { ...process.env, APRIL_FIND: find ? "1" : "0" } }, (e, out) => e && !out ? no(e) : done(out)).stdin!.end(`& {${ASK}}\n\n`));
    const got = JSON.parse(text.slice(text.indexOf("{"))), list: Playing[] = [got.list ?? []].flat(), is = (p: Playing, name?: string) => !!name && !!plain(p.title) && plain(name).includes(plain(p.title));
    const one = list.find(p => p.playing && is(p, title)) ?? list.find(p => is(p, title)) ?? list.find(p => known && plain(p.title) === plain(known));
    // The address belongs to the window it was read from, which may not be the one that's playing
    return one ? { ...one, music: got.music || / YouTube Music/.test(title ?? ""), live: !one.length, id: got.video && is(one, got.front) ? got.video : undefined } : null;
}

export interface Channel { name: string; url: string; followers?: string; face?: string; }
const channels = new Map<string, Channel>();
const page = (url: string) => fetch(url, { headers: { "accept-language": "en" }, signal: AbortSignal.timeout(10_000) });
/** YouTube's own answer for sites that show a video, and once per channel its public page */
export async function about(_: Electron.IpcMainInvokeEvent, id: string, more: boolean): Promise<Channel | null> {
    if (!/^[\w-]{11}$/.test(id)) return null;
    const res = await page(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
    if (!res.ok) return null;
    const { author_name: name, author_url: url } = await res.json(), had = channels.get(url), out: Channel = had ?? { name, url };
    if (had || !more || !/^https:\/\/www\.youtube\.com\/(?:@|channel\/|c\/|user\/)[^/?#]+$/.test(url)) return out;
    try {
        const seen = await page(url), html = seen.ok ? await seen.text() : "";
        out.followers = /"([\d.,]+[KMB]?) subscribers"/.exec(html)?.[1];
        out.face = /<meta property="og:image" content="(https:\/\/yt3\.[\w.]+\/[^"]+)"/.exec(html)?.[1];
        if (channels.size > 60) channels.clear();
        channels.set(url, out);
    } catch { /* Then it goes without the number */ }
    return out;
}
