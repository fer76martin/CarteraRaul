const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Create the High-Quality Money SVG (512x512)
// Designed specifically for finance, insurance portfolio collections, and wealth management.
// Instantly recognizable as MONEY even at small 24px-32px taskbar resolutions.
const moneySvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Background Gradient: Deep Prestigious Navy -->
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#002b4e"/>
      <stop offset="50%" stop-color="#001a33"/>
      <stop offset="100%" stop-color="#000d1a"/>
    </linearGradient>

    <!-- Outer Gold Ring Gradient -->
    <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="30%" stop-color="#f59e0b"/>
      <stop offset="70%" stop-color="#d97706"/>
      <stop offset="100%" stop-color="#78350f"/>
    </linearGradient>

    <!-- Main Coin Face Gradient (Radial for 3D metallic feel) -->
    <radialGradient id="coinFace" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#fffbeb"/>
      <stop offset="25%" stop-color="#fef08a"/>
      <stop offset="55%" stop-color="#f59e0b"/>
      <stop offset="85%" stop-color="#d97706"/>
      <stop offset="100%" stop-color="#92400e"/>
    </radialGradient>

    <!-- Coin Bevel Rim Gradient -->
    <linearGradient id="coinRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="20%" stop-color="#fde047"/>
      <stop offset="60%" stop-color="#d97706"/>
      <stop offset="100%" stop-color="#451a03"/>
    </linearGradient>

    <!-- Back Left Coin Gradient -->
    <linearGradient id="backCoin1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef9c3"/>
      <stop offset="40%" stop-color="#eab308"/>
      <stop offset="100%" stop-color="#854d0e"/>
    </linearGradient>

    <!-- Back Right Coin Gradient -->
    <linearGradient id="backCoin2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="40%" stop-color="#ca8a04"/>
      <stop offset="100%" stop-color="#713f12"/>
    </linearGradient>

    <!-- Dollar Sign Emboss Gradient -->
    <linearGradient id="dollarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#78350f"/>
      <stop offset="40%" stop-color="#451a03"/>
      <stop offset="100%" stop-color="#260e02"/>
    </linearGradient>

    <!-- Emerald Gem / Cash Accent Gradient -->
    <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="50%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#064e3b"/>
    </linearGradient>

    <!-- Drop Shadows -->
    <filter id="shadowCoin" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000000" flood-opacity="0.6"/>
    </filter>
    <filter id="shadowMain" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#000000" flood-opacity="0.75"/>
    </filter>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>

  <!-- Base App Background (Deep Navy Squircle with Rounded Corners) -->
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)"/>

  <!-- Subtle Radial Ambient Light behind Money -->
  <circle cx="256" cy="245" r="190" fill="#f59e0b" opacity="0.12"/>
  <circle cx="256" cy="245" r="130" fill="#38bdf8" opacity="0.08"/>

  <!-- Outer Luxury Gold Border Ring -->
  <rect x="18" y="18" width="476" height="476" rx="98" fill="none" stroke="url(#goldRing)" stroke-width="6" opacity="0.85"/>

  <!-- === BACK LEFT COIN (Angled & Stacked) === -->
  <g filter="url(#shadowCoin)">
    <!-- Outer rim -->
    <circle cx="175" cy="225" r="95" fill="url(#backCoin1)"/>
    <circle cx="175" cy="225" r="84" fill="#a16207" opacity="0.4"/>
    <circle cx="175" cy="225" r="80" fill="url(#backCoin1)"/>
    <!-- Small sub dollar symbol -->
    <text x="175" y="255" font-family="'Arial Black', Impact, sans-serif" font-size="78" font-weight="900" fill="#78350f" text-anchor="middle" opacity="0.75">$</text>
  </g>

  <!-- === BACK RIGHT COIN (Angled & Stacked) === -->
  <g filter="url(#shadowCoin)">
    <!-- Outer rim -->
    <circle cx="337" cy="225" r="95" fill="url(#backCoin2)"/>
    <circle cx="337" cy="225" r="84" fill="#854d0e" opacity="0.4"/>
    <circle cx="337" cy="225" r="80" fill="url(#backCoin2)"/>
    <!-- Small sub dollar symbol -->
    <text x="337" y="255" font-family="'Arial Black', Impact, sans-serif" font-size="78" font-weight="900" fill="#713f12" text-anchor="middle" opacity="0.75">$</text>
  </g>

  <!-- === MAIN FRONT GOLDEN COIN (Center of Wealth & Portfolio) === -->
  <g filter="url(#shadowMain)">
    <!-- Beveled Outer Edge (3D rim) -->
    <circle cx="256" cy="256" r="132" fill="url(#coinRim)"/>

    <!-- Dark shadow rim crease -->
    <circle cx="256" cy="256" r="122" fill="#78350f"/>

    <!-- Shiny Coin Face -->
    <circle cx="256" cy="256" r="118" fill="url(#coinFace)"/>

    <!-- Engraved Coin Circle Groove -->
    <circle cx="256" cy="256" r="96" fill="none" stroke="#b45309" stroke-width="4" stroke-dasharray="8 6" opacity="0.65"/>
    <circle cx="256" cy="256" r="90" fill="none" stroke="#fffbeb" stroke-width="2" opacity="0.6"/>

    <!-- Top Gloss Reflection Curve -->
    <path d="M 160 215 C 190 160 322 160 352 215 C 310 185 202 185 160 215 Z" fill="#ffffff" opacity="0.45"/>

    <!-- === PROMINENT EMBOSSED DOLLAR / MONEY SYMBOL === -->
    <!-- White Highlight Layer behind dollar -->
    <text x="256" y="318" font-family="'Arial Black', 'Impact', 'Trebuchet MS', sans-serif" font-size="172" font-weight="900" fill="#ffffff" text-anchor="middle" opacity="0.9" transform="translate(0, 2)">$</text>
    <!-- Deep Embossed Shadow Dollar -->
    <text x="256" y="318" font-family="'Arial Black', 'Impact', 'Trebuchet MS', sans-serif" font-size="172" font-weight="900" fill="url(#dollarGrad)" text-anchor="middle">$</text>
  </g>

  <!-- === FINANCIAL SPARKLES / GLEAMS (Signs of Real Gold & Money) === -->
  <!-- Top Right Big Gleam -->
  <g transform="translate(378, 128)" filter="url(#glow)">
    <path d="M 0 -24 Q 0 0 24 0 Q 0 0 0 24 Q 0 0 -24 0 Q 0 0 0 -24 Z" fill="#ffffff"/>
    <circle cx="0" cy="0" r="5" fill="#fef08a"/>
  </g>

  <!-- Top Left Soft Gleam -->
  <g transform="translate(136, 150)" filter="url(#glow)">
    <path d="M 0 -15 Q 0 0 15 0 Q 0 0 0 15 Q 0 0 -15 0 Q 0 0 0 -15 Z" fill="#ffffff" opacity="0.9"/>
  </g>

  <!-- Center Right Accent Gleam -->
  <g transform="translate(395, 290)" filter="url(#glow)">
    <path d="M 0 -10 Q 0 0 10 0 Q 0 0 0 10 Q 0 0 -10 0 Q 0 0 0 -10 Z" fill="#fef08a"/>
  </g>

  <!-- Bottom Brand Ribbon Badge: "CARTERA MMC" -->
  <g transform="translate(256, 436)">
    <!-- Ribbon background pill -->
    <rect x="-115" y="-18" width="230" height="36" rx="18" fill="#00182b" stroke="url(#goldRing)" stroke-width="2.5"/>
    <text x="0" y="6" font-family="'Segoe UI', Roboto, 'Arial Black', sans-serif" font-size="17" font-weight="900" fill="#fef08a" letter-spacing="3" text-anchor="middle">
      CARTERA MMC
    </text>
  </g>
