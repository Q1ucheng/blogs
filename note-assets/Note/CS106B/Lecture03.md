# Vector and Grid

本节课开始接触集合类，也就是能够保存多个数据的对象。课程重点是两个 ADT：`Vector` 和 `Grid`。

## 什么是 ADT

ADT 是 Abstract Data Type 的缩写，即“抽象数据类型”。它描述的是一个数据类型对外提供什么功能，而不是内部如何实现。

例如，一个列表类应该能够：

- 添加元素；
- 删除元素；
- 根据下标访问元素；
- 查询元素数量；
- 判断是否为空。

至于它内部使用数组、链表还是其他结构，使用者不需要知道。

这种设计包含两个思想：

- **接口清晰**：用户只需要记住公开的方法；
- **隐藏实现**：内部复杂细节不会影响使用者。

课程会先使用这些集合，之后再学习如何自己实现它们。

## Stanford Vector 与 STL vector

C++ 标准库提供了 `std::vector`、`std::map`、`std::list` 等容器。Stanford 课程库也提供了 `Vector`、`Grid`、`Stack`、`Queue`、`Set` 和 `Map` 等类型。

Stanford 版本与 STL 容器思想相似，但接口通常更适合初学者，错误信息也更直接。要注意 Stanford 容器的首字母是大写的：

~~~cpp
Vector<int> numbers;
Grid<string> board;
~~~

这些类型使用了 C++ 模板。尖括号中的类型参数决定容器保存什么类型的元素。

## Vector 的基本概念

`Vector` 可以看成一个能够自动扩容的数组，类似 Java 的 `ArrayList` 或 Python 的 `list`。

~~~cpp
Vector<int> nums {42, 17, -6, 0, 28};
Vector<string> names;
~~~

Vector 的下标从 `0` 开始：

~~~text
index:  0   1   2   3   4
value: 42  17  -6   0  28
~~~

添加和插入元素：

~~~cpp
names.add("Dog");       // {"Dog"}
names.add("Cat");       // {"Dog", "Cat"}
names.insert(0, "Bug"); // {"Bug", "Dog", "Cat"}
~~~

## 为什么不直接使用数组

C++ 数组有几个明显限制：

- 创建后大小固定；
- 数组本身通常不知道自己的长度；
- 越界访问可能读取垃圾内存；
- 插入、删除、查找和排序都需要自己编写代码。

`Vector` 会自动管理大小，并提供了更完整的操作接口，因此更适合表示数量会变化的列表。

## Vector 常用操作

| 操作 | 作用 |
| --- | --- |
| `v.add(value)` | 在末尾添加元素 |
| `v += value` | 在末尾添加元素 |
| `v.clear()` | 删除所有元素 |
| `v[i]` / `v.get(i)` | 获取指定下标的元素 |
| `v[i] = value` / `v.set(i, value)` | 修改元素 |
| `v.insert(i, value)` | 在下标 `i` 前插入元素 |
| `v.remove(i)` | 删除并返回下标 `i` 的元素 |
| `v.isEmpty()` | 判断是否为空 |
| `v.size()` | 获取元素数量 |
| `v.subList(start, length)` | 获取一段子列表 |
| `v.toString()` | 转换为字符串 |

例如：

~~~cpp
Vector<int> v {3, 8, 9, 7, 5};
v.insert(2, 42);
// {3, 8, 42, 9, 7, 5}

v.remove(1);
// {3, 42, 9, 7, 5}
~~~

插入时，后面的元素需要向右移动；删除时，后面的元素需要向左移动。因此操作需要移动的元素越多，速度通常越慢。

## 遍历 Vector

使用下标遍历：

~~~cpp
for (int i = 0; i < names.size(); i++) {
    cout << names[i] << endl;
}
~~~

反向遍历：

~~~cpp
for (int i = names.size() - 1; i >= 0; i--) {
    cout << names[i] << endl;
}
~~~

也可以使用范围 `for`：

~~~cpp
for (string name : names) {
    cout << name << endl;
}
~~~

范围 `for` 适合读取所有元素，但不适合在遍历过程中插入或删除元素。需要修改容器结构时，通常使用下标循环。

