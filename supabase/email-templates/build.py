"""Builds the Supabase Auth email templates (confirm sign-up, reset password, change email).

Run:  python3 supabase/email-templates/build.py
It writes the .html files next to it; paste each one in Supabase -> Authentication -> Emails -> Templates.

Each file holds both looks: the light (corgi) email and, for people who signed up in the dark theme, the dark (cat)
email. Which one is sent depends on the sign-up data (user metadata) the app or the landing stores:
  .Data.cat        true  -> dark / cat email        (missing -> light / corgi)
  .Data.first_name text  -> "Welcome to Homami, Sara"
  .Data.sitter     true  -> sitter welcome with the next steps
  .Data.founding   true  -> founding sitter badge + copy
  .Data.province   text  -> "Founding sitter · Málaga"
Only "is it there?" checks are used (no comparisons), so a missing key never breaks the email.
Auto dark: the light email also turns dark by itself in mail apps that follow the phone/computer setting
(Apple Mail, Outlook). Gmail can't do this: there it stays as it is. The dark colours come from THEMES["dark"].
Design: Figma "welcome email" (13728:6832) and "welcome email · cat" (13952:7279), page Landing.
"""
from pathlib import Path

HERE = Path(__file__).parent
SITE = "https://homami-sepia.vercel.app"

THEMES = {
    "light": dict(page="#f2f1ee", bg="#ffffff", title="#22450f", text="#262625", muted="#666664", line="#cccbc9",
                  badge_bg="#fff7e6", badge_fg="#22450f", btn_bg="#262625", btn_fg="#ffffff",
                  num1_bg="#eef2ec", num1_fg="#22450f", num2_bg="#f2f1ee", num2_fg="#666664", step2="#666664",
                  banner=f"{SITE}/email/banner-dog.jpg",
                  alt="A happy corgi among dogs seen from behind", scheme="light"),
    "dark": dict(page="#0e0f0e", bg="#161715", title="#cfe0c3", text="#edece8", muted="#a3a29e", line="#3b3b38",
                 badge_bg="#3b3752", badge_fg="#edece8", btn_bg="#edece8", btn_fg="#161715",
                 num1_bg="#3b3752", num1_fg="#edece8", num2_bg="#3b3752", num2_fg="#edece8", step2="#a3a29e",
                 banner=f"{SITE}/email/banner-cat.jpg",
                 alt="A Bengal cat between a Persian and a Sphynx", scheme="dark"),
}

SANS = "'Work Sans', Helvetica, Arial, sans-serif"


def k(t, *names):
    """class="..." for an element. The dm-* classes (auto dark) only go on the light email; other classes always."""
    names = [n for n in names if not n.startswith("dm-") or t["scheme"] == "light"]
    return f' class="{" ".join(names)}"' if names else ""
SERIF = "Merriweather, Georgia, 'Times New Roman', serif"


def layout(t, preheader, body):
    """One email: banner on top, then the body. Tables and inline styles, so it looks the same in every mail app."""
    return f"""<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">{preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{t['page']};margin:0;padding:0"{k(t, "dm-page")}>
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:640px;background:{t['bg']};border-radius:16px;overflow:hidden"{k(t, "dm-card")}>
<tr><td style="padding:0;line-height:0;font-size:0"><img src="{t['banner']}" width="640" alt="{t['alt']}" style="display:block;width:100%;max-width:640px;height:auto;border:0"></td></tr>
<tr><td style="padding:40px 48px 48px 48px;font-family:{SANS};color:{t['text']}"{k(t, "pad", "dm-text")}>
{body}
</td></tr>
</table>
</td></tr>
</table>"""


def badge(t, inner):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0"><tr>'
            f'<td style="background:{t["badge_bg"]};border-radius:999px;padding:8px 16px;font-family:{SANS};font-size:16px;'
            f'font-weight:600;color:{t["badge_fg"]};white-space:nowrap"{k(t, "dm-badge")}>{inner}</td></tr></table>')


