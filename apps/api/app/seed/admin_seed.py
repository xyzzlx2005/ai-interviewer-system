"""管理员账号种子数据

用途：创建初始管理员账号，供运营后台登录使用。

设计说明：
- 幂等：如果管理员账号已存在则不创建，直接返回
- 安全：使用 bcrypt 哈希存储密码，不存明文
- 默认账号：admin / admin123（首次登录后建议强制修改）
"""

import asyncio

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session
from app.core.security import get_password_hash
from app.models.user import User

DEFAULT_ADMIN_USERNAME = "admin"
DEFAULT_ADMIN_PASSWORD = "admin123"
DEFAULT_ADMIN_NICKNAME = "系统管理员"


async def seed_admin(db: AsyncSession) -> User | None:
    """创建初始管理员账号（幂等：已存在则不创建）

    返回：
        - 新建的管理员用户（新建时）
        - 已存在的管理员用户（已存在时）
        - None（创建失败）
    """
    result = await db.execute(
        select(User).where(User.username == DEFAULT_ADMIN_USERNAME)
    )
    existing = result.scalar_one_or_none()

    if existing:
        if existing.role != "super_admin":
            existing.role = "super_admin"
            existing.is_active = True
            await db.commit()
            await db.refresh(existing)
        return existing

    hashed_password = await get_password_hash(DEFAULT_ADMIN_PASSWORD)
    admin = User(
        username=DEFAULT_ADMIN_USERNAME,
        hashed_password=hashed_password,
        nickname=DEFAULT_ADMIN_NICKNAME,
        role="super_admin",
        is_active=True,
    )
    db.add(admin)
    await db.commit()
    await db.refresh(admin)
    return admin


async def main() -> None:
    """执行管理员账号种子数据写入"""
    async with async_session() as session:
        print("Seeding admin account...")
        admin = await seed_admin(session)
        if admin:
            print(f"  Admin user ready: username={admin.username}, role={admin.role}")
            print(f"  Default password: {DEFAULT_ADMIN_PASSWORD}")
            print("  IMPORTANT: Please change the default password after first login!")
        else:
            print("  Failed to create admin user!")
        print("Done!")


if __name__ == "__main__":
    asyncio.run(main())
