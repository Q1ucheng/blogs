# File I/O and Debugging

本节课主要学习四件事：

- 使用文件流读取和写入文件；
- 使用字符串流解析字符串和拼接格式化文本；
- 使用调试器和打印信息定位程序错误；
- 避免 `getline` 和 `operator>>` 混用造成的输入问题。

## 文件 I/O 的意义

程序运行时的数据通常会随着程序结束而消失。文件可以让数据脱离一次运行而长期保存，也可以一次性提供大量输入，避免用户逐条输入。

C++ 使用 stream 表示文件中的输入和输出：

- `ifstream`：input file stream，用于读取文件；
- `ofstream`：output file stream，用于写入文件。

基本流程是：

1. 打开文件；
2. 读取或写入数据；
3. 关闭文件。

需要包含：

~~~cpp
#include <fstream>
~~~

## 读取文件

如果让用户选择文件，可以使用 Stanford 库中的 `promptUserForFile`：

~~~cpp
ifstream infile;
promptUserForFile(infile, "File?");
~~~

如果文件名已经确定，也可以直接打开：

~~~cpp
ifstream infile;
infile.open("File.txt");
~~~

读取完成后关闭：

~~~cpp
infile.close();
~~~

实际项目中还应该检查文件是否成功打开，避免对无效流进行后续操作。

## 按字符读取

使用 `get` 可以一次读取一个字符：

~~~cpp
ifstream infile;
infile.open("input.txt");

char ch;
while (infile.get(ch)) {
    // process ch
}

infile.close();
~~~

`while (infile.get(ch))` 的含义是：只要读取成功，就进入循环。读到文件末尾或发生读取错误时，条件变为假，循环结束。

按字符读取适合处理：

- 统计字符数量；
- 统计元音、数字或标点；
- 逐字符分析文本格式。

## 按行读取

更常见的方式是使用 `getline`：

~~~cpp
ifstream infile;
infile.open("input.txt");

string line;
while (getline(infile, line)) {
    // process one line
}

infile.close();
~~~

这里的 `getline` 是小写的，作用是读取一整行，并把换行符去掉。

它同样可以作为 `while` 条件，因为读取失败时会返回假。`line` 应该在循环外声明，每次循环会被新的行内容覆盖。

## 写入文件

`ofstream` 的用法和 `cout` 很相似：

~~~cpp
ofstream outfile;
outfile.open("output.txt");

string word = "output";
int number = 3;
outfile << word << number << endl;

outfile.close();
~~~

输出使用插入运算符 `<<`，基本类型和字符串都可以写入文件。

## 文件练习：统计行数和元音数

题目要求读取一个文本文件，并统计：

- 文件有多少行；
- 文件中有多少个元音字母。

一种好的分解方式是把“判断元音”和“读取整个文件”分成两个函数：

~~~cpp
bool isVowel(char ch) {
    return ch == 'a' || ch == 'A'
            || ch == 'e' || ch == 'E'
            || ch == 'i' || ch == 'I'
            || ch == 'o' || ch == 'O'
            || ch == 'u' || ch == 'U';
}

int countVowels(const string& line) {
    int count = 0;
    for (char ch : line) {
        if (isVowel(ch)) {
            count++;
        }
    }
    return count;
}
~~~

主函数逐行读取，然后累加结果：

~~~cpp
void countStatistics() {
    ifstream infile;
    promptUserForFile(infile, "Please input a filename: ");

    string line;
    int lineCount = 0;
    int vowelCount = 0;

    while (getline(infile, line)) {
        lineCount++;
        vowelCount += countVowels(line);
    }

    infile.close();
    cout << "There are " << lineCount
         << " lines and " << vowelCount << " vowels." << endl;
}
~~~

这个例子体现了“每个函数只完成一个任务”：`isVowel` 判断一个字符，`countVowels` 统计一行，`countStatistics` 管理文件和整体结果。

## 文件练习：读取带格式的分数

假设 `scores.txt` 每行格式如下：

~~~text
Tyler:78
Ashley:92
Kate:100
~~~

目标是计算所有分数的平均值。可以先逐行读取，再按照冒号拆分：

