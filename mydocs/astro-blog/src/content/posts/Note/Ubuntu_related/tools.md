---
title: "Ubuntu22.04中的小工具"
pubDatetime: 2026-11-21T00:00:00Z
description: "Notes on Ubuntu22.04中的小工具"
tags: ["Ubuntu", "Linux", "Git"]
---


## Terminator

> 每次编写ros项目时，都要开很多不同的终端，切换起来很难受。了解到Terminator可以支持终端分屏，于是着手配置

通过apt安装即可：

```bash
sudo add-apt-repository ppa:gnome-terminator
sudo apt update
sudo apt install terminator
```

设置为默认终端

```bash
gsettings set org.gnome.desktop.default-applications.terminal exec /usr/bin/terminator
gsettings set org.gnome.desktop.default-applications.terminal exec-arg "-x"
```

> 想换回原始终端可执行：
>
> ```bash
> gsettings reset org.gnome.desktop.default-applications.terminal exec
> gsettings reset org.gnome.desktop.default-applications.terminal exec-arg
> ```

现在`Ctrl`+`Alt`+`T`打开的就是Terminator了，接下来进行愉快的配置环节

![](/blogs/note-assets/Note/Ubuntu_related/picture/tools01.webp)

接下来配置zsh来丰富功能

```bash
sudo apt update
sudo apt install zsh -y
chsh -s /bin/zsh
```

采用https://ohmyz.sh/进行配置，直接用清华镜像https://mirrors.tuna.tsinghua.edu.cn/help/ohmyzsh.git/，走完里面的流程就可以了

安装完后，设置主题和插件（在`~/.zshrc`文件中），我暂时设置主题为agnoster

插件设置了：

```
plugins=(
    zsh-syntax-highlighting
    zsh-autosuggestions
)
```

命名高亮的设置：

```bash
git clone https://github.com/zsh-users/zsh-syntax-highlighting.git ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-syntax-highlighting
```

命令补全：zsh-autosuggestions为默认安装





