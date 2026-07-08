"""统一异常体系

设计原则（backend-design.md §8.6）：
- 错误码格式：{类别}_{3位数字}，如 AUTH_004
- AppException 不继承 HTTPException，Service 层可自由 raise
- 由全局异常处理器统一转换为 HTTP 响应（分层规范：Service 层不直接返回 HTTP 响应）
- 统一响应格式：{"error_code": "...", "message": "...", "details": {...}}
"""

from enum import StrEnum
from typing import Any


class ErrorCode(StrEnum):
    """统一错误码（6 大类 23 个）"""

    # 参数错误（400）
    PARAM_001 = "PARAM_001"  # 参数缺失
    PARAM_002 = "PARAM_002"  # 参数格式错误
    PARAM_003 = "PARAM_003"  # 参数值越界
    PARAM_004 = "PARAM_004"  # 参数值重复（如用户名已存在）

    # 认证错误（401/403/400）
    AUTH_001 = "AUTH_001"  # Token 缺失
    AUTH_002 = "AUTH_002"  # Token 无效
    AUTH_003 = "AUTH_003"  # Token 已过期
    AUTH_004 = "AUTH_004"  # 用户名或密码错误
    AUTH_005 = "AUTH_005"  # 权限不足
    AUTH_006 = "AUTH_006"  # 微信登录失败
    AUTH_007 = "AUTH_007"  # 账号已被禁用

    # 资源不存在（404）
    NOT_FOUND_001 = "NOT_FOUND_001"  # 用户不存在
    NOT_FOUND_002 = "NOT_FOUND_002"  # 简历不存在
    NOT_FOUND_003 = "NOT_FOUND_003"  # 岗位不存在
    NOT_FOUND_004 = "NOT_FOUND_004"  # 面试会话不存在
    NOT_FOUND_005 = "NOT_FOUND_005"  # 优化记录不存在
    NOT_FOUND_006 = "NOT_FOUND_006"  # 文章不存在
    NOT_FOUND_007 = "NOT_FOUND_007"  # 分类不存在
    NOT_FOUND_008 = "NOT_FOUND_008"  # 标签不存在
    NOT_FOUND_009 = "NOT_FOUND_009"  # 题目不存在
    NOT_FOUND_010 = "NOT_FOUND_010"  # 题目分类不存在

    # 业务错误（400/409）
    BUSINESS_001 = "BUSINESS_001"  # 会话已结束
    BUSINESS_002 = "BUSINESS_002"  # 回答内容为空
    BUSINESS_003 = "BUSINESS_003"  # 面试题已用完
    BUSINESS_004 = "BUSINESS_004"  # 面试超时
    BUSINESS_005 = "BUSINESS_005"  # 题目ID不匹配

    # 限流错误（429）
    RATE_LIMIT_001 = "RATE_LIMIT_001"  # 接口调用频率超限

    # 服务端错误（500/503）
    SERVER_001 = "SERVER_001"  # 服务器内部错误
    SERVER_002 = "SERVER_002"  # 数据库连接失败
    SERVER_003 = "SERVER_003"  # AI 服务不可用

    # ASR 错误（400/500/503）
    INVALID_AUDIO_001 = "INVALID_AUDIO_001"  # 音频格式不支持/文件过大/无音频字段
    ASR_001 = "ASR_001"  # 语音识别服务内部异常
    ASR_002 = "ASR_002"  # 语音识别服务不可用/额度耗尽


