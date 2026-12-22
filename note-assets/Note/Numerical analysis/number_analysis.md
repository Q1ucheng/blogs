# 计算方法第二章

> 本科阶段我修读了计算方法这门课程，在完成习题的过程中发现绝大部分的题目都需要借助计算机程序进行求解，正好目前在学习CS61A（刚刚刷完递归），借此来锻炼我在数值计算方面的编程能力。

## Newton迭代法

题目是这样的：用牛顿法求解下列非线性方程组的最小正根，初值$x_0$ = 2.5
$$
cosx + \frac{1}{1+e^{-2x}}=0
$$
牛顿迭代法需要求导操作，我不想直接把导数填在程序中，希望求导操作能让程序自己完成，查询后我了解到需要导入`sympy`库，其中`diff`可以对输入的函数式进行求导操作。

```python
>>> from sympy import *
>>> x = symbols('x')
>>> df = diff(cos(x), x)
>>> df
-sin(x)
```

最开始我将程序写为如下形式，但运行报错：

```py
def Newton(x):
    def f(x):
        return cos(x) + 1 / (1 + exp(-2))
    
    def df(x):
        return diff(f(x), x)
    
    update_x = x - f(x) / df(x)
    difference = abs(update_x - x)
    eps = 0.0000005
    if difference > eps:
        return Newton(update_x)
    else:
        return update_x
```

问题出在`if difference > eps:`，报错信息为：

```
TypeError: cannot determine truth value of Relational
```

后来发现`difference`并不是一个确切的值，而是一段符号（因为通过`diff`求导得到的不是一个函数，而是象征着导数形式的一串符号），查找资料后发现如果想对`diff`求导后的式子赋值（也就是说让它变成一个能接受传参的函数），需要用到`.subs`

```py
>>> df = diff(cos(x), x).subs(x, 0)
>>> print(df)
0
```

现在传参问题解决了，并且能成功得到答案，但目前这个程序只能求解此题，也就是说如果我想求解另一个方程，我需要打开这个`.py`文件修改其中的方程，初始值，以及判断条件才能运行。于是我想能不能优化这个程序，实现只需要用户在命令行输入方程，初始值，判断值（就像一个计算器）就能输出相应内容，开始实践

我先写好了函数名，注意这里的`function`应该是一段符号（输入的方程）（这里需要在函数调用之前就要将`x`变成符号），需要我们稍后将其转化为能接收参数的函数

```py
def Newton(function, x, eps):
    ...
    ...
x = symbols('x')
```

现在需要在这个函数下定义原函数与导函数：

```py
	def f(x):
        x_sym = symbols('x')
        return function.subs(x_sym, x)
    
    def df(x):
        x_sym = symbols('x')
        return diff(f(x_sym), x_sym).subs(x_sym, x)
```

`x_sym = symbols('x')` 的目的是创建一个名为 `x_sym` 的符号对象，这样`function`中的`x`在接下来会被视为`x_sym`，然后`function.subs(x_sym, x)`会将`x`的值（传入到`f`中的）传递给`x_sym`，也就实现了将`x`的值带入到`function`中的目的

接下来按部就班的写好迭代部分：

```py
	update_x = x - f(x) / df(x)
    difference = abs(update_x - x)
    print(update_x)
    if difference > eps:
        return Newton(function, update_x, eps)
    else:
        return update_x
```

现在`Newton`的主体已经完成，不过`return`语句有点冗长（可能是看过John的一段式`return`后遗症），所以我将`return`进行了简化：

```python
return Newton(function, update_x, eps) if difference > eps else update_x
```

编写完毕，现在只需要在Powershell中打开这个文件，输入你想要的函数，初始值，判断值即可得到答案：

```py
E:\CS61A\Numerical Analysis lab> python -i newton.py
>>> Newton(cos(x)+(1/(1+exp(-2*x))), 2.5, 0.000005)
2.82838585900114
2.97835985838960
3.04642857790460
3.07151426162223
3.07624002701431
3.07642089799212
3.07642116379218
```

完整程序为：

```py
from sympy import *

def Newton(function, x, eps):
    def f(x):
        x_sym = symbols('x')
        return function.subs(x_sym, x)
    
    def df(x):
        x_sym = symbols('x')
        return diff(f(x_sym), x_sym).subs(x_sym, x)

    update_x = x - f(x) / df(x)
    difference = abs(update_x - x)
    print(update_x)

    return Newton(function, update_x, eps) if difference > eps else update_x

x = symbols('x')
```

## Aitken加速

```py
from sympy import *

def aitken(x, y):
    x_1 = acos(-(1 / (1+exp(-2*x))))
    x_2 = acos(-(1 / (1+exp(-2*x_1))))
    update_y = x - ((x_1 - x) ** 2) / (x_2 - 2*x_1 + x)
    print(update_y)
    return aitken(x_1, update_y) if abs(update_y - y) > 0.000005 else 0
```

## Steffensen加速

```py
from sympy import *

def steffensen(x):
    def f(x):
        return acos(-(1/(1 + exp(-2*x))))
    
    s = f(x)
    t = f(s)
    update_x = x - (s - x)**2 / (t - 2 * s + x)
    print(update_x)
    return steffensen(update_x) if abs(update_x - x) > 0.000005 else update_x
```

## 二分法

```py
from sympy import *

def func(lower, upper):
    def f(x):
        return 35 * tan(x) - (12017.25 / 784.08) * (1 / (cos(x)**2)) + 1
    
    update_x = round((lower + upper) / 2 , 5)
    if abs(update_x - upper) > (0.5)**10:
        if f(update_x) * f(upper) < 0:
            print('[%f, %f], %f' %(update_x, upper, (upper + update_x)/2))
            return func(update_x, upper)
        else:
            print('[%f, %f], %f' %(lower, update_x, (lower + update_x)/2))
            return func(lower, update_x)
    else:
        return update_x
```

要注意的是格式化输出与`round`函数的使用

