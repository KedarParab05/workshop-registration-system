# Kaushalya — Team Collaboration & Push Security Guide

This guide explains how team members collaborate on the **Kaushalya** project safely, ensuring that:
1. All changes are routed **exclusively** to Omkar's repository: `https://github.com/omkar-103/kaushalya`.
2. Team members **cannot accidentally or intentionally push to any other repository**.
3. All code modifications are placed on a **review branch**, allowing Omkar to **verify and test every change before merging** into the production `main` branch.

---

## 🔒 Security Architecture

```
Teammate Workspace (Local)
   │
   ├── [.githooks/pre-push] ──> Blocks any push to unauthorized repositories
   │                            Blocks direct pushes to production `main`
   │
   └── [scripts/submit-changes.bat]
         │
         ├── Automatically commits changes to a dedicated branch: team/<name>-<timestamp>
         │
         └── Pushes ONLY to: https://github.com/omkar-103/kaushalya.git
               │
               ▼
   GitHub (omkar-103/kaushalya)
         │
         ├── Pull Request created: team/<name>-<timestamp> -> main
         │
         ▼
   Omkar reviews code diff, tests changes, and clicks "Merge Pull Request"
         │
         ▼
   Production `main` branch updated safely!
```

---

## 🚀 For Team Members (How to Setup & Submit Changes)

### Step 1: First-Time Setup (Run Once)
When you receive the project ZIP file:
1. Extract the ZIP file to your preferred folder.
2. Double-click **`setup-team-workspace.bat`** (or open terminal and run `./setup-team-workspace.bat`).
   - This permanently locks your git remote to `https://github.com/omkar-103/kaushalya.git`.
   - This enables the push security guard hook (`.githooks/pre-push`).
   - This removes any other remotes.

### Step 2: Develop & Test
- Start frontend:
  ```bash
  npm run dev
  ```
  Visit: `http://localhost:3000`

- Run unit tests:
  ```bash
  npm test
  ```

### Step 3: Submit Your Changes (1-Click)
When you are ready to send your work to Omkar:
1. Double-click **`scripts\submit-changes.bat`**.
2. Type your name (e.g. `kedar`, `rahul`, `vaibhavi`).
3. Type a brief description of what you changed (e.g. `Updated volunteer scanner feedback`).
4. The script will automatically:
   - Create a clean review branch: `team/<your-name>-<timestamp>`
   - Stage and commit your changes
   - Push strictly to Omkar's repository
   - Open the GitHub Pull Request page in your browser
5. Click **"Create Pull Request"** on GitHub.
6. Omkar will review, verify, and merge your updates!

---

## 🛡️ For Omkar (Repository Owner Verification & Branch Protection)

### How to Review & Merge Teammate Submissions:
1. Go to your repository on GitHub:
   👉 **`https://github.com/omkar-103/kaushalya/pulls`**
2. You will see the incoming Pull Request from your teammate.
3. Click on **"Files changed"** tab to see the exact code lines they modified, added, or deleted.
4. If everything looks clean, click **"Merge pull request"** and **"Confirm merge"**.
5. To pull the merged updates locally:
   ```bash
   git pull origin main
   ```

### Recommended: Enable GitHub Branch Protection on `main`
To enforce that **even if a collaborator has write permissions on GitHub, they can NEVER push directly to `main` without your review**:
1. Open your repository settings on GitHub:
   `https://github.com/omkar-103/kaushalya/settings/branches`
2. Click **"Add branch protection rule"**.
3. In **Branch name pattern**, type: `main`
4. Check these options:
   - ✅ **Require a pull request before merging**
   - ✅ **Require approvals** (Set to `1`)
   - ✅ **Do not allow bypassing the above settings**
5. Click **"Save changes"**.

---

## ⛔ Safeguards Active in this Codebase:
- **`.githooks/pre-push`**: Automatically checks the destination URL before any `git push` executes. Any attempt to push to any URL other than `omkar-103/kaushalya` is instantly aborted with an exit code 1 error.
- **`setup-team-workspace.bat`**: Removes third-party remotes and enforces `.githooks`.
- **`scripts/submit-changes.bat`**: Guarantees that team contributions are branched, documented, and submitted as PRs rather than overwriting `main`.
