# Homami auth emails (Supabase → Authentication → Emails → Templates)

Sent through Brevo (custom SMTP, sender on homami.app, set up Dec 13). Edit `build.py`, run
`python3 supabase/email-templates/build.py`, then paste each file into its template in Supabase.

| Supabase template | File | Subject |
|---|---|---|
| Confirm sign up | `confirm-signup.html` | Welcome to Homami! Confirm your email |
| Reset password | `reset-password.html` | Choose a new Homami password |
| Change email address | `change-email.html` | Confirm your new email for Homami |

Each file has the light (corgi) and the dark (cat) look; the dark one goes to people whose sign-up data has
`cat: true`. The welcome email changes with the sign-up data too: `founding` + `province` (founding sitter badge),
`sitter` (sitter welcome with next steps), otherwise a short welcome for members. `first_name` adds the name.
Until the landing form sends this data, everyone gets the light member welcome.

Banners: `public/email/banner-dog.jpg` and `banner-cat.jpg` (2x, from Figma "welcome email" 13728:6833 and
"welcome email · cat" 13952:7280), loaded from https://homami-sepia.vercel.app/email/.
