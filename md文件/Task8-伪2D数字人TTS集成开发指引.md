# Task8 - 伪 2D 数字人面试官 TTS 集成开发指引

> **AI 开发前必读**：本文档是 Task8 的开发真源，开发前必须完整阅读并遵守所有约束。

---

## 一、阶段目标

**Task8 核心目标**：集成 Edge TTS 生成面试官语音，实现伪 2D 数字人面试官的音频驱动动效。

**具体交付物**：
1. 完善 `/api/tts/generate` 端点，实现文本转语音并返回可播放 URL
2. 集成 TTS 到面试流程，`QuestionWithAudio.audio_url` 返回真实音频 URL
3. 完善 `avatar_state` 状态机（说话/思考/静止）
4. 提供前端音频驱动动效的数据接口（Web 端 AnalyserNode 频谱，小程序端音量回调）

**不做**（宪法禁止或 MVP 不需要）：
- ❌ 视频流数字人（HeyGen/D-ID/WebRTC）— 宪法 P-01 禁止
- ❌ 流式 TTS（首字延迟优化）— MVP 不需要
- ❌ 语音克隆 / 多音色训练 — MVP 不需要
- ❌ 存储用户原始录音 — 宪法 P-08 禁止

---

## 二、当前任务清单

### Task8.1: TTS 服务实现（P0）

**目标**：实现 `TTSService` 和 `/api/tts/generate` 端点

**关键文件**：
- `apps/api/app/services/tts_service.py` — TTS 服务核心逻辑
- `apps/api/app/routers/tts.py` — TTS 路由
- `apps/api/app/core/config.py` — TTS 配置（已存在）

**实现要点**：
1. 使用 `edge-tts` 库生成音频
2. 音频文件保存到 `./temp/audio/`（配置项 `TTS_OUTPUT_DIR`）
3. 返回相对 URL：`/temp/audio/{filename}.mp3`
4. 文件名使用 SHA256 哈希（避免重复生成）
5. 降级策略：`TTS_MOCK_FAILURE=true` 或 edge-tts 失败时返回空字符串
6. 文本长度限制：≤ 500 字符（防止超长文本）

**代码骨架**：
```python
# tts_service.py
import hashlib
import os
from pathlib import Path
import edge_tts
from app.core.config import settings

class TTSService:
    @staticmethod
    async def generate_audio(text: str) -> str:
        """生成 TTS 音频，返回 URL（降级时返回空字符串）"""
        if settings.TTS_MOCK_FAILURE:
            return ""
        
        if not text or len(text) > 500:
            return ""
        
        # 生成文件名（SHA256 哈希）
        filename = hashlib.sha256(text.encode()).hexdigest()[:16] + ".mp3"
        output_dir = Path(settings.TTS_OUTPUT_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)
        file_path = output_dir / filename
        
        # 文件已存在则直接返回
        if file_path.exists():
            return f"/temp/audio/{filename}"
        
        try:
            # 调用 edge-tts
            communicate = edge_tts.Communicate(text, settings.TTS_VOICE)
            await communicate.save(str(file_path))
            return f"/temp/audio/{filename}"
        except Exception as e:
            # 降级：返回空字符串
            return ""
```

```python
# tts.py router
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from app.core.dependencies import CurrentUser, get_current_user
from app.services.tts_service import TTSService

router = APIRouter(prefix="/api/tts", tags=["tts"])

class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)

class TTSResponse(BaseModel):
    audio_url: str
    text: str

@router.post("/generate", response_model=TTSResponse)
async def generate_tts(
    request: TTSRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    audio_url = await TTSService.generate_audio(request.text)
    return TTSResponse(audio_url=audio_url, text=request.text)
```

**验收标准**：
- ✅ `ruff check .` 零错误
- ✅ `/api/tts/generate` 返回有效音频 URL
- ✅ 相同文本不重复生成（文件已存在直接返回）
- ✅ `TTS_MOCK_FAILURE=true` 时返回空字符串
- ✅ 文本超长（>500）返回空字符串

---

### Task8.2: 集成 TTS 到面试流程（P0）

**目标**：`InterviewService` 生成题目时调用 TTS，填充 `audio_url`

**关键文件**：
- `apps/api/app/services/interview_service.py` — 集成 TTS 调用
- `apps/api/app/services/ai_service.py` — AI 生成题目后调用 TTS
- `apps/api/app/schemas/interview.py` — `QuestionWithAudio` 模型

**实现要点**：
1. `create_session` 生成第一题时调用 `TTSService.generate_audio(question_text)`
2. `next_question` 生成下一题/追问时调用 `TTSService.generate_audio(question_text)`
3. TTS 失败时 `audio_url` 返回空字符串（降级语义）
4. `avatar_state` 默认返回 `"说话"`（前端根据 audio_url 是否为空判断是否播放）

