---
title: "CLion 2026 升级后 C++ 项目的链接错误排查"
pubDatetime: 2026-12-22T00:00:00Z
description: "CLion 2026 升级后 C++ 项目的链接错误排查"
tags: ["C++"]
---

最近将 CLion 从 2023 版升级到了 2026 版。升级后，原来能够正常构建的 C++ 项目出现了链接错误。排查后发现，问题与 IDE 升级后使用的 MinGW 工具链发生变化有关。

本文记录这次问题的排查过程，并整理其中涉及的 C++ 编译、链接以及 MinGW 工具链的相关知识。

## 问题背景

升级之前，项目一直使用单独安装在 F 盘的 MinGW：

```
F:\MinGW64\mingw64
```

升级到 CLion 2026 后，IDE 使用了安装目录下自带的 MinGW：

```
D:\CLion 2026.3.2\bin\mingw
```

在构建原来的 C++ 作业项目时，编译阶段正常完成，但在生成最终可执行文件时失败：

```
[1/6] Building CXX object CMakeFiles/a0_work.dir/a0/student.cpp.obj
[2/6] Building CXX object CMakeFiles/a0.dir/a0/tests.cpp.obj
[3/6] Building CXX object CMakeFiles/judge.dir/judge/main.cpp.obj
[4/6] Linking CXX static library liba0_work.a
[5/6] Linking CXX static library libjudge.a
[6/6] Linking CXX executable bin\a0.exe
FAILED: bin/a0.exe
```

具体报错：

```
undefined reference to `__intrinsic_setjmpex'
undefined reference to `__ms_vsnprintf'
collect2.exe: error: ld returned 1 exit status
```

从构建日志可以看到，前面的源文件编译和静态库生成均已完成，错误发生在最后的链接阶段。因此，问题的排查重点应当放在链接器及其依赖的运行库上。

## C++ 编译与链接

C++ 程序从源代码到可执行文件，通常需要经过编译（Compile）和链接（Link）两个主要阶段。

以一个简单的程序为例：

```cpp
#include <iostream>

int main() {
    std::cout << "Hello\n";
}
```

编译器首先将源文件转换为目标文件（Object File），例如 `.obj` 或 `.o`。目标文件中包含机器指令、符号信息以及尚未解析的外部符号引用。

随后，链接器将多个目标文件和所需的库文件组合起来，解析符号引用，最终生成可执行文件。

```
hello.cpp
    |
    | Compile
    v
hello.obj
    |
    | Link
    v
hello.exe
```

例如，程序使用了 `std::cout`，编译器可以根据头文件中的声明完成相应的编译工作，但其实现由 C++ 标准库提供。链接阶段需要找到对应的符号定义，才能生成完整的可执行文件。

当链接器无法找到某个符号的定义时，就会出现：

```
undefined reference to `symbol_name'
```

因此，`undefined reference` 通常意味着符号解析失败。它与语法错误、类型错误等编译阶段的问题有所不同。

## MinGW 工具链的组成

MinGW 并不只是一个 `g++.exe`。一套完整的 C++ 工具链还包括编译器、链接器、标准库以及运行时支持库等组件。

| 组件              | 主要作用                   |
| ----------------- | -------------------------- |
| `g++.exe`         | C++ 编译器驱动             |
| `gcc.exe`         | C 编译器驱动               |
| `ld.exe`          | 链接器                     |
| `ar.exe`          | 静态库归档工具             |
| `libstdc++.a`     | GNU C++ 标准库             |
| `libgcc.a`        | GCC 运行时支持库           |
| `libwinpthread.a` | Windows 下的线程运行库     |
| `libmsvcrt.a`     | Windows C 运行库相关导入库 |

这些组件需要相互配合，才能完成完整的构建过程。

本次升级后，电脑中同时存在两套 MinGW：

```
D:\CLion 2026.3.2\bin\mingw   CLion 2026 自带的 MinGW

F:\MinGW64\mingw64   之前单独安装的 MinGW
```

分别检查两套工具链中的 C++ 编译器版本：

```
D:\CLion 2026.3.2\bin\mingw\bin\c++.exe

c++.exe (GCC) 15.2.0
F:\MinGW64\mingw64\bin\c++.exe

