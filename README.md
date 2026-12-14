# ImageURL

Convert uploaded images into real, publicly accessible HTTPS URLs powered by Cloudinary.

## Features

- Drag-and-drop and file-browser image uploads (PNG, JPG, JPEG, WEBP, GIF up to 10 MB per file)
- Real-time individual and overall upload progress via Cloudinary's unsigned upload API
- Instant HTTPS URLs, HTML `<img>` snippets, and Markdown embed codes
- Refresh-safe local gallery with search filtering, download support, and Copy All URLs

## Cloudinary Unsigned Upload Setup

1. Create a free account at [Cloudinary](https://cloudinary.com/).
2. Copy your **Cloud Name** from your Cloudinary Dashboard.
3. Go to **Settings → Upload → Upload presets → Add upload preset**.
4. Set **Signing Mode** to **Unsigned**.
5. Configure file restrictions:
   - **Allowed formats**: `png, jpg, jpeg, webp, gif`
   - **Max file size**: `10485760` bytes (10 MB)
6. Save the preset and copy its **Upload Preset Name**.
7. Create a `.env` file based on `.env.example`:

```env
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset
```

## Vercel Deployment

1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` in **Project Settings → Environment Variables**.
3. Build command: `npm run build` · Output directory: `dist`.