**代码修改**：
```python
# interview_service.py - create_session 方法
async def create_session(...):
    # ... 生成第一题逻辑 ...
    
    # 调用 TTS 生成音频
    from app.services.tts_service import TTSService
    audio_url = await TTSService.generate_audio(question_text)
    
    first_question = QuestionWithAudio(
        question_id=question.id,
        question_text=question_text,
        audio_url=audio_url,  # 真实 URL 或空字符串
        avatar_state="说话",
        source=source,
    )
    
    # ... 后续逻辑 ...
```

```python
# interview_service.py - next_question 方法
async def next_question(...):
    # ... 生成下一题/追问逻辑 ...
    
    # 调用 TTS 生成音频
    from app.services.tts_service import TTSService
    audio_url = await TTSService.generate_audio(question_text)
    
    next_question = QuestionWithAudio(
        question_id=next_question_id,
        question_text=question_text,
        audio_url=audio_url,
        avatar_state="说话",
        source=source,
    )
    
    # ... 后续逻辑 ...
```

**验收标准**：
- ✅ 创建会话返回的 `current_question.audio_url` 非空（TTS 可用时）
- ✅ 提交回答后返回的 `next_question.audio_url` 非空（TTS 可用时）
- ✅ TTS 降级时 `audio_url` 为空字符串，不影响面试流程
- ✅ `ruff check .` 零错误

---

### Task8.3: 静态文件服务配置（P0）

**目标**：FastAPI 挂载 `/temp/audio/` 目录，使音频 URL 可访问

**关键文件**：
- `apps/api/app/main.py` — 挂载静态文件

**实现要点**：
```python
# main.py
from fastapi.staticfiles import StaticFiles
from pathlib import Path

@asynccontextmanager
async def lifespan(app: FastAPI):
    # ... 现有启动逻辑 ...
    yield

# 挂载静态文件目录
app.mount("/temp", StaticFiles(directory="./temp"), name="temp")
```

**验收标准**：
- ✅ 访问 `http://127.0.0.1:8000/temp/audio/{filename}.mp3` 可下载音频
- ✅ 目录不存在时自动创建

---

### Task8.4: avatar_state 状态机完善（P1）

**目标**：根据音频播放状态返回不同的 `avatar_state`

**当前状态**：`avatar_state` 固定返回 `"说话"`

**设计**：
- `"说话"` — 音频正在播放（前端根据 audio_url 是否非空判断）
- `"思考"` — 用户正在回答（前端提交回答后切换）
- `"静止"` — 面试未开始或已结束

**实现要点**：
- 后端不维护状态，由前端根据交互逻辑切换
- 后端只返回 `"说话"`（表示题目已准备好，可以播放）
- 前端逻辑：
  - 收到题目 → 播放音频 → `avatar_state = "说话"`
  - 用户开始回答 → `avatar_state = "思考"`
  - 面试结束 → `avatar_state = "静止"`

**验收标准**：
- ✅ 后端返回的 `avatar_state` 始终为 `"说话"`
- ✅ 前端文档说明状态切换逻辑

---

## 三、禁止事项（宪法合规检查）

| 编号 | 禁止行为 | 本任务检查点 |
|------|---------|------------|
| P-01 | 引入视频流数字人 | ✅ 不使用 HeyGen/D-ID/WebRTC，仅用 Edge TTS + 静态头像 |
| P-05 | 引入外部中间件 | ✅ 不引入 Redis/OSS，音频存本地 `./temp/audio/` |
| P-07 | 打印敏感数据 | ✅ 日志不输出简历文本、用户回答 |
| P-08 | 存储用户原始录音 | ✅ 不存储用户语音，仅存储 ASR 转文本 |
| P-10 | 未定义契约先写代码 | ✅ openapi.yaml 已定义 `/api/tts/generate` |

---

## 四、验收标准（可验证）

### 4.1 功能验收

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| T8-F01 | TTS 生成 | `/api/tts/generate` 返回有效音频 URL | 手动测试 |
| T8-F02 | 音频缓存 | 相同文本不重复生成 | 检查 `./temp/audio/` 目录 |
| T8-F03 | 面试集成 | 创建会话/下一题返回的 `audio_url` 非空 | 集成测试 |
| T8-F04 | 降级策略 | `TTS_MOCK_FAILURE=true` 时 `audio_url` 为空 | 手动测试 |
| T8-F05 | 静态文件 | `/temp/audio/{filename}.mp3` 可访问 | 浏览器访问 |

### 4.2 性能验收

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| T8-P01 | TTS 响应时间 | P95 ≤ 3 秒（含网络） | 性能测试 |
| T8-P02 | 音频文件大小 | 单题音频 ≤ 500KB | 手动检查 |

