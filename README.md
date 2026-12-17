# 期末刷题

数据库原理和操作系统的双科复习工具。共 397 道题，支持逐题解析、错题和收藏、术语速查、分卷背题、打印、AI 答疑、实验和讲解课件。

## 下载和版本记录

- [下载安卓 1.7 双科版 APK](https://raw.githubusercontent.com/lweimin365-stack/-/final-exam-review/releases/android/v1.7/Final-Exam-Review-v1.7.apk)（安卓 7.0 及以上）
- [查看 1.0 至 1.7 的更新、安装包和网页源码](CHANGELOG.md) · [校验安装包的 SHA-256](releases/SHA256SUMS)
- [iPhone 使用说明](mobile/iphone-guide.txt) · [iPhone 构建入口](mobile/iphone_build.py) · [iPhone 1.7 源码](https://github.com/lweimin365-stack/-/tree/refs/tags/final-exam-review/ios-v1.7/mobile)

本项目在独立的 `final-exam-review` 分支中。下载本分支源码可用 [项目 ZIP](https://github.com/lweimin365-stack/-/archive/refs/heads/final-exam-review.zip)。如需保留版本历史，请使用下面的命令。

```powershell
git clone --single-branch --branch final-exam-review https://github.com/lweimin365-stack/-.git Final-Exam-Review
cd Final-Exam-Review
git fetch origin "refs/tags/final-exam-review/*:refs/tags/final-exam-review/*"
```

早期版本按原 APK 归档，历史提交时间对应整理时间。每个版本的 `index.html` 都直接来自该版 APK，保留了实际发布的 HTML、CSS、JavaScript 和题库。1.0 至 1.6 没有留存各自独立的安卓 Java 工程。1.7 起提供可编辑的完整项目，主分支还包含后续 iPhone 适配。仓库未启用网页托管。

## 功能

| 课程 | 题库 | 实验 |
| --- | --- | --- |
| 数据库原理 | 10 卷、345 题 | 可编辑 SQLite、成绩筛选、候选码和死锁推演 |
| 操作系统 | 6 章、52 题 | 作业调度、分页置换、磁盘调度、信号量与银行家算法 |

两门课分别保存练习、记忆和实验记录。操作系统按题目注明的三组来源归类，重复出现的题目只计一次。题干和原讲义不一致的地方带有提示。AI 功能需自行配置兼容 Chat Completions 的 HTTPS 接口，使用时会把选中的教学内容和对话发送给该服务商，可能产生费用。请勿提交密钥和学习记录。

## 源码与构建

- `mobile/` 保存 Android Java 工程、网页、课件与仿真代码、测试，以及 iPhone 适配代码。
- `mobile/inputs/` 保存生成复习应用所需的课程正文和表格。原始文档及其作者元数据不随仓库发布。
- `releases/android/` 保存原签名安装包、网页快照、版本说明与校验值。快照依赖安卓接口，完整运行请安装 APK。
- 第三方库及其许可文件位于 `mobile/`。请保留相应声明。

以下在 Windows 的仓库根目录运行。使用 Python 3.12、Node.js、Microsoft Edge 和 Java。安卓 SDK 工具使用项目内固定版本，通过 `toolchain.py` 下载并验证。

```powershell
python -m pip install -r requirements.txt
npm install
python -X utf8 mobile/extract.py
node mobile/make-print.cjs
node mobile/make-os-print.cjs
python -X utf8 mobile/merge-print.py
python -X utf8 mobile/iphone_build.py
python -m pip install --target mobile/build/iphone-deps segno==1.6.6
python -X utf8 mobile/iphone-dist.py
```

网页和 14 份打印材料生成在 `mobile/assets/`。iPhone 输出在 `output/iPhone/`。HTTPS 网站包和 Scriptable 离线包是两种独立的方式。局域网预览可使用生成的启动脚本，普通 HTTP 页面不接收 API 密钥。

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
node mobile/test-iphone.cjs
node mobile/test-iphone-container.cjs
```

浏览器和模拟容器测试不能覆盖所有手机硬件或第三方服务的行为。语音和录制能力受设备影响。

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

原始题库、第三方依赖和试题材料各自保留原有权利。
