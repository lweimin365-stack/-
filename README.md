# 期末刷题

[打开网页版](https://lweimin365-stack.github.io/-/) · [物联网 126 条背题本 PDF](https://lweimin365-stack.github.io/-/print/iot-all.pdf) · [标红必考专项 PDF](https://lweimin365-stack.github.io/-/print/v35.pdf) · [单片机背题本 PDF](https://lweimin365-stack.github.io/-/print/v21.pdf)

数据库原理、操作系统、单片机原理与应用、计算机网络、物联网通信技术的五科复习工具。共 835 道题，支持逐题解析、错题和收藏、术语速查、分卷背题、打印、AI 答疑、实验和讲解课件。

## 下载和版本记录

- [下载安卓 1.16 五科版 APK](https://raw.githubusercontent.com/lweimin365-stack/-/final-exam-review/releases/android/v1.16/Final-Exam-Review-v1.16.apk)（安卓 7.0 及以上）
- [查看 1.0 至 1.16 的更新、安装包和网页源码](CHANGELOG.md) · [校验安装包的 SHA-256](releases/SHA256SUMS)
- [iPhone 使用说明](mobile/iphone-guide.txt) · [iPhone 构建入口](mobile/iphone_build.py) · [iPhone 1.16 源码](https://github.com/lweimin365-stack/-/tree/refs/tags/final-exam-review/ios-v1.16/mobile)

本项目在独立的 `final-exam-review` 分支中。下载本分支源码可用 [项目 ZIP](https://github.com/lweimin365-stack/-/archive/refs/heads/final-exam-review.zip)。如需保留版本历史，请使用下面的命令。

```powershell
git clone --single-branch --branch final-exam-review https://github.com/lweimin365-stack/-.git Final-Exam-Review
cd Final-Exam-Review
git fetch origin "refs/tags/final-exam-review/*:refs/tags/final-exam-review/*"
```

早期版本按原 APK 归档，历史提交时间对应整理时间。每个版本的 `index.html` 都直接来自该版 APK，保留了实际发布的 HTML、CSS、JavaScript 和题库。1.0 至 1.6 没有留存各自独立的安卓 Java 工程。1.7 起提供可编辑的完整项目，本分支还包含 iPhone 适配。网页版由 GitHub Pages 从独立分支 `final-exam-review-web` 发布。

## 功能

| 课程 | 题库 | 实验 |
| --- | --- | --- |
| 数据库原理 | 10 卷、345 题 | 可编辑 SQLite、成绩筛选、候选码和死锁推演 |
| 操作系统 | 6 章、原有 52 题 + 计科期末复习·大二下 58 题 | 作业调度、分页置换、磁盘调度、信号量与银行家算法 |
| 单片机原理与应用 | 7 章、25 个知识点、174 题 | 端口指令、计数与中断、串口、数码管、矩阵键盘和接口芯片 |
| 计算机网络 | 5 章、80 题 | 分层通信、局域网、IP 路由、TCP、DNS 与网络排障 |
| 物联网通信技术 | 6 章、9 份原卷和标红专项、126 题 | 单选、多选、判断、简答、计算与设计题，含原 PDF 扫描页 |

在练习题或背题本中点「逐题解答」，AI 会直接收到当前题目。首次使用请先配置接口，点「保存并提问」。想自己写问题时点「问 AI」。快捷提问不会发送输入框里的草稿。重新打开旧对话时，公式会自动排版。

五门课分别保存练习、记忆和实验记录。操作系统按题目注明的三组来源归类，重复出现的题目只计一次。题干和原讲义不一致的地方带有提示。AI 功能需自行配置兼容 Chat Completions 的 HTTPS 接口，使用时会把选中的教学内容和对话发送给该服务商，可能产生费用。请勿提交密钥和学习记录。

## 物联网通信技术

[手机速背标红必考题](https://lweimin365-stack.github.io/-/iot.html) 可直接展开解析、选择答案或按章定位。首次打开只加载这一份讲义。需要保存进度、手写或 AI 追问时，点「打开完整题库」。

[打开物联网复习页](https://lweimin365-stack.github.io/-/study-116.html?course=iot) 后可直接练习标红题或进入左题右答的背题本。旧版首页只有四科时也可使用这个入口，无需清除网站数据。标红资料按教材第 2、3、4、5、7、8、9 章编排，含 39 道题和一组 LoRa 公式演算。分卷整理的 86 道练习保留原 PDF 扫描页。同一考点在不同资料中分别保留，126 条按来源计数。图 3.46 的节点 6、9 分配顺序和信息量计算的取整精度有差异，作答时请以当前来源为准。

两份结构化输入和九份扫描页已随源码收录。要从同版 Word 重新提取，可运行 mobile/import_iot_focus.py 并传入文件路径。运行 mobile/iot_focus.py 可生成独立速背网页。

## 圈选原文追问

在背题或刷题页打开本题 AI 讲解，点输入框上方的「圈选原文」。可以跨组勾选题干、选项、原题库答案、补充讲解以及当前一轮 AI 回答。点「滑动圈选」后，用手指或笔滑过多行即可连续选择。只想问半句话时，可在普通勾选模式长按选中一段文字，点「只选这段」。

- 「直接问 AI」会发送所选原文和输入框内的问题。留空时会请 AI 逐句解释并举例。会使用已配置的接口，可能计费。
- 「引用到追问」可先查看引用、移除个别句子或补充问题。成功发送后清除本次引用，失败时保留以便重试。
- 「记笔记」将所选内容追加到本题笔记，无需调用 AI。已有手写批注会根据当前排版匹配附近的句子，发送前可核对。图片中的文字和手写字不做识别。

## 刷题设置与语音伴学

- 点「试卷 → 刷题设置」可设定本科目的出题偏好。进入练习后点「题型与顺序」，可单独打乱题目、单选题选项、题型分组，也可以只练勾选的题型。选「题型乱序」会把同类题放在一起，随机安排各组顺序。调整题序或范围会从这组第 1 题开始，保留答题记录。继续练习会恢复题序、选项和位置。
- 选项打乱后按选项内容判分。答案区会列出屏幕字母与原题字母的对照。判断题及含“以上”等位置提示的选项保持原序。刷题默认隐藏已有手写批注、手写草稿和本题笔记。点「显示笔记」可查看，单独点「手写」会显示本题已有批注。
- 刷题页下方和背题本上方的「一键 AI 全解答」会立即向已配置的接口逐题发送当前组的题目与参考答案，可能按题计费。不会附带个人笔记、草稿或聊天历史。同一接口已有逐题解答的题会跳过。可随时停止，已发出的请求仍可能计费。仅查看请点「查看记录」，也可在首页「记忆归纳」里继续追问。
- 点页面边缘的悬浮头像打开语音伴学。按住可拖动换边。首页「伴学设置」可更改昵称、大小、位置、语速、音调和自动朗读。点麦克风才会开始听。关闭自动发送后，可先修改识别的文字。语音识别由设备或浏览器的语音服务提供，可能需要联网。没有可用的语音服务时仍可打字和阅读。

## 背原题、批注与追问

- 原有四科 709 道题继续保留。新增物联网通信技术 126 题，含 39 道标红题、1 组 LoRa 演算与九份 PDF 的 86 道练习，原卷扫描页一并打包。简答题、计算题和程序题保留题库原答案，解题提示和其他写法另列。题库里的疑点保留原文，复习时可对照讲解和老师的要求。背题时点「只背原答案」可临时隐藏补充讲解。
- 在背题本点某一道题的「逐题解答」，这道题会直接向下展开，自动提交题目和参考答案。可在下方继续追问，点「收起问答」后能继续背题。点「继续问答」可查看已有对话。
- 在背题本或刷题页点「手写」，就能在题目和答案上圈画，背题时左右栏的留白也能写。点「全部手写」可连续跨题书写，点工具栏顶部可收起或展开，按住拖动可换位置。支持荧光笔、橡皮、撤销、重做和手写草稿。点「滑动」可翻页，点「指笔」切换到「仅笔」后可用笔写字、手指滚动。
- 同一道题在两个页面共用批注。批注保存在当前设备的应用或浏览器中，按科目区分，网页版也按账号区分。手写内容不会发给 AI，也不会写入预制的 PDF。改变字号或屏幕宽度后，文字换行可能使标记位置略有偏移。

## AI 模拟实验

五科均可使用首页、章节、原题、背题本或导入复习卡的「AI 模拟实验」。在原题里打开时已经选好题目，不用复制题干。保留「自动选择」并点「生成实验」，也可指定「流程推演」或「调节参数」。初次使用可沿用「AI 答疑」的接口设置。

- 流程推演可以选择不同操作，观察状态变化，撤销或重来。参数实验可拖动滑块或输入数值，比较曲线与即时结果。每张卡片都有自测题和解释。
- 计网实验室另有六张离线卡，对应原题 67、47 的交换机学习，53、32、33 的 TCP 握手和数据确认，79 的失序到达，70、75 的 IPv4 分片，74、27 的最短路径和 22 的子网划分。比如第 74 题可断开 D–E 比较总代价。对应原题点「做实验」直接使用离线版，点「AI 模拟实验」可生成新情境。
- 一次生成只向所设服务商请求一次，可能计费。可以先展开查看材料。请求包含所选题目与解析、章节或当前复习卡的文字（最多 12000 字）和填写的要求。不会附上个人笔记、作答草稿、历史对话或其他复习卡。实验会单独保存到本科目的「实验记录」，删除来源资料后仍保留，需单独删除。操作、重置、自测和重做都在本机完成。
- AI 仅提供结构化数据。应用校验可达步骤、参数范围及有限的算术运算，并在本机绘图计算。模型设计的条件、公式、推演和答案仍须核对。接口失败、超时或格式错误时可调整后重试，不会自动再次计费。

## 学习笔记

- 手写工具栏的「记笔记」会将当前题目可见区域的批注和附近文字存为独立快照。清除原题上的笔迹不会删除笔记里的快照。TXT 导出只包含文字和图片数量，保留手写图请在应用内查看或另外截图。
- 背题本顶部可写整卷笔记，在笔记页也能选择试卷或创建整科笔记。打开笔记，在底部选择同一科目的另一篇笔记，点「添加关联」。可以一起查看和合并导出整组笔记。解除关联不会删除原文。

- 底部点「笔记」可新建随手记，选择所属章节。章节、考点、练习题、背题本和导入的复习卡都有「记笔记」入口。同一道题在练习和背题时共用一篇笔记。点「已记」可以接着写。
- 可插入草稿、标题、列表、加粗和公式。「预览」会排版数学公式。每条 AI 回答下方的「摘到笔记」会独立保存该轮问答，删除原对话后仍能查看。
- 搜索笔记、题干或摘录，按章节及「重点」「易错」「待问」筛选。点「查看原题」可跳回题目。
- 笔记按科目自动保存在本机，不随提问发送给 AI，也不跨浏览器或设备同步。可在编辑页导出单篇，或在列表导出当前筛选结果。换机、清理数据或卸载前请先导出 TXT 留存。

## 使用网页和导入资料

手机、平板和电脑可以直接打开网页。首次加载请保持联网，等到“离线题库已就绪”。iPhone 用 Safari 的共享菜单添加到主屏幕。不同设备、浏览器和安装方式分别保存进度。清理浏览器数据可能清除个人资料。

1. 选择课程，进入“导入复习资料”。可多选 PPTX、DOCX、PDF、常见图片、TXT、Markdown 和 CSV，也可以粘贴文字。旧版 PPT 和 DOC 只尝试恢复文字，顺序或编码有误时建议另存为 PDF。
2. 核对页码、幻灯片或段落编号，取消不需要的部分。图文混排的 PDF 可在选择文件前勾选图像预览。手稿照片或扫描件可手动补录，也可以配置支持图片的接口，确认后发送所选图片进行识别。公式和数值请对照原稿检查。
3. “本机生成复习卡”根据原文、标题和课程知识点整理。选择“AI 拆解知识点和重点题”会先显示服务商、处理范围和预计调用次数，确认后分批发送文字。AI 可能出错，建议对照来源复习。网页接口须允许浏览器跨域访问，密钥仅在当前页面内存中保留。
4. 卡片可标重点、遮住答案自测、追问 AI、导出文本。网页版支持打印或存为 PDF。保存的资料按科目隔离，导入的私人文件不会进入公开仓库。复习卡包含原文摘录，使用共享设备时请及时清理。

单片机保留原题编号和程序。部分参考答案和程序存在歧义，题内会标出核对提醒与补充写法。仿真使用经典 12T 教学模型，端口实验只支持界面列出的语句，完整 C51 工程还需专用编译器和硬件验证。

## 源码与构建

- `mobile/` 保存 Android Java 工程、网页、课件与仿真代码、测试，以及 iPhone 适配代码。
- `mobile/inputs/` 保存生成复习应用所需的课程正文和表格。原始文档及其作者元数据不随仓库发布。
- `releases/android/` 保存原签名安装包、网页快照、版本说明与校验值。快照依赖安卓接口，完整运行请安装 APK。
- 公式使用本地 KaTeX 0.19.4 和内置字体，许可证在 `mobile/vendor/katex/LICENSE`。第三方库及其许可文件位于 `mobile/`。请保留相应声明。

以下在 Windows 的仓库根目录运行。使用 Python 3.12、Node.js、Microsoft Edge 和 Java。安卓 SDK 工具使用项目内固定版本，通过 `toolchain.py` 下载并验证。

```powershell
python -m pip install -r requirements.txt
npm install
python -X utf8 mobile/extract.py
node mobile/make-print.cjs
node mobile/make-os-print.cjs
node mobile/make-os-print.cjs --mcu
node mobile/make-os-print.cjs --net
node mobile/make-os-print.cjs --iot
python -X utf8 mobile/merge-iot-print.py
python -X utf8 mobile/merge-print.py
python -X utf8 mobile/iphone_build.py
python -m pip install --target mobile/build/iphone-deps segno==1.6.6
python -X utf8 mobile/iphone-dist.py
```

如需核对原始资料，先安装校验工具。下列文件名是示例，请依次传入数据库、计算机网络、操作系统原题、操作系统大二下补充题和单片机原件。默认只校验，在第一条校验命令末尾加 `--refresh` 可重新提取原答案，随后需重新生成网页和打印材料。最后一条命令可独立核对生成的题库和 PDF。

```powershell
python -m pip install python-docx pdfplumber pypdfium2
python -X utf8 mobile/check_sources.py 数据库.pdf 计算机网络.pdf 操作系统52题.docx 操作系统58题.docx 单片机.docx
python -X utf8 mobile/verify_answers.py
```

网页和 25 份打印材料生成在 `mobile/assets/`。iPhone 输出在 `output/iPhone/`。HTTPS 网站包和 Scriptable 离线包是两种独立的方式。局域网预览可使用生成的启动脚本，普通 HTTP 页面不接收 API 密钥。

安卓构建前应先按上面的步骤生成打印材料。以下命令生成供开发者自行签名的 APK。

```powershell
python -X utf8 mobile/toolchain.py
python -X utf8 mobile/package.py --unsigned
```

未签名产物为 `mobile/build/aligned.apk`。只有原签名环境可以运行不带参数的 `package.py` 生成可覆盖安装的正式版本。其他签名不能覆盖已安装的官方版。签名文件不会上传。

## 校验

```powershell
python release.py --check
node mobile/test.cjs
node mobile/test-editor.cjs
node mobile/test-os.cjs
npx playwright install webkit
node mobile/test-chat.cjs
node mobile/test-notebook.cjs
node mobile/test-interactive.cjs
node mobile/test-iphone.cjs
node mobile/test-iphone-container.cjs
node mobile/test-mcu.cjs
node mobile/test-iot.cjs
node mobile/test-practice.cjs
node mobile/test-selection.cjs
node mobile/test-handwriting.cjs
python -X utf8 publish_web.py --check
```

浏览器和模拟容器测试不能覆盖所有手机硬件或第三方服务的行为。语音和录制能力受设备影响。

单片机结构化内容已纳入项目，普通构建无需原文件。需要从相同格式的原稿重新提取时，可安装 python-docx 1.2.0 并运行 `python -X utf8 mobile/import_mcu.py "原题库.docx"`，然后核对 `mcu-lessons.txt` 和 `mcu_bank.py` 中的原题号。导入功能使用随课件库打包的 JSZip，以及 `mobile/vendor` 下的 PDF.js 5.6.205 和 CFB 1.2.2，对应许可证同目录保留。

## 如何登记后续更新

双击 `上传到GitHub.cmd` 会把当前已提交的期末刷题源码同步到 `lweimin365-stack/-` 的 `final-exam-review` 分支，版本标签统一以 `final-exam-review/` 开头。脚本预检权限和文件，推送后核对远端提交及标签，不会修改远端主分支。普通源码更新先提交，再运行脚本。上传需要完整的 Git 仓库，单独下载 ZIP 只包含文件。

每次发布安卓新版时先更新版本号，重新构建和测试。以下命令中的路径、版本名、改动和 `X.Y` 要换成实际内容。归档工具会核对签名、版本序号和网页，保留旧版并更新记录及校验值。提交前也要把 README 中的下载链接指向新版本。

```powershell
python -X utf8 release.py --apk "新版本.apk" --title "版本名称" --notes "本次改动"
python -X utf8 release.py --check
git add mobile release.py CHANGELOG.md releases README.md
git diff --cached --stat
git commit -m "发布新版本"
git tag -a final-exam-review/vX.Y -m "版本说明"
python -X utf8 publish.py
```

网页版更新时，完成上面的构建和校验，确认发布目录后运行 `python -X utf8 publish_web.py`。它只提交经过检查的网页文件和打印材料到网站分支，保留历史。源码推送与网站部署可分别执行。

原始题库、第三方依赖和试题材料各自保留原有权利。
