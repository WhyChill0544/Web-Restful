<!DOCTYPE html>
<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%
    String path = request.getContextPath();
    String basePath = request.getScheme() + "://" + request.getServerName() + ":" + request.getServerPort() + path;
%>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>刻与铸｜商朝文物展</title>
    <link rel="icon" href="<%=basePath%>/icon/favicon-32x32.png">
    <link rel="stylesheet" href="<%=basePath%>/css/exhibition.css?v=shang8">
    <link rel="stylesheet" href="<%=basePath%>/css/silhouettes.css?v=shang4">
    <script src="<%=basePath%>/js/jquery/jquery.min.js"></script>
    <script src="<%=basePath%>/js/main.js"></script>
</head>
<body data-base="<%=basePath%>">

<header class="topbar">
    <button id="brandHome" type="button" title="返回展览首页">
        <svg viewBox="0 0 56 42" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
            <path id="horn" d="M27 10H15V4H4V17H9V9H11M27 14H14V23H6V31H16V27H10M24 17H18V22H23V20M27 17V27H20V34H12V38H24V31H27"/>
            <use href="#horn" transform="translate(56 0) scale(-1 1)"/>
        </svg>
        <span class="brand">刻与铸</span>
        <span class="brand-sep">商朝文物展</span>
    </button>
    <button id="backHome" type="button">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M2 11 12 3 22 11M5 9V21H10V14H14V21H19V9"/>
        </svg>展览首页
    </button>
</header>

