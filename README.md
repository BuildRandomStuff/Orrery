# Orrery

A pixel-art planetarium for a lifetime of looking up. Hold up your phone and it names what you see. Runs in any browser, installs like an app, works offline, asks for no account and keeps everything on your device.

**[Open it](https://buildrandomstuff.github.io/Orrery/)**

![Tonight's sky on a computer](screen-wide.png)

<img src="screen-phone.png" width="300" alt="Orrery on a phone, pointing at an object in the sky">

## What it does

| | |
|---|---|
| **TONIGHT** | The sky after dark from where you are, the night hour by hour, what is worth going out for, the Moon, space station passes, and everything coming up in the next year. Add any of it to your calendar. |
| **THE GUIDE** | Press TAKE ME OUTSIDE and a voice leads you to six good things that are up right now: which way to turn, how high to look, and a short story once you are there. It uses the phone's own voice, so it works offline. In the daytime it plays as a show of the sky after dark. |
| **SKY** | Point your phone and it shows what is there. Search 30,000 objects and an arrow leads you to them. Lay the sky over the live camera. |
| **MAPS** | The solar system, deep space, satellites around Earth, surfaces of 21 worlds, nearby stars, and Voyager 1. Any date from 1700 to 2299. |
| **PHOTOS** | 307 real photographs, each one a tap away from its place in the sky. |
| **LOG** | Everything you have seen, with notes, and your life in the sky: your age on every planet, your birthday star, and every great eclipse of your lifetime. Back it up and carry it from phone to phone. |

## How the compass calibrates itself

A phone's compass can easily be 10 degrees off or more, often because of magnets and steel in the phone and its case. Orrery corrects this by itself, in three ways, all in [`js/calibrate.js`](js/calibrate.js):

1. **By looking around.** The gyroscope knows exactly how far you turned. Comparing that with the compass as you sweep the sky reveals the phone's own magnetism, which is then subtracted. A ring fills up as you turn and goes away when it is done. It remembers the phone, so the next night it starts out right. In simulation that means 1.4 degrees off on average three seconds after opening, instead of 7.2.
2. **By seeing the Sun or Moon.** Say yes to the camera once. After that, whenever the Sun or Moon is in front of the phone, the camera opens for a few seconds, finds it, corrects the compass and closes. The app knows where it should be, and ignores anything at the wrong height or in the wrong place. In the simulated phones used for testing that leaves an error of under one degree. It learns the width of your camera's lens the same way.
3. **By hand**, with a shadow, a known direction, or by dragging the sky onto something you recognise.

The ring beside the readout shows how far off it could still be. The camera picture never leaves the phone. AUTO CALIBRATE under SETUP turns all of this off.

## Private reviews

Send someone `https://buildrandomstuff.github.io/Orrery/#review`. They get a short list of things to try, say what is good and what is bad, and give it 0 to 5 stars. Pressing SEND makes a link with the review inside it, which they text or email to you. When you open that link, the review drops into your own review box, with an average, what people like, what to fix, and a spreadsheet to save.

Nothing is posted publicly and there is no server. The review sits after the `#` in the link, which browsers do not pass on to web servers. Anyone who has the link can read that one review. The box lives in the browser you open the links in, so if you installed the app, paste the link into the box there instead.

To have reviews arrive by themselves, get a form address from any service that accepts JSON and put it in `INBOX` at the top of [`js/review.js`](js/review.js).

## Working on it

Plain HTML, CSS and JavaScript. No build step: edit a file and reload.

```
npm start               # serves it on http://localhost:8123
npm test                # astronomy, calibration and offline file list
npm run test:browser    # the whole app, the guide, the reviewer and two pretend phones (needs Playwright)
```

| File | |
|---|---|
| `js/app.js` | Drawing, maps, pointing, the information panel |
| `js/calibrate.js` | The compass filter and the Sun and Moon finder |
| `js/almanac.js` | Eclipses, meetings of planets, meteor showers, calendar files |
| `js/pages.js` | Tonight, Photos, Log |
| `js/guide.js` | The spoken tour and its stories |
| `js/review.js` | The private reviewer and review box |
| `js/backdrop.js` | Milky Way, twilight and landscape (WebGL) |
| `js/deep.js` | Loads the catalogue and photographs in `data/` |
| `js/setup.js` | Settings, satellites, installing |
| `sw.js` | Offline support. New files must be added to its list; `npm test` reminds you. |

## Safety

Never look at the Sun through binoculars, a telescope or a camera viewfinder, and never without eclipse glasses. When locking on to the Sun, look only at the phone's screen.

## Credits

See [CREDITS.txt](CREDITS.txt). Licensed under the GNU GPL, version 2 or later.
