/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Fonts that aren't on Google Fonts, straight from the people who make them. All are free to use, and CREDITS.txt names each
 * license. Every address is one exact version, so a font can't change by itself. One is only downloaded when you see or use it
 */
const LIST = `Pixels|Departure Mono|rektdeckard/departure-mono@75152a3f1e6dacdd248a6c397c97dbf27e33eea0|public/assets/DepartureMono-Regular.woff2
Pixels|Monocraft|IdreesInc/Monocraft@e498bf70aeb25b4bdcff1e44d878fb2cb4f7c2a9|dist/Monocraft-otf/Monocraft.otf 700:dist/Monocraft-otf/weights/Monocraft-Bold.otf
Pixels|Fairfax HD|kreativekorp/open-relay@00c15678584f68077a6cccfa382158ccbe365e9c|FairfaxHD/FairfaxHD.woff2
Pixels|Modern DOS|susam/pcface@8629ba46b73f58ac88cacbe8e77c6e9975dd221c|src/font/moderndos/ModernDOS8x16.ttf
Pixels|IBM BIOS|susam/pcface@8629ba46b73f58ac88cacbe8e77c6e9975dd221c|src/font/oldschool/Px437_IBM_BIOS.ttf
Pixels|IBM MDA|susam/pcface@8629ba46b73f58ac88cacbe8e77c6e9975dd221c|src/font/oldschool/Px437_IBM_MDA.ttf
Code|Monaspace Xenon|githubnext/monaspace@f31794b6e9e65698a062262e2f826f679dcb7070|fonts/Web%20Fonts/Static%20Web%20Fonts/Monaspace%20Xenon/MonaspaceXenon-Regular.woff2 700:fonts/Web%20Fonts/Static%20Web%20Fonts/Monaspace%20Xenon/MonaspaceXenon-Bold.woff2
Code|Monaspace Radon|githubnext/monaspace@f31794b6e9e65698a062262e2f826f679dcb7070|fonts/Web%20Fonts/Static%20Web%20Fonts/Monaspace%20Radon/MonaspaceRadon-Regular.woff2 700:fonts/Web%20Fonts/Static%20Web%20Fonts/Monaspace%20Radon/MonaspaceRadon-Bold.woff2
Code|Monaspace Krypton|githubnext/monaspace@f31794b6e9e65698a062262e2f826f679dcb7070|fonts/Web%20Fonts/Static%20Web%20Fonts/Monaspace%20Krypton/MonaspaceKrypton-Regular.woff2 700:fonts/Web%20Fonts/Static%20Web%20Fonts/Monaspace%20Krypton/MonaspaceKrypton-Bold.woff2
Code|Commit Mono|eigilnikolajsen/commit-mono@d407cd2bf8e01ca1db70544052fbbb9606406c3b|*src/fonts/fontlab/CommitMonoV143-VF.woff2
Code|Mononoki|madmalik/mononoki@4f329e225dde5e22287c86851ea519047548d17c|export/mononoki-Regular.ttf 700:export/mononoki-Bold.ttf
Code|0xProto|0xType/0xProto@5e8498b4b4a456cfe523a0567b0c084df5e084ba|fonts/0xProto-Regular.woff2 700:fonts/0xProto-Bold.woff2
Code|Agave|agarick/agave@8c34d424dfeab4aaa39d89204587214d576589a6|dist/Agave-Regular.ttf 700:dist/Agave-Bold.ttf
Code|Maple Mono|subframe7536/maple-font@206eb6b3051bc157bad2961d6fcd9a7118c9cf24|*woff2/var/MapleMono%5Bwght%5D-VF.woff2
Code|Steps Mono|raphaelbastide/steps-mono@c090a793d63da17a87d8abcde0c71b58b07ee74b|fonts/Steps-Mono.otf
Code|Sudo UI|jenskutilek/sudo-font@f62221214f87d73bd2a23338abeb014491f0e4d2|*sudo/SudoUIVariable.ttf
Typewriter|TT2020|ctrlcctrlv/TT2020@0cf038022b1d541381744a8969a58d55110a0a23|dist/TT2020Base-Regular.woff2
Typewriter|Old Timey Mono|dse/old-timey-mono-font@58d9c1b35168cc2162b0dc5274332432a535aee8|dist/ttf/OldTimeyMono.ttf
Typewriter|iA Writer Quattro|iaolo/iA-Fonts@c6588670c71e9ac628acc27b72cde4bf12726b7f|iA%20Writer%20Quattro/Webfonts/iAWriterQuattroS-Regular.woff2 700:iA%20Writer%20Quattro/Webfonts/iAWriterQuattroS-Bold.woff2
Handwritten|Comic Mono|dtinth/comic-mono-font@13eb162648d01d61ece424088dbf750ec80a1a62|ComicMono.ttf 700:ComicMono-Bold.ttf
Handwritten|Comic Shanns|shannpersand/comic-shanns@b98eee0894464de98754d6c89ffdfb8c29ce9e45|v2/comic%20shanns%202.ttf
Handwritten|American Cursive|ctrlcctrlv/FRBAmericanCursive@0ef2af1d0b68b974e1b0c5180807640876110b29|dist/FRBAmericanCursive-400-Regular.woff2
Gothic|Chomsky|ctrlcctrlv/chomsky@30d941bc825bdb488e36622e86ed913271fe1837|dist/Chomsky.woff2
Gothic|Sinistre|Collletttivo/sinistre@fbf85f1130670ff2e1b944a17ec13872996b4305|fonts/Sinistre-Regular.woff2 700:fonts/Sinistre-Bold.woff2
Gothic|Sinistre Dark|Collletttivo/sinistre@fbf85f1130670ff2e1b944a17ec13872996b4305|fonts/Sinistre-Dark.woff2
Elegant|Sprat|Collletttivo/sprat@bdf9c50243d647290ecb21555b03a1aafba447ac|fonts/Sprat-Regular.woff2 700:fonts/Sprat-Bold.woff2
Elegant|Sprat Condensed|Collletttivo/sprat@bdf9c50243d647290ecb21555b03a1aafba447ac|fonts/Sprat-CondensedMedium.woff2 700:fonts/Sprat-CondensedBold.woff2
Elegant|Coconat|Collletttivo/coconat@75f0bf21470de362ebee2f173e99505b7a7e977b|fonts/Coconat-Regular.woff2 700:fonts/Coconat-Bold.woff2
Elegant|Ortica Linear|Collletttivo/ortica@27bf44d3ea5057b7abcd09a8922d43d0b37a4f06|fonts/OrticaLinear-Regular.woff2 700:fonts/OrticaLinear-Bold.woff2
Elegant|Ortica Angular|Collletttivo/ortica@27bf44d3ea5057b7abcd09a8922d43d0b37a4f06|fonts/OrticaAngular-Bold.woff2
Elegant|Mazius Display|Collletttivo/mazius-display@5798d69b14f0b7c1691f031f2ecb98ebdb709b54|fonts/MaziusDisplay-Regular.woff2 700:fonts/MaziusDisplay-Bold.woff2
Elegant|Mazius Extraitalic|Collletttivo/mazius-display@5798d69b14f0b7c1691f031f2ecb98ebdb709b54|fonts/MaziusDisplay-Extraitalic.woff2 700:fonts/MaziusDisplay-ExtraItalicBold.woff2
Elegant|Halibut|Collletttivo/halibut@afa8478dd72214dc3ec3b7ccebebe3052f167ef7|fonts/Halibut-Regular.woff2
Elegant|Halibut Condensed|Collletttivo/halibut@afa8478dd72214dc3ec3b7ccebebe3052f167ef7|fonts/Halibut-CondensedRegular.woff2
Elegant|Bagnard|sebsan/Bagnard@31415d5e03d2088941fecae2c4ea9f2e6ca0446a|Bagnard.otf
Elegant|Junius X|psb1558/Junicode-font@fbe061b523df3a2ac785370ae9cb62022531c1c0|webfiles/JuniusX-Regular.woff2 700:webfiles/JuniusX-Bold.woff2
Clean|Bagnard Sans|sebsan/Bagnard-Sans@8eb05a51548f0ec4067d85ebc9c7cc89fdd08c19|BagnardSans.otf
Clean|Apfel Grotezk|Collletttivo/apfel-grotezk@f245716309ac7f4e6228fb994102252bd660510d|fonts/ApfelGrotezk-Regular.woff2 700:fonts/ApfelGrotezk-Fett.woff2
Clean|Apfel Brukt|Collletttivo/apfel-grotezk@f245716309ac7f4e6228fb994102252bd660510d|fonts/ApfelGrotezk-Brukt.woff2
Clean|Mattone|Collletttivo/mattone@b1dc55dc6a432708ab00329d452d8f6907c6e570|fonts/Mattone-Regular.woff2 700:fonts/Mattone-Bold.woff2
Clean|Aujournuit|Collletttivo/aujournuit@8b8aed12b67454ea6ae37009ad719bf33617b80d|fonts/Aujournuit-Regular.woff2
Clean|Aujournuit Wide|Collletttivo/aujournuit@8b8aed12b67454ea6ae37009ad719bf33617b80d|fonts/Aujournuit-Wide.woff2
Clean|Junction|theleagueof/junction@fb73260e86dd301b383cf6cc9ca8e726ef806535|webfonts/junction-regular.woff 700:webfonts/junction-bold.woff
Clean|OpenDyslexic|antijingoist/opendyslexic@1824da5c0e41dc3e13ffc7f3a636dcaf695d61b7|compiled/OpenDyslexic-Regular.woff2 700:compiled/OpenDyslexic-Bold.woff2
Posters|Ribes|Collletttivo/ribes@e5f58f6ef719ff69b599a3155c66f4cecaed0a0f|fonts/Ribes-Regular.woff2 700:fonts/Ribes-Black.woff2
Posters|Ostrich Sans|theleagueof/ostrich-sans@a949d40d0576d12ba26e2a45e19c91fd0228c964|OstrichSans-Heavy.otf 700:OstrichSans-Black.otf
Posters|Ostrich Inline|theleagueof/ostrich-sans@a949d40d0576d12ba26e2a45e19c91fd0228c964|OstrichSansInline-Regular.otf
Posters|Blackout Midnight|theleagueof/blackout@4864cfc1749590e9f78549c6e57116fe98480c0f|webfonts/blackout_midnight-webfont.woff
Posters|Blackout Sunrise|theleagueof/blackout@4864cfc1749590e9f78549c6e57116fe98480c0f|webfonts/blackout_sunrise-webfont.woff
Posters|ChunkFive|theleagueof/chunk@12a243f3fb7c7a68844901023f7d95d6eaf14104|webfonts/ChunkFive-Regular.woff2
Posters|OCR-PBI|raphaelbastide/ocr-pbi@e3e5e24bb91f791ad3cf31210f0d3c02336435b6|ocr-pbi.ttf`;

interface Rare { kind: string; faces: string; }
export const RARE = new Map<string, Rare>(LIST.split("\n").map(line => {
    const [kind, name, from, files] = line.split("|"), base = `https://raw.githubusercontent.com/${from.replace("@", "/")}/`;
    // "700:" is the bold one, and a star is one file with every weight in it
    const faces = files.split(" ").map(f => { const weight = f[0] === "*" ? "100 900" : f.startsWith("700:") ? "700" : "400"; return `@font-face { font-family: "${name}"; font-weight: ${weight}; font-display: swap; src: url("${base}${f.replace(/^(?:\*|700:)/, "")}"); }`; }).join("\n");
    return [name, { kind, faces }];
}));
export const rareCss = (names: Iterable<string>) => [...new Set(names)].map(n => RARE.get(n)?.faces).filter(Boolean).join("\n");
