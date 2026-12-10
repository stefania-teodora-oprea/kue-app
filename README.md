# Kue App — Social Media Content & Calendar Hub

A streamlined, Monday.com-inspired social media content calendar and board hub — designed in **Figma** and built as a responsive web app for planning, organizing, and managing social campaigns without expensive per-seat SaaS subscriptions.

> **Live Demo:** _Coming soon on GitHub Pages_ (`https://<your-username>.github.io/kue-app/`)

---

## Why I Built This

This project was born out of a real challenge encountered at work: when our marketing tooling budget was cut and our Monday.com subscription was canceled, I wanted to build my own lightweight alternative tailored specifically to the social media features and workflows I relied on most every day.

Starting from my own UX flows and screen mockups in **Figma**, I designed **Kue** *(a play on "queue", reflected in the 3-card cascade logo)* and turned it into a fully interactive web application.

---

## About This Pilot (Interactive Demo)

This first release is a **pilot built for live demonstration and usability testing**:

- **No sign-up friction:** Anyone can open the link and interact with it immediately as if it were a live workspace.
- **Always fresh sample data:** Pre-loaded with sample campaigns for **APIWatch** *(a fictional developer observability SaaS)* dynamically scheduled into whatever month and day you open the app.
- **Private browser persistence:** Every edit you make — adding posts, dragging calendar bars, customizing columns, or toggling Dark Mode — saves automatically in your own browser (`localStorage`), with a **Reset Demo Data** button in the sidebar to restore the default setup anytime.

---

## Key Features

- **Interactive Monthly Social Calendar**
  - Opens directly on the visitor's current month and day with multi-day spanning campaign bars.
  - **Drag-and-drop rescheduling** across calendar dates (preserving multi-day durations).
  - Standalone **`Color by: Status | Group`** display toggle and click-any-day **Social Post** creation.
- **Customizable Main Table (Master Database)**
  - Collapsible, inline-renameable groups and uniform fixed-height rows with floating popovers.
  - **Full column customization:** Add (`+`), rename inline, delete, or **drag-and-drop reorder** columns (`Text`, `Status`, `Date`, `Tags`, `Files`, `Link`) — with core `Title` and `Status` columns protected. Every column change syncs automatically to the Calendar post modals.
  - High-visibility floating **Bulk Actions bar** to move or soft-delete multiple items at once.
- **Editable Status Labels & Platform Tags**
  - Drag to reorder, rename, delete, or recolor both Status labels and custom Platform tags using an extensive palette and custom HEX color picker.
  - Clean multi-select platform dropdowns showing only the tags assigned to each post.
- **Unified, View-Scoped Filtering & Search**
  - Filter by **Status**, **Group**, and **Date / Date Range** from one consolidated Filter modal.
  - Calendar filters operate independently from the Main Table so your table remains a complete master database.
- **Asset Preview & Download**
  - Full image preview modal, PDF/document handling, real file downloads, and local file attachments.
- **Deleted Items & Workspace Recovery**
  - Dedicated **Deleted Items** view supporting soft-deletion and recovery of both individual posts and entire workspaces, with single/bulk restore and confirmed permanent deletion.
- **Dark Mode & Mobile-First Responsiveness**
  - Seamless Light and Dark Mode support plus responsive mobile/tablet layouts (compact calendar + daily agenda and stacked table cards).

---

## Design & Tech Stack

- **UI/UX & Brand Design:** Figma (12 custom screens, interactive user flows)
- **Frontend:** React, TypeScript, Tailwind CSS, Vite, Lucide Icons
- **Development & Hosting:** Built with AI-assisted development workflows and automated CI/CD deployment via **GitHub Actions** to **GitHub Pages**

---

## Roadmap (Next Steps)

The next phase focuses on evolving Kue App from a single-user pilot into a production-ready workspace for small marketing departments:

- **User Accounts & Authentication** — Secure sign-in and role-based permissions (e.g., Admin, Editor, Reviewer).
- **Real-Time Team Collaboration & Sharing** — Shared department workspaces, live updates across teammates, inline comments, and content approval workflows.
- **Cloud Database & Asset Storage** — Persistent backend database and cloud media storage so campaigns, creative files, and calendars sync reliably across devices and users.

---

## Running Locally

```bash
npm install
npm run dev
```

## Building for Production

```bash
npm run build
```

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Once pushed to a public GitHub repository:

1. Open your repository **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Every push to `main` automatically builds and publishes the live site.
