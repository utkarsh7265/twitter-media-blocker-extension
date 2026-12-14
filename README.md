# twitter-media-blocker-extension

![Chrome Web Store Users](https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Fchromewebstore.google.com%2Fdetail%2Flefnkfngfacicegokkakkbflpbklnipk%3Fhl%3Den&search=%3E%28%5B%5Cd.%2CKM%5D%2B%29%3C%2Fspan%3E%3Cspan%5B%5E%3E%5D*%3Eusers%3F%3C&replace=%241&style=for-the-badge&logo=googlechrome&logoColor=white&label=Users&color=4285F4)
![Chrome Web Store Version](https://img.shields.io/chrome-web-store/v/lefnkfngfacicegokkakkbflpbklnipk?style=for-the-badge&logo=googlechrome&logoColor=white&label=Version&color=34A853)

A simple browser extension that hides images and videos on Twitter (X) so you can scroll without distractions.  
It’s lightweight, private, and helps you focus on what people actually write.

![Demo: a post's image shown normally, then hidden, then blurred](docs/demo.gif)

[**✅ Install from Chrome Web Store**](https://chromewebstore.google.com/detail/twitter-media-blocker/lefnkfngfacicegokkakkbflpbklnipk)

---

## What it does

- Hides all images and videos on x.com and twitter.com  
- Lets you toggle images or videos separately  
- Blur mode — blur media instead of hiding it, hover to peek  
- Keep avatars — profile pictures stay visible so you can still tell tweets apart  
- Click to reveal — reveal a single image for good without turning blocking off  
- Hides link preview cards and the trending sidebar  
- `Alt+M` to toggle everything on or off  
- Runs fast and doesn’t collect any data  
- Works entirely in your browser (no servers, no tracking)  
- Great if you want a cleaner, text-only Twitter experience

---

## How to install

### Manual install (developer mode)
1. Download or clone this repository.  
2. Open `chrome://extensions` in Chrome.  
3. Turn on **Developer mode** (top right corner).  
4. Click **Load unpacked** and choose the folder.  
5. Visit x.com and try it out.

### Firefox (temporary add-on)
Requires Firefox 140 or later.
1. Download or clone this repository.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and pick `manifest.json` in the folder.
4. Visit x.com and try it out. Firefox removes temporary add-ons when it restarts.

---

## How it works

When you open Twitter, the extension quietly runs a small script that:
- Hides or blanks out all `<img>`, `<video>`, and background images.  
- Lets you toggle whether to block images, videos, or both.  
- Saves your preferences using Chrome’s built-in storage.  

No data ever leaves your computer.  
Everything happens locally, in your own browser.

---
## Development

To work on it locally:

```bash
git clone https://github.com/utkarsh7265/twitter-media-blocker-extension.git
cd twitter-media-blocker-extension
```

Open `test.html` in a browser after touching the CSS in `content.js` — every row must say PASS.

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## License

[MIT](LICENSE)
