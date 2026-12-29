/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** The parts of Discord a plugin belongs to, in the order they're shown */
export const AREAS = ["Messages", "Saving things", "Writing", "Pings", "Finding chats", "Servers", "People", "Calls", "Pictures and files", "Links", "Music", "Your activity", "Privacy", "Focus and rest", "Shortcuts", "Fun"] as const;
export type Area = typeof AREAS[number];
export const AREA_ICON: Record<Area, string> = { "Messages": "inbox", "Saving things": "archive", "Writing": "type", "Pings": "bell", "Finding chats": "search", "Servers": "compass", "People": "person", "Calls": "headphones", "Pictures and files": "image", "Links": "link", "Music": "headphones", "Your activity": "pulse", "Privacy": "shield", "Focus and rest": "calm", "Shortcuts": "sliders", "Fun": "paw" };

export interface About { icon: string; area: Area; what: string; does: string[]; where: string; with?: string[]; }
const a = (icon: string, area: Area, what: string, does: string, where: string, pals = ""): About => ({ icon, area, what, does: does.split("|"), where, with: pals ? pals.split(",") : undefined });

/** What each plugin does, in plain words. The page and the search both read these */
export const ABOUT: Record<string, About> = {
    // ---------- Messages ----------
    MessageArchive: a("archive", "Saving things", "Keeps deleted and edited messages for good, on this PC only.", "With Deleted Messages on, they stay in their chat after a restart|Saves their pictures|A timeline you can search|Nothing is ever uploaded", "In chats, and on the Archive page", "MessageLogger"),
    MessageLogger: a("note", "Messages", "Leaves deleted messages in the chat and shows what an edited one said before.", "26 colors for deleted messages, or your own hex codes, in 8 styles|Earlier versions of edited messages|Can skip bots, yourself, people, channels or servers", "In chats", "MessageArchive"),
    Bookmarks: a("bookmark", "Saving things", "Keeps messages you want to find again.", "Right-click a message to bookmark it|Search through them|Jump back to the message", "Message menu, and Bookmarks under Tools", "Reminders"),
    Labels: a("ticket", "Saving things", "Your own labels for messages and people, and words that light up.", "Right-click a message or a person and pick a label|Make your own, each with a color|Messages with your words stand out|Only you see any of it", "Message and person menus, and Labels under Tools", "Bookmarks,KeywordAlerts"),
    MessageFrames: a("window", "Messages", "Frames around messages, twelve kinds.", "Right-click a message to frame it|Or frame all of yours, pings, replies or bots|Only you see them", "Message menu, and in chats", "Labels,EmojiEffects"),
    EmojiEffects: a("sparkle", "Messages", "Emoji that move, and words that set off a burst of shapes.", "Nine movements|When you point at them, once, or all the time|Your own words, each with its shape", "In chats, and under messages", "MessageFrames"),
    Reminders: a("alarm", "Saving things", "Reminds you about a message, or anything you write down.", "Right-click a message and pick a time|Write your own|Missed ones show when Discord next opens", "Message menu, and Reminders under Tools", "Bookmarks"),
    MessageClickActions: a("pointer", "Shortcuts", "Edit, reply or delete with a click.", "Double-click your message to edit it|Double-click someone else's to reply|Hold Backspace and click to delete", "In chats", "QuickReply"),
    MessageLinkEmbeds: a("link", "Links", "Shows the message behind a message link, without leaving the chat.", "Pictures and embeds included|Can leave out servers, channels or people|Two styles of card", "Under message links in chats"),
    QuickReply: a("back", "Shortcuts", "Reply and edit without touching the mouse.", "Ctrl+Up and Ctrl+Down pick the message to reply to|Ctrl+Shift+Up and Down pick one of yours to edit", "The message box", "MessageClickActions,NoReplyMention"),
    MoreQuickReactions: a("sparkle", "Messages", "Puts more of your reactions in the bar that shows over a message.", "Pick how many, up to 42", "The bar over a message", "WhoReacted"),
    WhoReacted: a("person", "Messages", "Shows who reacted, right beside the reaction.", "Small pictures next to each count|Right-click a message for everyone in one grid, grouped by reaction|Click a picture to open their profile", "Under messages, and the message menu", "MoreQuickReactions"),
    HideMedia: a("hidden", "Privacy", "Hides the pictures and cards of single messages.", "A button over messages that have them|Stays hidden until you show it again", "The bar over a message", "BlurNSFW"),
    RevealAllSpoilers: a("brush", "Messages", "Opens every spoiler at once.", "Ctrl-click one to open them all in that message|Ctrl+Shift-click for the whole chat", "Spoilers in chats"),
    NoBlockedMessages: a("shield", "Privacy", "Takes blocked and ignored people's messages out of chats completely.", "No more \"blocked message\" line|Can include people you ignore", "In chats"),
    JumpToTop: a("compass", "Finding chats", "Goes to the first message of a channel.", "A button in the top bar", "Top of a chat"),
    ViewRaw: a("code", "Messages", "Shows a message exactly as it was typed, with all its signs.", "Copy the text or everything about it|Leaves out your email and phone number", "The bar over a message, and menus for channels and servers"),
    Translate: a("type", "Messages", "Translates messages you read and messages you send.", "Google, DeepL or Kagi|Can translate what you send by itself", "Message menu, and the message box"),
    TimeFormat: a("hourglass", "Messages", "Writes message times your way.", "12 or 24 hours, with or without seconds|Full dates, or how long ago", "Times in chats"),
    // ---------- Writing ----------
    CharacterCounter: a("chart", "Writing", "Counts the letters while you type.", "Turns yellow, then red, close to the limit", "The message box"),
    SendTimestamps: a("calendar", "Writing", "Sends times that everyone sees in their own time zone.", "Pick a date from the message box|Or type a time in backticks, like `3:30 PM`", "The message box"),
    SilentMessageToggle: a("bell", "Writing", "Sends messages that don't make a sound for the other side.", "One button to switch it|Can turn itself off after one message", "The message box", "SilentTyping"),
    SilentTyping: a("hidden", "Privacy", "Nobody sees that you're typing.", "Can still show it in channels you pick|Optional button to switch it", "The message box", "SilentMessageToggle"),
    VoiceMessages: a("headphones", "Writing", "Records and sends voice messages from your PC.", "Listen before you send|Send a sound file as one", "Right-click the plus in the message box", "VoiceDownload"),
    CuteCommands: a("paw", "Fun", "Small commands for being nice.", "/hug, /pat, /boop, /love, /cheer, /sleepy, /cry, /hide, /kitty and /bunny", "The message box"),
    ClearURLs: a("broom", "Links", "Cleans tracking out of links before you send them.", "The link still goes to the same place", "Links you send"),
    NoReplyMention: a("bell", "Writing", "Replies don't ping people unless you want them to.", "Lists of people and roles that are treated differently", "Replies", "QuickReply"),
    // ---------- Pings ----------
    ReadAllNotificationsButton: a("check", "Pings", "Marks everything as read in one go.", "A button in the server list|A shortcut you choose|Can include DMs", "Server list", "UnreadList"),
    UnreadList: a("inbox", "Pings", "Every unread chat in one list, pings first.", "Open one, or mark it as read without opening it", "Unread under Tools", "ReadAllNotificationsButton"),
    KeywordAlerts: a("search", "Pings", "Tells you when somebody says one of your words.", "As many words as you like|Whole words only, if you want|Can skip bots", "Notifications"),
    OnePingPerDM: a("bell", "Pings", "One sound per unread DM, however many messages come in.", "DMs, group chats or both|Can still ring for mentions", "DM sounds"),
    NotificationVolume: a("headphones", "Pings", "Its own volume for Discord's sounds, apart from calls.", "One slider", "Discord's sounds"),
    RelationshipNotifier: a("person", "Pings", "Tells you when someone unadds you or sends you a friend request, and when you're removed from a server or group chat.", "Also notices what happened while you were away|Pick which ones you want", "Notifications"),
    // ---------- Servers ----------
    PinDMs: a("target", "Finding chats", "Keeps the DMs you choose at the top.", "Your own categories with colors|Order them by hand or by last message|Icons, looks and ping counts for categories|By name, or unread first", "DM list, right-click a DM", "QuickJump"),
    QuickJump: a("compass", "Finding chats", "Gets you to any chat from anywhere.", "Search every chat you have|The last ones you opened|Nine spots on Ctrl+Alt+1 to 9", "Quick jump under Tools", "PinDMs"),
    HideChannels: a("hidden", "Finding chats", "Takes channels out of your own list.", "Nobody else sees a difference|Pings still reach you", "Right-click a channel", "ShowHiddenChannels"),
    ShowHiddenChannels: a("shield", "Servers", "Shows channels you can't open, with a lock.", "Their name, topic and who can see them|Never the messages. Discord doesn't send those", "Channel list", "PermissionsViewer"),
    SearchHelper: a("search", "Finding chats", "Builds Discord searches from simple boxes.", "Who, where, when and what's attached|Save the ones you use often", "Search under Tools"),
    BetterFolders: a("folder", "Servers", "Opens server folders in a strip of their own.", "Close the others by itself|Choose which icons stay|Its own animation|Size and backdrop of the strip|Three more looks for closed folders|Can open by pointing", "Server list", "PlainFolderIcon"),
    PlainFolderIcon: a("folder", "Servers", "A plain folder instead of four tiny server icons.", "In the folder's own color", "Server list", "BetterFolders"),
    ServerInfo: a("info", "Servers", "Everything about a server on one page.", "Owner, dates, channels, roles, boosts and features|Friends, blocked and ignored people in it", "Right-click a server", "PermissionsViewer"),
    ServerListIndicators: a("chart", "Servers", "How many friends are online and how many servers you're in.", "Show one or both", "Server list"),
    MemberCount: a("chart", "Servers", "How many people are online, in voice and in the server.", "Full numbers or short ones, like 12.3K|Pills, plain text or a bar|A card when you point at a server", "Member list, and pointing at a server", "ServerInfo"),
    PermissionsViewer: a("shield", "Servers", "Shows who may do what.", "Allowed, denied and not set, each in its own color|Search and filter|For servers, channels and people", "Right-click a server, channel or person", "ShowHiddenChannels"),
    // ---------- People ----------
    EditUsers: a("brush", "People", "Changes how someone looks, for you only.", "Another name, picture, banner or color|They never know, and nobody else sees it", "Right-click a person"),
    AprilUsers: a("sparkle", "People", "A blossom on the profiles and names of people who use april too.", "On profiles, next to names in chats and in the member list|Your friends and DMs are looked up by themselves, one every few seconds|You decide if others see yours. It adds a few invisible letters to your About Me|For anyone else, it shows once you have opened their profile", "Profiles, chats and the member list", "MyBadges"),
    MyBadges: a("shield", "People", "Badges of your own on your profile.", "Shapes in any color, or your own pictures|Seven kinds of backing|Beside your name in chats, if you like|Only you see them", "Your profile, and My badges under Tools", "EditUsers"),
    ShowMeYourName: a("type", "People", "Usernames beside nicknames, or no nicknames at all.", "Pick the order|Friends' nicknames too", "Names in chats"),
    PlatformIndicators: a("window", "People", "Shows whether someone's on a computer, a phone or the web.", "Member list, chats and profiles, each on its own switch|Filled, lines, letters or circles, in any size", "Beside names"),
    RoleColorEverywhere: a("palette", "People", "People's role color in more places.", "Mentions, voice, reactions and polls|Can color the messages too", "Names across Discord", "MentionAvatars"),
    AlwaysExpandRoles: a("more", "People", "Profiles show every role right away.", "No more +12 to press", "Profiles"),
    BetterRoleContext: a("more", "Servers", "More choices when you right-click a role.", "Copy its color|Open its picture|Edit it, if you may", "Roles on profiles"),
    MentionAvatars: a("face", "People", "Small pictures inside mentions.", "People's pictures and role icons|With or without the @", "Mentions in chats", "RoleColorEverywhere"),
    MutualGroupDMs: a("person", "People", "Group chats you're both in, on their profile.", "Click one to open it", "Profiles"),
    ShowConnections: a("link", "People", "The accounts someone linked, on their small profile.", "Their size and spacing are up to you", "Profiles and beside DMs"),
    ShowTimeoutDuration: a("hourglass", "People", "How long a timeout has left.", "Beside the icon, or when you point at it", "Beside names in chats"),
    UserMessagesPronouns: a("person", "People", "Pronouns beside names in chats.", "Written small or with capitals|With or without your own", "In chats"),
    TypingIndicator: a("type", "Writing", "Shows which channels have someone typing.", "Three kinds of dots, pictures or a number|Before or after the other icons|Can skip muted channels and blocked people", "Channel list", "TypingTweaks"),
    TypingTweaks: a("type", "Writing", "A nicer line for who's typing.", "Their pictures and role colors|Names a few people when there are many", "Under the message box", "TypingIndicator"),
    // ---------- Calls ----------
    CallTimer: a("hourglass", "Calls", "How long you've been in a call.", "Its own line, or beside the channel's name|With or without seconds|How long others have been in there", "Your account box, bottom left"),
    DisableCallIdle: a("power", "Calls", "Discord won't take you out of a quiet call.", "No kick after 3 minutes alone|No move to the AFK channel", "Calls"),
    SpotifyPlayer: a("play", "Music", "A Spotify player above your account.", "The cover, the buttons and the volume|Three sizes, and the cover blurred behind it|/song sends a link to what you're hearing", "Above your account", "SpotifyBrowser"),
    SpotifyLyricsActivity: a("pulse", "Music", "The line you're hearing, in your activity.", "With the cover and how far the song is|Or only the song name, with or without the artist|Quick lines sit under each other, so none is skipped|You choose the words of every row|Can star out swear words", "Your profile", "SpotifyLyricsStatus"),
    SpotifyLyricsStatus: a("face", "Music", "Your status follows the song, line by line.", "Your own status comes back when the music stops|Right when each line starts|Nothing is saved to your account", "Your status", "SpotifyLyricsActivity"),
    SpotifyBrowser: a("search", "Music", "Search Spotify and your queue without leaving Discord.", "Play what a friend is hearing|Keep songs you like in a list", "Music under Tools", "SpotifyPlayer"),
    SpotifyDiary: a("chart", "Music", "Remembers what you listened to.", "Hours, streaks, top songs and artists|Stays on this computer", "Listening diary under Tools"),
    SpotifyNotices: a("bell", "Music", "A small notice when a new song starts.", "With the cover|Press it to open the song", "The corner of the window"),
    SpotifyColors: a("palette", "Music", "Your theme takes on the album cover's colors.", "Your own colors come back when the music stops|Softer or stronger", "All of Discord"),
    KeepMusicPlaying: a("headphones", "Music", "Your Spotify keeps playing while you talk or share your screen.", "Discord normally pauses Spotify after a while", "Calls"),
    VolumeBooster: a("gauge", "Calls", "Lets people and streams go louder than Discord allows.", "You choose how far the slider goes|Quick steps when you right-click someone in a call|Everyone in your call on one page", "Volume sliders in calls"),
    UserVoiceShow: a("headphones", "Calls", "Shows who's in a voice channel, and which one.", "Profiles, lists and chats, each on its own switch|Click it to go there", "Beside names"),
    StreamerModeOnStream: a("shield", "Privacy", "Turns on streamer mode when you share your screen.", "And off again when you stop", "Streams"),
    // ---------- Media ----------
    ImageZoom: a("search", "Pictures and files", "A lens for pictures.", "Scroll to zoom, Shift and scroll to change its size|Round or square|Remembers how you left it|A bar with the real size, turning, mirroring and the whole screen|With the bar on: 1 to 9 for how close, R, H and F", "Opened pictures"),
    FixImagesQuality: a("image", "Pictures and files", "Loads pictures in their real quality.", "When you open them, or in chats too, which uses more data", "Pictures"),
    ViewIcons: a("image", "Pictures and files", "Opens profile pictures, banners and server icons in full size.", "Click them on a profile|Or right-click a person, server or group", "Profiles and menus"),
    ReverseImageSearch: a("search", "Pictures and files", "Finds where a picture comes from.", "Google, Yandex, SauceNAO and more", "Right-click a picture"),
    ExpressionManager: a("sparkle", "Pictures and files", "Copies emoji and stickers to your servers.", "Edit or delete ones you may|Copy or open stickers|Take one out of your recent list", "Right-click an emoji or sticker"),
    DirectFileDownload: a("folder", "Pictures and files", "Saves files right away, without opening your browser.", "", "Files in chats"),
    VoiceDownload: a("headphones", "Pictures and files", "A download button on voice messages.", "", "Voice messages", "VoiceMessages"),
    OpenInApp: a("link", "Links", "Opens links in their own app instead of the browser.", "Steam, Epic, Tidal, Apple Music and others|Each on its own switch", "Links"),
    AlwaysTrust: a("warn", "Links", "No more warnings before links and files. Be careful with it.", "Links and downloads each have a switch|Without it, Discord asks before sites it doesn't know", "Links and files"),
    BlurNSFW: a("hidden", "Privacy", "Blurs pictures in age-restricted channels until you point at them.", "You choose how strong|Leave out channels", "Those channels", "HideMedia"),
    // ---------- Status ----------
    CustomRPC: a("play", "Your activity", "Your own activity under your name.", "Several profiles to switch between|Pictures, buttons and a timer|Shows how it will look while you type|Ideas to start from, codes to share|{time}, {date} and more fill themselves in|Can go through your profiles by itself", "Your profile"),
    GameActivityToggle: a("play", "Your activity", "One button to show or hide what you're playing.", "", "Beside your microphone", "IgnoreActivities"),
    IgnoreActivities: a("hidden", "Your activity", "Hides games and apps you choose from your status.", "Hide only some, or allow only some|Or everything of one kind", "Your status", "GameActivityToggle"),
    AutoDNDWhilePlaying: a("moon", "Your activity", "Changes your status while you're in a game.", "Goes back when you stop", "Your status"),
    // ---------- Tools ----------
    LunarPalette: a("wand", "Shortcuts", "Type a few letters to do or find anything.", "Themes, plugins, settings and actions|Opens with a shortcut you choose", "Anywhere"),
    CustomShortcuts: a("gear", "Shortcuts", "Your own keyboard shortcuts.", "For anything the command menu can do", "Anywhere", "LunarPalette"),
    QuickSettings: a("sliders", "Shortcuts", "The settings you use most, one click away.", "Search them, or pin your own|Pin any plugin's setting from its page", "Quick settings under Tools"),
    FocusMode: a("target", "Focus and rest", "Hides the lists so only the chat is left.", "A shortcut you choose|Can keep the server list", "All of Discord", "FocusTimer"),
    FocusTimer: a("hourglass", "Focus and rest", "Switches between focus and breaks.", "Your own minutes|Your pet tells you when it's time", "Focus timer under Tools", "FocusMode"),
    QuickNotes: a("note", "Saving things", "Private notes, one page for every chat.", "And one page for everywhere|Kept on this PC", "Notes under Tools"),
    YourStats: a("chart", "Saving things", "Counts your messages, words, reactions and calls.", "The last 14 days in a chart|Counted on this PC, and never what you wrote", "The Stats page"),
    NightLight: a("lamp", "Focus and rest", "Warmer and dimmer at night.", "Comes on and goes off at your hours|How warm and how dim", "All of Discord"),
    LunarPet: a("paw", "Fun", "A small pet on your message box.", "Thirty kinds and ten hats|Feed it, throw it, play fetch|It grows", "On the message box, and Pet under Tools"),
    AmbientSounds: a("headphones", "Focus and rest", "Rain, ocean, fire and more to relax to.", "Mix as many as you like|Only you hear them", "Sounds under Tools"),
    Countdowns: a("calendar", "Focus and rest", "Days left until something you look forward to.", "Holidays are in already|Add your own", "Countdowns under Tools"),
    DailyFortune: a("ticket", "Fun", "Fortune cookies.", "185 of them, and none repeats until you've seen them all", "Fortune under Tools"),
    MoonClock: a("moon", "Fun", "The time, the date and tonight's real moon.", "", "Moon clock under Tools")
};
for (const k in ABOUT) ABOUT[k].does = ABOUT[k].does.filter(Boolean);

