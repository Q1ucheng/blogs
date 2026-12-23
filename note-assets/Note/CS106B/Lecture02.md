# Functions and Strings

本节课主要学习两部分内容：C++ 函数，以及字符串的基本操作。核心问题是：如何把程序拆成清晰的函数，以及如何安全、方便地处理文本。

## 函数基础

C++ 函数的一般形式是：

~~~cpp
returnType functionName(parameterType parameterName) {
    // statements
    return value;
}
~~~

没有返回值时使用 `void`：

~~~cpp
void printHello() {
    cout << "Hello" << endl;
}
~~~

C++ 通常从上到下编译。如果 `main` 调用了后面才定义的函数，需要提前写函数原型：

~~~cpp
void bottles(int count);

int main() {
    bottles(99);
    return 0;
}

void bottles(int count) {
    cout << count << " bottles" << endl;
}
~~~

当前课堂代码在文件顶部声明了：

~~~cpp
void swap(int& a, int& b);
void quadratic(double a, double b, double c,
               double& firstRoot, double& secondRoot);
void nameDiamond(string s);
void testSwap();
void bigGame();
~~~

## 值传递与引用传递

普通参数默认采用值传递。函数得到的是实参的副本，因此修改形参不会影响原变量：

~~~cpp
void swap(int a, int b) {
    int temp = a;
    a = b;
    b = temp;
}
~~~

调用 `swap(x, y)` 后，外部的 `x` 和 `y` 不会改变。

在参数类型后加 `&`，就变成引用参数。它会连接函数参数和调用者变量：