def title(t, inner):
    return (f'<h1 style="margin:0 0 24px 0;font-family:{SERIF};font-size:40px;line-height:46px;font-weight:700;'
            f'color:{t["title"]}"{k(t, "h1", "dm-title")}>{inner}</h1>')


def para(t, inner, size=18, role="text", bottom=24):
    return (f'<p style="margin:0 0 {bottom}px 0;font-family:{SANS};font-size:{size}px;line-height:1.5;'
            f'color:{t[role]}"{k(t, "dm-" + role)}>{inner}</p>')


def button(t, href, label):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0"><tr>'
            f'<td style="background:{t["btn_bg"]};border-radius:80px"{k(t, "dm-btn")}>'
            f'<a href="{href}" style="display:inline-block;padding:11px 20px;font-family:{SANS};font-size:16px;line-height:22px;'
            f'font-weight:600;color:{t["btn_fg"]};text-decoration:none;border-radius:80px"{k(t, "dm-btnfg")}>{label}</a></td></tr></table>')


def link_fallback(t, href):
    return para(t, f'Button not working? Copy this link into your browser:<br><a href="{href}" style="color:{t["muted"]};'
                   f'word-break:break-all"{k(t, "dm-muted")}>{href}</a>', size=13, role="muted", bottom=0)


def step(t, n, head, sub, first, later=None):
    nb, nf = (t["num1_bg"], t["num1_fg"]) if first else (t["num2_bg"], t["num2_fg"])
    hc, hk = (t["text"], "dm-text") if first else (t["step2"], "dm-step2")
    num = "dm-num1" if first else "dm-num2"
    tag = (f'<td valign="middle" align="right"{k(t, "later", "dm-muted")} style="padding-left:12px;font-family:{SANS};font-size:14px;font-weight:500;'
           f'color:{t["muted"]};white-space:nowrap">{later}</td>') if later else ""
    return f"""<tr><td style="border-top:1px solid {t['line']};padding:20px 0"{k(t, "dm-line")}>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="40" valign="middle"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border-radius:20px;background:{nb};font-family:{SANS};font-size:16px;font-weight:600;color:{nf}"{k(t, num)}>{n}</td></tr></table></td>
<td valign="middle" style="padding-left:20px"><p style="margin:0 0 4px 0;font-family:{SANS};font-size:20px;font-weight:600;color:{hc}"{k(t, hk)}>{head}</p>
<p style="margin:0;font-family:{SANS};font-size:16px;line-height:1.5;color:{t['muted']}"{k(t, "dm-muted")}>{sub}</p></td>{tag}
</tr></table></td></tr>"""


def footer(t, why):
    return para(t, why, size=13, role="muted", bottom=0)


