"""带 TTL 的 LRU 缓存工具

为行业数据模块提供统一的缓存管理，避免各 Service 各自维护缓存字典。
使用有序字典模拟 LRU，支持 TTL 过期和最大容量限制。
"""

import time
from collections import OrderedDict
from collections.abc import Callable
from typing import Any


class TTLCache:
    """带 TTL 的线程安全 LRU 缓存

    注意：在 asyncio 单线程模型下，无需锁保护。
    若后续引入多 worker，需替换为 Redis 等外部缓存。
    """

    def __init__(self, max_size: int = 128, default_ttl: int = 300):
        self._cache: OrderedDict[str, tuple[Any, float]] = OrderedDict()
        self._max_size = max_size
        self._default_ttl = default_ttl

    def get(self, key: str) -> Any | None:
        """获取缓存，过期返回 None"""
        if key not in self._cache:
            return None
        value, expire_at = self._cache[key]
        if time.time() > expire_at:
            del self._cache[key]
            return None
        self._cache.move_to_end(key)
        return value

    def set(self, key: str, value: Any, ttl: int | None = None) -> None:
        """设置缓存，超出容量时淘汰最久未使用的"""
        if key in self._cache:
            self._cache.move_to_end(key)
        elif len(self._cache) >= self._max_size:
            self._cache.popitem(last=False)
        expire_at = time.time() + (ttl if ttl is not None else self._default_ttl)
        self._cache[key] = (value, expire_at)

    def invalidate(self, key: str) -> None:
        """使指定缓存失效"""
        self._cache.pop(key, None)

    def clear(self) -> None:
        """清空所有缓存"""
        self._cache.clear()

    def __len__(self) -> int:
        return len(self._cache)


async def cached(
    cache: TTLCache,
    key: str,
    fetcher: Callable[..., Any],
    *args: Any,
    ttl: int | None = None,
    **kwargs: Any,
) -> Any:
    """缓存装饰器辅助函数

    用法：
        result = await cached(salary_cache, cache_key, cls._fetch_salary, db, industry_code)
    """
    cached_value = cache.get(key)
    if cached_value is not None:
        return cached_value
    result = await fetcher(*args, **kwargs)
    cache.set(key, result, ttl)
    return result
