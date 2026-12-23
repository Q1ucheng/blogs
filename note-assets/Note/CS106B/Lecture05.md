# Stacks and Big O

本节课开始分析算法效率，并学习一种新的抽象数据类型 Stack。核心内容是：如何用 Big-O 描述运行时间，以及如何利用栈解决“反转顺序”类问题。

## 为什么需要分析算法

解决同一个问题，可能有多种算法。它们都能得到正确结果，但运行速度和占用资源可能完全不同。

我们关心的资源包括：

- 运行时间；
- 内存空间；
- 文件、网络等外部资源。

本节主要关注运行时间。

直接测量程序运行了多少秒并不可靠，因为结果会受到以下因素影响：

- 电脑硬件不同；
- 后台运行的程序不同；
- 编译器和编译选项不同；
- 输入规模不同。

因此，我们更关心算法的增长趋势：当输入规模变大时，运行时间如何增长。

## Big-O 的基本思想

可以暂时假设每条简单语句都需要一个单位时间。令输入规模为 `N`，通过计算语句执行次数，可以得到运行时间的大致表达式。

例如：

~~~cpp
statement1;

for (int i = 1; i <= N; i++) {
    for (int j = 1; j <= N; j++) {
        statement2;
    }
}

for (int i = 1; i <= N; i++) {
    statement3;
    statement4;
    statement5;
}
~~~

执行次数大致是：

~~~text
1 + N² + 3N
~~~

Big-O 会忽略常数和低阶项：

~~~text
N² + 3N + 1 -> N² + N + 1 -> N²
~~~

因此整体复杂度是 `O(N²)`。

原因是当 `N` 很大时，增长最快的最高次项会支配总运行时间。

## 如何分析 Big-O

常用方法是从最内层代码开始分析：

1. 判断最内层语句执行多少次；
2. 嵌套循环通常相乘；
3. 同一层级顺序执行的代码通常相加；
4. 忽略常数；
5. 只保留增长最快的项。

例如：

~~~cpp
for (int i = 0; i < N; i++) {
    for (int j = 0; j < N; j++) {
        doSomething();
    }
}
~~~

外层执行 `N` 次，内层每次执行 `N` 次，因此总复杂度是 `O(N * N) = O(N²)`。

如果两个循环是顺序执行的：

~~~cpp
for (int i = 0; i < N; i++) {
    doSomething();
}

for (int j = 0; j < N; j++) {
    doSomethingElse();
}
~~~

复杂度是 `O(N + N)`，最终仍然写作 `O(N)`。

还需要注意：一行代码不一定就是 `O(1)`。如果一行代码调用了一个 `O(N²)` 的函数，那么这一行本身也会带来 `O(N²)` 的成本。

## 常见复杂度类别

| 类型 | Big-O | 输入规模翻倍时的直觉 |
| --- | --- | --- |
| 常数 | `O(1)` | 基本不变 |
| 对数 | `O(log N)` | 增长很小 |
| 线性 | `O(N)` | 大约翻倍 |
| 线性对数 | `O(N log N)` | 略多于翻倍 |
| 二次 | `O(N²)` | 大约变为 4 倍 |
| 三次 | `O(N³)` | 大约变为 8 倍 |
| 指数 | `O(2^N)` | 增长非常快 |
| 阶乘 | `O(N!)` | 增长极其快 |

一般来说，在输入规模较大时，`O(N)` 通常比 `O(N²)` 更好，`O(N log N)` 通常也比 `O(N²)` 更好。

## 一个综合分析例子

考虑：

~~~cpp
int sum = 0;
for (int i = 1; i < 100000; i++) {
    for (int k = 1; k <= N; k++) {
        sum++;
    }
}

Vector<int> v;
for (int x = 1; x <= N; x += 2) {
    v.insert(0, x);
}

cout << v << endl;
~~~

第一部分的外层循环是固定的 `100000` 次，虽然数字很大，但它与 `N` 无关，因此按 Big-O 仍然是 `O(N)`。

第二部分循环大约执行 `N / 2` 次。每次 `insert(0, x)` 都要把已有元素向右移动，单次成本可能是 `O(N)`，所以整体是 `O(N²)`。

输出整个 Vector 需要遍历其中元素，通常是 `O(N)`。

总复杂度由最大项决定：

~~~text
O(N) + O(N²) + O(N) = O(N²)
~~~

这个例子说明：不能只看循环次数，还要看循环体内部操作本身的复杂度。

## Stack 是什么

Stack 是一种只允许访问顶部元素的集合。它遵循：

> Last In, First Out（LIFO）：后进先出。

生活中的例子包括：

- 一摞盘子；
- 一摞书；
- 叠放的衣服；
- 浏览器的后退历史；
- 编辑器的撤销操作。

如果依次把 `1`、`2`、`3` 放入栈中，`3` 位于顶部，最先被取出：

~~~text
top    3
       2
bottom 1
~~~

## Stack 的基本操作

使用 Stanford Stack：

~~~cpp
#include "stack.h"

Stack<int> nums;
nums.push(1);
nums.push(3);
nums.push(5);

cout << nums.peek() << endl;  // 5
cout << nums << endl;         // {1, 3, 5}
nums.pop();                   // {1, 3}
~~~

