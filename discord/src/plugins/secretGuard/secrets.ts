/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** The sum that every real card number passes, so a phone number or an id isn't taken for one */
function isCard(digits: string) {
    if (!/^(?:4\d{12}(?:\d{3})?|5[1-5]\d{14}|2[2-7]\d{14}|3[47]\d{13}|6(?:011|5\d\d)\d{12})$/.test(digits)) return false;
    let sum = 0;
    [...digits].reverse().forEach((c, i) => { let n = +c; if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2; sum += n; });
    return sum % 10 === 0;
}
const KINDS: [test: RegExp, what: string, why: string][] = [
    [/\b(?:mfa\.[\w-]{80,}|[MNO][A-Za-z\d_-]{22,28}\.[\w-]{6}\.[\w-]{27,45})\b/, "a Discord login token", "Whoever has it is logged in as you, without your password or code."],
    [/discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d{15,}\/[\w-]{50,}/i, "a webhook address", "Anyone who has it can post in that channel."],
    [/\b(?:gh[pousr]_[A-Za-z\d]{36,}|github_pat_\w{60,})\b/, "a GitHub key", "It opens your repositories."], [/\bAKIA[A-Z\d]{16}\b/, "an Amazon key", "Others could run things on your bill."], [/\bsk-(?:ant-|proj-)?[\w-]{32,}\b/, "an AI service key", "Others could use it on your bill."],
    [/\bxox[abprs]-[\w-]{20,}\b/, "a Slack key", "It opens your workspace."], [/\bAIza[\w-]{35}\b/, "a Google key", "Others could use it on your bill."], [/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/, "a private key", "It's the one half that must never be shared."],
    [/(?:\b\d{4}-\d{4}\b[\s,]*){4,}|(?:\b[a-z\d]{4}-[a-z\d]{4}\b\s*){5,}/i, "backup codes", "Each one lets someone past your two-factor login."]
];
export function secretsIn(text: string, own: (string | null | undefined)[] = []): [what: string, why: string][] {
    const out: [string, string][] = KINDS.filter(([t]) => t.test(text)).map(([, what, why]) => [what, why]);
    if ((text.match(/\b(?:\d[ -]?){13,19}\b/g) ?? []).some(n => isCard(n.replace(/\D/g, "")))) out.push(["a card number", "With the date and the code on the back, anyone can pay with it."]);
    const bare = text.toLowerCase(), [mail, phone] = own;
    if (mail && bare.includes(mail.toLowerCase())) out.push(["your email address", "People can use it to try to get into your accounts."]);
    if (phone && phone.length > 6 && bare.replace(/[\s()-]/g, "").includes(phone.replace(/^\+\d/, ""))) out.push(["your phone number", "It's hard to take back once it's out."]);
    return out;
}
