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

The Anime page uses `src/data/bangumi-snapshot.json` immediately in the local development server. The Git pre-commit hook attempts to refresh and stage the snapshot on each commit, unless it is not in that commit's index or has unstaged changes. If the API is unavailable, it warns and leaves the previous snapshot unchanged; the commit continues. You can also run `python tools/refresh-bangumi.py` manually. Production builds attempt to fetch Bangumi directly, falling back to the snapshot if the API cannot be reached. The page shows the snapshot date whenever fallback data is used. Private collections are not fetched; changes on Bangumi appear after a successful rebuild and deployment.

### Automatic publication dates

Install the Git hook once per clone with `python tools/install-git-hook.py`. When a new Markdown post is first committed, the hook sets `pubDatetime` to the current time in UTC. Later commits modifying that post update `modDatetime` and keep `pubDatetime` unchanged. Posts are ordered by `pubDatetime`; both dates are displayed when the post has been updated. The site displays dates in the `Asia/Shanghai` timezone. Keep a valid `pubDatetime` placeholder for previews before the first commit. Stage complete post files: the hook stops if a changed post has unstaged changes. Hooks do not run for commits made directly on GitHub or with hooks disabled. Scheduled posts can be committed first, then their desired `pubDatetime` set in a later commit.

LXGW WenKai is split into commonly used character shards with the original font as a fallback for other characters. New characters remain available without regenerating the shards, but may cause the full fallback font to download. To rebuild the shards based on the current content, install Python packages `fonttools` and `brotli`, then run `python tools/split_wenkai.py`. Include the regenerated CSS and font files when committing.

## Publish

Commit and push source changes from `D:\blogs`. Then run:

```powershell
cd D:\blogs\mydocs\astro-blog
python deploy.py
```

This builds the site, preserves the existing `/zensical/` site if present, and pushes the result to `gh-pages`. Python's `ghp-import` package and push access are required. `deploy.py` publishes the current working tree, so commit your intended changes first.
