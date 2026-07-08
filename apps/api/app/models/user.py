"""用户模型"""

from sqlalchemy import Boolean, Column, DateTime, Integer, String
from sqlalchemy.sql import func

from app.core.database import Base


class User(Base):
    """用户表

    多端账号设计（MVP 阶段独立账号不绑定）：
    - Web 端注册用户：username + hashed_password 有值，openid 为空
    - 微信小程序用户：openid 有值，username + hashed_password 为空
    - email 字段预留二期绑定，MVP 阶段不使用

    运营后台新增字段：
    - role: 角色标识，user（普通用户）/ admin（管理员）
    - is_active: 是否启用，禁用后无法登录
    - last_login_at: 最后登录时间
    - last_login_ip: 最后登录 IP
    """

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(20), unique=True, nullable=True, index=True, comment="用户名（Web端注册，3-20字符）")
    openid = Column(String(100), unique=True, nullable=True, index=True, comment="小程序 openid")
    email = Column(String(100), unique=True, nullable=True, index=True, comment="邮箱（预留字段，MVP不使用）")
    hashed_password = Column(String(200), nullable=True, comment="密码哈希（bcrypt，salt rounds=12）")
    nickname = Column(String(50), nullable=False, comment="昵称")
    avatar_url = Column(String(500), nullable=True, comment="头像 URL")
    role = Column(String(20), server_default="user", nullable=False, index=True, comment="角色：user（普通用户）/ admin（管理员）")
    is_active = Column(Boolean, server_default="true", nullable=False, comment="是否启用账号")
    last_login_at = Column(DateTime(timezone=True), nullable=True, comment="最后登录时间")
    last_login_ip = Column(String(50), nullable=True, comment="最后登录 IP")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")

    def __repr__(self):
        # 脱敏：不打印密码等敏感信息
        return f"<User(id={self.id}, username={self.username}, role={self.role})>"
