# 刻与铸｜商朝文物展

## 1. 用 IDEA 打开项目并配置 Tomcat

1. 解压 ZIP 或[克隆仓库](https://github.com/WhyChill0544/Web-Restful)，用 IDEA 打开包含 `pom.xml` 的项目目录，选择 **JDK 21**，等待 Maven 同步完成。
2. 点顶部运行配置下拉框 →「编辑配置」→ `Tomcat-Template`。在「服务器」页把「应用程序服务器」换成**自己电脑上的 Tomcat 10**，HTTP 端口填 `8080`。列表为空时，点「配置 → ＋ → Tomcat 服务器」，选择包含 `bin` 和 `conf` 的安装目录。
3. 切到「部署」页，选中原来的部署项点「−」移除，再点「＋ → 工件」，选择 **`restful:war exploded`**。将下方「应用程序上下文」改为 **`/restful`**，点「确定」。

## 2. 在 SSMS 建库并导入展品

打开 SSMS，连接本机 SQL Server，点「新建查询」，粘贴下面的建库脚本，按 **F5** 执行。已有 `restful` 库可跳过这一步。

```sql
IF DB_ID(N'restful') IS NULL
    CREATE DATABASE [restful];
```

再按 **Ctrl + O** 依次打开以下文件，每个文件都按 **F5** 完整执行，第一份成功后再执行第二份。

1. [db/exhibition.sql](db/exhibition.sql) 创建分类表和展品表。
2. [db/demo.sql](db/demo.sql) 导入 **6 个分类、42 件展品**。

## 3. 填写数据库密码并启动

1. 在 [src/main/resources/META-INF/](src/main/resources/META-INF/) 中复制 `persistence.xml.example`，粘贴到同一目录，将副本命名为 **`persistence.xml`**，保留原文件。
2. 打开副本，把 `jakarta.persistence.jdbc.password` 的 `value` 改成**自己的 SQL Server 密码**。如果账号不是 `sa`，同时修改 `jakarta.persistence.jdbc.user`。确认地址和端口与本机一致，默认是 `127.0.0.1:1433`。
3. 在 IDEA 运行 `Tomcat-Template`，部署成功后打开[商朝文物展首页](http://127.0.0.1:8080/restful/jsp/index.jsp)。

<a id="work"></a>

**组员协作**　从最新的 `main` 创建任务分支，提交后推送分支并发起 PR。不要提交个人 `persistence.xml` 或本机 Tomcat 配置。
