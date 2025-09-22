@echo off
echo 正在启动版本管理服务...

REM 检查是否安装了依赖
if not exist "node_modules" (
    echo 正在安装依赖...
    npm install
)

REM 检查环境变量文件
if not exist ".env" (
    echo 正在创建环境变量文件...
    copy env.example .env
    echo 请编辑 .env 文件配置数据库信息
)

REM 启动服务
echo 启动版本管理服务...
npm start
