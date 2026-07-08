"""管理员账号种子数据脚本

使用方式：
    cd apps/api
    python -m scripts.seed_admin
"""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.seed.admin_seed import main

if __name__ == "__main__":
    asyncio.run(main())