# 错误码到 HTTP 状态码的映射
ERROR_HTTP_STATUS = {
    ErrorCode.PARAM_001: 400,
    ErrorCode.PARAM_002: 400,
    ErrorCode.PARAM_003: 400,
    ErrorCode.PARAM_004: 400,
    ErrorCode.AUTH_001: 401,
    ErrorCode.AUTH_002: 401,
    ErrorCode.AUTH_003: 401,
    ErrorCode.AUTH_004: 401,
    ErrorCode.AUTH_005: 403,
    ErrorCode.AUTH_006: 400,
    ErrorCode.AUTH_007: 403,
    ErrorCode.NOT_FOUND_001: 404,
    ErrorCode.NOT_FOUND_002: 404,
    ErrorCode.NOT_FOUND_003: 404,
    ErrorCode.NOT_FOUND_004: 404,
    ErrorCode.NOT_FOUND_005: 404,
    ErrorCode.NOT_FOUND_006: 404,
    ErrorCode.NOT_FOUND_007: 404,
    ErrorCode.NOT_FOUND_008: 404,
    ErrorCode.NOT_FOUND_009: 404,
    ErrorCode.NOT_FOUND_010: 404,
    ErrorCode.BUSINESS_001: 400,
    ErrorCode.BUSINESS_002: 400,
    ErrorCode.BUSINESS_003: 400,
    ErrorCode.BUSINESS_004: 400,
    ErrorCode.BUSINESS_005: 400,
    ErrorCode.RATE_LIMIT_001: 429,
    ErrorCode.SERVER_001: 500,
    ErrorCode.SERVER_002: 503,
    ErrorCode.SERVER_003: 503,
    ErrorCode.INVALID_AUDIO_001: 400,
    ErrorCode.ASR_001: 500,
    ErrorCode.ASR_002: 503,
}

# 错误码到默认消息的映射
ERROR_MESSAGES = {
    ErrorCode.PARAM_001: "参数缺失",
    ErrorCode.PARAM_002: "参数格式错误",
    ErrorCode.PARAM_003: "参数值越界",
    ErrorCode.PARAM_004: "参数值重复",
    ErrorCode.AUTH_001: "Token 缺失，请先登录",
    ErrorCode.AUTH_002: "Token 无效",
    ErrorCode.AUTH_003: "Token 已过期，请重新登录",
    ErrorCode.AUTH_004: "用户名或密码错误",
    ErrorCode.AUTH_005: "权限不足",
    ErrorCode.AUTH_006: "微信登录失败",
    ErrorCode.AUTH_007: "账号已被禁用，请联系管理员",
    ErrorCode.NOT_FOUND_001: "用户不存在",
    ErrorCode.NOT_FOUND_002: "简历不存在",
    ErrorCode.NOT_FOUND_003: "岗位不存在",
    ErrorCode.NOT_FOUND_004: "面试会话不存在",
    ErrorCode.NOT_FOUND_005: "优化记录不存在",
    ErrorCode.NOT_FOUND_006: "文章不存在",
    ErrorCode.NOT_FOUND_007: "分类不存在",
    ErrorCode.NOT_FOUND_008: "标签不存在",
    ErrorCode.NOT_FOUND_009: "题目不存在",
    ErrorCode.NOT_FOUND_010: "题目分类不存在",
    ErrorCode.BUSINESS_001: "会话已结束",
    ErrorCode.BUSINESS_002: "回答内容为空",
    ErrorCode.BUSINESS_003: "面试题已用完",
    ErrorCode.BUSINESS_004: "面试超时",
    ErrorCode.BUSINESS_005: "题目ID不匹配",
    ErrorCode.RATE_LIMIT_001: "接口调用频率超限，请稍后再试",
    ErrorCode.SERVER_001: "服务器内部错误",
    ErrorCode.SERVER_002: "数据库连接失败",
    ErrorCode.SERVER_003: "AI 服务不可用",
    ErrorCode.INVALID_AUDIO_001: "音频格式不支持或文件过大",
    ErrorCode.ASR_001: "语音识别服务内部异常",
    ErrorCode.ASR_002: "语音识别服务不可用",
}


