# Life Rings

Rings for the goals you actually have. Pick what each ring tracks (pages read, job applications, minutes of exercise, anything you count), set a daily or weekly goal, and close it with one tap. It installs to your phone's home screen, works offline, and syncs between your devices.

Day 2 of shipping one project a day in December, built on [Convex](https://www.convex.dev/).

**Try it:** https://life-rings-mu.vercel.app

<img width="1080" height="1350" alt="image" src="https://github.com/user-attachments/assets/65929836-9151-4b0f-98d4-b3aeac35c408" />


## The problem

I love how Apple Fitness rings turn a goal into something you can close, but the goals I care about most days aren't steps. They're pages read, applications sent, and time spent working out. Every habit app I tried was either a checklist or a spreadsheet, and neither gives you that small hit of finishing a ring. I wanted rings for my own goals, on my phone, that work even without signal.

## How to use it

1. **Pick up to four rings.** Start from a suggestion (Reading, Job applications, Deep work, Water, and more) or tap **Make your own** and choose any name, goal, unit, and whether it resets every day or every week.
2. **Log with one tap.** **+1**, a bigger quick amount sized to your goal, or **Other amount** for anything else. **Undo** takes back the last one.
3. **Go past your goal** and the ring keeps going for a second lap.
4. **Check the last 7 days** to see which days you closed your daily rings, and watch your streaks build.
5. **Change anything later** with **Edit rings**: rename, change the goal, or remove a ring.

## Add it to your home screen

Installed, Life Rings opens full screen like an app and works without a connection.

**iPhone or iPad (Safari):**
1. Open https://life-rings-mu.vercel.app in Safari.
2. Tap the **Share** button (the square with an arrow pointing up).
3. Scroll down and tap **Add to Home Screen**.
4. Keep **Open as Web App** turned on, then tap **Add**.
5. Open Life Rings from your home screen and set up your rings there.

The home-screen app keeps its own storage, separate from Safari, so set up your rings after installing (or use sync to bring them over).

**Android (Chrome):**
1. Open the link in Chrome.
2. Tap the **⋮** menu, then **Add to Home screen** or **Install app**.

**Laptop (Chrome or Edge):**
1. Open the link.
2. Click **Install Life Rings** at the bottom of the page, or the install icon in the address bar.

## Sync between devices

1. On the device where your rings are set up, scroll to **Sync** and tap **Turn on sync**. You'll get a 16-character code.
2. On your other device, open Life Rings, tap **I have a code**, enter it, and tap **Join**.
3. Log on either device and the other updates on its own.

Joining replaces the rings on the joining device with the synced ones, so set up your rings on one device first. There are no accounts: the code is the key to your rings, and anyone with it can see and change them, so keep it to your own devices.

## How it works

```mermaid
flowchart LR
  A[Tap +1] --> B[Saved on this device]
  B --> C[Rings update instantly, online or not]
  B -- sync on --> D[Queued changes sent to Convex]
  D --> E[(Convex: rings + logs per sync code)]
  E -- live subscription --> F[Other devices update]
```

- **Saved on the device first.** Every ring and log is stored in the browser before anything else happens, so logging never waits on the network and works offline. A small service worker keeps a copy of the app itself so it opens without a connection.
- **Sync on Convex.** When sync is on, changes are queued and sent to a Convex mutation, and each device holds a live Convex subscription, so a log on one device shows up on the others within a second or two.
- **No conflicts to resolve.** Every tap is stored as its own entry with a unique ID, so logs from two devices add up instead of overwriting each other. Edits to a ring itself (name, goal) follow "newest change wins," and undo syncs too.
- **Safe for strangers trying it.** Without sync, nothing leaves the device. With sync, the Convex functions validate every field and cap how much one code can store, and the deploy key used to publish them can only deploy, nothing else.

## Results

- Logging on my phone updated the rings on my laptop within about a second.
- I logged in airplane mode, and it synced to my laptop 2–3 seconds after reconnecting.
- No accounts or sign-up: a 16-character code links devices.
- Built and deployed in one day.

## What I'd change

- **Reminders.** A nudge at a time you choose, only for rings that aren't closed yet, the way Apple Fitness does it. Web apps on iPhone can receive notifications once they're on the home screen, so this is next.
- **Accounts as an option.** A sync code is fast for trying it out, but easy to lose. Sign-in would make history safe across new phones.
- **Rings that fill themselves.** GitHub commits for a "shipped" ring, or a job-application tracker feeding the applications ring.

## Run it yourself

```bash
npm install
npx convex dev      # sign in, create a project, and it writes VITE_CONVEX_URL to .env.local
npm run dev         # in a second terminal, then open http://localhost:5173
```

Without Convex, the app still works fully on one device; the sync section just stays hidden.

To deploy on Vercel: generate a production deploy key in the Convex dashboard (only the `deployment:deploy` permission is needed), add it to Vercel as `CONVEX_DEPLOY_KEY`, and deploy. The included `vercel.json` publishes the Convex functions and then builds the site.