~~~cpp
void avgScores(string filename = "scores.txt") {
    ifstream infile;
    infile.open(filename);

    string line;
    double total = 0;
    int count = 0;

    while (getline(infile, line)) {
        Vector<string> parts = stringSplit(line, ":");
        total += stringToInteger(parts[1]);
        count++;
    }

    infile.close();
    cout << "The average is " << total / count << endl;
}
~~~

这里同时使用了：

- `getline` 读取整行；
- `stringSplit` 拆分字符串；
- `stringToInteger` 把文本数字转换为整数；
- `double` 保存总分，避免平均值被整数除法截断。

实际代码中还应考虑空文件、格式错误和缺少冒号等情况。

## 系统化调试流程

调试不是盲目地在代码中乱改，而是一个逐步缩小范围的过程。

### 第一步：确认存在 bug

先用具体语言描述问题：

- 实际输出是什么？
- 预期输出是什么？
- 两者在哪里不同？
- 只有某些输入会出现问题吗？
- 问题是否每次都能复现？

描述越具体，后面的定位越容易。

### 第二步：隔离 bug 的位置

目标是判断哪个函数或哪一段代码可能出错。可以：

- 分别测试不同函数；
- 打印函数参数和返回值；
- 暂时跳过不相关代码；
- 使用调试器逐步执行。

不要一开始就假设“肯定是某一行错了”。可以先列出多个可能位置，再逐一排除。

### 第三步：找到真正原因

定位到函数后，逐行确认代码实际做了什么：

- 每一行执行前后变量值是什么？
- 循环执行了几次？
- 条件判断是否符合预期？
- 容器中的数据是否在某一步被错误修改？

把代码讲给同伴听，甚至讲给一个橡皮鸭听，也可能帮助发现自己忽略的逻辑问题。

## 10. 使用调试器

调试器的基本操作是：

1. 在想观察的代码行添加 breakpoint；
2. 运行程序；
3. 程序执行到断点时暂停；
4. 查看变量和调用栈；
5. 使用 Step 逐行执行；
6. 观察变量如何变化。

在 CLion 中，可以点击代码行左侧空白区域添加断点，然后使用 Debug 按钮运行。

调试时重点观察：

- 当前变量值；
- 当前循环次数；
- 函数调用栈；
- 条件表达式的真假；
- 容器的内容。

## 11. 打印调试

打印调试是调试器之外的另一种方法，尤其适合快速确认程序执行路径。

不要只写：

~~~cpp
cout << x << endl;
~~~

更好的写法是：

~~~cpp
cout << "After reading line, lineCount = "
     << lineCount << endl;
~~~

打印调试的建议：

- 输出中包含变量名；
- 输出中说明执行到了哪一步；
- 一次只调试一小段代码；
- 对循环和条件分支打印必要信息；
- 调试完成后删除或关闭临时输出。

也可以使用条件判断，只在特定输入或特定循环次数下打印，避免输出过多信息。

## 12. istringstream

`istringstream` 可以把一个字符串当作输入流，从中按空白分隔读取 token。

需要包含：

~~~cpp
#include <sstream>
~~~

示例：

~~~cpp
istringstream input("Jenny Smith 8675309");
string first;
string last;
int phone;

input >> first >> last >> phone;
~~~

读取结果：

~~~text
first == "Jenny"
last == "Smith"
phone == 8675309
~~~

也可以用循环读取所有 token：

~~~cpp
istringstream input("To be or not to be");
string word;
while (input >> word) {
    cout << word << endl;
}
~~~

`istringstream` 适合解析一行文本，而不是直接处理文件。

## 13. ostringstream

`ostringstream` 与 `istringstream` 相反，它允许把输出写入一个字符串缓冲区。

~~~cpp
ostringstream output;
int age = 42;
int iq = 95;

output << "Age: " << age << ", IQ: " << iq;
string result = output.str();
~~~

`str()` 会取出当前构造好的字符串。

它适合：

- 拼接复杂的错误信息；
- 生成格式化文本；
- 把多个不同类型的数据组合成字符串。

## 14. 格式化输出

`<iomanip>` 提供了格式化输出工具：

