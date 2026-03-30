# 需求文档 - 儿童启蒙故事长视频生成系统

## 介绍

儿童启蒙故事长视频生成系统是一个Web应用，用于自动化生成儿童启蒙故事的图片序列。用户输入故事主题（如"拔苗助长的成语故事"），系统自动生成完整故事文案、分镜脚本，并调用即梦AI生成风格一致、角色一致的卡通图片序列。生成的图片序列可供用户下载，用于后续在剪映中完成视频拼接和配音。

## 术语表

- **System**: 儿童启蒙故事长视频生成系统
- **Story_Generator**: 故事文案生成模块，负责根据用户主题生成完整故事文案
- **Scene_Splitter**: 分镜脚本生成模块，负责将故事文案拆解为多个分镜头
- **Image_Generator**: 图片生成模块，负责调用即梦AI生成图片
- **User**: 使用系统的用户
- **Story_Theme**: 用户输入的故事主题或点子
- **Story_Content**: 完整的故事文案，长度为1000-2000字
- **Scene_Script**: 分镜脚本，包含角色描述、风格描述和多个场景描述
- **Scene**: 单个分镜头，包含场景编号、场景描述、角色动作、画面重点和旁白文案
- **Narration_Text**: 每个场景对应的旁白文案，用于后续在剪映中配音
- **Character_Description**: 主角的详细外观特征描述，用于保持角色一致性
- **Style_Description**: 画面风格描述，用于保持整体风格一致性
- **Image_Sequence**: 生成的图片序列，包含15-30张图片
- **Generation_Task**: 一次完整的生成任务，包含从输入到图片生成的全流程
- **Jimeng_API**: 即梦AI的图片生成API服务

## 需求

### 需求 1: 故事主题输入

**用户故事**: 作为用户，我希望能够输入故事主题，以便系统为我生成相应的故事内容。

#### 验收标准

1. THE System SHALL 提供一个文本输入界面供User输入Story_Theme
2. WHEN User提交Story_Theme, THE System SHALL 验证输入不为空
3. WHEN Story_Theme为空, THE System SHALL 显示错误提示信息
4. WHEN Story_Theme长度超过200个字符, THE System SHALL 显示长度限制提示
5. THE System SHALL 支持中文输入

### 需求 2: 故事文案生成

**用户故事**: 作为用户，我希望系统能够根据我的主题自动生成完整的故事文案，以便我获得适合儿童的启蒙故事。

#### 验收标准

1. WHEN User提交有效的Story_Theme, THE Story_Generator SHALL 调用LLM API生成Story_Content
2. THE Story_Generator SHALL 生成长度在1000到2000字之间的Story_Content
3. THE Story_Content SHALL 包含完整的故事情节，具有起承转合结构
4. THE Story_Content SHALL 使用适合3到8岁儿童理解的简单语言
5. THE Story_Content SHALL 包含明确的教育意义或道德寓意
6. THE Story_Content SHALL 包含足够的细节描述以支持15到30个分镜场景
7. WHEN LLM API调用失败, THE Story_Generator SHALL 返回错误信息并允许User重试

### 需求 3: 分镜脚本生成

**用户故事**: 作为用户，我希望系统能够将故事文案拆解为多个分镜头，以便为每个场景生成对应的图片。

#### 验收标准

1. WHEN Story_Content生成完成, THE Scene_Splitter SHALL 将Story_Content拆解为Scene_Script
2. THE Scene_Script SHALL 包含15到30个Scene
3. THE Scene_Script SHALL 包含Character_Description用于保持角色一致性
4. THE Scene_Script SHALL 包含Style_Description用于保持风格一致性
5. FOR EACH Scene, THE Scene_Splitter SHALL 生成场景编号、场景描述、角色动作、画面重点和Narration_Text
6. FOR EACH Scene, THE Narration_Text SHALL 包含2到4句适合配音的旁白文案
7. THE Narration_Text SHALL 与场景画面内容紧密对应
8. THE Scene_Script SHALL 以结构化JSON格式输出
9. WHEN Scene_Splitter调用失败, THE System SHALL 返回错误信息并允许User重试

### 需求 4: 图片生成与角色一致性

**用户故事**: 作为用户，我希望系统能够为每个分镜头生成图片，并且保持主角形象一致，以便故事具有连贯性。

#### 验收标准

