# Zensical preview

This is a standalone copy of the blog content for evaluating Zensical. It does not update automatically when the original notes change. It is published separately at https://q1ucheng.github.io/blogs/zensical/; the existing blog has its own deployment.

```powershell
cd D:\blogs\mydocs\zensical-preview
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\zensical serve
```

Open the local URL printed in the terminal. For a production-style build, run `.\.venv\Scripts\zensical build`. Navigation is configured in `mkdocs.yml`.
