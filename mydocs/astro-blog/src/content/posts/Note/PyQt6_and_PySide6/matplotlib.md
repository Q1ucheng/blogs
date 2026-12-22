---
title: "Matplotlib"
pubDatetime: 2026-11-21T00:00:00Z
description: "Notes on Matplotlib"
tags: ["PyQt6_and_PySide6", "Python"]
---


> 同numpy，也想创建一个合集来存放写过具有代表性的绘图代码

## 1 一个简单的二次曲面的绘制

$$
f(x, y) = 2x^{2} + 12xy + 7y^{2}
$$

```python
import numpy as np
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d import Axes3D

def f(x, y):
    return 2 * x**2 + 12 * x * y + 7 * y**2

# 定义x和y的范围
x = np.linspace(-10, 10, 400)
y = np.linspace(-10, 10, 400)
# 创建网格
X, Y = np.meshgrid(x, y)
# 计算z值
Z = f(X, Y)

# 创建3D图形
fig = plt.figure()
ax = fig.add_subplot(111, projection='3d')
# 绘制3D曲面
ax.plot_surface(X, Y, Z, cmap='viridis')
# 设置坐标轴标签
ax.set_xlabel('x')
ax.set_ylabel('y')
ax.set_zlabel('z')
# 显示图形
plt.show()
```

![](/blogs/note-assets/Note/PyQt6_and_PySide6/picture/mat_1.webp)

## 2.大创中输出包含子图的传感器数据

```python
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt


def setup_plot():
    """
    设置包含两个子图的画布
    """
    fig, axes = plt.subplots(1, 2, figsize=(24, 6))
    fig.suptitle('All Sensor Data Trends', fontsize=16)
    return fig, axes

def draw_original_data(ax, df, columns):
    """
    在指定子图上绘制原始数据
    """
    ax.set_title('Original Data', fontsize=14)
    ax.set_xlabel('Time (Sample Index)', fontsize=12)
    ax.set_ylabel('Sensor Value', fontsize=12)
    ax.grid(alpha=0.3)
    for column_name in columns:
        sensor_data = df[column_name]
        ax.plot(sensor_data, label=f'{column_name} Original', alpha=0.5, linewidth=1)
    ax.legend()

def draw_processed_data(ax, df, columns):
    """
    在指定子图上绘制处理后的数据
    """
    ax.set_title('Processed Data', fontsize=14)
    ax.set_xlabel('Time (Sample Index)', fontsize=12)
    ax.set_ylabel('Sensor Value', fontsize=12)
    ax.grid(alpha=0.3)
    for column_name in columns:
        sensor_data = df[column_name]
        ax.plot(sensor_data, label=f'{column_name} Processed', alpha=0.5, linewidth=1)
    ax.legend()


if __name__ == "__main__":
    # 读取 Excel 数据
    original_df = pd.read_excel('./data/enemy.xlsx')
    processed_df = pd.read_excel('./processed_data/processed_enemy.xlsx')

    # 选择需要绘制的列
    finger = ['Sensor_1', 'Sensor_2', 'Sensor_3', 'Sensor_4', 'Sensor_5']
    euler = ['Sensor_6_Pitch', 'Sensor_6_Yaw', 'Sensor_6_Roll']
    four = ['Sensor_7_Quat_W', 'Sensor_7_Quat_X', 'Sensor_7_Quat_Y', 'Sensor_7_Quat_Z']

    # 设置画布
    fig, axes = setup_plot()

    # 绘制原始数据
    # draw_original_data(axes[0], original_df, finger)
    # draw_original_data(axes[0], original_df, euler)
    draw_original_data(axes[0], original_df, four)

    # 绘制处理后的数据
    # draw_processed_data(axes[1], processed_df, finger)
    # draw_processed_data(axes[1], processed_df, euler)
    draw_processed_data(axes[1], processed_df, four)

    plt.tight_layout(rect=[0, 0, 1, 0.95])
    plt.show()
```

![](/blogs/note-assets/Note/PyQt6_and_PySide6/picture/mat_2.webp)