| 操作 | 作用 |
| --- | --- |
| `setw(n)` | 设置下一个字段宽度 |
| `setfill(ch)` | 设置填充字符 |
| `left` | 左对齐 |
| `right` | 右对齐 |
| `setprecision(d)` | 设置精度 |
| `fixed` | 使用固定小数格式 |
| `scientific` | 使用科学计数法 |

示例：

~~~cpp
cout << left << setw(8) << "value"
     << right << setw(10) << fixed
     << setprecision(2) << 3.14159 << endl;
~~~

常见注意点：`setw` 通常只影响紧接着的下一个输出项，而 `fixed` 和 `setprecision` 会继续影响后续浮点输出，直到格式被改变。

## 15. 输入陷阱：混用 `>>` 和 `getline`

下面的代码容易出现问题：

~~~cpp
cout << "How old are you? ";
int age;
cin >> age;

cout << "What's your name? ";
string name;
getline(cin, name);
~~~

用户输入：

~~~text
17
Stuart
~~~

`cin >> age` 读取了数字 `17`，但通常会把行尾的换行符留在输入流中。接下来的 `getline` 立刻读到这个换行符，于是 `name` 变成空字符串。

结果可能是：

~~~text
Wow,  is 17!
~~~

建议：

- 尽量不要在同一个输入流中混用 `getline` 和 `>>`；
- 在 Stanford 课程项目中，优先使用 `getInteger`、`getReal`、`getLine` 等统一输入函数。

如果确实必须混用，可以在数字读取后处理掉剩余换行，但对于初学阶段，统一使用同一种输入方式通常更简单。

## 16. 阅读 debugging.cpp

当前 `debugging.cpp` 包含：

~~~cpp
bool isVowel(char ch) {
    return ch == 'a' || ch == 'A' || ch == 'e' || ch == 'E'
            || ch == 'i' || ch == 'I' || ch == 'o' || ch == 'O'
            || ch == 'u' || ch == 'U';
}

void countStatistics() {
}

void avgScores(string filename = "scores.txt") {
}
~~~

其中 `isVowel` 已经完成，`countStatistics` 和 `avgScores` 仍然是练习骨架。文件顶部的注释提到“旋转图片”，但当前源码实际展示的是文件统计和平均分函数，因此阅读代码时应以实际函数和课程幻灯片为准。

可以按照前面的示例补全：

- `countStatistics`：打开文件，逐行统计行数和元音数；
- `avgScores`：读取 `name:score` 格式，拆分并计算平均值。

## 17. 练习建议

1. 实现 `countStatistics`，测试空文件、只有一行的文件和多行文件。
2. 实现 `avgScores`，测试整数分数和小数平均值。
3. 测试不存在的文件，观察打开失败时程序的行为。
4. 使用 `istringstream` 编写一个函数，统计一行中有多少个 token。
5. 使用 `ostringstream` 生成一条包含姓名、成绩和等级的文本。
6. 在一个故意写错的循环中添加断点，练习查看变量变化。
7. 编写程序时分别尝试打印调试和 CLion 调试器，比较两种方法的优缺点。

## 18. 重点回顾

### 文件流

~~~cpp
ifstream infile;   // 读取
ofstream outfile;  // 写入
~~~

常用模式是：打开、处理、关闭。

### 逐字符和逐行读取

~~~cpp
while (infile.get(ch)) { }
while (getline(infile, line)) { }
~~~

### 字符串流

~~~cpp
istringstream input(text);   // 从字符串读取
ostringstream output;        // 向字符串写入
~~~

### 调试流程

```text
确认 bug -> 隔离位置 -> 找到原因 -> 修复并重新测试
```

### 输入原则

尽量不要混用 `getline` 和 `>>`；在课程项目中优先使用统一的 Stanford 输入函数。

## 结语

文件 I/O 让程序能够处理持久化数据，字符串流让文本解析和格式化更加灵活，调试方法则帮助我们从“程序不对”逐步定位到具体原因。

本节最重要的习惯是：先准确描述问题，再缩小范围，最后验证每一个假设。调试不是猜测，而是通过实验和观察建立证据。
