# Teman Bicara logo

`teman-bicara-logo.svg` is a vector trace of the user-supplied
`Teman Bicara Logo.png` (305 x 305). The near-black fill is sampled from the original.
The SVG uses transparent negative space and a padded viewBox around the artwork.
It embeds no raster image and references no network resource.

Edit the SVG source, then run from the FE root:

```powershell
node scripts/generate-logo.cjs
```

This generates `src/components/TemanBicaraLogo.tsx` using the existing
react-native-svg dependency. Do not edit the generated path separately. The
component accepts a square `size` and preserves the original aspect ratio.
Set `decorative` beside the visible TemanBicara heading to avoid duplicate screen
reader announcements; standalone use defaults to the label Logo Teman Bicara.

The shared AuthForm and Student/Teacher Home use this logo. Native launcher,
splash and favicon assets are configured separately in app.json.
