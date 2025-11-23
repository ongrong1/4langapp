# 🏭 Factory Talk - Multilingual Machining Dictionary PWA

A Progressive Web App (PWA) for factory workers to quickly translate manufacturing and machining terms between Japanese, Vietnamese, Indonesian, and English.

## ✨ Features

- 🔍 **Smart Search** - Search in any language (Japanese, Hiragana, Romaji, Vietnamese, Indonesian, English)
- 📂 **Category Filter** - Browse by 50+ categories (Machine Tools, Safety, NC Programming, etc.)
- 🔊 **Audio Pronunciation** - Click to hear Japanese pronunciation
- ⭐ **Favorites** - Bookmark frequently used words
- 📴 **Offline Mode** - Works without internet
- 📱 **Installable** - Add to home screen like a real app
- 🌓 **Dark/Light Mode** - Easy on the eyes
- 🌐 **Direction Selector** - Choose: JP→VN, JP→ID, JP→EN

## 📊 Dictionary

- **1,184 manufacturing terms**
- **50+ categories** including:
  - Machine tools & parts
  - NC/CNC programming
  - Quality control
  - Safety procedures
  - 5S & Kaizen
  - Measurements
  - Materials
  - And more!

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (download from https://nodejs.org/)

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Open browser at http://localhost:5173
```

### Build for Production

```bash
# Build optimized version
npm run build

# Preview production build
npm run preview
```

## 📦 Deployment

### Option 1: Vercel (FREE & EASY - Recommended)

1. Go to https://vercel.com
2. Sign up with GitHub
3. Click "New Project"
4. Import this repository
5. Click "Deploy"
6. Done! Your app is live 🎉

### Option 2: Netlify (FREE)

1. Go to https://netlify.com
2. Drag and drop the `dist` folder (after running `npm run build`)
3. Done! Your app is live 🎉

### Option 3: GitHub Pages (FREE)

1. Push code to GitHub
2. Go to Settings → Pages
3. Select "GitHub Actions" as source
4. Done!

## 📱 Converting to Native App (Later)

When you're ready to publish to App Store/Google Play:

### Option A: Capacitor (Recommended)

```bash
# Install Capacitor
npm install @capacitor/core @capacitor/cli
npx cap init

# Add platforms
npx cap add android
npx cap add ios

# Build and sync
npm run build
npx cap sync

# Open in Android Studio / Xcode
npx cap open android
npx cap open ios
```

Cost: ~¥10,000-20,000 for developer accounts

### Option B: React Native (More work, better performance)

- Rewrite UI in React Native
- Reuse all logic and data
- Cost: ~¥30,000-50,000

### Option C: Stay PWA Forever (FREE!)

- Users install from browser (no app store)
- Works great on all devices
- No app store fees
- Easiest to maintain

## 🎯 Usage

### As PWA (Recommended for testing)

1. Open app in mobile browser
2. Tap browser menu
3. Select "Add to Home Screen"
4. App installs like native app!

### Install Prompt

The app will automatically show an install prompt on supported browsers.

## 📁 Project Structure

```
machining-dictionary-pwa/
├── src/
│   ├── data/
│   │   └── dictionary.json       # Dictionary data (1,184 terms)
│   ├── App.jsx                    # Main app component
│   ├── App.css                    # App styles
│   ├── main.jsx                   # React entry point
│   └── index.css                  # Global styles
├── public/                        # Static assets (add icons here)
├── index.html                     # HTML entry point
├── vite.config.js                 # Vite + PWA config
└── package.json                   # Dependencies

```

## 🔧 Customization

### Change App Name

Edit `vite.config.js`:
```javascript
manifest: {
  name: 'Your App Name',
  short_name: 'AppName',
  //...
}
```

### Add More Words

Edit `src/data/dictionary.json` or update the CSV and regenerate JSON.

### Change Theme Colors

Edit `src/index.css`:
```css
:root {
  --primary: #1e40af;  /* Main color */
  --primary-dark: #1e3a8a;
  /* ... */
}
```

### Add App Icons

Add these files to `public/`:
- `icon-192.png` (192x192px)
- `icon-512.png` (512x512px)
- `apple-touch-icon.png` (180x180px)
- `favicon.ico`

## 💰 Cost Breakdown

### Development (Already Done!)
- ✅ FREE (you did it yourself!)

### Hosting (Choose one)
- **Vercel**: FREE forever
- **Netlify**: FREE forever
- **GitHub Pages**: FREE forever

### Future: Native Apps (Optional)
- **Google Play Developer**: ¥3,000/lifetime
- **Apple Developer**: ¥12,000/year
- **App development** (Capacitor): Can do yourself (FREE) or hire (~¥50,000)

## 📚 Learn More

- [React Documentation](https://react.dev)
- [Vite Documentation](https://vitejs.dev)
- [PWA Documentation](https://web.dev/progressive-web-apps/)
- [Capacitor Documentation](https://capacitorjs.com)

## 🎉 You Did It!

You now have a professional PWA that:
- ✅ Works on all devices
- ✅ Can be installed like native app
- ✅ Works offline
- ✅ Can be converted to native app later
- ✅ Costs ¥0 to host

## 📞 Next Steps

1. **Test locally**: `npm install && npm run dev`
2. **Deploy to Vercel**: Upload to GitHub, connect to Vercel
3. **Share with coworkers**: Send them the URL
4. **Get feedback**: Add more words they need
5. **Expand to 2,000+ words**
6. **Consider monetization** (ads, premium features, etc.)

Good luck! 🚀🔧
