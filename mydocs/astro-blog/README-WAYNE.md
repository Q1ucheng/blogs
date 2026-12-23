# Wayne’s AstroPaper blog

The live site is built from this directory. Existing MkDocs sources remain separately in `../docs`.

## Local preview

Requires Node.js 22.23.4 or later and npm.

```powershell
cd D:\blogs\mydocs\astro-blog
npm ci
npm run dev
```

Open the URL shown in the terminal. Posts are in `src/content/posts`; Markdown frontmatter supplies `title`, `pubDatetime`, `description`, and `tags`. Place images in `public/note-assets` and use `/blogs/note-assets/...` paths. `astro-paper.config.ts` contains site and social settings.

LXGW WenKai is split into commonly used character shards with the original font as a fallback for other characters. New characters remain available without regenerating the shards, but may cause the full fallback font to download. To rebuild the shards based on the current content, install Python packages `fonttools` and `brotli`, then run `python tools/split_wenkai.py`. Include the regenerated CSS and font files when committing.

## Publish

Commit and push source changes from `D:\blogs`. Then run:

```powershell
cd D:\blogs\mydocs\astro-blog
python deploy.py
```

This builds the site, preserves the existing `/zensical/` site if present, and pushes the result to `gh-pages`. Python's `ghp-import` package and push access are required. `deploy.py` publishes the current working tree, so commit your intended changes first.