### 4.3 安全验收

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| T8-S01 | 文本长度限制 | 超长文本（>500）返回空字符串 | 手动测试 |
| T8-S02 | 路径穿越防护 | 文件名使用 SHA256 哈希，不含用户输入 | 代码审查 |

### 4.4 代码质量验收

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| T8-Q01 | 代码规范 | `ruff check .` 零错误 | 自动化检查 |
| T8-Q02 | 测试覆盖 | 至少 5 个测试场景通过 | 自动化测试 |

---

## 五、技术实现细节

### 5.1 Edge TTS 调用

```python
import edge_tts

async def generate_audio(text: str, voice: str = "zh-CN-XiaoxiaoNeural") -> str:
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save("output.mp3")
```

**音色选择**：
- `zh-CN-XiaoxiaoNeural` — 女声，温柔（默认）
- `zh-CN-YunxiNeural` — 男声，专业
- 配置项：`TTS_VOICE`（可在 `.env` 中修改）

### 5.2 文件名生成策略

```python
import hashlib

def generate_filename(text: str) -> str:
    """使用 SHA256 哈希生成文件名（避免重复生成）"""
    hash_value = hashlib.sha256(text.encode()).hexdigest()[:16]
    return f"{hash_value}.mp3"
```

**优点**：
- 相同文本不重复生成（节省资源）
- 文件名无特殊字符（避免路径穿越）
- 长度固定（16 字符 + .mp3）

### 5.3 降级策略矩阵

| 场景 | TTS 状态 | audio_url | avatar_state | 前端行为 |
|------|---------|-----------|--------------|---------|
| 正常 | 可用 | `/temp/audio/xxx.mp3` | `"说话"` | 播放音频 + 动效 |
| 降级 | 不可用 | `""` | `"说话"` | 仅显示文字 |
| Mock | 测试开关 | `""` | `"说话"` | 仅显示文字 |

### 5.4 前端动效接口

**Web 端**（AnalyserNode 频谱驱动）：
```javascript
const audio = new Audio(audio_url);
const audioContext = new AudioContext();
const analyser = audioContext.createAnalyser();
const source = audioContext.createMediaElementSource(audio);
source.connect(analyser);
analyser.connect(audioContext.destination);

// 获取频谱数据
const dataArray = new Uint8Array(analyser.frequencyBinCount);
analyser.getByteFrequencyData(dataArray);

// 驱动头像唇部缩放
const scale = 1 + (dataArray[0] / 255) * 0.2; // 0.8-1.2 倍
avatar.style.transform = `scale(${scale})`;
```

**小程序端**（录音音量回调）：
```javascript
const innerAudioContext = wx.createInnerAudioContext();
innerAudioContext.src = audio_url;

innerAudioContext.onPlay(() => {
  // 定时获取音量（小程序不支持实时频谱）
  setInterval(() => {
    // 模拟音量回调（实际需录音时获取）
    const volume = Math.random(); // 占位，实际需录音 API
    avatarScale = 1 + volume * 0.2;
  }, 100);
});
```

---

## 六、文件清单

### 6.1 新建文件

| 文件路径 | 说明 |
|---------|------|
| `apps/api/app/services/tts_service.py` | TTS 服务核心逻辑 |
| `apps/api/app/routers/tts.py` | TTS 路由 |
| `apps/api/test_task8.py` | Task8 测试脚本 |

### 6.2 修改文件

| 文件路径 | 修改内容 |
|---------|---------|
| `apps/api/app/main.py` | 挂载 `/temp` 静态文件目录 |
| `apps/api/app/services/interview_service.py` | 集成 TTS 调用（create_session、next_question） |
| `apps/api/app/schemas/interview.py` | 无需修改（已预留 audio_url、avatar_state） |
| `apps/api/app/core/config.py` | 无需修改（已存在 TTS 配置） |

### 6.3 配置文件

| 文件路径 | 配置项 |
|---------|-------|
| `.env` | `TTS_VOICE=zh-CN-XiaoxiaoNeural` |
| `.env` | `TTS_OUTPUT_DIR=./temp/audio` |
| `.env` | `TTS_MOCK_FAILURE=false` |

---

## 七、测试场景

### 7.1 集成测试

**场景 1：TTS 生成成功**
```bash
curl -X POST http://127.0.0.1:8000/api/tts/generate \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"text": "请介绍一下你自己"}'

# 期望：{"audio_url": "/temp/audio/xxx.mp3", "text": "请介绍一下你自己"}
```

**场景 2：TTS 降级（Mock 失败）**
```bash
$env:TTS_MOCK_FAILURE="true"
python -m uvicorn app.main:app --port 8000

curl -X POST http://127.0.0.1:8000/api/tts/generate \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"text": "请介绍一下你自己"}'

# 期望：{"audio_url": "", "text": "请介绍一下你自己"}
```

