# Wayne's Notebook

个人学习笔记与研究记录，涵盖计算机科学、嵌入式开发、Linux、机器人和数学建模。

- [访问博客](https://q1ucheng.github.io/blogs/)
- [访问旧版界面](https://q1ucheng.github.io/blogs/old/)
- [新版博客的设计与实现](https://q1ucheng.github.io/blogs/Blog/新版博客的设计与实现/)

## 内容

- **课程笔记**：CS61A、CS106B 等课程的学习记录。
- **技术笔记**：STM32、Linux / ROS 2、Git、Python 工具和数据库等。
- **研究记录**：手势识别、机器人仿真与项目实践。

## 技术方案

文章使用 Markdown 编写，由 MkDocs 构建为静态站点。新版使用独立的模板、CSS 和 JavaScript，旧版保留 MkDocs Material 主题；两者共用文章与导航配置。搜索使用构建时生成的索引，公式按需使用 KaTeX 渲染。

```text
mydocs/
├── docs/                 # Markdown 文章、图片、字体及新版静态资源
├── new_theme/            # 新版页面模板
├── overrides/            # 旧版 Material 模板覆盖
├── tools/                # 字体子集及其他辅助脚本
├── mkdocs.yml            # 共用内容、导航与旧版配置
├── mkdocs-new.yml        # 新版主题配置
└── build.py              # 构建新版与旧版到 _preview/
```

## 本地构建和预览

需要 Python、Git，以及 MkDocs Material 和 Git 日期插件。在仓库根目录执行：

```bash
python -m pip install mkdocs-material mkdocs-git-revision-date-localized-plugin
cd mydocs
python build.py
python -m http.server 8765 --directory _preview
```

打开 <http://127.0.0.1:8765/> 查看新版，`/old/` 查看旧版。`build.py` 会重新生成 `_preview/`，不会部署网站。构建时若 Git 历史不完整，文章日期可能无法准确生成。

## 添加文章

将 Markdown 文件和图片放入 `mydocs/docs/` 的合适目录，在 `mydocs/mkdocs.yml` 的 `nav` 中添加文章，然后重新运行 `python build.py`。新版与旧版使用同一份文章。

霞鹜文楷使用项目内的字体子集；新增文章如果包含未收录的汉字，浏览器会使用后备字体。需要时可安装 `fonttools` 和 `brotli`，运行 `python tools/subset_font.py` 重新生成。该脚本会下载字体源文件。

## 发布

站点部署在 GitHub Pages。确认源码已提交、预览无误后，在 `mydocs/` 下运行：

```bash
python build.py
python -m ghp_import -n -p -m "Deploy site" _preview
```

该命令会更新并推送 `gh-pages` 分支；推送源码到 `main` 与发布静态文件是两个独立步骤。

## 字体许可

站点使用 Outfit 和霞鹜文楷，均按 SIL Open Font License 分发。许可文件分别位于 `mydocs/docs/fonts/OUTFIT-OFL.txt` 和 `mydocs/docs/fonts/OFL.txt`。博客内容与其他第三方资源的权利以各自声明为准。

## LiquidGlass 与首页壁纸

玻璃效果的默认值和组件覆盖值集中在 `mydocs/docs/javascripts/glass-config.js`。修改后运行 `python build.py`，再按上面的步骤发布。`search`、`sidebar`、`slider`、`dialog` 和 `code` 可以分别设置；未覆盖的参数使用文件中的 `defaults`。

把 JPG、JPEG、PNG、WebP 或 AVIF 图片放入 `mydocs/wallpapers/dark/` 或 `mydocs/wallpapers/light/`，分别用于深色和浅色模式；构建时会自动复制到站点，首页每次加载随机选择一张。根目录的图片作为对应主题文件夹为空时的备用。新增或删除壁纸后需要重新构建并发布。壁纸文件应与其他源码一起提交到 Git。
