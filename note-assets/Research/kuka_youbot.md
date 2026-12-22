# Ubuntu22.04下的KUKA youbot仿真

## 初始化工作区与urdf

先创建一个工作区文件夹，我主目录下创建`robot_workspace`，方便以后将不同的机器人仿真工作区都放在其中便于管理。接着创建`youbot_ws`（这个就是`youbot`的工作空间），进入`youbot_ws`新建`src`，在`src`中创建`youbot_description` 软件包：

```bash
ros2 pkg create youbot_description --build-type ament_cmake --license Apache-2.0
```

生成模板之后从`youbot_ws`打开vscode，在`youbot_ws/src/youbot_description/`下创建`urdf`文件夹用于存放机器人的urdf文件，由于之前将youbot的urdf源码重构为了xacro形式，所以我直接从原有的文件里cv过来，同时在`youbot_description`下创建`meshes`文件夹存放youbot的3D模型`stl`文件

> 之前因为想看看youbot的3D模型，但我ubuntu中没有sw，于是找到这个在线可视化网站：
>
> https://imagetostl.com/cn/view-stl-online#convert
>
> 它还支持很多其他格式的模型文件的查看

关于youbot的模型文件差不多齐全了，现在开始准备将其加载到rviz中

## 在Rviz中进行youbot可视化

### 编写`display_youbot.launch.py`

先导一些包：

```python
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import Command, FindExecutable, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare
from launch_ros.parameter_descriptions import ParameterValue
```

新建一个函数`generate_launch_description()`，首先读一下模型文件的位置

```python
xacro_path = PathJoinSubstitution(
    [FindPackageShare("youbot_description"), "urdf", "youbot.xacro"]
)
```

之后配置一些节点，格式一般就是`package`（指定节点所属的包名）、`executable`（指定要执行的可执行文件）、`parameters` （节点设置参数）

```python
# 配置ros_state_publisher节点
ros_state_publisher = Node(
    package="robot_state_publisher",
    executable="robot_state_publisher",
    parameters=[
        {"robot_description": ParameterValue(
            Command(["xacro ", xacro_path]), 
            value_type=str
            )
    }],
)
# 配置joint_state_publisher节点
joint_state_publisher = Node(
    package="joint_state_publisher",
    executable="joint_state_publisher",
    name="joint_state_publisher",
)
# 配置rviz2节点
rviz2_node = Node(
    package="rviz2",
    executable="rviz2",
    name="rviz2",
    arguments=["-d", PathJoinSubstitution(
        [FindPackageShare("youbot_description"), "config", "rviz", "display_model.rviz"]
    )]
)
```

最后return一下

```python
return LaunchDescription([
        ros_state_publisher,
        joint_state_publisher,
        rviz2_node,
    ])
```

这样launch文件基本就写好了，接下来去`CMakeLists.txt`里把`install`写好（也就是launch meshes urdf）

```cmake
...
find_package(urdf REQUIRED)
find_package(xacro REQUIRED)
...
install(
  DIRECTORY launch meshes urdf
  DESTINATION share/${PROJECT_NAME}
)
```

现在就可以启动rviz了，在`youbot_ws`中启动终端运行：

```bash
colcon build
source install/setup.bash
ros2 launch youbot_description display_youbot.launch.py
```

在rviz中add好`robot_model`，在`Global Options`中指定好`Fixed frame`为`base_link`，就可以看到youbot模型了

> 在launch文件中添加`joint_state_publisher_gui`就可以调出一个gui来操控机器人
>
> ```python
> joint_state_publisher_gui = Node(
>         package="joint_state_publisher_gui",
>         executable="joint_state_publisher_gui",
>         name="joint_state_publisher_gui",
>     )
> ...
> return LaunchDescription([
>         ..
>         joint_state_publisher_gui,
>         ...
>     ])
> ```
>
> 但要注意的是，添加`joint_state_publisher_gui`后，就应该把`joint_state_publisher`注释掉，否则会造成冲突（`joint_state_publisher_gui`本身就有`joint_state_publisher`的功能）

最后rviz界面如下图所示（点击`randomize`可以随机改变机械臂姿态，`center`复位）：

![rviz2界面](./bot_pic/01.webp)

## 在gazebo中仿真

先安装gazebo，再导入一些基础的库（来源于鱼香ros）

```bash
sudo apt install gazebo
mkdir -p ~/.gazebo
git clone https://gitee.com/ohhuo/gazebo_models.git ~/.gazebo/models
rm -rf ~/.gazebo/models/.git
```

启动gazebo后在界面中点击edit可以调出Building Editor，可以绘制一些墙体放一些物件，完成后将文件保存为`room`文件夹，保存在`description`下的`world`中，之后可以对世界文件进行修改，`save world as`为`.world`文件保存在world中即可。`world`文件结构如下：

