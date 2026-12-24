import {
  button,
  emailLayout,
  escapeHtml,
  firstNameOf,
  plainName,
  switchOffHtml,
  switchOffText,
} from './layout.js';

/** A friend tapped "Remind". `groupName` is null for expenses between just the two of them. */
export function nudgeEmail({ name, from, amount, groupName, appUrl, link }) {
  const friend = firstNameOf(from);
  const line = `${plainName(from)} is waiting for ${amount}${groupName ? ` in ${plainName(groupName)}` : ''}.`;
  const href = appUrl + link;

  const text = [
    `Hi ${firstNameOf(name)},`,
    '',
    line,
    '',
    `Pay ${friend}: ${href}`,
    '',
    switchOffText(appUrl),
  ].join('\n');

  const html = emailLayout({
    preheader: line,
    heading: `You owe ${friend} ${amount}`,
    bodyHtml: `
      <p style="margin:0 0 28px;">${escapeHtml(line)}</p>
      <p style="margin:0 0 28px;">${button(`Pay ${friend}`, href)}</p>
      ${switchOffHtml(appUrl)}`,
  });

  return { subject: `${friend} is waiting for ${amount}`, text, html };
}