HEAD = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>Homami</title>
<link href="https://fonts.googleapis.com/css2?family=Merriweather:wght@700&family=Work+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0}
@media (max-width:520px){ .pad{padding:32px 24px 36px 24px!important} .h1{font-size:32px!important;line-height:38px!important} .later{display:none!important} }
@media (prefers-color-scheme:dark){ DARK }
DARK_OUTLOOK
</style></head>
<body style="margin:0;padding:0">
"""
TAIL = "\n</body></html>\n"


def dark_rules():
    """Auto dark for the light email: (selector, property, colour) from the cat theme."""
    d = THEMES["dark"]
    return [(".dm-page", "background", d["page"]), (".dm-card", "background", d["bg"]),
            (".dm-text", "color", d["text"]), (".dm-title", "color", d["title"]), (".dm-muted", "color", d["muted"]),
            (".dm-step2", "color", d["step2"]), (".dm-line", "border-top-color", d["line"]),
            (".dm-lineb", "border-bottom-color", d["line"]),
            (".dm-badge", "background", d["badge_bg"]), (".dm-badge", "color", d["badge_fg"]),
            (".dm-btn", "background", d["btn_bg"]), (".dm-btnfg", "color", d["btn_fg"]),
            (".dm-num1", "background", d["num1_bg"]), (".dm-num1", "color", d["num1_fg"]),
            (".dm-num2", "background", d["num2_bg"]), (".dm-num2", "color", d["num2_fg"])]


def dark_css():
    rules = dark_rules()
    apple = " ".join(f"{sel}{{{prop}:{val}!important}}" for sel, prop, val in rules)
    # Outlook.com / Outlook app mark the email with data-ogsc (text) and data-ogsb (backgrounds) in dark mode.
    outlook = " ".join(f"[data-ogs{'b' if prop == 'background' else 'c'}] {sel}{{{prop}:{val}!important}}"
                       for sel, prop, val in rules)
    return HEAD.replace("DARK_OUTLOOK", outlook).replace("DARK", apple)


def both(make):
    """The cat (dark) email for people who chose the dark theme, the corgi (light) one for everyone else."""
    return dark_css() + "{{ if .Data.cat }}\n" + make(THEMES["dark"]) + "\n{{ else }}\n" + make(THEMES["light"]) + "\n{{ end }}" + TAIL


NAME = "{{ with .Data.first_name }}, {{ . }}{{ end }}"
URL = "{{ .ConfirmationURL }}"


def confirm(t):
    founding = (badge(t, "Founding sitter{{ with .Data.province }} · {{ . }}{{ end }}")
                + title(t, f"Welcome to Homami{NAME}")
                + para(t, "Your clients come with you, commission-free, and your founding sitter spot"
                          "{{ with .Data.province }} in {{ . }}{{ end }} is yours for good. First, confirm your email:"))
    sitter = (title(t, f"Welcome to Homami{NAME}")
              + para(t, "Your clients come with you, commission-free, and their recommendations bring you new ones. "
                        "First, confirm your email:"))
    member = (title(t, f"Welcome to Homami{NAME}")
              + para(t, "You’re one step away from your circle: the people you trust, their pets and the sitters they "
                        "love. Confirm your email to get started:"))
    steps = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;border-bottom:1px solid {t["line"]}"{k(t, "dm-lineb")}>'
             + step(t, 1, "Set up your sitter profile", "What you offer, where, your prices. 5 minutes.", True)
             + step(t, 2, "Bring your clients", "Send them your link. You keep working together on Homami, and they can recommend you.",
                    False, "After step 1")
             + "</table>")
    body = ("{{ if .Data.founding }}" + founding + "{{ else if .Data.sitter }}" + sitter + "{{ else }}" + member + "{{ end }}"
            + button(t, URL, "Confirm my email")
            + "{{ if .Data.sitter }}" + steps + "{{ end }}"
            + footer(t, "You’re getting this email because you created a Homami account. "
                        "Didn’t sign up? You can ignore it and no account will be made.")
            + '<div style="height:16px"></div>' + link_fallback(t, URL))
    return layout(t, "Confirm your email and your Homami account is ready.", body)


def reset(t):
    body = (title(t, "Choose a new password")
            + para(t, "Someone (hopefully you) asked to reset the password for your Homami account. "
                      "Tap the button to choose a new one. The link works once, for a short while.")
            + button(t, URL, "Choose a new password")
            + footer(t, "Didn’t ask for this? Ignore this email: your password stays the same.")
            + '<div style="height:16px"></div>' + link_fallback(t, URL))
    return layout(t, "Here’s the link to choose a new Homami password.", body)


def change_email(t):
    body = (title(t, "Confirm your new email")
            + para(t, "You asked to change the email for your Homami account from {{ .Email }} to "
                      "<strong>{{ .NewEmail }}</strong>. Confirm it’s yours:")
            + button(t, URL, "Confirm new email")
            + footer(t, "Didn’t ask for this? Ignore this email: nothing changes, and you can keep signing in as before.")
            + '<div style="height:16px"></div>' + link_fallback(t, URL))
    return layout(t, "Confirm the new email for your Homami account.", body)


FILES = {
    "confirm-signup.html": confirm,
    "reset-password.html": reset,
    "change-email.html": change_email,
}

if __name__ == "__main__":
    for name, make in FILES.items():
        (HERE / name).write_text(both(make), encoding="utf-8")
        print("wrote", name)
