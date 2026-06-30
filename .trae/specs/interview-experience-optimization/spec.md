# 面试体验优化改进方案

> **来源**：用户真机查验反馈的 5 项功能异常与体验问题
> **规范依从**：宪法 D-01（Requirement + 2 Scenario）/ D-02（GIVEN/WHEN/THEN）/ D-04（状态机）/ P-01（不做视频流数字人）/ P-08（不存储原始录音）/ 原则 4（零预算）
> **参考文档**：`原本需求.md`（原始 12 项需求）、`spec.md`（界面设计规范）、`tasks-next.md`（已完成的 Req-1~7）

---

## 一、问题分析

### 问题 1：状态指示器持续显示"思考中..."

**现象**：用户提交回答后，数字人状态栏（`span[data-role="status-text"]`）停留在"思考中..."（琥珀色），不切回 speaking 或 idle。

**根因链**：
1. 前端 `InterviewPage.handleSubmit` 调用 `setAvatarStatus('thinking')` 后等待 `nextQuestion()` 返回
2. 后端 `InterviewService.next_question` 同步串行调用 3 个 DeepSeek 链路：
   - `DeepSeekService.evaluate_answer`（评分，interview_service.py:256）
   - `DeepSeekService.generate_follow_up`（追问生成，:513）
   - `DeepSeekService.generate_question`（新题生成，:545）
3. 任一 DeepSeek 调用卡住（API Key 无效 / 网络波动 / 服务降级），整个请求阻塞
4. 前端 `api.ts` 未设置客户端超时，axios 默认无限等待 → thinking 态无限期停留
5. 虽然后端有"DeepSeek 超时 → 题库兜底"降级策略，但若 DeepSeek 不超时只是慢（如 30s），降级不触发

