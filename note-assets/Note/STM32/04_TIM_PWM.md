# TIM 通用定时器与 PWM

## 实验内容

使用通用定时器 TIM3 的通道 2 产生 PWM 波形，驱动 PB5 引脚的红色 LED 实现“呼吸”效果（渐亮渐灭）。

PB5 是 TIM3_CH2 的**部分重映射**引脚（默认引脚是 PA7）。在 CubeMX 中选择 PB5 的 TIM3_CH2 功能时，软件自动处理了重映射配置。

## CubeMX 中的TIM配置详解

以下是对 `TIM3 Mode and Configuration` 面板中所有选项的逐行解释。

### [Mode] 模式选择面板

这里决定了定时器的工作角色。

* **Slave Mode (从模式)**：`Disable`。如果不级联定时器（例如用 TIM1 启动 TIM3），这里必须禁用。我们现在是单一定时器独立工作。

  > **从模式：**让定时器的核心计数行为（启动 / 停止 / 复位 / 触发等）不再只由软件控制，而是响应外部输入信号（如其他定时器输出、GPIO 引脚、编码器信号等）来自动触发，实现定时器之间或定时器与外部事件的同步 / 联动。

* **Trigger Source (触发源)**：`Disable`。配合从模式使用，既然不是从模式，也就没有触发源。

* **Clock Source (时钟源)**：`Internal Clock`。使用芯片内部时钟（APB1 总线时钟倍频后为 72MHz）。这是最常用的选项。

* **Channel 2 (通道 2)**：`PWM Generation CH2`。开启通道 2 的 PWM 输出功能。

* **Combined Channels**：`Disable`。这是用于霍尔传感器接口（无刷电机控制）的，这里不涉及。

* **Use ETR as Clearing Source**：`[ ]`（不勾选）。ETR 是外部触发引脚，用于清零计数器，通常用于测量脉宽，这里不需要。

* **XOR activation**：`[ ]`（不勾选）。霍尔传感器接口相关，不勾选。

*   **One Pulse Mode (单脉冲模式)**：`[ ]`（不勾选）。勾选后产生一个波形就停止（像单稳态触发器）。呼吸灯需要连续不断的波形，所以不勾选。

### [Configuration] -> Counter Settings 计数器参数

这里决定了 PWM 的**频率**（周期）。

*   **Prescaler (PSC - 预分频器)**：`71`。
    
    将 72MHz 的主频分频。实际时钟频率 = 72MHz / (71 + 1) = **1MHz**。（计数器每 **1us** 计一次数）
    
* **Counter Mode (计数模式)**：`Up`（向上计数）

*   **Counter Period (ARR - 自动重装载值)**：`999`。
    
    决定计数器的终点。PWM 周期 = (999 + 1) * 1us = 1000us = **1ms**。
    
*   **Internal Clock Division (CKD)**：`No Division`。
    
    **这是一个容易混淆的选项**。它**不是**改变定时器计数频率的（那个是 PSC 干的事）。CKD 是用于“输入捕获”时的数字滤波器采样频率。做输出实验（PWM）时，这个参数没有任何影响，选 No Division 即可。
    
*   **auto-reload preload (“影子寄存器”)**：`Disable`（或 Enable）。
    
    Enable：修改 ARR 后，不会立即生效，而是等这一个周期跑完，下一个周期才生效；Disable：修改 ARR 立即生效。由于我们呼吸灯只改占空比（CCR），不改周期（ARR），所以这个选项开不开都行。

### [Configuration] -> Trigger Output (TRGO) Parameters

这里用于定时器之间的交互。

*   **Master/Slave Mode (MSM bit)**：`Disable`。我们不需要让 TIM3 去同步其他定时器。
*   **Trigger Event Selection**：`Reset`。当定时器复位时产生一个信号给其他外设。由于没用到级联，这个选项保持默认即可。

### [Configuration] -> PWM Generation Channel 2

这里决定了 PWM 的**占空比**和**极性**。

**Mode (PWM 模式)**：`PWM mode 1`。
*   **Mode 1**：当计数值 `CNT < CCR` 时，输出**有效电平**；否则输出无效电平。
*   Mode 2：逻辑正好相反。通常只用 Mode 1 就够了。

**Pulse (脉冲值/CCR)**：`0`。
*   解释：这是 CCR 寄存器的初始值。决定了上电那一刻的占空比。。

**Output compare preload (输出比较预装载)**：`Enable`。

*   作用：当你代码中调用 `__HAL_TIM_SET_COMPARE` 修改占空比时，硬件会先把数据存到缓存里，等当前周期结束（计数器归零时）再一次性更新。
*   好处：防止在波形发出一半时突然改变参数，导致产生不完整的“毛刺”波形。

**Fast Mode (快速模式)**：`Disable`。减少输出延迟的，通常用于极高频应用。呼吸灯不需要。

**CH Polarity (通道极性)**：`Low`。
*   定义什么是“有效电平”。
*   设置为 Low：**有效电平 = 低电平**。
*   结合 PWM Mode 1：当 CNT < CCR 时，输出有效（低电平）。
*   **实验现象**：因为野火板子 LED 是低电平亮，所以 CCR 越大 -> 有效时间越长 -> 低电平越长 -> **LED 越亮**。

## 代码实现 

### 关键变量定义

```c
/* 在 main 函数内，while(1) 之前 */
uint16_t pwm_value = 0; // 比较值(CCR)，范围 0~999
int8_t step = 10;       // 步长，控制渐变速度
```

### 启动定时器

```c
/* 在 MX_TIM3_Init() 之后 */
HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_2); // 开启 TIM3 通道 2 的 PWM 输出
```

### 循环逻辑

```c
while (1)
{
    // 1. 设置 CCR 寄存器的值，修改占空比
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_2, pwm_value);
    
    // 2. 延时决定呼吸快慢
    HAL_Delay(10); 
    
    // 3. 计算下一次的亮度
    pwm_value += step;
    
    // 4. 触底或触顶反弹
    if (pwm_value >= 1000) {
        pwm_value = 1000;
        step = -10; // 开始变暗
    }
    else if (pwm_value <= 0) {
        pwm_value = 0;
        step = 10;  // 开始变亮
    }
}
```

烧录代码后，PB5 上的红色 LED 会以约 2 秒（10ms * 100步 * 2方向）为一个周期，平滑地进行亮灭循环。