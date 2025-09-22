#!/bin/bash

# 版本管理服务启动脚本

echo "正在启动版本管理服务..."

# 检查是否安装了依赖
if [ ! -d "node_modules" ]; then
    echo "正在安装依赖..."
    npm install
fi

# 检查环境变量文件
if [ ! -f ".env" ]; then
    echo "正在创建环境变量文件..."
    cp env.example .env
    echo "请编辑 .env 文件配置数据库信息"
fi

# 启动服务
echo "启动版本管理服务..."
npm start