1. WHEN Scene_Script生成完成, THE Image_Generator SHALL 调用Jimeng_API为每个Scene生成图片
2. FOR EACH Scene, THE Image_Generator SHALL 在图片生成提示词中包含Character_Description
3. FOR EACH Scene, THE Image_Generator SHALL 在图片生成提示词中包含Style_Description
4. WHEN 生成第一张图片后, THE Image_Generator SHALL 使用该图片作为后续图片的参考图
5. THE Image_Generator SHALL 设置参考强度参数在0.5到0.7之间
6. THE Image_Generator SHALL 使用卡通风格参数
7. THE Image_Generator SHALL 在负面提示词中包含"角色外观不一致"
8. WHEN Jimeng_API调用失败, THE Image_Generator SHALL 记录错误并最多重试3次
9. WHEN 重试3次后仍失败, THE System SHALL 通知User该Scene的图片生成失败

### 需求 5: 图片风格一致性

**用户故事**: 作为用户，我希望所有生成的图片保持统一的视觉风格，以便整个故事看起来协调统一。

#### 验收标准

1. FOR ALL Scene图片生成, THE Image_Generator SHALL 使用相同的Style_Description
2. THE Image_Generator SHALL 在负面提示词中包含"模糊、低质量、变形"
3. THE Image_Generator SHALL 为所有图片使用相同的宽度和高度参数
4. THE System SHALL 设置图片尺寸为1024x768像素
5. WHERE Jimeng_API支持随机种子参数, THE Image_Generator SHALL 使用固定的种子范围确保风格相似性

### 需求 6: 生成进度追踪

**用户故事**: 作为用户，我希望能够实时查看生成进度，以便了解任务完成情况。

#### 验收标准

1. WHEN Generation_Task创建后, THE System SHALL 返回唯一的任务标识符
2. WHILE Generation_Task处于处理状态, THE System SHALL 提供任务状态查询接口
3. THE System SHALL 报告当前处理步骤（文案生成、分镜拆解、图片生成）
4. WHILE 图片生成进行中, THE System SHALL 报告当前生成的图片编号和总图片数量
5. THE System SHALL 计算并返回完成百分比
6. WHEN Generation_Task完成, THE System SHALL 更新任务状态为已完成
7. WHEN Generation_Task失败, THE System SHALL 更新任务状态为失败并记录错误原因

### 需求 7: 图片展示与预览

**用户故事**: 作为用户，我希望能够预览生成的所有图片，以便确认图片质量和内容。

#### 验收标准

1. WHEN Generation_Task完成, THE System SHALL 在界面上展示所有生成的图片
2. THE System SHALL 以网格布局展示图片缩略图
3. FOR EACH 图片, THE System SHALL 显示对应的场景编号、场景描述和Narration_Text
4. WHEN User点击缩略图, THE System SHALL 显示图片的大图视图
5. THE System SHALL 按照场景编号顺序排列图片
6. THE System SHALL 显示每张图片的生成状态（生成中、已完成、失败）
7. THE System SHALL 支持滚动浏览以适应15到30张图片的展示

### 需求 8: 图片下载

**用户故事**: 作为用户，我希望能够下载所有生成的图片，以便在剪映中进行后续编辑。

#### 验收标准

1. WHEN Generation_Task完成, THE System SHALL 提供批量下载功能
2. WHEN User点击下载按钮, THE System SHALL 将所有图片打包为ZIP文件
3. THE System SHALL 在ZIP文件中按照场景编号命名图片文件
4. THE System SHALL 在ZIP文件中包含一个文本文件，记录每个场景的描述和Narration_Text
5. THE System SHALL 在文本文件中以结构化格式输出旁白文案，方便在剪映中使用
6. THE System SHALL 支持单张图片的独立下载
7. WHEN 下载请求失败, THE System SHALL 显示错误信息并允许User重试

### 需求 9: 错误处理与重试

**用户故事**: 作为用户，我希望系统能够妥善处理错误情况，以便在出现问题时能够恢复或重试。

#### 验收标准

1. WHEN LLM API调用超时, THE System SHALL 在30秒后终止请求并返回超时错误
2. WHEN Jimeng_API调用失败, THE Image_Generator SHALL 自动重试最多3次
3. WHEN 单个Scene的图片生成失败, THE System SHALL 继续生成其他Scene的图片
4. WHEN Generation_Task部分失败, THE System SHALL 标记失败的Scene并允许User单独重新生成
5. THE System SHALL 记录所有错误日志用于调试
6. WHEN 网络连接中断, THE System SHALL 保存当前进度并在恢复后继续

