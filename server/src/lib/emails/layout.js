// Shared look for every Splitzy email. Email apps ignore most CSS, so styles are inline
// and the layout is a simple table. Colours come from the design system in the brief.

const C = {
  bg: '#FBF9F5',
  surface: '#FFFFFF',
  ink: '#161C26',
  muted: '#5C667A',
  line: '#E2E6EE',
  cobalt: '#2557D6',
};

/** Makes user-typed text (like a name) safe to put inside HTML. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * A name someone typed, for in an email. Mail apps turn "evil.com" into a link by themselves, so
 * an invisible space after each dot, slash, colon and @ keeps it plain text.
 */
export const plainName = (name) => String(name ?? '').replace(/[.:/@\\](?=\S)/g, '$&\u200b');

export const firstNameOf = (name) =>
  plainName(
    String(name || '')
      .trim()
      .split(/\s+/)[0],
  ) || 'there';

/** Every reminder says how to stop them. */
export const switchOffText = (appUrl) => `Turn reminder emails off: ${appUrl}/app/profile`;
export const switchOffHtml = (appUrl) =>
  `<p style="margin:0;color:${C.muted};font-size:13px;"><a href="${escapeHtml(`${appUrl}/app/profile`)}" style="color:${C.muted};">Turn reminder emails off</a></p>`;

/** A big blue button. `href` must be a URL we built ourselves. */
export function button(label, href) {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:${C.cobalt};color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:12px;">${escapeHtml(label)}</a>`;
}

/**
 * Wraps body HTML in the Splitzy frame.
 * @param {{ preheader: string, heading: string, bodyHtml: string, footer?: string }} parts
 */
export function emailLayout({ preheader, heading, bodyHtml, footer }) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:32px 16px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
    <tr><td style="padding:0 8px 20px;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;color:${C.ink};">Split<span style="color:${C.cobalt};">zy</span></td></tr>
    <tr><td style="background:${C.surface};border:1px solid ${C.line};border-radius:20px;padding:32px;font-family:'Plus Jakarta Sans',Helvetica,Arial,sans-serif;color:${C.ink};font-size:15px;line-height:1.6;">
      <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:600;color:${C.ink};">${escapeHtml(heading)}</h1>
      ${bodyHtml}
    </td></tr>
    <tr><td style="padding:20px 8px 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:${C.muted};">
      ${escapeHtml(footer || 'Splitzy · Split bills with flatmates, trips and friends.')}
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

export const emailColors = C;
