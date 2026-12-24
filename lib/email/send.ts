import "server-only";

const API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM;

/** False until RESEND_API_KEY and EMAIL_FROM are set. */
export const emailEnabled = Boolean(API_KEY && FROM);

type Email = {
  to: string;
  subject: string;
  text: string;
  action: { label: string; url: string };
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function html({ text, action }: Email) {
  const url = escapeHtml(action.url);
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#151833;font-size:16px;line-height:1.5">
<p style="font-size:20px;font-weight:bold;color:#2f3cb3;margin:0 0 24px">workbase</p>
<p>${escapeHtml(text)}</p>
<p style="margin:24px 0"><a href="${url}" style="background:#2f3cb3;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p>
<p style="color:#5a5f7d;font-size:14px">If the button doesn’t work, open this link:<br><a href="${url}" style="color:#2f3cb3;word-break:break-all">${url}</a></p>
</div>`;
}

/** Sends an email and returns whether it was accepted for delivery. */
export async function sendEmail(email: Email): Promise<boolean> {
  if (!emailEnabled) {
    // The link is a credential, so it is only ever printed in development.
    if (process.env.NODE_ENV === "development") {
      console.info(
        `[email not set up] ${email.subject} (to ${email.to})\n${email.action.url}`
      );
    }
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [email.to],
        subject: email.subject,
        text: `${email.text}\n\n${email.action.label}: ${email.action.url}`,
        html: html(email),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("Email was refused", response.status, await response.text());
    }
    return response.ok;
  } catch (error) {
    console.error("Email could not be sent", error);
    return false;
  }
}

/** An absolute link into the app, for use in emails. */
export function appUrl(path: string) {
  return new URL(path, process.env.BETTER_AUTH_URL).toString();
}
