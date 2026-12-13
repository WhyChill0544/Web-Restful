# 文物展系统

新组员先接受 GitHub 仓库邀请，再按下面三步运行项目。已有项目？直接看[日常提交](#work)。

准备好 Git、IntelliJ IDEA、JDK 21、SQL Server 和 Tomcat 10。

<a id="clone"></a>

## 1. 在 IDEA 登录 GitHub 并克隆项目

1. 按 `Ctrl + Alt + S` 打开设置，进入「版本控制 → GitHub」。
2. 点 **＋ → 通过 GitHub 登录**，在浏览器用受邀账号登录并授权。回到 IDEA，确认列表里有自己的账号。
3. 在 IDEA 首页点「克隆仓库」，选 URL，粘贴下面的地址，选一个空目录，点「克隆」。

```text
https://github.com/WhyChill0544/Web-Restful.git
```

打开项目，在「文件 → 项目结构 → 项目」里选 JDK 21，等待 Maven 同步完成。

<a id="db"></a>

## 2. 连接自己的数据库

1. 在 SQL Server 中新建 `restful` 数据库。已有同名库可跳过。
2. 在 `src/main/resources/META-INF/` 下**复制** [persistence.xml.example](src/main/resources/META-INF/persistence.xml.example)，将副本命名为 `persistence.xml`，保留原文件。
3. 只在副本里填写自己的数据库账号和密码，核对地址和端口（默认 `127.0.0.1:1433`）。
4. 打开 [DatabaseCheck.java](src/test/java/restful/DatabaseCheck.java)，点 `main` 左侧的 ▶。看到 **`DB_OK:restful`** 就连上了。

<a id="run"></a>

## 3. 选择自己的 Tomcat 并运行

刚克隆时，IDEA 顶部显示的 **Tomcat-Template** 是共享运行模板。按下面的步骤配置一次即可。

1. 点顶部 `Tomcat-Template` 旁的下拉箭头 →「编辑配置」，选中模板，点「复制配置」。
2. 将副本命名为 `Web-Restful Tomcat`，取消勾选「存储为项目文件」。
3. 在「服务器」页打开 **「应用程序服务器」下拉框，选择自己电脑上的 Tomcat**，例如 `Tomcat 10.0.27`。没找到自己的版本时，点「配置 → ＋ → Tomcat 服务器」，选择本机 Tomcat 安装目录。
4. 点「确定」，在顶部选 `Web-Restful Tomcat`，点 ▶。打开 [hello 接口](http://127.0.0.1:8080/restful/api/my/hello)，看到 **`hello, world!`** 就成功了。

<details>
<summary>找不到 Tomcat 或启动后出现 404？</summary>

- 找不到部署工件时，先重新加载 Maven，再检查「部署」里的 `restful:war exploded` 和应用上下文 `/restful`。默认端口为 `8080`。
- IDEA 没有 Tomcat 集成时，在项目根目录运行 `.\mvnw.cmd clean package`。将 `target\restful-1.0-SNAPSHOT.war` 复制到已停止的 Tomcat 的 `webapps` 目录，副本改名为 `restful.war`，再启动 Tomcat。WAR 可能含密码，请勿分享。

</details>

<a id="work"></a>

## 日常提交

| 步骤 | 操作 |
| --- | --- |
| 拉取更新 | 切到 `main`，按 `Ctrl + T` |
| 开始任务 | 点分支名 →「新建分支」，例如 `feature/category`。继续旧任务就切回原分支 |
| 本地提交 | 按 `Ctrl + K`，只勾选任务文件，跳过 `Tomcat-Template.run.xml`，写说明，点「提交」 |
| 推送到 GitHub | 按 `Ctrl + Shift + K`，确认目标是自己的任务分支，点「推送」 |
| 申请合并 | [创建 PR](https://github.com/WhyChill0544/Web-Restful/compare)，`base` 选 `main`，`compare` 选自己的分支，写明改动和测试结果，发给其他组员检查 |

<a id="sync"></a>

**同步其他组员的代码**

先提交手头改动，切到 `main` 按 `Ctrl + T`。再切回自己的分支，点分支菜单中的 `main` →「将 main 合并到当前分支」。

[分工、PR 审核与冲突处理](协作说明.md) · [IDEA 登录 GitHub 官方说明](https://www.jetbrains.com/help/idea/set-up-a-github-account.html)
