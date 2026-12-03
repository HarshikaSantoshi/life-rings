# Life Rings

Rings for the goals you actually have. Pick what each ring tracks (pages read, job applications, hours of deep work, anything you count), set a daily or weekly goal, and close them with one tap. Works offline, installs to your phone's home screen, and syncs between devices.

Day 2 of shipping one project a day in December, built on [Convex](https://www.convex.dev/).

**Try it:** <your-vercel-url>

DELETE THIS LINE AND ADD A SCREENSHOT OR VIDEO

## The problem

<!-- Write this in your own words. Starter: -->
Fitness apps made rings famous, but the goals I care about most days aren't steps. They're pages read, applications sent, and hours of focused work. Every habit app I tried was either a checklist or a spreadsheet, and neither gives you the small hit of closing a ring.

## How to use it

1. Pick up to four rings from the suggestions, or make your own: any name, any number, any unit, daily or weekly.
2. Tap **+1** or the bigger quick amount to log, or **Other amount** for anything else. **Undo** takes back the last one.
3. Go past your goal and the ring keeps going for a second lap.
4. **Install it:** on iPhone, tap Share in Safari, then **Add to Home Screen**. On Android or desktop Chrome, use the install option the site offers. Installed, it opens like an app and works without a connection.
5. **Sync (optional):** tap **Turn on sync** to get a code, then enter it on your other devices. Log on your phone and the rings on your laptop fill in live.

## How it works

```mermaid
flowchart LR
  A[Tap +1] --> B[Saved on this device]
  B --> C[Rings update instantly, online or not]
  B -- sync on --> D[Queued changes sent to Convex]
  D --> E[(Convex: rings + logs per sync code)]
  E -- live subscription --> F[Other devices update]
```

- **Local first.** Every ring and log is saved in the browser on your device before anything else happens, so logging never waits on the network and works offline. A small service worker keeps a copy of the app itself so it opens without a connection.
- **Sync on Convex.** When sync is on, changes are queued and sent to a Convex mutation; each device holds a live Convex subscription, so a log on one device appears on the others within a second. Conflicts resolve per item: the newer change wins. Undo is a change too, so it syncs.
- **No accounts.** A sync code is a long random key (16 characters) that identifies your rings. Anyone with it can see and change them, so it's meant for your own devices.
- **Built for strangers trying it.** Without sync, nothing leaves the device and there's nothing to rate limit. With sync, Convex functions validate every field and cap how much one code can store.

## Results

<!-- Fill in after launch, for example:
- Time from tapping +1 on the phone to the laptop's ring filling: ~X ms
- Works in airplane mode: logged N times offline, all synced when back online
- Lines of code, time to build
-->

## What I'd change

<!-- Fill in after launch. Ideas to react to: -->
- Rings that fill themselves: GitHub commits for a "shipped" ring, or a job-application tracker feeding the applications ring.
- Reminders when a ring is close to closing late in the day.
- A real account option for people who don't want to keep track of a sync code.

## Run it yourself

```bash
npm install
npx convex dev      # creates a free Convex project and writes VITE_CONVEX_URL to .env.local
npm run dev         # in a second terminal
```

Without Convex, the app still works fully on one device; the sync section just stays hidden.