常用操作：

| 操作 | 作用 | 复杂度 |
| --- | --- | --- |
| `s.push(value)` | 把元素放到顶部 | `O(1)` |
| `s.pop()` | 删除并返回顶部元素 | `O(1)` |
| `s.peek()` | 返回顶部元素但不删除 | `O(1)` |
| `s.isEmpty()` | 判断是否为空 | `O(1)` |
| `s.size()` | 获取元素数量 | `O(1)` |

如果对空栈调用 `peek()` 或 `pop()`，会产生错误，因此通常要先判断：

~~~cpp
if (!s.isEmpty()) {
    int value = s.pop();
}
~~~

## Stack 的限制

Stack 不允许像 Vector 一样通过下标访问任意元素：

~~~cpp
Stack<int> s;
// s[i] 不存在
~~~

如果要处理整个栈，通常反复取出顶部元素：

~~~cpp
while (!s.isEmpty()) {
    int value = s.pop();
    // process value
}
~~~

注意，这种写法会清空原栈。如果还需要保留原数据，就不能直接对原栈反复 `pop`，而应该先复制一份，或者采用其他设计。

## 用 Stack 反转句子

题目：

~~~text
Hello my name is Inigo Montoya
~~~

输出：

~~~text
Montoya Inigo is name my Hello
~~~

思路如下：

1. 从左到右读取每个单词；
2. 把每个单词压入 Stack；
3. 读取结束后不断弹出单词；
4. 弹出的顺序正好是原顺序的反转。

完整实现：

~~~cpp
void printSentenceReverse(const string& sentence) {
    Stack<string> wordStack;
    string word;

    for (char ch : sentence) {
        if (ch == SPACE) {
            if (!word.empty()) {
                wordStack.push(word);
                word.clear();
            }
        } else {
            word += ch;
        }
    }

    if (!word.empty()) {
        wordStack.push(word);
    }

    while (!wordStack.isEmpty()) {
        cout << wordStack.pop() << SPACE;
    }
    cout << endl;
}
~~~

课堂示例假设句子只包含字母和空格，因此可以手动按空格分割单词。

## 阅读 stacks.cpp

项目中的程序准备了两组测试：

~~~cpp
string sentence1 = "Hello my name is Inigo Montoya";
printSentenceReverse(sentence1);

string sentence2 = "inconceivable";
printSentenceReverse(sentence2);
~~~

第二个句子只有一个单词，因此反转后仍然是：

~~~text
inconceivable
~~~

当前 `printSentenceReverse` 还是待完成的练习：

~~~cpp
void printSentenceReverse(const string &sentence) {
    // TODO
}
~~~

完成时可以采用“字符累积成单词，单词压入栈，最后逐个弹出”的流程。

源码使用：

~~~cpp
const char SPACE = ' ';
~~~

用常量表示分隔符比直接在多个地方写字符字面量更容易阅读和修改。

## 11. Stack 与函数调用

Stack 不只是一个容器，它也是程序运行机制的一部分。

函数调用时，程序需要记录：

- 函数参数；
- 局部变量；
- 返回地址。

这些信息会按照调用顺序压入调用栈。函数返回时，最晚调用的函数最先结束，正好符合 LIFO 规则。

递归函数也依赖调用栈保存每一层调用的数据。如果递归没有正确结束，调用栈会持续增长，最终可能导致 stack overflow。

## 12. Big-O 与 Stack 的关系

Stack 的 `push`、`pop` 和 `peek` 都是 `O(1)`，所以反转句子的算法非常高效：

- 读取句子中的字符：`O(N)`；
- 每个单词压栈一次：总计 `O(N)`；
- 每个单词弹出一次：总计 `O(N)`。

因此整体时间复杂度是 `O(N)`，其中 `N` 是句子的字符数量。

同时，Stack 需要保存所有单词，因此空间复杂度也是 `O(N)`。

## 常见错误

### 忘记处理最后一个单词

如果只在遇到空格时压入单词，那么句子末尾最后一个单词后面没有空格，它会被遗漏。

所以循环结束后还要补充：

~~~cpp
if (!word.empty()) {
    wordStack.push(word);
}
~~~

### 连续空格导致空单词

如果句子中有连续空格，直接 `push(word)` 可能把空字符串压入栈。可以在压入前检查 `word.empty()`。

### 对空栈调用 pop

应始终使用：

~~~cpp
while (!wordStack.isEmpty()) {
    wordStack.pop();
}
~~~

不要在不知道栈是否为空时直接调用 `pop()`。

### 把一次操作想当然地看成 O(1)

例如 `v.insert(0, value)` 只写了一行，但如果需要移动大量元素，它并不是 `O(1)`。分析复杂度时要考虑操作本身的成本。

## 结语

Big-O 帮助我们比较算法随输入规模增长时的效率，Stack 则提供了一个简单但非常有用的 LIFO 数据结构。

本节最重要的联系是：数据结构的限制往往正是它的优势。Stack 不允许随机访问，因此可以保证顶部操作简单、快速；而在需要反转顺序时，LIFO 特性又能直接对应问题的需求。
