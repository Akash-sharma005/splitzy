import {
  button,
  emailColors as C,
  emailLayout,
  escapeHtml,
  firstNameOf,
  plainName,
  switchOffHtml,
  switchOffText,
} from './layout.js';

/** The Monday email. `items` is [{ to, groupName, amount }], biggest first. */
export function weeklyReminderEmail({ name, total, items: dues, appUrl }) {
  const items = dues.map((i) => ({
    ...i,
    to: plainName(i.to),
    groupName: i.groupName && plainName(i.groupName),
  }));
  const href = `${appUrl}/app/friends`;
  const where = (i) => (i.groupName ? `${i.to}, ${i.groupName}` : i.to);

  const text = [
    `Hi ${firstNameOf(name)}, you owe ${total}:`,
    '',
    ...items.map((i) => `${i.amount} to ${where(i)}`),
    '',
    `Settle up: ${href}`,
    '',
    switchOffText(appUrl),
  ].join('\n');

  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid ${C.line};"><b>${escapeHtml(i.to)}</b>${
          i.groupName
            ? `<br><span style="color:${C.muted};font-size:13px;">${escapeHtml(i.groupName)}</span>`
            : ''
        }</td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid ${C.line};font-weight:700;white-space:nowrap;">${escapeHtml(i.amount)}</td>
      </tr>`,
    )
    .join('');

  const html = emailLayout({
    preheader: `${items.length === 1 ? where(items[0]) : `${items.length} payments`} to settle up.`,
    heading: `You owe ${total}`,
    bodyHtml: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;font-size:15px;">${rows}</table>
      <p style="margin:0 0 28px;">${button('Settle up', href)}</p>
      ${switchOffHtml(appUrl)}`,
  });

  return { subject: `You owe ${total} on Splitzy`, text, html };
}
