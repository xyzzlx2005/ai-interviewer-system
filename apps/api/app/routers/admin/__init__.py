"""运营后台路由模块"""

from app.routers.admin.admins import router as admin_admins_router
from app.routers.admin.auth import router as admin_auth_router
from app.routers.admin.content import router as admin_content_router
from app.routers.admin.dashboard import router as admin_dashboard_router
from app.routers.admin.interviews import router as admin_interviews_router
from app.routers.admin.logs import router as admin_logs_router
from app.routers.admin.profile import router as admin_profile_router
from app.routers.admin.question_bank import router as admin_question_bank_router
from app.routers.admin.settings import router as admin_settings_router
from app.routers.admin.user_logs import router as admin_user_logs_router
from app.routers.admin.users import router as admin_users_router

__all__ = [
    "admin_auth_router",
    "admin_dashboard_router",
    "admin_users_router",
    "admin_logs_router",
    "admin_user_logs_router",
    "admin_content_router",
    "admin_question_bank_router",
    "admin_interviews_router",
    "admin_settings_router",
    "admin_admins_router",
    "admin_profile_router",
]