```bash
.
├── custom_room.world
└── room
    ├── model.config
    └── model.sdf
```

然后就可以开始编写launch文件了，先下载好对应的配置：

```bash
sudo apt install ros-$ROS_DISTRO-gazebo-ros-pkgs
```

### 编写`gazebo_sim.launch.py`

> 整个逻辑与rviz的launch文件差不多

和rviz的启动文件一样的导入包

```python
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.substitutions import Command, FindExecutable, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare
from launch_ros.parameter_descriptions import ParameterValue
```

需要再添加这个：

```python
from launch.launch_description_sources import PythonLaunchDescriptionSource
```

编写`generate_launch_description()`函数：

```python
def generate_launch_description():
    # 获取xacro文件路径
    xacro_path = PathJoinSubstitution(
        [FindPackageShare("youbot_description"), "urdf", "youbot.xacro"]
    )
    
    # 配置ros_state_publisher节点
    ros_state_publisher = Node(
        package="robot_state_publisher",
        executable="robot_state_publisher",
        parameters=[
            {"robot_description": ParameterValue(
                Command(["xacro ", xacro_path]),
                value_type=str
                )
        }],
    )
```

接着包含 `gazebo_ros` 包中的 `gazebo.launch.py` 文件，启动 Gazebo 仿真环境；指定要加载的世界文件 `custom_room.world`，并开启详细日志输出

```python
	# 通过IncludeLaunchDescription包含另一个launch文件
    gazebo_sim_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(
            PathJoinSubstitution([
                FindPackageShare("gazebo_ros"),
                "launch",
                "gazebo.launch.py"
            ])
        ),
        launch_arguments={
            "world": PathJoinSubstitution([
                FindPackageShare("youbot_description"),
                "world",
                "custom_room.world"
            ]),
            "verbose": "true",
        }.items()
    )
```

最后return一下

```python
    # 请求gazebo加载机器人
    spawn_entity = Node(
        package="gazebo_ros",
        executable="spawn_entity.py",
        arguments=["-entity", "youbot", 
                   "-topic", "/robot_description"],
    )

    return LaunchDescription([
        ros_state_publisher,
        gazebo_sim_launch,
        spawn_entity,
    ])
```

整个launch文件就写完了，之后`colcon build`和`source`完就可以启动gezebo加载机器人了

> 这里我出现了两个问题：
>
> - [Wrn] [kdl_parser] : The root link base_link has an inertia specified in the URDF, but KDL does not support a root link with an inertia.  As a workaround, you can add an extra dummy link to your URDF.
> - gazebo无法加载，黑屏
>
> **对于第一个warning：**在机器人模型中，根链接通常是整个机器人的基础，它没有父链接，KDL 的设计使得它无法处理根链接的惯性信息。解决方法就是在`youbot.xacro`中新建一个虚拟链接：
>
> ```xml
>   <!-- 添加虚拟根链接 dummy_root_link -->
>   <link name="dummy_root_link" />
> 
>   <!-- 添加固定关节，连接 dummy_root_link 和 base_link -->
>   <joint name="dummy_joint" type="fixed">
>     <parent link="dummy_root_link" />
>     <child link="base_link" />
>     <!-- 调整 z 值使轮子接触地面 -->
>     <origin xyz="0 0 0.11" rpy="0 0 0" />
>   </joint>
> ```
>
> 对于第二个warning，也就是它导致的gazebo崩溃，报错大概是这样的内容：
>
> ```bash
> [gzclient-3] [Wrn] [FuelModelDatabase.cc:313] URI not supported by Fuel [model://youbot_description/meshes/Link1.stl]
> [gzclient-3] [Wrn] [SystemPaths.cc:459] File or path does not exist [""] [model://youbot_description/meshes/Link1.stl]
> [gzclient-3] [Err] [Visual.cc:2956] No mesh specified
> ```
>
> 也就是gazebo找不到meshes文件，后来在ros社区看到有人是这样解决的，在`package.xml`文件中加入：
>
> ```xml
> <export>
> 	<gazebo_ros gazebo_model_path="${prefix}/.."/>
> </export>
> ```
>
> `${prefix}`代表软件包安装后的路径，`${prefix}/..` 就表示安装路径的上一级目录，这样就能找到meshes了，成功加载模型
>
> 后来和同学交流这个问题（他也遇到了这个报错），他的解决办法是直接在`.gazebo/models`中添加`youbot_description`文件夹，把meshes文件夹放在里面，这样不需要上面这条命令，gazebo也能读到了，文件目录如下：
>
> ```bash
> wayne@wayne-Legion:~/.gazebo/models/youbot_description$ tree
> .
> └── meshes
>     ├── base_link.stl
>     ├── Link10.stl
>     ...
> 
> 1 directory, 11 files
> ```

![gazebo](./bot_pic/02.webp)