</svg>`;

async function generateAllIcons() {
  const publicDir = path.join(__dirname, '..', 'public');

  // 1. Write the master SVG
  const svgPath = path.join(publicDir, 'icon.svg');
  fs.writeFileSync(svgPath, moneySvg, 'utf8');
  console.log('✓ Created public/icon.svg with Money Theme');

  const svgBuffer = Buffer.from(moneySvg);

  // 2. Generate pwa-512x512.png
  await sharp(svgBuffer)
    .resize(512, 512)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-512x512.png'));
  console.log('✓ Created public/pwa-512x512.png');

  // 3. Generate pwa-192x192.png
  await sharp(svgBuffer)
    .resize(192, 192)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-192x192.png'));
  console.log('✓ Created public/pwa-192x192.png');

  // 4. Generate apple-touch-icon.png (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('✓ Created public/apple-touch-icon.png');

  // 5. Generate pwa-maskable-512x512.png (with 15% safe zone margin for Android squircles/circles)
  // Maskable icon: embed scaled money graphic inside 512x512 with safe padding
  const innerSize = Math.round(512 * 0.80); // 410px inner content
  const padding = Math.round((512 - innerSize) / 2); // 51px padding all around
  const innerBuffer = await sharp(svgBuffer).resize(innerSize, innerSize).png().toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 0, g: 30, b: 58, alpha: 1 }, // #001e3a matching navy background
    },
  })
    .composite([
      {
        input: innerBuffer,
        top: padding,
        left: padding,
      },
    ])
    .png()
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));
  console.log('✓ Created public/pwa-maskable-512x512.png');

  // 6. Generate favicon.ico / favicon.png (48x48 and 32x32)
  await sharp(svgBuffer)
    .resize(48, 48)
    .png()
    .toFile(path.join(publicDir, 'favicon.png'));
  
  await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon.ico'));
  console.log('✓ Created public/favicon.png and public/favicon.ico');
}

generateAllIcons().catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
