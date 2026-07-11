# AI服务集成

<cite>
**本文档引用的文件**
- [ai_service.py](file://apps/api/app/services/ai_service.py)
- [industry_ai_service.py](file://apps/api/app/services/industry_ai_service.py)
- [config.py](file://apps/api/app/core/config.py)
- [prompts.py](file://apps/api/app/services/prompts.py)
- [interview.py](file://apps/api/app/routers/interview.py)
- [asrService.ts](file://apps/web/src/services/asrService.ts)
- [ttsService.ts](file://apps/web/src/services/ttsService.ts)
- [DigitalHuman.tsx](file://apps/web/src/components/interview/DigitalHuman.tsx)
- [digital-human-config.ts](file://apps/web/src/components/interview/digital-human-config.ts)
- [use-audio-analyser.ts](file://apps/web/src/hooks/use-audio-analyser.ts)
- [use-audio-recorder.ts](file://apps/web/src/hooks/use-audio-recorder.ts)
- [openapi.yaml](file://docs/openapi.yaml)
</cite>

## 目录
1. [引言](#引言)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考虑](#性能考虑)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 引言
本文件聚焦“AI服务集成”，系统性梳理面试引擎、伪2D数字人、多AI提供商支持、ASR语音识别、向量检索与自然语言处理等模块的实现与协作关系。文档面向开发者与产品人员，既提供代码级细节，也强调可操作的运维与排障策略。

## 项目结构
后端采用FastAPI，前端采用React + TypeScript，AI服务通过统一的配置与服务层抽象对外提供能力。核心目录与文件如下：
- 后端AI服务层：app/services/ai_service.py、app/services/industry_ai_service.py、app/services/prompts.py
- 后端路由层：app/routers/interview.py
- 前端AI服务层：apps/web/src/services/asrService.ts、apps/web/src/services/ttsService.ts
- 前端数字人与音频分析：apps/web/src/components/interview/DigitalHuman.tsx、apps/web/src/components/interview/digital-human-config.ts、apps/web/src/hooks/use-audio-analyser.ts、apps/web/src/hooks/use-audio-recorder.ts
- 配置与契约：app/core/config.py、docs/openapi.yaml

```mermaid
graph TB
subgraph "前端(Web)"
W1["DigitalHuman.tsx"]
W2["use-audio-analyser.ts"]
W3["asrService.ts"]
W4["ttsService.ts"]
W5["use-audio-recorder.ts"]
end
subgraph "后端(API)"
B1["interview.py"]
B2["ai_service.py"]
B3["industry_ai_service.py"]
B4["prompts.py"]
B5["config.py"]
end
subgraph "外部服务"
E1["DeepSeek API"]
E2["百度ASR/TTS"]
E3["Edge TTS"]
end
W1 --> W2
W3 --> B1
W4 --> B1
B1 --> B2
B1 --> B3
B2 --> E1
B5 --> E2
B5 --> E3
```

图表来源
- [interview.py:1-310](file://apps/api/app/routers/interview.py#L1-L310)
- [ai_service.py:1-672](file://apps/api/app/services/ai_service.py#L1-L672)
- [industry_ai_service.py:1-296](file://apps/api/app/services/industry_ai_service.py#L1-L296)
- [config.py:1-121](file://apps/api/app/core/config.py#L1-L121)
- [DigitalHuman.tsx:1-588](file://apps/web/src/components/interview/DigitalHuman.tsx#L1-L588)
- [use-audio-analyser.ts:1-298](file://apps/web/src/hooks/use-audio-analyser.ts#L1-L298)
- [asrService.ts:1-48](file://apps/web/src/services/asrService.ts#L1-L48)
- [ttsService.ts:1-18](file://apps/web/src/services/ttsService.ts#L1-L18)

章节来源
- [interview.py:1-310](file://apps/api/app/routers/interview.py#L1-L310)
- [ai_service.py:1-672](file://apps/api/app/services/ai_service.py#L1-L672)
- [industry_ai_service.py:1-296](file://apps/api/app/services/industry_ai_service.py#L1-L296)
- [config.py:1-121](file://apps/api/app/core/config.py#L1-L121)

## 核心组件
- 面试引擎（AI服务）：封装DeepSeek API，提供题目生成、追问生成、评分、反馈与报告生成功能，内置熔断器与降级策略。
- 行业AI分析：基于DeepSeek生成行业趋势分析，带24小时缓存与静态降级。
- 伪2D数字人：前端组件负责静态头像渲染与状态机驱动的动画，Web Audio API实现频谱驱动的嘴唇同步。
- ASR服务：前端上传音频，后端路由校验与转发，当前为Mock实现。
- TTS服务：前端请求生成音频URL，后端根据配置选择Edge或百度TTS，支持降级为空字符串。
- 配置中心：统一管理AI提供商密钥、超时、降级开关与音频格式白名单。

章节来源
- [ai_service.py:112-672](file://apps/api/app/services/ai_service.py#L112-L672)
- [industry_ai_service.py:72-296](file://apps/api/app/services/industry_ai_service.py#L72-L296)
- [DigitalHuman.tsx:1-588](file://apps/web/src/components/interview/DigitalHuman.tsx#L1-L588)
- [use-audio-analyser.ts:1-298](file://apps/web/src/hooks/use-audio-analyser.ts#L1-L298)
- [asrService.ts:1-48](file://apps/web/src/services/asrService.ts#L1-L48)
- [ttsService.ts:1-18](file://apps/web/src/services/ttsService.ts#L1-L18)
- [config.py:36-101](file://apps/api/app/core/config.py#L36-L101)

## 架构概览
系统采用“前端-后端-外部AI服务”三层协作模式：
- 前端通过API路由与后端交互，调用AI服务生成题目、评分与报告，同时驱动数字人动画。
- 后端路由层负责鉴权、参数校验与错误归一化，服务层封装AI调用与降级逻辑。
- 外部服务包括DeepSeek、Edge TTS与百度智能云（ASR/TTS），通过配置中心统一管理。

```mermaid
sequenceDiagram
participant FE as "前端"
participant RT as "后端路由(interview.py)"
participant SVC as "AI服务(ai_service.py)"
participant EXT as "外部AI(DeepSeek)"
FE->>RT : "POST /api/interview/next_question"
RT->>SVC : "生成下一题/追问"
SVC->>EXT : "chat.completions.create"
EXT-->>SVC : "AI回复"
SVC-->>RT : "题目/追问文本"
RT-->>FE : "NextQuestionResponse"
Note over FE,SVC : "AI不可用时返回降级结果"
```

图表来源
- [interview.py:111-131](file://apps/api/app/routers/interview.py#L111-L131)
- [ai_service.py:134-182](file://apps/api/app/services/ai_service.py#L134-L182)

## 详细组件分析

### 面试引擎（AI服务）
- 熔断器机制：连续失败达到阈值后进入OPEN状态，持续一段时间后半开探测一次，成功则CLOSED，失败则继续OPEN。
- 评分与报告：提供结构化维度评分、完整评估报告、抗压能力评分与反馈生成。
- Prompt模板：集中管理系统角色与任务Prompt，便于A/B测试与迭代。
- 降级策略：AI调用失败或超时返回None，调用方走题库或模板降级。

```mermaid
classDiagram
class DeepSeekService {
+chat(system_prompt, user_prompt) str|None
+generate_question(...)
+generate_follow_up(...)
+generate_pressure_question(...)
+evaluate_answer(...)
+evaluate_candidate_question(...)
+evaluate_pressure_resilience(...)
+generate_dimension_scores(...)
+generate_full_report(...)
+generate_feedback(...)
+generate_assessment_report(...)
+generate_pathway_advice(...)
+reset_breaker()
+is_available() bool
}
class CircuitBreaker {
+is_open bool
+record_success()
+record_failure()
-_open()
}
DeepSeekService --> CircuitBreaker : "使用"
```

图表来源
- [ai_service.py:47-110](file://apps/api/app/services/ai_service.py#L47-L110)
- [ai_service.py:112-672](file://apps/api/app/services/ai_service.py#L112-L672)

章节来源
- [ai_service.py:47-110](file://apps/api/app/services/ai_service.py#L47-L110)
- [ai_service.py:112-672](file://apps/api/app/services/ai_service.py#L112-L672)
- [prompts.py:11-522](file://apps/api/app/services/prompts.py#L11-L522)

### 行业AI分析服务
- 缓存策略：24小时TTL，命中缓存优先返回；未命中则调用DeepSeek生成并写入缓存。
- 熔断器：与面试引擎一致的熔断逻辑，失败累计触发熔断。
- 静态降级：AI失败时返回静态模板内容，同时写入降级缓存避免重复触发。

```mermaid
flowchart TD
Start(["请求行业分析"]) --> CheckCache["检查缓存(24h)"]
CheckCache --> CacheHit{"缓存命中?"}
CacheHit --> |是| ReturnCache["返回缓存内容"]
CacheHit --> |否| CallAPI["调用DeepSeek生成"]
CallAPI --> APISuccess{"调用成功?"}
APISuccess --> |是| WriteCache["写入缓存"] --> ReturnAI["返回AI生成内容"]
APISuccess --> |否| Fallback["静态降级内容"] --> WriteDegraded["写入降级缓存"] --> ReturnFallback["返回降级内容"]
ReturnCache --> End(["结束"])
ReturnAI --> End
ReturnFallback --> End
```

图表来源
- [industry_ai_service.py:196-296](file://apps/api/app/services/industry_ai_service.py#L196-L296)

章节来源
- [industry_ai_service.py:72-296](file://apps/api/app/services/industry_ai_service.py#L72-L296)

### 伪2D数字人与TTS/频谱动画
- 数字人组件：5态状态机（idle/listening/thinking/speaking/ended），通过CSS动画与状态绑定实现呼吸、点头、灰度等效果。
- 音频分析Hook：使用Web Audio API对同源音频进行频谱分析，RMS驱动嘴唇缩放；跨域或Analyser不可用时退化为呼吸动画。
- TTS集成：前端请求生成音频URL，后端根据配置选择Edge或百度TTS；降级时audio_url为空字符串，前端仅显示文字。

```mermaid
sequenceDiagram
participant DH as "DigitalHuman.tsx"
participant UA as "use-audio-analyser.ts"
participant CFG as "digital-human-config.ts"
participant AUD as "AudioContext/Web Audio"
DH->>UA : "传入audioUrl"
UA->>AUD : "创建AudioContext/AudioElement"
AUD-->>UA : "播放状态/错误"
UA->>CFG : "computeRMS/rmsToScale"
CFG-->>UA : "scale值"
UA-->>DH : "scale/isPlaying/needsActivation"
DH->>DH : "更新头像动画"
```

图表来源
- [DigitalHuman.tsx:71-588](file://apps/web/src/components/interview/DigitalHuman.tsx#L71-L588)
- [use-audio-analyser.ts:73-298](file://apps/web/src/hooks/use-audio-analyser.ts#L73-L298)
- [digital-human-config.ts:162-210](file://apps/web/src/components/interview/digital-human-config.ts#L162-L210)

章节来源
- [DigitalHuman.tsx:1-588](file://apps/web/src/components/interview/DigitalHuman.tsx#L1-L588)
- [use-audio-analyser.ts:1-298](file://apps/web/src/hooks/use-audio-analyser.ts#L1-L298)
- [digital-human-config.ts:1-210](file://apps/web/src/components/interview/digital-human-config.ts#L1-L210)

### ASR语音识别
- 前端：封装FormData上传音频Blob，超时15秒，错误统一归一化为ApiError。
- 后端：路由层校验content_type与大小，当前为Mock实现，预留真实集成。

```mermaid
sequenceDiagram
participant FE as "前端(asrService.ts)"
participant RT as "后端路由(interview.py)"
participant ASR as "AsrService"
FE->>RT : "POST /api/interview/asr (multipart/form-data)"
RT->>RT : "校验content_type/大小"
RT->>ASR : "transcribe(audio_data, content_type)"
ASR-->>RT : "AsrResponse(text, confidence)"
RT-->>FE : "AsrResponse"
```

图表来源
- [asrService.ts:36-47](file://apps/web/src/services/asrService.ts#L36-L47)
- [interview.py:189-247](file://apps/api/app/routers/interview.py#L189-L247)

章节来源
- [asrService.ts:1-48](file://apps/web/src/services/asrService.ts#L1-L48)
- [interview.py:189-247](file://apps/api/app/routers/interview.py#L189-L247)

### 多AI提供商支持与降级策略
- 配置中心：统一管理DeepSeek、Edge TTS、百度TTS/ASR的密钥、端点与行为开关。
- 降级策略：
  - AI服务：熔断器打开或超时返回None，调用方走题库或模板降级。
  - 行业分析：AI失败返回静态模板并写入降级缓存。
  - ASR：当前为Mock实现，预留真实集成。
  - TTS：Edge不可用时返回audio_url为空字符串，前端仅显示文字。

章节来源
- [config.py:36-101](file://apps/api/app/core/config.py#L36-L101)
- [ai_service.py:144-181](file://apps/api/app/services/ai_service.py#L144-L181)
- [industry_ai_service.py:88-126](file://apps/api/app/services/industry_ai_service.py#L88-L126)

## 依赖关系分析
- 路由层依赖服务层：/api/interview/*端点统一调用InterviewService/ReportService/AsrService。
- 服务层依赖配置中心：AI提供商密钥、超时、降级开关。
- 前端组件依赖Hook与配置：数字人组件依赖use-audio-analyser与动画配置，ASR/TTS服务依赖API契约。

```mermaid
graph LR
RT["interview.py"] --> AIS["ai_service.py"]
RT --> IAS["industry_ai_service.py"]
AIS --> CFG["config.py"]
IAS --> CFG
FE1["asrService.ts"] --> RT
FE2["ttsService.ts"] --> RT
DH["DigitalHuman.tsx"] --> UA["use-audio-analyser.ts"]
UA --> CFG2["digital-human-config.ts"]
```

图表来源
- [interview.py:1-310](file://apps/api/app/routers/interview.py#L1-L310)
- [ai_service.py:1-672](file://apps/api/app/services/ai_service.py#L1-L672)
- [industry_ai_service.py:1-296](file://apps/api/app/services/industry_ai_service.py#L1-L296)
- [config.py:1-121](file://apps/api/app/core/config.py#L1-L121)
- [asrService.ts:1-48](file://apps/web/src/services/asrService.ts#L1-L48)
- [ttsService.ts:1-18](file://apps/web/src/services/ttsService.ts#L1-L18)
- [DigitalHuman.tsx:1-588](file://apps/web/src/components/interview/DigitalHuman.tsx#L1-L588)
- [use-audio-analyser.ts:1-298](file://apps/web/src/hooks/use-audio-analyser.ts#L1-L298)
- [digital-human-config.ts:1-210](file://apps/web/src/components/interview/digital-human-config.ts#L1-L210)

章节来源
- [interview.py:1-310](file://apps/api/app/routers/interview.py#L1-L310)
- [ai_service.py:1-672](file://apps/api/app/services/ai_service.py#L1-L672)
- [industry_ai_service.py:1-296](file://apps/api/app/services/industry_ai_service.py#L1-L296)
- [config.py:1-121](file://apps/api/app/core/config.py#L1-L121)

## 性能考虑
- 超时与熔断：AI调用超时与失败触发熔断，避免雪崩；前端对ASR设置15秒超时作为第二层保护。
- 缓存：行业分析24小时缓存降低外部调用频率。
- 音频分析：RMS平滑与指数移动平均减少抖动，避免高频重绘。
- 降级策略：AI不可用时快速返回，保障用户体验与系统稳定性。

## 故障排查指南
- AI服务不可用
  - 现象：返回None或超时
  - 排查：检查熔断器状态、DEEPSEEK_*配置、网络连通性
  - 参考：[ai_service.py:144-181](file://apps/api/app/services/ai_service.py#L144-L181)
- 行业分析降级
  - 现象：返回静态模板内容
  - 排查：确认AI调用失败记录、缓存写入状态
  - 参考：[industry_ai_service.py:269-295](file://apps/api/app/services/industry_ai_service.py#L269-L295)
- ASR上传失败
  - 现象：400/500/503错误
  - 排查：content_type是否在白名单、文件大小是否超过限制
  - 参考：[interview.py:209-234](file://apps/api/app/routers/interview.py#L209-L234)
- TTS播放被拦截
  - 现象：autoplay被拦截，显示“点击播放”
  - 排查：浏览器自动播放策略、AudioContext状态
  - 参考：[use-audio-analyser.ts:240-251](file://apps/web/src/hooks/use-audio-analyser.ts#L240-L251)
- 数字人动画异常
  - 现象：嘴唇不同步或静止
  - 排查：同源策略、Analyser创建、RMS计算
  - 参考：[use-audio-analyser.ts:199-217](file://apps/web/src/hooks/use-audio-analyser.ts#L199-L217), [digital-human-config.ts:162-210](file://apps/web/src/components/interview/digital-human-config.ts#L162-L210)

章节来源
- [ai_service.py:144-181](file://apps/api/app/services/ai_service.py#L144-L181)
- [industry_ai_service.py:269-295](file://apps/api/app/services/industry_ai_service.py#L269-L295)
- [interview.py:209-234](file://apps/api/app/routers/interview.py#L209-L234)
- [use-audio-analyser.ts:199-251](file://apps/web/src/hooks/use-audio-analyser.ts#L199-L251)
- [digital-human-config.ts:162-210](file://apps/web/src/components/interview/digital-human-config.ts#L162-L210)

## 结论
本系统通过统一的配置中心与服务层抽象，实现了面试引擎、行业分析、数字人动画与语音服务的稳定集成。熔断器、缓存与多级降级策略确保在外部服务不稳定时仍能提供可用体验。后续可在ASR/TTS真实集成、Prompt治理与性能监控方面进一步优化。

## 附录
- API契约：参考openapi.yaml中interview与tts标签的端点定义与响应模型
  - 参考：[openapi.yaml:56-310](file://docs/openapi.yaml#L56-L310)