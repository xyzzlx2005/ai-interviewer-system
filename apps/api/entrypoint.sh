#!/bin/bash
set -e

echo "=== 容器启动脚本 ==="

# 导入种子数据（幂等操作，可重复执行）
echo "正在导入种子数据..."
python -m scripts.seed_data || {
    echo "警告: 种子数据导入失败，继续启动应用"
}

# 启动 FastAPI 应用
echo "启动 FastAPI 服务..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
