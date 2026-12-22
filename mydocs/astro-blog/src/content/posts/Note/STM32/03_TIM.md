---
title: "TIM基本定时器"
pubDatetime: 2026-11-21T00:00:00Z
description: "Notes on TIM基本定时器"
tags: ["STM32", "Microcontrollers"]
---


## 第一部分：STM32CubeMX 配置指南

**System Core**：SYS: Serial Wire；RCC选 Crystal/Ceramic Resonator。

**Clock Configuration**

*    **HCLK (MHz)** 设置 `72`。
*   注意**APB1 Timer clocks** (即 PCLK1 x1 或 x2) 最终也是 **72MHz**（因为当 APB1 分频系数不为1时，定时器时钟会倍频）。基本定时器 TIM6/TIM7 挂载在 APB1 总线上。

**GPIO：**配置一个LED即可

**定时器配置 (Timers)** ：STM32F103ZET6 有两个基本定时器：**TIM6** 和 **TIM7**。它们功能简单，专门用于产生时基，没有输入捕获/PWM等功能，非常适合做纯定时任务。我们选择 **TIM6**。

* 点击左侧 `Timers` -> `TIM6`。

* 勾选 **Activated**。

*   **Parameter Settings (参数设置)**：
    这里我们需要配置两个核心参数：`Prescaler` (预分频器, PSC) 和 `Counter Period` (自动重装载值, ARR)。
    **目标**：我们要产生一个 **500ms (0.5秒)** 的定时中断。

    **计算公式**：
    $$
    \text{定时时间} = \frac{(\text{PSC} + 1) \times (\text{ARR} + 1)}{\text{定时器时钟频率}}
    $$
    已知定时器时钟为 72MHz (72,000,000 Hz)。

**Prescaler (PSC - 16 bit)**: 设置为 `7199`。

*   实际分频系数 = 7199 + 1 = 7200。
*   分频后频率 = 72MHz / 7200 = 10,000 Hz (即 10kHz，每 0.1ms 计数一次)。

**Counter Period (ARR - 16 bit)**: 设置为 `4999`。

*   实际计数次数 = 4999 + 1 = 5000 次。
*   总时间 = 5000 * 0.1ms = 500ms。

*   **Counter Mode**: `Up` (向上计数)
*   **Auto-reload preload**: `Enable` (建议使能，通过影子寄存器更新，更稳定)

**NVIC Settings (中断设置)**：

*   点击 TIM6 配置页面的 `NVIC Settings` 标签。
*   **勾选** `TIM6 global interrupt` 后面的 **Enabled** 复选框。
*   *重要*：如果不勾选这个，CPU 将无法响应定时器产生的中断信号，实验会失败。

点击 **GENERATE CODE**（可以在**Code Generator**中勾选 `Generate peripheral initialization as a pair of '.c/.h' files` ，生成的代码更模块化，TIM6 的配置会单独放在 `tim.c` 中）

## 第二部分：代码编写与原理指导

### 启动定时器

CubeMX 生成的代码虽然完成了初始化（在 `main.c` 的 `MX_TIM6_Init()` 中），但默认情况下，**定时器是关闭的，且中断也是未开启的**。

我们需要在 `main.c` 中手动开启它。

```c
/* USER CODE BEGIN 2 */

// 开启基本定时器 TIM6，并使能中断
// 这里的 &htim6 是在 tim.c 中定义的句柄
if (HAL_TIM_Base_Start_IT(&htim6) != HAL_OK) {
    // 如果启动失败，可以在这里进行错误处理（例如点亮一个故障灯）
    Error_Handler();
}

/* USER CODE END 2 */
```

`HAL_TIM_Base_Start_IT` 这个函数做了两件事：

- 设置 TIM6 的控制寄存器，开始计数。
- 设置 TIM6 的中断使能寄存器（DIER），允许“更新中断”（Update Interrupt）。当计数器从 4999 溢出变回 0 时，产生中断。

### 编写中断回调函数

当定时器时间到了（500ms），CPU 会跳转到中断服务函数（ISR）。在 HAL 库中，中断处理流程是这样的：

`TIM6_IRQHandler()` (在 stm32f1xx_it.c) -> `HAL_TIM_IRQHandler()` (HAL库处理) -> `HAL_TIM_PeriodElapsedCallback()` (弱定义函数，**我们需要重写它**)。

```c
/* USER CODE BEGIN 4 */

/**
 * @brief  定时器周期流逝回调函数（即定时器中断回调）
 * @param  htim: 定时器句柄，用于判断是哪个定时器触发了中断
 */
void HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim)
{
    // 判断是否是 TIM6 触发的中断
    if (htim->Instance == TIM6) {
        // 翻转 LED_RED 的电平
        // 野火板子 LED 接在 PB5，低电平亮，高电平灭，翻转即实现闪烁
        HAL_GPIO_TogglePin(LED_RED_GPIO_Port, LED_RED_Pin);
    }
}

/* USER CODE END 4 */
```

一定要判断 `htim->Instance == TIM6`。因为如果有多个定时器（比如 TIM7）也开启了中断，它们都会调用同一个回调函数。如果不判断，会导致逻辑混乱。

编译烧录之后就会看到LED灯间断闪烁了。