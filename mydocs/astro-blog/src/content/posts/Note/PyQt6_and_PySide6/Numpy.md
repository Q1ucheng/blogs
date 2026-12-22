---
title: "Numpy"
pubDatetime: 2026-11-21T00:00:00Z
description: "Notes on Numpy"
tags: ["PyQt6_and_PySide6", "Python", "Linux"]
---


> 一直以来把numpy当做是“用的时候才去学”的工具，恰巧最近在复盘MIT18.06，就顺手记录一下numpy在线性代数中的一些计算方法

直接贴出我在终端中的交互记录：

```bash
wayne@wayne-Legion:~$ python3
Python 3.10.12 (main, Feb  4 2025, 14:57:36) [GCC 11.4.0] on linux
Type "help", "copyright", "credits" or "license" for more information.
>>> import numpy as np
>>> np.array([1, 2, 3, 4, 5, 6])
array([1, 2, 3, 4, 5, 6])
>>> sample = np.array([1, 2, 3, 4, 5, 6])
>>> sample.shape
(6,)
-------------------------------------------
>>> a = np.array([1, 2, 3])
>>> b = np.array([2, 9, 5])
>>> a + b
array([ 3, 11,  8]
--------------------------------------------
>>> a = np.array([1, 2, 3])
>>> b = np.array([2, 9, 5])
>>> a.dot(b)
35
>>> a @ b
35
>>> np.cross(a, b)
array([-17,   1,   5]
--------------------------------------------
>>> a
array([[1, 2],
       [3, 4]])
>>> a.T
array([[1, 3],
       [2, 4]])
>>> np.linalg.inv(a)
array([[-2. ,  1. ],
       [ 1.5, -0.5]])
>>> np.linalg.det(a)
-2.0000000000000004
--------------------------------------------
>>> a
array([[1, 2],
       [3, 4]])
>>> np.linalg.eig(a)
EigResult(eigenvalues=array([-0.37228132,  5.37228132]), eigenvectors=array([[-0.82456484, -0.41597356],
       [ 0.56576746, -0.90937671]]))
>>> eigenvalues, eigenvectors = np.linalg.eig(a)
>>> eigenvalues
array([-0.37228132,  5.37228132])
>>> eigenvectors
array([[-0.82456484, -0.41597356],
       [ 0.56576746, -0.90937671]])
---------------------------------------------
>>> a = np.array([[1, 2, 3], [4, 5, 6]])
>>> a.shape
(2, 3)
>>> b = a.T
>>> b
array([[1, 4],
       [2, 5],
       [3, 6]])
>>> b.shape
(3, 2)
>>> a @ b
array([[14, 32],
       [32, 77]])
>>> b @ a
array([[17, 22, 27],
       [22, 29, 36],
       [27, 36, 45]])
>>> b.dot(a)
array([[17, 22, 27],
       [22, 29, 36],
       [27, 36, 45]])
```

有两个课堂小练习：

对于一个无输入动力学系统： $\dot{x} = Ax$ 其中 $A=\begin{bmatrix}-666.7&205.7&77.2&4.9\\-4267.7&-222.2&-333.3&-21.2\\0&0&0&1\\1333.3&205.6&77.1&4.9\end{bmatrix}$ 判断该系统的稳定性（提示：eig函数） 

```python
import numpy as np

A = np.array([[-666.7, 205.7, 77.2, 4.9], 
              [-4267.7, -222.2, -333.3, -21.2], 
              [0, 0, 0, 1], 
              [1333.3, 205.6, 77.1, 4.9]])

eigenvalues, eigenvectors = np.linalg.eig(A)    

print(eigenvalues)
print(eigenvectors)

# 判断系统是否稳定
if np.all(np.real(eigenvalues) < 0):
    print("系统是稳定的")
else:
    print("系统是不稳定的")
```

对于一个存在输入的动力学系统： $\dot{x} = Ax + Bu$ 其中$x$为状态，$u$为输入，且 $A=\begin{bmatrix}0&1&0\\900&0&-3\\0&0&-100\end{bmatrix}$ $B=\begin{bmatrix}0\\0\\100\end{bmatrix}$ 

设计一个控制器 $u = -Kx$，使得施加控制后的系统极点位于 $p1 = -10 + 10i$; $p2 = -10 - 10i$; $p3 = -30$; （提示：place函数） 

```python
import numpy as np
from scipy import signal

A = np.array([[0, 1, 0],
                [900, 0, -3],
                [0, 0, -100]])

B = np.array([[0],
                [0],
                [100]])

# 设计一个控制器，使极点位于[-10+10j, -10-10j, -30]
desired_poles = np.array([-10+10j, -10-10j, -30])
# 计算系统的状态反馈增益矩阵K
K = signal.place_poles(A, B, desired_poles).gain_matrix
print("状态反馈增益矩阵K:")
print(K)
```