### 需求 10: 任务管理与历史记录

**用户故事**: 作为用户，我希望能够查看我的历史生成记录，以便重新访问之前生成的内容。

#### 验收标准

1. THE System SHALL 为每个Generation_Task分配唯一标识符
2. THE System SHALL 存储每个Generation_Task的Story_Theme、Story_Content、Scene_Script和图片URL
3. THE System SHALL 提供历史记录查询接口
4. WHEN User访问历史记录, THE System SHALL 显示最近20条Generation_Task
5. FOR EACH 历史记录, THE System SHALL 显示创建时间、Story_Theme和任务状态
6. WHEN User点击历史记录, THE System SHALL 显示该任务的完整内容和图片
7. THE System SHALL 保留历史记录至少30天

### 需求 11: 即梦AI接口集成

**用户故事**: 作为系统，我需要正确集成即梦AI的API，以便生成高质量的图片。

#### 验收标准

1. THE Image_Generator SHALL 使用有效的API密钥调用Jimeng_API
2. THE Image_Generator SHALL 在API请求中包含prompt、negative_prompt、宽度、高度和风格参数
3. WHERE 生成第二张及后续图片, THE Image_Generator SHALL 在API请求中包含reference_image参数
4. THE Image_Generator SHALL 处理Jimeng_API返回的图片URL
5. THE Image_Generator SHALL 验证返回的图片URL可访问
6. WHEN Jimeng_API返回错误码, THE Image_Generator SHALL 解析错误信息并记录
7. THE Image_Generator SHALL 遵守Jimeng_API的速率限制

### 需求 12: 性能与并发控制

**用户故事**: 作为系统管理员，我希望系统能够高效处理多个并发请求，以便支持多用户同时使用。

#### 验收标准

1. THE System SHALL 使用任务队列处理Generation_Task
2. THE System SHALL 支持至少10个并发Generation_Task
3. WHEN 队列已满, THE System SHALL 返回"系统繁忙"提示并建议User稍后重试
4. THE System SHALL 在15分钟内完成单个Generation_Task的处理
5. WHEN Generation_Task超过20分钟未完成, THE System SHALL 标记任务为超时并释放资源
6. THE System SHALL 限制单个User每小时最多创建5个Generation_Task

### 需求 13: 数据持久化

**用户故事**: 作为系统，我需要持久化存储生成的内容，以便用户可以随时访问历史记录。

#### 验收标准

1. THE System SHALL 将Generation_Task的元数据存储到数据库
2. THE System SHALL 存储Story_Theme、Story_Content、Scene_Script和任务状态
3. THE System SHALL 存储每张图片的URL、场景编号和场景描述
4. THE System SHALL 记录Generation_Task的创建时间和完成时间
5. THE System SHALL 为每个User关联其创建的所有Generation_Task
6. WHEN 图片生成完成, THE System SHALL 更新数据库中的图片URL
7. THE System SHALL 在数据库中保留Generation_Task记录至少30天

### 需求 14: 用户界面响应性

**用户故事**: 作为用户，我希望界面能够快速响应我的操作，以便获得流畅的使用体验。

#### 验收标准

1. WHEN User提交Story_Theme, THE System SHALL 在2秒内返回任务创建确认
2. WHEN User查询任务状态, THE System SHALL 在1秒内返回状态信息
3. THE System SHALL 在界面上显示加载指示器当处理请求时
4. WHEN 图片生成完成, THE System SHALL 在3秒内在界面上显示图片
5. THE System SHALL 使用缩略图加速图片网格的加载速度
6. WHEN User点击下载, THE System SHALL 在5秒内开始文件下载

### 需求 15: 内容质量控制

**用户故事**: 作为用户，我希望生成的故事内容适合儿童观看，以便安全地用于儿童教育。

#### 验收标准

1. THE Story_Generator SHALL 在生成提示词中明确指定内容适合3到8岁儿童
2. THE Story_Generator SHALL 在生成提示词中要求内容具有教育意义
3. THE Image_Generator SHALL 在负面提示词中排除暴力、恐怖和不适宜儿童的内容
4. THE Image_Generator SHALL 使用"温馨卡通风格"作为默认风格
5. THE System SHALL 确保生成的Story_Content不包含不适宜儿童的词汇或概念

