# Portfolio dashboard — setup (one time, about 10 minutes)

Your portfolio stays at **https://irshad-portfolio-version-02.vercel.app** and in the same
GitHub repo. After this one-time setup you never need to touch GitHub to update projects:
log in at **/admin**, edit, press **Publish**.

## 1. Put the new files in your repo
Copy everything from this update pack into `D:\Irshad Saeed Projects\irshad-portfolio-version-02`
(say *Replace* when Windows asks), then:

```powershell
cd "D:\Irshad Saeed Projects\irshad-portfolio-version-02"
git add -A
git commit -m "Dynamic portfolio with admin dashboard"
git push
```
Vercel redeploys automatically. The site keeps working even before step 2 — it just shows the
projects that are already in the code.

## 2. Connect storage in Vercel (free tier is enough)
Vercel → your project **irshad-portfolio-version-02** → **Storage**:
1. **Create Database → Upstash for Redis** → Free → Connect to this project (all environments).
2. **Create → Blob** → Connect to this project. (Used for project images and your CV.)

Both add their keys to the project automatically.

## 3. Set your dashboard password
Vercel → project → **Settings → Environment Variables**, add:

| Name | Value |
|---|---|
| `ADMIN_PASSWORD` | a strong password only you know |
| `ADMIN_SECRET` | any long random text (e.g. 40 random letters/numbers) |

Then **Deployments → ⋯ on the latest → Redeploy**.

## 4. Use it
Open **https://irshad-portfolio-version-02.vercel.app/admin** and sign in.
- **Projects** – add, edit, hide, feature, duplicate, delete, drag to reorder, upload cover images.
- **Messages** – everything sent from your contact form (it used to go nowhere).
- **Settings** – hero numbers (50+ projects, 5+ years, 30+ clients), typing roles, filter order, CV upload.
- **Overview** – visits for the last 30 days, most clicked projects, system status.

Changes appear on the live site within about 20 seconds of pressing **Publish** (Ctrl+S also publishes).

## What changed in the code
| File | What it does |
|---|---|
| `api/content.js` | Public data for the site (projects, numbers, CV link) |
| `api/contact.js` | Saves contact-form messages (spam honeypot + rate limit) |
| `api/track.js` | Counts visits and project clicks (no cookies, no personal data) |
| `api/admin.js` | Login, save, messages, stats, uploads (password protected) |
| `admin/index.html` | The dashboard |
| `js/dynamic.js` | Loads projects/numbers/CV from the API into your existing design |
| `data/seed.json` | Your current 35 projects — used until you first publish |
| `sw.js` | Fixed: the old one cached pages forever, so updates would never show |
| `js/portfolio.js` | Contact form now really sends; removed a duplicate filter script |

Your design, sections and URL are unchanged.
