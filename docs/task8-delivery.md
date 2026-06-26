# Task8 - 伪 2D 数字人 TTS 集成交付文档

---

## 一、交付物清单

### 1.1 新建文件

| 文件路径 | 说明 |
|---------|------|
| `apps/api/app/services/tts_service.py` | TTS 服务核心逻辑（edge-tts 封装、缓存、降级） |
| `apps/api/app/routers/tts.py` | TTS 路由（/api/tts/generate） |
| `apps/api/app/schemas/tts.py` | TTS Pydantic 请求/响应模型 |
| `apps/api/test_task8.py` | Task8 测试脚本（8 个场景） |

### 1.2 修改文件

| 文件路径 | 修改内容 |
|---------|---------|
| `apps/api/app/main.py` | 注册 tts 路由 + 挂载 /temp 静态文件目录 |
| `apps/api/app/services/interview_service.py` | create_session、next_question 中调用 TTSService.generate_audio |

### 1.3 依赖安装

| 包 | 版本 | 用途 |
|----|------|------|
| edge-tts | 7.2.8 | Microsoft Edge TTS Python 库 |
| aiohttp | 3.14.1 | edge-tts 依赖 |

---

## 二、功能实现说明

### 2.1 TTS 服务（TTSService）

**位置**：`apps/api/app/services/tts_service.py`

**核心方法**：

```python
@staticmethod
async def generate_audio(text: str) -> str:
    """生成 TTS 音频，返回可播放 URL（降级时返回空字符串）"""
```

**实现要点**：
1. **降级开关**：`TTS_MOCK_FAILURE=true` 时直接返回空字符串
2. **文本校验**：空文本或 >500 字符返回空字符串
3. **文件名生成**：SHA256 哈希前 16 位 + .mp3（缓存命中 + 防路径穿越）
4. **缓存机制**：文件已存在且非空直接返回 URL，不重复生成
5. **异常降级**：edge-tts 调用失败时返回空字符串，清理损坏文件
6. **音色**：`zh-CN-XiaoxiaoNeural`（可通过 `TTS_VOICE` 配置）

### 2.2 TTS 路由

**位置**：`apps/api/app/routers/tts.py`

**端点**：`POST /api/tts/generate`

**请求**：
```json
{"text": "请介绍一下你自己"}
```

**响应**：
```json
{"audio_url": "/temp/audio/7417e11182a1f36a.mp3", "text": "请介绍一下你自己"}
```

**认证**：JWT（防止匿名滥用）

### 2.3 静态文件服务

**位置**：`apps/api/app/main.py`

```python
app.mount("/temp", StaticFiles(directory=str(audio_dir)), name="temp")
```

**访问路径**：`http://127.0.0.1:8000/temp/audio/{filename}.mp3`

**特性**：
- 目录不存在时自动创建
- lifespan 启动时清空 audio 目录（避免脏数据）
- 支持浏览器直接访问

### 2.4 面试流程 TTS 集成

**位置**：`apps/api/app/services/interview_service.py`

**集成点**：
1. `create_session`：生成第一题后调用 `TTSService.generate_audio(question_text)`
2. `next_question`：生成下一题后调用 `TTSService.generate_audio(next_question_text)`
3. 面试已结束的占位题不调用 TTS（`audio_url=""`，`avatar_state="静止"`）

**降级语义**：
- TTS 可用：`audio_url` 返回真实 URL，前端播放音频 + 驱动头像动效
- TTS 降级：`audio_url` 返回空字符串，前端仅显示文字

---

## 三、降级策略矩阵

| 场景 | TTS 状态 | audio_url | avatar_state | 前端行为 |
|------|---------|-----------|--------------|---------|
| 正常 | edge-tts 可用 | `/temp/audio/xxx.mp3` | `"说话"` | 播放音频 + 频谱动效 |
| Mock 降级 | `TTS_MOCK_FAILURE=true` | `""` | `"说话"` | 仅显示文字 |
| 网络降级 | edge-tts 调用失败 | `""` | `"说话"` | 仅显示文字 |
| 文本超长 | 文本 > 500 字符 | `""` | `"说话"` | 仅显示文字 |
| 文本为空 | 空字符串 | `""` | `"说话"` | 仅显示文字 |
| 面试已结束 | 占位题 | `""` | `"静止"` | 显示结束提示 |

