---
title: "USART1 接发通信实验"
pubDatetime: 2026-11-21T00:00:00Z
description: "Notes on USART1 接发通信实验"
tags: ["STM32", "Microcontrollers"]
---


针对野火 STM32F103ZET6 开发板的 **USART1 接发通信实验**，基于 HAL 库实现两个核心功能：
1.  **串口重定向（printf）**：让 STM32 能像在电脑上写 C 语言一样，使用 `printf` 向电脑发送信息。
2.  **中断回显（Echo）**：电脑发送什么字符给 STM32，STM32 就立刻发回什么给电脑。

## 第一步：硬件

在写代码前，确认你的 CubeMX 配置（虽然你已经生成了代码，但心里要有数）：
*   **引脚**：STM32F103 的 USART1 通常映射在 **PA9 (TX)** 和 **PA10 (RX)**。
*   **NVIC**：要实现“接收中断”，必须在 NVIC Settings 中开启 `USART1 global interrupt`。
*   **连线**：TX 接 PA10，RX 接 PA9，GND 共地。

## 第二步：实现 printf 重定向 (GCC 环境)

在 CLion (使用 GCC 编译器) 中，标准库的底层是通过 `_write` 函数实现的。我们需要重写这个函数。

**操作位置**：`Core/Src/main.c`

1.  **引入头文件**：
    找到 `/* USER CODE BEGIN Includes */`，添加标准输入输出库。
    
    ```c
    /* USER CODE BEGIN Includes */
    #include <stdio.h>
    /* USER CODE END Includes */
    ```
    
2.  **重写 `_write` 函数**：
    找到 `/* USER CODE BEGIN 0 */`，添加以下代码。
    当调用 printf 时，数据最终会通过这个函数，利用 `HAL_UART_Transmit` 从 USART1 发送出去。

    ```c
    /* USER CODE BEGIN 0 */
    
    // 声明外部的 UART 句柄，CubeMX 生成的句柄通常名为 huart1
    extern UART_HandleTypeDef huart1;
    
    /**
     * @brief 重定向 printf 函数到 UART1 (GCC/Clang 环境)
     * @param file 文件描述符 (忽略)
     * @param ptr  要发送的数据缓冲区
     * @param len  数据长度
     * @return     发送的字节数
     */
    int _write(int file, char *ptr, int len) {
        // 使用 HAL 库发送数据，超时时间设为 1000ms
        HAL_UART_Transmit(&huart1, (uint8_t *)ptr, len, 1000);
        return len;
    }
    
    /* USER CODE END 0 */
    ```

## 第三步：配置接收中断逻辑

为了不让 CPU 一直死等数据（轮询模式），我们使用**中断模式**接收数据。

**操作位置**：`Core/Src/main.c`

1.  **定义接收缓冲区**：
    我们需要一个变量来存放接收到的数据。
    找到 `/* USER CODE BEGIN PV */` (Private Variables)：

    ```c
    /* USER CODE BEGIN PV */
    uint8_t RxBuffer[1]; // 定义一个 1 字节的接收缓冲，每次接收 1 个字符
    /* USER CODE END PV */
    ```

2.  **编写中断回调函数**：
    当串口接收到数据后，HAL 库会自动进入中断处理函数，最终调用 `HAL_UART_RxCpltCallback`。我们需要重写这个“弱定义”函数。
    找到 `/* USER CODE BEGIN 4 */` (通常在 main 函数下面)：

    ```c
    /* USER CODE BEGIN 4 */
    
    /**
     * @brief  Rx Transfer completed callback. (串口接收完成回调函数)
     * @param  huart UART handle
     * @retval None
     */
    void HAL_UART_RxCpltCallback(UART_HandleTypeDef *huart)
    {
        // 判断是否是 USART1 触发的中断
        if(huart->Instance == USART1)
        {
            // 1. 回显：把接收到的数据（RxBuffer）发回给电脑
            // 使用阻塞发送即可，因为只是回传一个字节
            HAL_UART_Transmit(&huart1, (uint8_t *)RxBuffer, 1, 100);
            
            // 2. 重新开启接收中断
            // HAL库的中断接收是“一次性”的，必须再次调用才能接收下一个字节
            HAL_UART_Receive_IT(&huart1, (uint8_t *)RxBuffer, 1);
        }
    }
    
    /* USER CODE END 4 */
    ```

## 第四步：初始化与主循环

现在我们要启动系统，并在主循环里做一些简单的指示证明系统在运行，同时开启中断接收。

**操作位置**：`Core/Src/main.c` -> `int main(void)`

1.  **开启第一次接收中断**：
    在 `MX_USART1_UART_Init();` 之后，`while (1)` 之前，加入开启代码。
    找到 `/* USER CODE BEGIN 2 */`：

    ```c
    /* USER CODE BEGIN 2 */
    printf("野火 STM32F103 USART1 实验启动成功！\r\n");
    printf("现在请输入字符，单片机会回显给你：\r\n");
    
    // 开启中断接收，将数据存入 RxBuffer，长度为 1
    HAL_UART_Receive_IT(&huart1, (uint8_t *)RxBuffer, 1);
    /* USER CODE END 2 */
    ```

2.  **主循环逻辑**：
    在 `while (1)` 中，我们可以让 LED 闪烁或者每隔几秒打印一句话，证明主程序没有被串口中断卡死。

    ```c
    /* USER CODE BEGIN 3 */
    // 模拟主程序正在处理其他任务
    // 注意：不要在这里写阻塞式的 scanf，否则会卡住
    HAL_Delay(1000); 
    printf("System Running...\r\n"); 
    /* USER CODE END 3 */
    ```

## 第五步：编译与烧录

![](/blogs/note-assets/Note/STM32/pics/002.webp)

## 实验总结

1.  **为什么需要 `_write`？**
    *   C 语言的 `printf` 是标准库函数，它不知道数据要往屏幕打印还是往串口发。
    *   在嵌入式 GCC 环境中，`_write` 是系统调用的底层接口。我们把它“嫁接”到 `HAL_UART_Transmit` 上，就实现了 `printf` -> 串口 的通路。

2.  **为什么在回调函数里又要调用 `HAL_UART_Receive_IT`？**
    *   这是 HAL 库的设计机制。`HAL_UART_Receive_IT` 配置完寄存器后，一旦收到指定长度的数据（这里是1字节），中断触发，硬件标志位会被 HAL 库的中断处理函数清除，然后通过 `RxCpltCallback` 通知用户。
    *   此时，接收逻辑已经结束了。为了接收**下一个**字符，你必须再次“布网”，也就是再次调用 `HAL_UART_Receive_IT`。

3.  **中断的好处**
    *   主循环 `while(1)` 可以专心做其他事情（比如点灯、处理复杂的电机算法）。
    *   只有当串口真的有数据来时，CPU 才会暂停手头的活，跳过去处理一下数据的收发，处理完立刻回来。效率极高。