**证据**：
- [interview_service.py:256](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/interview_service.py#L256) `ai_quality_score = await DeepSeekService.evaluate_answer(...)`
- [InterviewPage.tsx:228](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/InterviewPage.tsx#L228) `setAvatarStatus('thinking')` 后无超时保护

---

### 问题 2：麦克风语音转文字无效

**现象**：用户点击麦克风按钮（`button[data-role="microphone-toggle"]`）激活后说话，回答输入框无文本回填，Toast 提示"未识别到有效语音"。

**根因链**：
1. 前端链路完整：`useMicrophone` → `useVad`（RMS 双阈值检测）→ `useAudioRecorder`（MediaRecorder 采集）→ `asrService.transcribeAudio`（POST `/api/interview/asr`）
2. **后端 ASR 服务为 Mock 模式**（`asr_service.py:36-37`）：
   ```python
   _MOCK_TEXT = "（语音识别服务未启用，请使用文本输入）"
   _MOCK_CONFIDENCE = 0.0
   ```
3. 前端 `InterviewRoom.tsx:191` 判定 `confidence < 0.5` 为识别失败 → 触发 Req-4 失败提示
4. 用户感知：麦克风能开能关，但永远识别失败

**证据**：
- [asr_service.py:36](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/asr_service.py#L36) Mock 固定返回 confidence=0.0
- [InterviewRoom.tsx:191](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/InterviewRoom.tsx#L191) `if (!result.text || result.confidence < 0.5)`

---

### 问题 3：数字人不主动读题

**现象**：数字人头像（`img[data-role="avatar-image"]`）静态展示，不主动播放题目语音，用户需手动点击"点击播放提问"按钮。

**根因链**：
1. `DigitalHuman` 通过 `useAudioAnalyser({ audioUrl })` 播放 TTS 音频
2. 浏览器 autoplay policy：首次音频播放必须由用户手势触发
3. `DigitalHuman.tsx:267-279` 检测到 autoplay 拦截，显示"点击播放提问"覆盖按钮
4. 用户期望：进入面试舱即自动听到数字人读题（符合真实面试官角色）
5. 次要原因：若 TTS 服务降级（`audio_url` 为空），数字人完全静默

**证据**：
- [DigitalHuman.tsx:267](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/DigitalHuman.tsx#L267) `needsActivation` 时显示激活按钮
- [InterviewPage.tsx:193](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/InterviewPage.tsx#L193) `setAvatarStatus(inferAvatarStatus(initialQuestion))` 依赖 audio_url 推断状态

---

### 问题 4：取消按钮无返回主页面选项

**现象**：面试中点击"返回"或"结束面试"弹出 AlertDialog，点击"取消"按钮仅关闭对话框，用户仍停留在面试舱，无明确的返回主页面路径。

**根因链**：
1. `InterviewRoom.tsx:295-298` `handleBack` 打开 AlertDialog
2. `InterviewRoom.tsx:610` `AlertDialogCancel` 仅 `onOpenChange(false)`，无导航逻辑
3. 当前对话框语义：标题"结束面试?"，按钮"取消 / 确认结束"
4. 用户认知偏差：期望"取消"= 取消面试并返回，实际"取消"= 取消结束操作继续答题
5. 缺少第三个选项："稍后继续"（返回岗位列表）

**证据**：
- [InterviewRoom.tsx:610](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/InterviewRoom.tsx#L610) `<AlertDialogCancel>取消</AlertDialogCancel>` 无 onClick

---

### 问题 5：数字人表现死板

**现象**：数字人仅有静态头像 + 基础 CSS 动画（scaleY 缩放/rotateX 倾斜/grayscale 灰度），缺乏表情变化、口型同步、眨眼、手势等生动元素。

**根因链**：
1. 伪 2D 方案（宪法 P-01）：单张 SVG 静态头像 + CSS transform/filter 动画
2. 当前动效集（`DigitalHuman.tsx:122-163`）：
   - speaking：`scaleY(rms)` 整体缩放（RMS 驱动）
   - thinking：`opacity 0.85 + grayscale(20%) + 摆动 ±2°`
   - listening：`rotateX(5deg)` 头部前倾
   - idle：呼吸灯（opacity 0.8↔1.0）
   - ended：`grayscale(100%) + opacity 0.6`
3. 缺失：眨眼、口型同步、表情切换、过渡微动效、状态切换转场

**证据**：
- [DigitalHuman.tsx:134](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/DigitalHuman.tsx#L134) `switch (status)` 仅 5 种 transform/filter
- [digital-human-config.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/digital-human-config.ts) 无表情/口型配置

---

## 二、改进措施与技术实现路径

### 优先级矩阵

| Requirement | 优先级 | 理由 | 依赖 |
|-------------|--------|------|------|
| Opt-1 thinking 态超时保护 | **P0** | 阻断核心流程，用户无法继续面试 | 无 |
| Opt-2 取消按钮导航 | **P0** | 阻断退出流程，用户体验断点 | 无 |
| Opt-3 数字人主动读题 | **P1** | 核心场景体验，真实面试官角色 | Opt-1 |
| Opt-4 ASR 真实集成 | **P1** | 语音面试核心功能（需求 4） | 无 |
| Opt-5 数字人动效丰富 | **P2** | 体验提升，非阻断 | Opt-3 |

---

### Requirement: Opt-1 thinking 态超时保护与状态恢复

系统 SHALL 在 thinking 态设置客户端超时保护，超时后自动恢复至可操作状态，并提供重试入口，避免无限期停留在"思考中"。

#### 技术实现路径

**前端（`InterviewPage.tsx`）**：
1. 新增 `THINKING_TIMEOUT_MS = 15000`（15 秒，覆盖正常 DeepSeek 响应 + 降级）
2. `handleSubmit` 中 `setAvatarStatus('thinking')` 后启动 setTimeout：
   ```typescript
   const thinkingTimer = setTimeout(() => {
     if (mountedRef.current && avatarStatus === 'thinking') {
       setAvatarStatus('idle')  // 恢复可操作态
       toast.warning('AI 响应超时，请重试提交或结束面试')
     }
   }, THINKING_TIMEOUT_MS)
   ```
3. nextQuestion resolve/reject 时 `clearTimeout(thinkingTimer)`
4. `handleEnd` 同理添加超时保护

**后端（`ai_service.py`）**：
1. 确认 DeepSeek 调用是否已设置 `asyncio.wait_for(timeout=10)`
2. 若无，为 `evaluate_answer / generate_follow_up / generate_question` 各加 10s 超时
3. 超时后抛出 `AppException(SERVER_002)`，由 `next_question` 降级为题库抽题

#### Scenario: thinking 态超时恢复
- **GIVEN** 用户提交回答，`avatarStatus` 切换为 'thinking'
- **WHEN** 15 秒内 `nextQuestion` 未返回（DeepSeek 卡死）
- **THEN** `avatarStatus` 自动恢复为 'idle'，Toast 提示"AI 响应超时，请重试提交或结束面试"，提交按钮重新可用，用户可继续操作

#### Scenario: 正常响应不触发超时
- **GIVEN** 用户提交回答，`avatarStatus` 切换为 'thinking'
- **WHEN** `nextQuestion` 在 15 秒内返回（含降级情况）
- **THEN** 超时定时器被清除，正常流程继续（切 speaking 或显示降级弹窗），无超时 Toast

#### 预期效果
- thinking 态最长停留 15 秒，不会无限卡死
- 用户始终有可操作的退出路径（重试 / 结束面试）

#### 测试方法
1. 单元测试：mock `nextQuestion` 延迟 20s，断言 15s 时 `avatarStatus === 'idle'`
2. E2E：DevTools Network throttling 设为 Slow 3G，提交回答后观察 15s 是否恢复
3. 手动：断网后提交回答，观察是否 15s 恢复 + Toast 提示

---

### Requirement: Opt-2 取消按钮导航与对话框语义重构

系统 SHALL 重构结束面试确认对话框，提供三选项语义明确的操作，并在取消面试时导航至主页面。

#### 技术实现路径

**`InterviewRoom.tsx`**：
1. AlertDialog 新增第三个按钮"稍后继续"（导航至 `/positions`）
2. 按钮语义重构：
   - `继续答题`（原"取消"）：关闭对话框，继续当前面试
   - `稍后继续`：导航至 `/positions`，会话保留为"进行中"（用户可在面试记录中恢复）
   - `确认结束`：触发 `onEnd()`，生成评分
3. 新增 `onExitToInterview` prop，由 InterviewPage 实现导航：
   ```typescript
   function handleExitToInterview() {
     navigate('/positions')
   }
   ```
4. 顶部"返回"按钮直接触发"稍后继续"逻辑（不弹对话框，但 toast 提示"面试已暂存，可在记录中继续"）

#### Scenario: 取消并返回主页面
- **GIVEN** 用户在面试舱中，点击"返回"按钮
- **WHEN** 弹出对话框，用户点击"稍后继续"
- **THEN** 导航至 `/positions`，Toast 提示"面试已暂存，可在面试记录中继续"，会话状态保持"进行中"

#### Scenario: 继续答题
- **GIVEN** 用户在面试舱中，点击"结束面试"按钮
- **WHEN** 弹出对话框，用户点击"继续答题"
- **THEN** 对话框关闭，用户停留在当前面试舱，题目与回答保持不变

#### 预期效果
- 用户始终有明确的退出路径，不会被困在面试舱
- 三选项语义清晰，无认知歧义

#### 测试方法
1. E2E：点击"返回" → 点击"稍后继续" → 断言 URL 为 `/positions`
2. E2E：点击"结束面试" → 点击"继续答题" → 断言对话框关闭且题目保持
3. 手动：三选项分别点击，观察行为

---

### Requirement: Opt-3 数字人主动读题（autoplay 解锁）

系统 SHALL 在用户首次交互后解锁音频播放，实现数字人主动播报题目，符合真实面试官角色定位。

#### 技术实现路径

**方案：首次交互解锁 + 后续自动播放**

1. **`DigitalHuman.tsx`** 新增 `autoplayUnlocked` 状态：
   ```typescript
   const [autoplayUnlocked, setAutoplayUnlocked] = useState(false)
   ```
2. 监听全局首次用户交互（click/touchend/keydown）：
   ```typescript
   useEffect(() => {
     if (autoplayUnlocked) return
     const unlock = () => {
       setAutoplayUnlocked(true)
       // 播放一个静音音频解锁 AudioContext
       const silentAudio = new Audio()
       silentAudio.src = 'data:audio/wav;base64,...'  // 1ms 静音
       silentAudio.play().then(() => silentAudio.remove())
     }
     window.addEventListener('click', unlock, { once: true })
     return () => window.removeEventListener('click', unlock)
   }, [autoplayUnlocked])
   ```
3. `needsActivation` 判断改为：`needsActivation && !autoplayUnlocked`
4. **进入面试舱时**：用户从岗位页点击"开始面试"本身就是用户手势，AudioContext 在该手势上下文中创建即可解锁
5. **`InterviewPage.tsx`**：首题加载后，若 `audio_url` 非空，立即 `setAvatarStatus('speaking')`（而非等待用户点击）

**降级方案**（TTS 不可用，audio_url 为空）：
- 数字人显示"播报中..."状态文案
- 题目文本以打字机效果逐字显示（模拟数字人"说话"）
- 2 秒后自动切 thinking 态

#### Scenario: 首次交互后自动读题
- **GIVEN** 用户从岗位页点击"开始面试"进入面试舱，首题 `audio_url` 非空
- **WHEN** 页面加载完成，`autoplayUnlocked === true`（手势已触发）
- **THEN** 数字人自动播放 TTS 音频，状态显示"播报中..."，题目文本同步展示，无需用户点击"播放"按钮

#### Scenario: TTS 降级打字机效果
- **GIVEN** 用户进入面试舱，首题 `audio_url` 为空（TTS 降级）
- **WHEN** 页面加载完成
- **THEN** 题目文本以打字机效果逐字显示（每字 50ms），数字人显示"播报中..."状态，2 秒后切 thinking 态

#### 预期效果
- 进入面试舱即自动听到数字人读题，无需手动点击
- TTS 降级时仍有"数字人在说话"的视觉反馈

#### 测试方法
1. E2E：从岗位页点击"开始面试" → 断言 2s 内 `data-current-state="speaking"`
2. 手动：Chrome DevTools → Application → Permissions → Sound 设为 Allow，进入面试舱观察是否自动播放
3. 降级测试：后端 TTS 服务关闭，观察打字机效果

---

### Requirement: Opt-4 ASR 真实集成（百度智能云免费层）

系统 SHALL 接入百度智能云 ASR 免费层（5 万次/日），实现真实语音转文字，保留 Mock 降级。

#### 技术实现路径

**后端（`asr_service.py`）**：
1. `.env` 新增配置：
   ```
   BAIDU_ASR_API_KEY=<用户申请的免费层 Key>
   BAIDU_ASR_SECRET_KEY=<用户申请的免费层 Secret>
   ASR_MOCK_FORCE=false
   ```
2. `AsrService.transcribe` 阶段 2 实现：
   ```python
   async def _baidu_transcribe(self, audio_data: bytes, content_type: str) -> AsrResult:
       # 1. 获取 access_token（缓存 25 天，TTL 30 天）
       # 2. 调用百度 ASR REST API：POST https://vop.baidu.com/server/api
       # 3. 参数：dev_pid=1537（普通话）、format=webm
       # 4. 解析响应：{"result": ["识别文本"], "err_no": 0}
       # 5. 错误处理：
       #    - err_no=3302 → ASR_002（额度耗尽，503）
       #    - err_no=其他 → ASR_001（内部异常，500）
   ```
3. access_token 缓存：进程内字典 + 过期时间戳（零预算，不引入 Redis — 宪法 P-05）
4. 音频格式转换：百度 ASR 要求 PCM/WAV，前端 webm 需用 `pydub` 或 `ffmpeg` 转码

**前端无需修改**（`asrService.ts` 契约不变）

#### Scenario: 真实 ASR 识别成功
- **GIVEN** 用户已配置 `BAIDU_ASR_API_KEY`，麦克风已激活
- **WHEN** 用户说"我使用 React 五年了"，VAD 检测说话结束
- **THEN** 后端返回 `{ text: "我使用 React 五年了", confidence: 0.92 }`，前端将文本填入回答输入区

#### Scenario: 百度 ASR 额度耗尽降级
- **GIVEN** 百度 ASR 免费额度用尽（err_no=3302）
- **WHEN** 用户语音输入
- **THEN** 后端返回 503（ASR_002），前端 Toast 提示"语音识别服务暂时不可用，请使用文字输入"

#### 预期效果
- 麦克风语音输入真正可用，识别准确率 ≥ 80%
- 额度耗尽时优雅降级，不阻塞用户

#### 测试方法
1. 单元测试：mock 百度 API 响应，验证 access_token 缓存与错误码映射
2. 集成测试：真实调用百度 ASR（需配置 Key），验证中文识别准确率
3. 降级测试：`ASR_MOCK_FORCE=true`，验证 Mock 降级路径

#### 零预算验证（宪法原则 4）
- 百度智能云 ASR 免费层：5 万次/日，无需信用卡，无按量计费
- 项目日活预估 < 100 人，每人 < 50 次语音输入 → 峰值 5000 次/日，远低于免费额度

---

### Requirement: Opt-5 数字人动效丰富（伪 2D 增强）

系统 SHALL 在伪 2D 方案约束下（宪法 P-01），通过多表情头像、眨眼动画、口型同步、状态转场动效，提升数字人生动度。

#### 技术实现路径

**方案 1：多表情 SVG 头像切换**（推荐，零成本）：
1. 准备 5 套表情 SVG（idle/speaking/thinking/listening/ended）：
   - idle：中性微笑
   - speaking：张嘴微笑 + 下巴微动
   - thinking：眯眼思考 + 单眉上扬
   - listening：侧耳倾听 + 头部微倾
   - ended：闭眼平和
2. `DigitalHuman.tsx` 根据 `status` 切换 `AVATAR_SRC`：
   ```typescript
   const AVATAR_MAP: Record<DigitalHumanStatus, string> = {
     idle: '/avatar/interviewer-idle.svg',
     speaking: '/avatar/interviewer-speaking.svg',
     thinking: '/avatar/interviewer-thinking.svg',
     listening: '/avatar/interviewer-listening.svg',
     ended: '/avatar/interviewer-ended.svg',
   }
   ```
3. 切换时添加 `crossfade` 过渡（opacity 200ms）

**方案 2：眨眼动画**（CSS 实现）：
1. 在头像上叠加一个 `::after` 伪元素或独立 div 作为"眼睑"
2. idle 态每 4 秒触发一次眨眼（`scaleY(0.1)` 150ms → `scaleY(1)` 150ms）
3. speaking 态跟随 RMS 音量频率眨眼（每 2 秒一次）

**方案 3：口型同步增强**：
1. speaking 态除整体 `scaleY` 外，叠加嘴部区域的 `scaleY` 动画（局部缩放）
2. 使用 CSS `clip-path` 圈定嘴部区域，单独应用 RMS 驱动的 `scaleY`

**方案 4：状态切换转场**：
1. 状态切换时添加"过渡动效"（如 speaking→thinking 时头像轻微抖动）
2. 使用 `framer-motion` 的 `AnimatePresence` 或 CSS keyframes

#### Scenario: 状态切换表情联动
- **GIVEN** 数字人处于 speaking 态（张嘴微笑表情）
- **WHEN** TTS 播放结束，状态切换为 thinking
- **THEN** 头像 crossfade 切换为"眯眼思考"表情（200ms 过渡），同时摆动动画启动，无突兀跳变

#### Scenario: 眨眼动画
- **GIVEN** 数字人处于 idle 态（待机）
- **WHEN** 每 4 秒触发一次
- **THEN** 眼睑区域 `scaleY(0.1)` 150ms 后恢复 `scaleY(1)`，模拟自然眨眼，增强生命感

#### 预期效果
- 数字人不再"死板"，5 种状态有 5 种表情
- 眨眼动画让 idle 态有生命感
- 口型同步增强让 speaking 态更真实

#### 测试方法
1. 视觉验证：5 种状态分别截图，确认表情差异
2. E2E：状态切换时断言 `img[src]` 变化
3. 性能：眨眼动画不影响主线程（Chrome Performance 面板检查）

#### 宪法合规
- ✅ P-01：仍是伪 2D 方案（静态 SVG + CSS 动画），无视频流
- ✅ 原则 4：SVG 为自行绘制或免费素材，零成本

---

## 三、与原始需求对齐分析

| 原始需求（原本需求.md） | 当前问题 | 改进项 |
|------------------------|---------|--------|
| 需求 4：模拟面试"用户文字/**语音**回答" | 麦克风语音转文字无效（Mock） | Opt-4 ASR 真实集成 |
| 需求 11：大语言模型扮演**真实面试官角色** | 数字人不主动读题、死板 | Opt-3 主动读题 + Opt-5 动效丰富 |
| 需求 11：**多轮追问**与情境模拟 | thinking 态卡死阻断多轮流程 | Opt-1 超时保护 |
| 需求 6：面试记录**查询**与回放 | 取消按钮无返回，用户被困 | Opt-2 导航重构 |

---

## 四、宪法合规检查

| 宪法条款 | 合规状态 | 说明 |
|---------|---------|------|
| P-01 不做视频流数字人 | ✅ | Opt-5 仍是伪 2D（SVG + CSS） |
| P-05 不引入 Redis/OSS | ✅ | Opt-4 access_token 缓存用进程内字典 |
| P-07 日志脱敏 | ✅ | Opt-4 不记录音频内容，仅记录大小 |
| P-08 不存储原始录音 | ✅ | Opt-4 音频 bytes 内存处理不落盘 |
| P-10 契约优先 | ✅ | Opt-4 不改契约，仅实现阶段 2 |
| 原则 4 零预算 | ✅ | 百度 ASR 免费层 5 万次/日，无信用卡 |
| D-01 Requirement + 2 Scenario | ✅ | 5 个 Requirement 各含 2 Scenario |
| D-04 状态机设计 | ✅ | Opt-1 扩展状态机超时转移 |

---

## 五、实施建议

### 阶段 1（P0，立即修复）
1. Opt-1 thinking 态超时保护（前端 15s 超时 + 后端 DeepSeek 10s 超时）
2. Opt-2 取消按钮导航重构（三选项对话框）

### 阶段 2（P1，核心体验）
3. Opt-3 数字人主动读题（autoplay 解锁）
4. Opt-4 ASR 真实集成（需用户申请百度智能云免费 Key）

### 阶段 3（P2，体验提升）
5. Opt-5 数字人动效丰富（多表情 SVG + 眨眼 + 口型同步）

### 前置准备
- 用户需在百度智能云控制台申请 ASR 免费层 API Key（Opt-4 前置）
- 用户需准备/绘制 5 套表情 SVG 头像（Opt-5 前置，可先用免费素材库如 unDraw）

---

## 变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-28 | v1.0 | 初始创建：5 项问题分析 + 5 个 Requirement + 10 个 Scenario | 资深软件系统设计与分析设计师 |