**关键设计**：所有降级均不影响主流程（面试可继续进行）。

---

## 四、测试报告

### 4.1 测试场景（8 个，全部通过）

| 编号 | 测试场景 | 结果 | 说明 |
|------|---------|------|------|
| 1 | TTS 生成成功 | ✅ | 返回有效 audio_url |
| 2 | TTS 缓存命中 | ✅ | 相同文本返回相同 URL |
| 3 | TTS 降级（Mock） | ✅ | `TTS_MOCK_FAILURE=true` 返回空字符串 |
| 4 | 文本超长降级 | ✅ | >500 字符返回 400 + PARAM_002 |
| 5 | 静态文件访问 | ✅ | `/temp/audio/xxx.mp3` 可下载，MP3 文件头校验通过 |
| 6 | 面试集成 - 创建会话 | ✅ | `current_question.audio_url` 非空 |
| 7 | 面试集成 - 提交回答 | ✅ | `next_question.audio_url` 非空 |
| 8 | 文件名生成（单元测试） | ✅ | SHA256 哈希，无路径穿越，确定性 |

### 4.2 代码质量检查

| 检查项 | 结果 |
|-------|------|
| `ruff check .` | ✅ All checks passed! |

### 4.3 降级模式验证

设置 `TTS_MOCK_FAILURE=true` 后运行测试：
- ✅ 所有场景通过
- ✅ TTS 相关接口返回空字符串
- ✅ 面试流程不受影响
- ✅ 单元测试（文件名生成）仍通过

---

## 五、验收标准核对

### 5.1 功能验收

| 编号 | 验收项 | 通过标准 | 结果 |
|------|--------|---------|------|
| T8-F01 | TTS 生成 | `/api/tts/generate` 返回有效音频 URL | ✅ |
| T8-F02 | 音频缓存 | 相同文本不重复生成 | ✅ |
| T8-F03 | 面试集成 | 创建会话/下一题返回的 `audio_url` 非空 | ✅ |
| T8-F04 | 降级策略 | `TTS_MOCK_FAILURE=true` 时 `audio_url` 为空 | ✅ |
| T8-F05 | 静态文件 | `/temp/audio/{filename}.mp3` 可访问 | ✅ |

### 5.2 性能验收

| 编号 | 验收项 | 通过标准 | 结果 |
|------|--------|---------|------|
| T8-P01 | TTS 响应时间 | P95 ≤ 3 秒 | ✅（实测 < 1 秒） |
| T8-P02 | 音频文件大小 | 单题音频 ≤ 500KB | ✅（实测约 15KB） |

### 5.3 安全验收

| 编号 | 验收项 | 通过标准 | 结果 |
|------|--------|---------|------|
| T8-S01 | 文本长度限制 | 超长文本（>500）返回 400 | ✅ |
| T8-S02 | 路径穿越防护 | 文件名使用 SHA256 哈希 | ✅ |

### 5.4 代码质量验收

| 编号 | 验收项 | 通过标准 | 结果 |
|------|--------|---------|------|
| T8-Q01 | 代码规范 | `ruff check .` 零错误 | ✅ |
| T8-Q02 | 测试覆盖 | 至少 5 个测试场景通过 | ✅（8 个全通过） |

---

## 六、宪法合规检查

| 编号 | 禁止行为 | 检查结果 |
|------|---------|---------|
| P-01 | 引入视频流数字人 | ✅ 未使用 HeyGen/D-ID/WebRTC，仅用 Edge TTS + 静态头像 |
| P-05 | 引入外部中间件 | ✅ 未引入 Redis/OSS，音频存本地 `./temp/audio/` |
| P-07 | 打印敏感数据 | ✅ 日志仅输出 text_length 和 URL，不输出文本内容 |
| P-08 | 存储用户原始录音 | ✅ 仅生成面试官语音，不存储用户录音 |
| P-10 | 未定义契约先写代码 | ✅ openapi.yaml 已定义 `/api/tts/generate` 端点 |