## Vector 练习：countInRange

题目要求统计 Vector 中处于闭区间 `[min, max]` 内的元素数量。

例如：

~~~cpp
Vector<int> values {0, 5, -21, -4, 7};
~~~

当 `min = 2`、`max = 12` 时，结果为 `2`，因为 `5` 和 `7` 在范围内。

推荐的函数声明是：

~~~cpp
int countInRange(const Vector<int>& v, int min, int max);
~~~

这里使用 `const Vector<int>&` 有两个原因：

- 不需要复制整个 Vector；
- 函数不会修改传入的 Vector。

实现：

~~~cpp
int countInRange(const Vector<int>& v, int min, int max) {
    int count = 0;
    for (int value : v) {
        if (value >= min && value <= max) {
            count++;
        }
    }
    return count;
}
~~~

当前 `vectorexample.cpp` 中的函数参数是按值传递的：

~~~cpp
int countInRange(Vector<int> v, int min, int max) {
    return 0;
}
~~~

它可以工作，但会复制 Vector。对于大型容器，应该改成 `const Vector<int>&`。

## Vector 练习：removeAll

题目要求删除 Vector 中所有等于目标字符串的元素。

例如：

~~~text
原列表: {"a", "b", "c", "b", "b", "a", "b"}
目标:   "b"
结果:   {"a", "c", "a"}
~~~

关键问题是：删除元素后，后面的元素会向左移动。如果从前往后删除，可能跳过紧跟在被删除元素后面的目标元素。

更安全的做法是从后往前遍历：

~~~cpp
void removeAll(Vector<string>& v, const string& target) {
    for (int i = v.size() - 1; i >= 0; i--) {
        if (v[i] == target) {
            v.remove(i);
        }
    }
}
~~~

为什么从后往前安全？因为删除下标 `i` 的元素时，只会影响它右侧的元素；左侧尚未检查的下标不会改变。

这是处理“遍历过程中删除元素”时非常重要的技巧。

## Grid 的基本概念

`Grid` 类似二维数组，但提供了更多功能。声明时需要指定元素类型、行数和列数：

~~~cpp
Grid<int> matrix(3, 4);
~~~

这表示一个 3 行 4 列的网格。访问元素时使用先行后列的顺序：

~~~cpp
matrix[0][0] = 75;
matrix[2][3] = 49;
~~~

也可以使用初始化列表：

~~~cpp
Grid<int> matrix = {
    {75, 61, 83, 71},
    {94, 89, 98, 100},
    {63, 54, 51, 49}
};
~~~

## Grid 常用操作

| 操作 | 作用 |
| --- | --- |
| `g[r][c]` / `g.get(r, c)` | 获取指定行列的元素 |
| `g[r][c] = value` / `g.set(r, c, value)` | 修改元素 |
| `g.fill(value)` | 用同一个值填充所有格子 |
| `g.inBounds(r, c)` | 判断坐标是否在范围内 |
| `g.numRows()` / `g.height()` | 获取行数 |
| `g.numCols()` / `g.width()` | 获取列数 |
| `g.resize(rows, cols)` | 调整大小并丢弃原内容 |
| `g.toString()` | 转换为字符串 |

其中 `inBounds` 非常有用，可以避免访问越界位置：

~~~cpp
if (board.inBounds(row, col)) {
    cout << board[row][col] << endl;
}
~~~

## 遍历 Grid

最常见的是按行遍历，也叫 row-major order：

~~~cpp
for (int row = 0; row < grid.numRows(); row++) {
    for (int col = 0; col < grid.numCols(); col++) {
        cout << grid[row][col] << endl;
    }
}
~~~

也可以使用范围 `for`。它同样按照行优先顺序遍历：

~~~cpp
for (int value : grid) {
    cout << value << endl;
}
~~~

如果希望按列遍历，需要交换循环顺序：

~~~cpp
for (int col = 0; col < grid.numCols(); col++) {
    for (int row = 0; row < grid.numRows(); row++) {
        cout << grid[row][col] << endl;
    }
}
~~~

## Grid 作为函数参数

Grid 可能包含大量数据。按值传递会复制整个网格：