~~~cpp
void swap(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

int x = 17;
int y = 35;
swap(x, y);
// x == 35, y == 17
~~~

引用参数的特点：

- 函数可以修改调用者的变量；
- 调用时不需要额外写 `&`；
- 不能传入 `swap(1, 3)` 这样的字面量；
- 对大型对象，可以避免复制。

## const 引用

如果希望避免复制大型对象，但又不允许函数修改它，可以使用 `const` 引用：

~~~cpp
void printString(const string& str) {
    cout << str << endl;
}
~~~

这种参数既高效又安全，而且可以接收字符串字面量：

~~~cpp
printString("a long string");
~~~

经验上，读取大型字符串或容器时，`const T&` 是非常常见的参数形式。

## 输出参数

函数通常通过 `return` 返回一个结果。如果需要返回多个结果，可以把引用参数当作输出参数。

课堂代码中的 `quadratic` 用二次公式求方程根：

~~~cpp
void quadratic(double a, double b, double c,
               double& firstRoot, double& secondRoot) {
    double discriminant = sqrt(b * b - 4 * a * c);
    firstRoot = (-b + discriminant) / (2 * a);
    secondRoot = (-b - discriminant) / (2 * a);
}
~~~

调用：

~~~cpp
double firstRoot;
double secondRoot;
quadratic(1, -3, -4, firstRoot, secondRoot);
~~~

这里 `a`、`b`、`c` 是输入参数，采用值传递；`firstRoot`、`secondRoot` 是输出参数，采用引用传递。方程 `x² - 3x - 4 = 0` 的根是 `4` 和 `-1`。

## 函数分解

好的函数应该只完成一个连贯任务，不应该承担过多工作，也不应该不必要地依赖其他函数。

`main` 最好像程序提纲一样，只描述整体流程：

~~~cpp
int main() {
    nameDiamond("Kate");

    double firstRoot;
    double secondRoot;
    quadratic(1, -3, -4, firstRoot, secondRoot);

    cout << "First root: " << firstRoot
         << " Second root: " << secondRoot << endl;
    return 0;
}
~~~

具体的图案打印和数学计算分别交给独立函数完成。

## C++ string 基础

~~~cpp
#include <string>
string s = "Hi 106B!";
~~~

字符串下标从 `0` 开始：

~~~cpp
char a = s[3];
char b = s.at(1);
~~~

`s[index]` 不主动检查越界；`s.at(index)` 会进行范围检查。字符串长度可以用：

~~~cpp
s.length();
s.size();
~~~

常见成员函数：

| 函数 | 作用 |
| --- | --- |
| `append(str)` | 追加字符串 |
| `find(str)` | 查找子串 |
| `rfind(str)` | 从后向前查找 |
| `insert(index, str)` | 插入字符串 |
| `erase(index, length)` | 删除字符串 |
| `replace(index, length, str)` | 替换字符串 |
| `substr(start, length)` | 截取子串 |
| `length()` / `size()` | 获取长度 |

示例：

~~~cpp
string name = "Donald Knuth";
if (name.find("Knu") != string::npos) {
    name.erase(7, 5);
}
~~~

字符串支持拼接和比较：

~~~cpp
string name = "Ty";
name += "ler";

if (name == "Tyler") {
    cout << "matched" << endl;
}
~~~

支持的比较运算符包括 `==`、`!=`、`<`、`<=`、`>` 和 `>=`，比较通常按照字符编码顺序进行。

## 课堂演示：nameDiamond

`nameDiamond` 接收一个字符串，先打印逐渐增长的前缀，再打印逐渐缩短的后缀：

~~~cpp
void nameDiamond(string s) {
    for (int i = 1; i <= s.length(); i++) {
        cout << s.substr(0, i) << endl;
    }

    for (int i = 0; i <= s.length(); i++) {
        for (int j = 0; j < i; j++) {
            cout << " ";
        }
        cout << s.substr(i) << endl;
    }
}
~~~

调用 `nameDiamond("Kate")` 的主要输出是：

~~~text
K
Ka
Kat
Kate
Kate
 ate
  te
   e
~~~

这个函数综合使用了 `length`、`substr`、嵌套循环和字符串下标。由于第二个循环从 `i = 0` 开始，源码最后还会输出一个空行，这是当前演示代码的实际行为。

## C 字符串与 C++ 字符串

C++ 中常见两种字符串：C 字符串和 C++ `string` 对象。

~~~cpp
"hello"          // C 风格字符串字面量
string("hello")  // C++ string 对象
~~~

C 字符串没有 `length`、`find`、`substr` 等成员函数。C++ 字符串转换成 C 字符串时使用：

~~~cpp
string text = "hello";
const char* raw = text.c_str();
~~~

一个常见错误是：

~~~cpp
string s = "hi" + "there";
~~~

两边都是 C 字符串，不能直接这样拼接。应先让一边成为 C++ 字符串：

~~~cpp
string s = string("hi") + "there";
~~~

下面的代码也不是把数字 `41` 转成文本：

~~~cpp
string s = "hi";
s += 41;
~~~

它会把 `41` 当作字符编码追加。应该使用字符串转换函数：

~~~cpp
s += integerToString(41);
int n = stringToInteger("42");
~~~

不要写 `(int) "42"`，那是在把字符串地址强制转换为整数。

## Stanford 字符串工具

幻灯片还介绍了 Stanford 库中的工具函数：

| 函数 | 作用 |
| --- | --- |
| `startsWith` / `endsWith` | 判断前缀或后缀 |
| `equalsIgnoreCase` | 忽略大小写比较 |
| `toLowerCase` / `toUpperCase` | 大小写转换 |
| `trim` | 删除首尾空白 |
| `integerToString` / `realToString` | 数字转字符串 |
| `stringToInteger` / `stringToReal` | 字符串转数字 |

当前项目的纯 C++ 学习库会按照后续课程需要逐步补充这些功能。

## 源码中的其他演示

`testSwap` 展示引用参数：

~~~cpp
void testSwap() {
    int x = 17;
    int y = 35;
    swap(x, y);
    cout << x << "," << y << endl;
}
~~~

`bigGame` 展示 `getInteger` 和条件分支：

~~~cpp
void bigGame() {
    int stanford = getInteger("Stanford points scored? ");
    int cal = getInteger("Cal points scored? ");
    if (stanford > cal) {
        cout << "Stanford won!" << endl;
    } else if (cal > stanford) {
        cout << "Cal won!" << endl;
    } else {
        cout << "A tie." << endl;
    }
}
~~~

当前 `main` 中这两个调用被注释掉了，取消注释即可练习。

## 重点回顾

~~~cpp
void f(int x);              // 值传递，不修改调用者
void g(int& x);             // 引用传递，可以修改调用者
void h(const string& s);    // 避免复制，但不能修改字符串
~~~

本节最重要的设计思想是：让 `main` 说明程序做什么，让独立函数负责具体怎么做；需要修改调用者数据时使用引用，需要避免复制但禁止修改时使用 `const` 引用。

## 结语

函数帮助我们拆分问题，引用参数帮助函数修改变量或返回多个结果，字符串操作则是处理文本问题的基础。掌握这些内容后，程序会更容易阅读、测试和扩展。