class AppException(Exception):
    """应用统一异常基类

    Service 层通过 raise AppException(ErrorCode.XXX) 抛出业务异常，
    由全局异常处理器统一转换为 HTTP 响应。

    设计理由：Service 层不应直接操作 HTTP 响应（分层规范），
    但需要传递错误码和 HTTP 状态码信息给全局处理器。
    """

    def __init__(
        self,
        error_code: ErrorCode,
        message: str | None = None,
        details: dict[str, Any] | None = None,
    ):
        self.error_code = error_code
        self.message = message or ERROR_MESSAGES.get(error_code, "未知错误")
        self.http_status = ERROR_HTTP_STATUS.get(error_code, 500)
        self.details = details
        super().__init__(self.message)

    def to_dict(self) -> dict[str, Any]:
        """转换为统一响应字典"""
        result = {
            "error_code": self.error_code.value,
            "message": self.message,
        }
        if self.details is not None:
            result["details"] = self.details
        return result


# ========== 便捷异常工厂函数 ==========

def param_missing(field: str) -> AppException:
    return AppException(ErrorCode.PARAM_001, details={"field": field})


def param_invalid(field: str, reason: str = "") -> AppException:
    return AppException(ErrorCode.PARAM_002, details={"field": field, "reason": reason})


def param_out_of_range(field: str) -> AppException:
    return AppException(ErrorCode.PARAM_003, details={"field": field})


def param_duplicate(field: str) -> AppException:
    return AppException(ErrorCode.PARAM_004, details={"field": field})


def auth_token_missing() -> AppException:
    return AppException(ErrorCode.AUTH_001)


def auth_token_invalid() -> AppException:
    return AppException(ErrorCode.AUTH_002)


def auth_token_expired() -> AppException:
    return AppException(ErrorCode.AUTH_003)


def auth_invalid_credentials() -> AppException:
    return AppException(ErrorCode.AUTH_004)


def auth_forbidden() -> AppException:
    return AppException(ErrorCode.AUTH_005)


def auth_wx_login_failed(reason: str = "") -> AppException:
    return AppException(ErrorCode.AUTH_006, details={"reason": reason} if reason else None)


def auth_user_disabled() -> AppException:
    return AppException(ErrorCode.AUTH_007)


def not_found_user() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_001)


def not_found_resume() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_002)


def not_found_position() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_003)


def not_found_session() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_004)


def not_found_optimization() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_005)


def not_found_article() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_006)


def not_found_category() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_007)


def not_found_tag() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_008)


def not_found_question() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_009)


def not_found_question_category() -> AppException:
    return AppException(ErrorCode.NOT_FOUND_010)


def business_session_ended() -> AppException:
    return AppException(ErrorCode.BUSINESS_001)


def business_answer_empty() -> AppException:
    return AppException(ErrorCode.BUSINESS_002)


def business_questions_exhausted() -> AppException:
    return AppException(ErrorCode.BUSINESS_003)


def business_interview_timeout() -> AppException:
    return AppException(ErrorCode.BUSINESS_004)


def business_invalid_question_id() -> AppException:
    return AppException(ErrorCode.BUSINESS_005)


def rate_limit_exceeded() -> AppException:
    return AppException(ErrorCode.RATE_LIMIT_001)


def server_error() -> AppException:
    return AppException(ErrorCode.SERVER_001)


def server_db_error() -> AppException:
    return AppException(ErrorCode.SERVER_002)


def server_ai_unavailable() -> AppException:
    return AppException(ErrorCode.SERVER_003)


# ========== ASR 异常工厂函数 ==========


def invalid_audio(reason: str = "") -> AppException:
    """音频参数错误（格式不支持/文件过大/无音频字段）

    Args:
        reason: 具体原因（如 "文件大小超过 5MB"），用于 details
    """
    return AppException(
        ErrorCode.INVALID_AUDIO_001,
        details={"reason": reason} if reason else None,
    )


def asr_internal_error() -> AppException:
    """ASR 服务内部异常"""
    return AppException(ErrorCode.ASR_001)


def asr_unavailable() -> AppException:
    """ASR 服务不可用（额度耗尽/服务不可用）"""
    return AppException(ErrorCode.ASR_002)