~~~cpp
int computeSum(Grid<int> grid);
~~~

如果只读取数据，应该使用：

~~~cpp
int computeSum(const Grid<int>& grid);
~~~

如果函数需要修改网格，则使用：

~~~cpp
void invert(Grid<double>& matrix);
~~~

可以这样记忆：

| 是否修改 Grid | 推荐参数 |
| --- | --- |
| 不修改 | `const Grid<T>&` |
| 需要修改 | `Grid<T>&` |
| 通常不推荐 | `Grid<T>`，因为会复制 |

## 13. Grid 练习：骑士移动

国际象棋中的骑士每次走“日”字：一个方向移动 2 格，另一个方向移动 1 格。

函数需要判断：

1. 起点和终点是否都在棋盘内；
2. 起点是否有字符串 `"knight"`；
3. 终点是否为空字符串；
4. 行坐标差和列坐标差是否满足 `1 + 2` 的组合。

建议的函数声明：

~~~cpp
bool knightCanMove(const Grid<string>& board,
                   int r1, int c1, int r2, int c2);
~~~

关键计算：

~~~cpp
int rowDistance = abs(r1 - r2);
int colDistance = abs(c1 - c2);
~~~

合法骑士移动满足：

~~~cpp
(rowDistance == 1 && colDistance == 2) ||
(rowDistance == 2 && colDistance == 1)
~~~

完整实现：

~~~cpp
bool knightCanMove(const Grid<string>& board,
                   int r1, int c1, int r2, int c2) {
    if (!board.inBounds(r1, c1) || !board.inBounds(r2, c2)) {
        return false;
    }
    if (board[r1][c1] != "knight" || board[r2][c2] != "") {
        return false;
    }

    int rowDistance = abs(r1 - r2);
    int colDistance = abs(c1 - c2);
    return (rowDistance == 1 && colDistance == 2)
            || (rowDistance == 2 && colDistance == 1);
}
~~~

也可以把判断条件合并成一个返回表达式，但分步写通常更容易调试和理解。

## 阅读 knight.cpp

项目中的 `knight.cpp` 创建了一个 8 × 8 的棋盘：

~~~cpp
Grid<string> board(8, 8);
board[1][2] = "knight";
board[0][4] = "king";
board[3][1] = "rook";
~~~

随后使用双重循环打印棋盘。空字符串用 `?` 表示，其他位置打印棋子名称。

测试代码覆盖了多种情况：

- 正常的骑士移动；
- 目标位置不是空的；
- 移动距离不符合规则；
- 起点或终点越界；
- 负数坐标。

这说明一个函数不仅要处理正常输入，还要明确处理边界情况。

## 15. 复杂度直觉

对于 Vector：

- 根据下标访问通常很快；
- 末尾添加通常很快；
- 在开头或中间插入需要移动元素；
- 删除开头或中间元素也需要移动元素。

对于 Grid：

- 根据行列访问元素很直接；
- 遍历整个网格需要访问所有格子；
- 网格越大，双重循环执行次数越多。

此时不必马上深入复杂度证明，但要形成一个基本意识：数据移动越多，操作通常越慢。

## 16. 重点回顾

### Vector

`Vector` 是自动扩容的一维集合，使用下标访问元素，支持添加、删除、插入和遍历。

### Grid

`Grid` 是二维集合，使用 `[row][col]` 访问元素，适合表示棋盘、地图、矩阵等数据。

### 容器参数

只读大型容器：

~~~cpp
const Vector<int>& v
const Grid<string>& board
~~~

需要修改容器：

~~~cpp
Vector<string>& v
Grid<string>& board
~~~

### 删除元素

遍历容器时删除元素，优先考虑从后往前遍历，避免下标移动导致漏删。

## 结语

本节课从“单个变量”进入“集合对象”。`Vector` 解决一维列表问题，`Grid` 解决二维数据问题；ADT 则让我们可以先使用清晰的接口，而暂时不必关心内部实现。

最值得记住的实践原则是：

> 读取大型容器时使用 `const T&`，需要修改容器时使用 `T&`；遍历过程中删除元素时，从后往前处理通常更安全。