<div class="stage">
    <nav class="nav" id="nav" aria-label="功能区">
        <a class="nav-item" id="navManage" href="javascript:void(0)">
            <svg class="nav-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M4 4H14V14H4ZM18 4H28V14H18ZM4 18H14V28H4ZM23 17V29M17 23H29"/>
            </svg>
            <span class="nav-text">分类管理</span>
        </a>
        <div id="navCategories"></div>
    </nav>

    <main class="screen" id="screen">
        <section id="viewCover">
            <div class="cover">
                <div class="cover-figure">
                    <img id="coverImage" src="<%=basePath%>/images/exhibits/b-001.jpg" alt="“妇好”青铜鸮尊">
                </div>
                <div class="cover-copy">
                    <div class="cover-eyebrow">刻与铸</div>
                    <h1 class="cover-title">商朝文物展<span class="seal" aria-hidden="true">殷墟</span></h1>
                    <div class="cover-sub" aria-hidden="true">
                        <span>SHANG</span><span>CHAO</span><span>WEN</span><span>WU</span><span>ZHAN</span>
                    </div>
                    <p class="cover-lede">循青铜之纹，读甲骨之辞</p>
                    <button id="enterHall" type="button" disabled>进入展厅<span aria-hidden="true"></span></button>
                </div>
            </div>
        </section>

        <!-- 分类展板 -->
        <section id="viewBoard" class="hidden">
            <div class="board-head">
                <h2 class="board-title" id="boardTitle">分类</h2>
                <div class="board-meta" id="boardCounter"></div>
            </div>

            <div class="board">
                <div class="board-figure is-empty" id="boardFigure">
                    <img id="boardImage" alt="">
                    <div class="no-photo-note">
                        <div class="empty-mark">待 图</div>
                        <div class="empty-text">这件展品还没有图片</div>
                        <div class="empty-action">点下方「上传图片」添加</div>
                    </div>
                    <div class="empty-note">
                        <div class="empty-mark">未 陈</div>
                        <div class="empty-text">本类尚无展品</div>
                        <div class="empty-action">点下方「新增展品」添加第一件</div>
                    </div>
                </div>

                <div class="label">
                    <div class="label-stamp hidden" id="exhibitStamp"></div>
                    <h3 class="label-name" id="exhibitName">请先添加数据</h3>
                    <div class="label-fields">
                        <div class="label-row">
                            <div class="label-key">ID</div>
                            <div class="label-val mono" id="exhibitId">—</div>
                        </div>
                        <div class="label-row">
                            <div class="label-key">展品编号</div>
                            <div class="label-val mono" id="exhibitCode">—</div>
                        </div>
                        <div class="label-row">
                            <div class="label-key">所属分类</div>
                            <div class="label-val" id="exhibitCategory">—</div>
                        </div>
                    </div>
                    <div class="label-desc" id="exhibitDesc"></div>
                </div>
            </div>

            <div class="board-actions">
                <div class="turn">
                    <button class="btn" id="btnPrev" disabled>前 一 项</button>
                    <button class="btn" id="btnNext" disabled>后 一 项</button>
                </div>
                <div class="turn">
                    <button class="btn btn-primary" id="btnAdd">新增展品</button>
                    <button class="btn btn-ghost" id="btnEdit" disabled>修改</button>
                    <button class="btn btn-danger" id="btnDelete" disabled>删除</button>
                    <button class="btn btn-ghost" id="btnUpload" disabled>上传图片</button>
                </div>
            </div>

            <!-- 新增 / 修改表单 -->
            <div class="editor hidden" id="exhibitEditor">
                <h3 class="editor-title" id="exhibitEditorTitle">新增展品</h3>
                <div class="field">
                    <label for="fCode">展品编号</label>
                    <input type="text" id="fCode" maxlength="20" placeholder="例如 B-004">
                </div>
                <div class="field">
                    <label for="fName">展品名称</label>
                    <input type="text" id="fName" maxlength="80" placeholder="例如 青铜爵">
                </div>
                <div class="field">
                    <label for="fCategory">所属分类</label>
                    <input type="text" id="fCategory" readonly>
                    <div class="field-hint">所属分类由当前入口自动带入，无需选择。</div>
                </div>
                <div class="field">
                    <label for="fDesc">展品文字介绍</label>
                    <textarea id="fDesc" maxlength="2000" placeholder="写下这件器物的观察线索"></textarea>
                </div>
                <div class="editor-actions">
                    <button class="btn btn-primary" id="btnSave">保存</button>
                    <button class="btn btn-ghost" id="btnCancel">取消</button>
                </div>
            </div>

            <!-- 上传图片 -->
            <div class="editor hidden" id="uploadEditor">
                <h3 class="editor-title">上传图片</h3>
                <div class="field-hint" id="uploadTarget"></div>
                <div class="field">
                    <label for="fFile">选择图片</label>
                    <input type="file" id="fFile" accept="image/jpeg,image/png,image/gif">
                    <div class="field-hint">支持 JPG、PNG、GIF，不超过 5 MB。选择后会先预览，确认无误再上传。</div>
                </div>
                <div class="field">
                    <img id="exhibitPreview" class="preview hidden" alt="待上传图片预览">
                </div>
                <div class="editor-actions">
                    <button class="btn btn-primary" id="btnUploadSave">上传</button>
                    <button class="btn btn-ghost" id="btnUploadCancel">取消</button>
                </div>
            </div>
        </section>

        <!-- 分类管理 -->
        <section id="viewManage" class="hidden" aria-label="分类管理">
            <div class="mgr-tools">
                <label class="mgr-id">ID
                    <input type="text" id="cId" readonly placeholder="自动">
                </label>
                <label>分类编号<input type="text" id="cCode" maxlength="20"></label>
                <label>分类标题<input type="text" id="cTitle" maxlength="50"></label>
                <div class="mgr-buttons">
                    <button id="btnRefresh">刷新列表</button>
                    <button id="btnAddCategory">添加记录</button>
                    <button id="btnCategorySave" disabled>修改记录</button>
                </div>
            </div>

            <div class="mgr-panel">
                <div class="mgr-list">
                    <table class="table" aria-label="分类列表">
                        <thead>
                        <tr>
                            <th>ID</th>
                            <th>分类图标</th>
                            <th>分类编号</th>
                            <th>分类标题</th>
                            <th>操作</th>
                        </tr>
                        </thead>
                        <tbody id="categoryBody"></tbody>
                    </table>
                </div>
                <div class="mgr-status">
                    <div role="status">服务器反馈信息：<span id="categoryFeedback"></span></div>
                    <span id="categoryCount"></span>
                </div>
            </div>

            <div class="editor hidden" id="iconEditor">
                <h3 class="editor-title">上传分类图标</h3>
                <div class="field-hint" id="iconTarget"></div>
                <div class="field">
                    <label for="cFile">选择图标</label>
                    <input type="file" id="cFile" accept="image/jpeg,image/png,image/gif">
                    <div class="field-hint">没有展品照片时，导航和列表使用该图标。支持 JPG、PNG、GIF，不超过 5 MB。</div>
                </div>
                <div class="field">
                    <img id="categoryPreview" class="preview hidden" alt="待上传图标预览">
                </div>
                <div class="editor-actions">
                    <button class="btn btn-primary" id="btnIconSave">上传</button>
                    <button class="btn btn-ghost" id="btnIconCancel">取消</button>
                </div>
            </div>
        </section>
    </main>
</div>

<footer class="cover-foot">
    <div class="members">组员：待补</div>
    <div>江西财经大学 · 软件与物联网工程学院 · Web服务与RESTful技术</div>
</footer>

<div class="toast" id="toast"></div>

<script src="<%=basePath%>/js/exhibition.js?v=shang8"></script>
</body>
</html>