**场景 3：文本超长**
```bash
curl -X POST http://127.0.0.1:8000/api/tts/generate \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"text": "a" * 600}'

# 期望：{"audio_url": "", "text": "aaa..."}
```

**场景 4：面试集成**
```bash
# 创建会话
curl -X POST http://127.0.0.1:8000/api/interview/sessions \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"position_id": 1, "difficulty": 3}'

# 期望：current_question.audio_url 非空（TTS 可用时）
```

**场景 5：静态文件访问**
```bash
# 获取音频 URL 后访问
curl http://127.0.0.1:8000/temp/audio/xxx.mp3 --output test.mp3

# 期望：下载成功，文件可播放
```

### 7.2 单元测试

**场景 6：文件名生成**
```python
def test_filename_generation():
    text = "请介绍一下你自己"
    filename = generate_filename(text)
    assert len(filename) == 20  # 16 + 4 (.mp3)
    assert filename.endswith(".mp3")
    assert "/" not in filename  # 无路径穿越
```

**场景 7：缓存命中**
```python
async def test_cache_hit():
    text = "请介绍一下你自己"
    url1 = await TTSService.generate_audio(text)
    url2 = await TTSService.generate_audio(text)
    assert url1 == url2  # 相同 URL
```

---

## 八、关键技术决策

### 8.1 为什么用 Edge TTS 而不是其他方案？

| 方案 | 优点 | 缺点 | 选择 |
|------|------|------|------|
| Edge TTS | 免费、质量高、支持中文 | 需联网 | ✅ 选择 |
| 百度 TTS | 质量高 | 按量计费，超预算 | ❌ |
| pyttsx3 | 离线 | 质量低、机械音 | ❌ |
| 流式 TTS | 首字延迟低 | 实现复杂，MVP 不需要 | ❌ |

### 8.2 为什么文件名用 SHA256 哈希？

- **避免重复生成**：相同文本直接返回已有文件
- **安全性**：无用户输入，避免路径穿越
- **长度固定**：16 字符 + .mp3，便于管理

### 8.3 为什么不存储用户录音？

- 宪法 P-08 禁止存储用户原始录音
- 仅存储 ASR 转文本（已在 Task7 实现）
- TTS 只生成面试官语音，不存储用户语音

---

## 九、已知限制与后续优化

### 9.1 当前限制

1. **非流式 TTS**：首字延迟约 1-2 秒（MVP 可接受）
2. **单音色**：仅支持 `zh-CN-XiaoxiaoNeural`（可配置切换）
3. **无缓存清理**：`./temp/audio/` 目录会持续增长（部署时需定期清理）

### 9.2 后续优化（P2）

1. **流式 TTS**：降低首字延迟（需 edge-tts 支持）
2. **多音色**：根据岗位类型选择音色（技术岗男声，HR 岗女声）
3. **缓存清理**：定期删除 7 天前的音频文件
4. **音频压缩**：使用 Opus 格式减小文件大小

---

## 十、使用说明

### 10.1 启动服务

```bash
cd apps/api
pip install edge-tts
python -m uvicorn app.main:app --port 8000
```

### 10.2 测试 TTS

```bash
# 生成音频
curl -X POST http://127.0.0.1:8000/api/tts/generate \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"text": "请介绍一下你自己"}'

# 访问音频
curl http://127.0.0.1:8000/temp/audio/xxx.mp3 --output test.mp3
```

### 10.3 测试降级

```bash
$env:TTS_MOCK_FAILURE="true"
python -m uvicorn app.main:app --port 8000

# 创建会话，audio_url 应为空字符串
```

### 10.4 运行测试

```bash
python test_task8.py
```

---

## 十一、交付文档模板

完成后需创建 `docs/task8-delivery.md`，包含：

1. **交付物清单**：新建/修改文件列表
2. **功能实现说明**：每个 API 端点的功能描述
3. **降级策略矩阵**：TTS 可用/不可用时的行为
4. **测试报告**：测试场景 + 通过情况
5. **验收标准核对**：功能/性能/安全/代码质量
6. **关键技术决策**：为什么这样设计
7. **已知限制**：当前限制 + 后续优化
8. **使用说明**：启动、测试、降级测试

---

## 十二、下一步

Task8 完成后，下一阶段为：

**Task9: Web 端用户门户开发**
- React 框架搭建
- 面试流程页面（岗位选择 → 面试 → 结果）
- 数字人头像组件（AnalyserNode 频谱驱动）
- 面试记录列表

**Task10: 微信小程序开发**
- 原生小程序框架
- 面试流程页面
- 数字人头像组件（音量回调驱动）
- 语音输入（录音 → ASR → 提交）

---

**文档版本**：v1.0  
**创建日期**：2026-06-25  
**维护者**：架构师 Agent  
**最后更新**：2026-06-25