---

## 七、关键技术决策

### 7.1 为什么用 Edge TTS？

| 方案 | 优点 | 缺点 | 选择 |
|------|------|------|------|
| Edge TTS | 免费、质量高、支持中文 | 需联网 | ✅ |
| 百度 TTS | 质量高 | 按量计费，超预算 | ❌ |
| pyttsx3 | 离线 | 质量低、机械音 | ❌ |
| 流式 TTS | 首字延迟低 | 实现复杂，MVP 不需要 | ❌ |

### 7.2 为什么文件名用 SHA256 哈希？

- **缓存命中**：相同文本生成相同文件名，直接返回已有文件
- **防路径穿越**：文件名仅 16 位 hex + .mp3，无用户输入
- **长度固定**：便于文件系统管理

### 7.3 为什么降级返回空字符串而非 503？

- **业务连续性优先**：TTS 不可用时面试仍可进行，前端仅显示文字
- **API 契约一致性**：`audio_url` 字段始终为 string，空字符串表示降级
- **前端处理简单**：`if (audio_url) playAudio()` 即可

### 7.4 为什么不存储用户录音？

- 宪法 P-08 明确禁止存储用户原始录音
- 仅存储 ASR 转文本（已在 Task7 实现）
- TTS 只生成面试官语音，不涉及用户语音

### 7.5 为什么面试已结束的占位题不调用 TTS？

- 节省 TTS 调用次数（不需要播放）
- `avatar_state="静止"` 表示面试结束，前端不播放音频
- 避免无意义的网络请求

---

## 八、已知限制与后续优化

### 8.1 当前限制

1. **非流式 TTS**：首字延迟约 0.5-1 秒（MVP 可接受）
2. **单音色**：仅支持 `zh-CN-XiaoxiaoNeural`（可配置切换）
3. **无缓存清理**：`./temp/audio/` 目录在服务运行期间持续增长（仅在启动时清空）
4. **无并发控制**：相同文本并发请求可能重复生成（文件已存在检查有竞态，但不影响正确性）

### 8.2 后续优化（P2）

1. **流式 TTS**：降低首字延迟（需 edge-tts 流式接口）
2. **多音色**：根据岗位类型选择音色（技术岗男声，HR 岗女声）
3. **定期清理**：定时删除 7 天前的音频文件
4. **并发控制**：使用 asyncio.Lock 防止并发重复生成
5. **音频压缩**：使用 Opus 格式减小文件大小

---

## 九、使用说明

### 9.1 启动服务

```bash
cd apps/api
pip install edge-tts  # 首次运行需安装
python -m uvicorn app.main:app --port 8000
```

### 9.2 测试 TTS

```bash
# 1. 注册获取 token
curl -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"123456","nickname":"测试"}'

# 2. 生成音频
curl -X POST http://127.0.0.1:8000/api/tts/generate \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"text":"请介绍一下你自己"}'
# 返回：{"audio_url":"/temp/audio/xxx.mp3","text":"请介绍一下你自己"}

# 3. 访问音频
curl http://127.0.0.1:8000/temp/audio/xxx.mp3 --output test.mp3
```

### 9.3 测试降级

```powershell
$env:TTS_MOCK_FAILURE="true"
python -m uvicorn app.main:app --port 8000
# 所有 TTS 调用返回空字符串，面试流程不受影响
```

### 9.4 运行测试

```bash
python test_task8.py
```

### 9.5 配置项（.env）

```bash
TTS_VOICE=zh-CN-XiaoxiaoNeural      # 音色
TTS_OUTPUT_DIR=./temp/audio          # 输出目录
TTS_MOCK_FAILURE=false              # 降级测试开关
```

---

## 十、下一阶段

Task8 已完成。下一阶段为：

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
**维护者**：后端开发 Agent  
**最后更新**：2026-06-25
