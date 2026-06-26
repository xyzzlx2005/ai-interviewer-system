FROM python:3.11-slim

WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# 复制 Python 依赖文件
COPY pyproject.toml .

# 安装 Python 依赖
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -e .

# 复制应用代码
COPY . .

# 复制启动脚本并设置执行权限
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# 创建临时目录
RUN mkdir -p ./temp/audio

# 暴露端口
EXPOSE 8000

# 使用启动脚本（自动导入种子数据）
ENTRYPOINT ["/entrypoint.sh"]
