# PawPal · 北邮校园猫咪

英语课双语互动演示。默认英文，右上角切换中英文。每台设备独立保存语言和收藏，输入的地点、姓名和备注保留原文。

## 组员如何打开

下载仓库 ZIP 并解压，双击 index.html 即可离线试用。数据只保存在当前浏览器。GitHub Pages 从 main 根目录发布也可用这个单机模式。直接浏览 GitHub 仓库只会看到源码。

## 手机和投影电脑同步

1. 电脑安装 Node.js 20 或更新版本。在项目目录运行 `npm start`，无需 npm install。
2. 电脑打开 http://localhost:3000 ，点击顶部 **Phone QR / 手机扫码**。手机连接同一可信 Wi-Fi，用系统相机扫码，在浏览器打开即可。手机不用安装 Node.js 或运行命令。扫码后关闭电脑上的二维码窗口。也可以直接在手机浏览器输入电脑终端打印的局域网地址，例如 http://192.168.1.10:3000 。手机上的 localhost 指向手机自己，不能用它访问电脑。保持电脑终端运行，结束按 Ctrl+C。
3. 如果校园网隔离设备，可改用个人热点。检查电脑防火墙是否允许 Node 接收局域网连接。端口被占用时可在 macOS 上运行 `PORT=3100 npm start`。
4. 点击右上角头像，两端应显示 Shared demo / 共享演示。电脑保持首页或 Activity 页，关闭弹窗并退出搜索框，约 2.5 秒刷新一次。右上角头像 → Reset demo data 可恢复六只猫和示例记录，会同时重置共享数据。

## 课堂演示词与操作（约一分钟）

1. **电脑首页，点铃铛，展示后关闭。** “Shadow hasn’t been seen for four days. After 72 hours without a sighting, PawPal alerts our volunteers.”
2. **手机切到中文，点上报目击，选 Shadow，拍照或选相册，地点填 Library，提交。** “Imagine I spot Shadow near the library. I can share a photo and the location right from my phone.”
3. **电脑上看 Shadow 的状态变化，打开档案。** “The alert is gone. The team can now see my report alongside earlier sightings and vaccination records.”
4. **点 Luna → Apply to adopt，填示例信息并勾选条件。** “For adoption, we review the application, arrange a home visit and sign an agreement.” 依次确认审核、家访和协议。
5. **点 Monthly update。** “Once Luna moves in, her new family can keep the team updated every month.”

备用演示：Cat profiles → Register a cat 上传照片登记新猫。头像 → Submit for review 模拟新用户，重新打开头像 → Demo admin · Verify 后可继续上报。Activity → Add record 可记录喂食、清洁和就诊。

## 范围

课堂原型使用同一个模拟账号，审核、家访、签约和信用分均为演示逻辑。地点手填，提醒仅在页面内显示。没有真实登录、权限隔离或消息推送。仅在可信网络使用虚构资料，避免上传隐私照片或真实敏感地点，不要将服务直接暴露到公网。共享数据存放于 .data.json，单机模式受浏览器存储容量限制。

插画取自小组 PPT，图标来自 Lucide，许可见 assets/lucide-license.txt。原始课件、手绘导图和运行数据未纳入版本管理。公开发布前请确认插画授权。