/** Better in this version, and how */
export const UPDATED: Record<string, string[]> = {
    MessageLogger: ["Gold, silver, red, rainbow and more for deleted messages", "Your own colors with hex codes", "Eight styles, from colored letters to a marker pen"],
    ImageZoom: ["A bar with size, turning, mirror and whole screen", "Press once instead of holding", "Four lens edges"],
    CustomRPC: ["Seven ideas to start from", "The time, date and more inside your text", "Goes through your profiles by itself", "Share a profile as a code"],
    PinDMs: ["Icons and looks for categories", "Ping counts", "Order by name or unread", "Mark a whole category as read"],
    BetterFolders: ["Size and backdrop of the strip", "Looks for closed folders", "Open by pointing"],
    PlatformIndicators: ["Four looks, any size, three colors", "Leave out people on a computer"],
    VolumeBooster: ["Quick volume when you right-click someone", "Everyone in your call on one page"]
};

/** Which part of a plugin's page a setting goes in. What isn't here is under How it works */
export const PLACES: Record<string, string> = {
    "BetterFolders.sidebarAnim": "Look", "BetterFolders.keepIcons": "Look", "BetterFolders.showFolderIcon": "Look", "CallTimer.format": "Look", "CallTimer.place": "Look", "CallTimer.look": "Look", "CallTimer.seconds": "Look",
    "CharacterCounter.colorEffects": "Look", "ImageZoom.square": "Look", "ImageZoom.size": "Look", "ImageZoom.nearestNeighbour": "Advanced", "ImageZoom.saveZoomValues": "Advanced", "LunarPet.kind": "Look", "LunarPet.hat": "Look", "LunarPet.size": "Look",
    "MemberCount.numbers": "Look", "MemberCount.look": "Look", "MessageArchive.maxImageMb": "Advanced", "MessageArchive.totalImageMb": "Advanced", "MessageLinkEmbeds.messageBackgroundColor": "Look", "MessageLinkEmbeds.automodEmbeds": "Look", "MessageLinkEmbeds.clearMessageCache": "Advanced",
    "MessageLogger.look": "Look", "MessageLogger.deletedStyle": "Look", "MessageLogger.deletedOutline": "Look", "MessageLogger.deletedMotion": "Look", "MessageLogger.deletedFade": "Look", "MessageLogger.rainbowSpeed": "Look", "MessageLogger.collapseDeleted": "Look", "MessageLogger.inlineEdits": "Look", "MessageLogger.ignoreUsers": "Advanced", "MessageLogger.ignoreChannels": "Advanced", "MessageLogger.ignoreGuilds": "Advanced", "NightLight.tone": "Look", "NightLight.fade": "Look", "KeywordAlerts.color": "Look", "KeywordAlerts.skipPeople": "Advanced", "KeywordAlerts.skipPlaces": "Advanced", "Labels.look": "Look", "ImageZoom.bar": "Look", "ImageZoom.ring": "Look", "PinDMs.look": "Look", "PinDMs.counts": "Look", "BetterFolders.size": "Look", "BetterFolders.tint": "Look", "BetterFolders.closed": "Look", "PlatformIndicators.look": "Look", "PlatformIndicators.size": "Look", "PlatformIndicators.tone": "Look",
    "MentionAvatars.showAtSymbol": "Look", "PlatformIndicators.colorMobileIndicator": "Look", "RoleColorEverywhere.colorChatMessages": "Look", "RoleColorEverywhere.messageSaturation": "Look", "ShowConnections.iconSize": "Look", "ShowConnections.iconSpacing": "Look",
    "ShowTimeoutDuration.displayStyle": "Look", "SilentTyping.showTypingIn": "Advanced", "TypingIndicator.indicatorMode": "Look", "TypingIndicator.dots": "Look", "TypingIndicator.side": "Look", "TypingTweaks.showAvatars": "Look", "TypingTweaks.showRoleColors": "Look",
    "UserMessagesPronouns.pronounsFormat": "Look", "ViewRaw.sortKeys": "Advanced", "WhoReacted.reactionLimit": "Advanced", "WhoReacted.reactorLimit": "Advanced", "VoiceMessages.noiseSuppression": "Advanced", "VoiceMessages.echoCancellation": "Advanced"
};
/** Settings that only do something while another one is on, or set to one of these */
export const NEEDS: Record<string, [key: string, ...is: any[]]> = {
    "BetterFolders.sidebarAnim": ["sidebar", true], "BetterFolders.size": ["sidebar", true], "BetterFolders.tint": ["sidebar", true], "EmojiEffects.when": ["move", "pop", "shake", "spin", "flip", "jump", "jelly", "swing", "float", "beat"], "EmojiEffects.speed": ["move", "pop", "shake", "spin", "flip", "jump", "jelly", "swing", "float", "beat"], "BetterFolders.keepIcons": ["sidebar", true], "BetterFolders.showFolderIcon": ["sidebar", true], "BetterFolders.closeAllHomeButton": ["sidebar", true],
    "SpotifyLyricsActivity.empty": ["show", "lyrics"], "SpotifyLyricsActivity.first": ["show", "lyrics"], "SpotifyLyricsActivity.second": ["show", "lyrics"], "SpotifyLyricsActivity.pace": ["show", "lyrics"], "SpotifyLyricsActivity.early": ["show", "lyrics"], "SpotifyLyricsActivity.under": ["show", "lyrics"],
    "MessageLogger.rainbowSpeed": ["deletedMotion", "once", "always"], "MessageLogger.collapseDeleted": ["logDeletes", true], "MessageLogger.logDeletedAttachments": ["logDeletes", true], "MessageLogger.inlineEdits": ["logEdits", true],
    "MessageArchive.maxImageMb": ["saveImages", "dms", "all", "deleted"], "MessageArchive.totalImageMb": ["saveImages", "dms", "all"],
    "MessageClickActions.requireModifier": ["enableDoubleClickToEdit", true], "MemberCount.voiceActivity": ["memberList", true], "MemberCount.look": ["memberList", true],
    "RoleColorEverywhere.messageSaturation": ["colorChatMessages", true], "SilentTyping.showTypingIn": ["isEnabled", true], "TypingIndicator.dots": ["indicatorMode", 3, 1], "CallTimer.seconds": ["format", "human", "stopwatch"]
};
/** A few more words where a name alone doesn't say enough */
export const HINTS: Record<string, string> = {
    "ImageZoom.nearestNeighbour": "Keeps hard pixels. Good for pixel art, rough for photos", "MessageArchive.totalImageMb": "500 MB is roughly a few thousand pictures. The oldest go first",
    "KeywordAlerts.whole": "\"art\" won't ring for \"party\"", "VolumeBooster.multiplier": "2 means up to 400% for people", "NoReplyMention.inverseShiftReply": "Shift and click Reply does the opposite of usual",
    "MessageLinkEmbeds.idList": "Right-click a server, channel or person and choose Copy ID. Developer mode has to be on in Discord", "SilentTyping.showTypingIn": "Paste channel IDs with commas between them",
    "MessageLogger.ignoreUsers": "Paste IDs with commas between them. Right-click a person and choose Copy ID", "ImageZoom.zoomSpeed": "Higher means fewer turns of the wheel"
};