c++.exe (x86_64-win32-seh-rev0, Built by MinGW-Builds project) 15.2.0
```

两套工具链的 GCC 版本号都是 15.2.0，但这并不意味着它们具有相同的运行环境。

除了 GCC 本身，链接过程还依赖 `ld.exe`、`libstdc++.a`、`libgcc.a` 等组件。不同发行版在目标架构、ABI、运行时实现及构建选项上可能存在差异，因此不能仅凭编译器版本号判断两套工具链是否兼容。

## 分析链接错误

本次出现的两个错误分别为：

```
undefined reference to `__intrinsic_setjmpex'
undefined reference to `__ms_vsnprintf'
```

从构建日志来看，它们均来自 MinGW 工具链相关的库文件。

### `__intrinsic_setjmpex`

相关错误：

```
libwinpthread.a(libwinpthread_la-thread.o):
undefined reference to `__intrinsic_setjmpex'
```

该符号涉及 Windows 平台下的底层运行时实现。当前参与链接的 `libwinpthread.a` 引用了这一符号，但链接器未能找到对应定义。

这意味着线程库与当前链接环境中的其他运行时组件之间可能存在兼容性问题。

###  `__ms_vsnprintf`

相关错误：

```
libmsvcrt.a(lib64_libmsvcrt_common_a-snprintf_alias.o):
undefined reference to `__ms_vsnprintf'
```

`vsnprintf` 是 C 标准库中的格式化输出函数，可以根据参数列表将数据写入指定长度的字符缓冲区。

这里的 `__ms_vsnprintf` 是 Windows C 运行库相关的内部符号。它出现在 `libmsvcrt.a` 的链接错误中，说明对应的运行库符号没有得到正确解析。

两个错误都指向工具链底层库的符号解析问题，而不是项目中某个普通函数的实现缺失。

## 静态链接与 `-static`

进一步检查项目的 `CMakeLists.txt`，发现存在以下配置：

```
if(MINGW AND CMAKE_CXX_COMPILER_ID STREQUAL "GNU")
    add_link_options(-static)
endif()
```

这里的 `-static` 用于启用静态链接。

动态链接和静态链接的主要区别在于 **程序依赖的库文件如何参与最终的可执行文件生成**。

动态链接：

```
hello.exe
    |
    +---- libstdc++-6.dll
    |
    +---- libwinpthread-1.dll
    |
    +---- 其他运行时 DLL
```

静态链接：

```
hello.exe
    |
    +---- 包含所需的静态库代码
```

静态链接可以减少程序运行时对外部 DLL 的依赖，但要求参与链接的静态库及其依赖关系能够正确解析。

本次项目使用了 `-static`，因此链接器需要处理相应的静态库及其依赖符号。这使得工具链中库文件之间的兼容性成为值得重点检查的因素。

需要注意，`-static` 本身并不意味着一定会产生链接错误。它只是改变了链接方式，具体问题仍然需要结合实际参与链接的库文件进行判断。

## 解决方案

1. 在 CLion 中打开 `File → Settings → Build, Execution, Deployment → Toolchains`。
2. 新增或选择 MinGW 工具链，把工具集目录设为 `F:\MinGW64`。
3. 将 C Compiler 设为 `F:\MinGW64\mingw64\bin\gcc.exe`，C++ Compiler 设为 `F:\MinGW64\mingw64\bin\g++.exe`。
4. 在 `Settings → Build, Execution, Deployment → CMake` 中让 Debug 配置使用这个工具链。
5. 删除项目里的 `cmake-build-debug` 目录，再点 Reload CMake Project，重新构建 `a0`。

## 总结

这次问题主要涉及三个方面：

- **编译与链接：** 源文件编译成功并不代表最终程序一定能够生成。链接阶段还需要解析目标文件和库文件之间的符号引用。
- **工具链兼容性：** GCC 版本相同不代表整套 MinGW 工具链完全相同。编译器、链接器、标准库和运行时库之间需要保持兼容。
- **IDE 配置：** 升级 IDE 后，应当重新检查项目实际使用的工具链，而不能默认旧版本中的所有配置都会原样保留。

对于类似的 `undefined reference` 问题，可以优先检查编译器路径、链接器路径、运行库来源以及 CMake 的链接选项。

这次排查也提醒我，在 C++ 开发中，工具链本身也是项目构建环境的重要组成部分。除了关注源代码和 CMake 配置，了解编译器背后的工具链结构同样有助于定位问题。