/** Things that go well together, switched on in one press */
export const COLLECTIONS: [name: string, icon: string, about: string, plugins: string[]][] = [
    ["Never miss a thing", "bell", "Unread chats, alerts for your words and reminders", ["UnreadList", "KeywordAlerts", "Reminders", "ReadAllNotificationsButton", "Bookmarks", "Labels"]],
    ["Peace and quiet", "calm", "Fewer sounds, less on screen", ["OnePingPerDM", "NoReplyMention", "NotificationVolume", "FocusMode", "NightLight"]],
    ["Always in a call", "headphones", "Timer, louder voices and who's where", ["CallTimer", "VolumeBooster", "UserVoiceShow", "DisableCallIdle"]],
    ["Running a server", "shield", "Permissions, numbers and timeouts", ["PermissionsViewer", "ServerInfo", "MemberCount", "ShowTimeoutDuration", "BetterRoleContext", "ExpressionManager"]],
    ["Pictures first", "image", "Better quality, zoom and search", ["FixImagesQuality", "ImageZoom", "ViewIcons", "ReverseImageSearch"]],
    ["Keyboard only", "type", "Get everywhere without the mouse", ["LunarPalette", "QuickReply", "QuickJump", "CustomShortcuts"]]
];

/** What april adds to Discord, and the plugin it belongs to. Ctrl and right-click on one opens its settings */
export const TOUCHED: [selector: string, plugin: string][] = [
    [".vc-typing-indicator", "TypingIndicator"], [".vc-membercount-widget", "MemberCount"], [".lunar-server", "MemberCount"], [".vc-callTimer-timer", "CallTimer"], [".messagelogger-deleted, .messagelogger-edited", "MessageLogger"],
    [".lunar-pet", "LunarPet"], [".vc-who-reacted", "WhoReacted"], [".vc-charCounter-counter", "CharacterCounter"], [".vc-platform-indicator", "PlatformIndicators"], [".vc-uvs-speaker, .vc-uvs-voice-channel", "UserVoiceShow"], [".vc-smyn-suffix", "ShowMeYourName"]
];
