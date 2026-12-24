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
    <link rel="icon" type="image/svg+xml" href="<%=basePath%>/images/default.svg?v=ding2">
    <link rel="stylesheet" href="<%=basePath%>/css/exhibition.css?v=shang30">
    <link rel="stylesheet" href="<%=basePath%>/css/silhouettes.css?v=shang19">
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
    <div class="toast" id="toast" role="status" aria-atomic="true"></div>
    <button id="backHome" type="button">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M2 11 12 3 22 11M5 9V21H10V14H14V21H19V9"/>
        </svg>展览首页
    </button>
</header>

<div class="stage">
    <nav class="nav" id="nav" aria-label="功能区">
        <a class="nav-item" id="navManage" href="#viewManage">
            <svg class="nav-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M4 4H14V14H4ZM18 4H28V14H18ZM4 18H14V28H4ZM23 17V29M17 23H29"/>
            </svg>
            <span class="nav-text">分类管理</span>
        </a>
        <div id="navCategories">
            <div id="navStatus" role="status">正在加载展品…</div>
        </div>
    </nav>

    <main class="screen" id="screen">
        <section id="viewCover">
            <div class="cover">
                <div class="cover-figure">
                    <img id="coverImage" src="<%=basePath%>/images/exhibits/b-001.jpg" alt="“妇好”青铜鸮尊">
                </div>
                <div class="cover-copy">
                    <div class="cover-eyebrow" id="collectionSummary">商代图录</div>
                    <h1 class="cover-title">商朝文物展<span class="seal" aria-hidden="true">殷墟</span></h1>
                    <div class="cover-sub" aria-hidden="true">
                        <span>SHANG</span><span>CHAO</span><span>WEN</span><span>WU</span><span>ZHAN</span>
                    </div>
                    <p class="cover-lede">循青铜之纹，读甲骨之辞</p>
                    <button id="enterHall" type="button" disabled>进入展厅</button>
                    <div class="members">
                        <strong>策展小组</strong>
                        <span class="member">待补充</span>
                    </div>
                </div>
            </div>
        </section>

        <!-- 分类展板 -->
        <section id="viewBoard" class="hidden">
            <div class="board" role="region" aria-label="分类展板">
                <div class="board-stage">
                    <div class="stage-inscription" aria-hidden="true">
                        <span>商</span><b id="stageCategory"></b>
                    </div>
                    <div class="board-figure is-empty" id="boardFigure">
                        <img id="boardImage" alt="">
                        <div class="no-photo-note">
                            <div class="empty-text">这件展品还没有图片</div>
                            <div class="empty-action">选择「上传」补充展品照片</div>
                        </div>
                        <img class="empty-mark" src="<%=basePath%>/images/exhibits/b-003.jpg" alt="">
                    </div>
                    <div class="board-nav" role="group" aria-label="浏览同类展品">
                        <button class="page-turn" id="btnPrev" title="前一项（←）" aria-keyshortcuts="ArrowLeft" disabled>前一项</button>
                        <div id="boardThumbnails"></div>
                        <button class="page-turn" id="btnNext" title="后一项（→）" aria-keyshortcuts="ArrowRight" disabled>后一项</button>
                    </div>
                </div>
                <div class="board-page">
                    <div class="catalog-heading">
                        <svg viewBox="0 0 56 42" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5">
                            <use href="#horn"/><use href="#horn" transform="translate(56 0) scale(-1 1)"/>
                        </svg>
                        商代图录<span id="boardCounter"><b></b> / <span></span></span>
                    </div>
                    <h2 id="exhibitName" aria-live="polite">请先添加数据</h2>
                    <dl class="label-fields" aria-label="展品信息">
                        <div><dt>展品编号</dt><dd id="exhibitCode">—</dd></div>
                        <div><dt>所属分类</dt><dd id="exhibitCategory">—</dd></div>
                        <div><dt>ID</dt><dd id="exhibitId">—</dd></div>
                    </dl>
                    <div class="empty-note">
                        <div class="empty-text" role="status">本类尚无展品</div>
                        <div class="empty-action">选择「新增」添加第一件展品</div>
                    </div>
                    <div id="exhibitDesc" role="region" tabindex="0" aria-label="展品介绍"></div>
                    <div class="board-actions">
                        <button class="btn btn-primary" id="btnAdd" aria-label="新增展品">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12H20M12 4V20"/></svg>新增
                        </button>
                        <button class="btn" id="btnEdit" disabled>
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 13-13 4 4L8 20l-5 1Z M14 6l4 4M13 21h8"/></svg>修改
                        </button>
                        <button class="btn" id="btnUpload" aria-label="上传图片" disabled>
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15v5h18v-5M12 15V3M6 9l6-6 6 6"/></svg>上传
                        </button>
                        <button class="btn" id="btnDelete" disabled>
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg>删除
                        </button>
                    </div>
                </div>
            </div>

            <!-- 新增 / 修改表单 -->
            <dialog class="editor" id="exhibitEditor" aria-labelledby="exhibitEditorTitle">
                <h3 class="editor-title" id="exhibitEditorTitle">新增展品</h3>
                <div class="field">
                    <label for="fCode">展品编号<span class="required">必填</span></label>
                    <input type="text" id="fCode" required aria-errormessage="exhibitValidation" maxlength="20" placeholder="同一分类内不可重复">
                </div>
                <div class="field">
                    <label for="fName">展品名称<span class="required">必填</span></label>
                    <input type="text" id="fName" required aria-errormessage="exhibitValidation" maxlength="80" placeholder="请输入展品名称">
                </div>
                <div class="field">
                    <span>所属分类<span class="field-hint">自动填入</span></span>
                    <span id="fCategory"></span>
                </div>
                <div class="field description-field">
                    <label for="fDesc">展品介绍</label>
                    <span class="field-hint" id="formatHint">支持纯文字和 HTML。用 &lt;p&gt; 分段，&lt;strong&gt; 标出重点，&lt;a&gt; 添加链接。</span>
                    <textarea id="fDesc" aria-describedby="formatHint" placeholder="写下这件器物的观察线索"></textarea>
                </div>
                <div class="editor-actions">
                    <span id="exhibitValidation" class="editor-feedback" role="alert"></span>
                    <button class="btn" id="btnCancel">取消</button>
                    <button class="btn btn-primary" id="btnSave">保存</button>
                </div>
            </dialog>

            <!-- 上传图片 -->
            <dialog class="editor" id="uploadEditor" aria-labelledby="uploadTitle" aria-describedby="uploadTarget">
                <h3 class="editor-title" id="uploadTitle">上传图片</h3>
                <div class="field-hint" id="uploadTarget"></div>
                <div class="file-row">
                    <label class="file-choice">
                        <span>选择图片</span>
                        <input type="file" id="fFile" accept="image/jpeg,image/png,image/gif" aria-label="选择展品图片" aria-describedby="uploadHint">
                    </label>
                    <span id="exhibitFilename" aria-live="polite">未选择文件</span>
                </div>
                <div class="field-hint" id="uploadHint">支持 JPG、PNG、GIF，最大 5 MB。选好图片后可预览。</div>
                <img id="exhibitPreview" class="preview hidden" alt="待上传图片预览">
                <div class="editor-actions">
                    <span class="editor-feedback" role="alert"></span>
                    <button class="btn" id="btnUploadCancel">取消</button>
                    <button class="btn btn-primary" id="btnUploadSave" disabled>上传</button>
                </div>
            </dialog>
        </section>

        <!-- 分类管理 -->
        <section id="viewManage" class="hidden" aria-label="分类管理">
            <div class="mgr-tools hidden" id="iconEditor" role="group" aria-label="上传分类图标">
                <span class="icon-target">ID <b id="iconTarget"></b><span id="iconTitle"></span></span>
                <label class="file-choice">
                    <span>选择图标</span>
                    <input type="file" id="cFile" accept="image/jpeg,image/png,image/gif" aria-label="选择分类图标" aria-describedby="iconFilename iconHint">
                </label>
                <div class="icon-file">
                    <span id="iconFilename" aria-live="polite"></span>
                    <span class="field-hint" id="iconHint">上传后同步更新左侧导航和分类列表。</span>
                </div>
                <img id="categoryPreview" class="preview hidden" alt="待上传图标预览">
                <div class="mgr-buttons">
                    <button id="btnIconCancel">取消</button>
                    <button id="btnIconSave" disabled>上传</button>
                </div>
            </div>
            <div class="mgr-tools" id="categoryConsole" role="group" aria-label="分类信息">
                <label class="mgr-id">ID
                    <input type="text" id="cId" readonly tabindex="-1" placeholder="自动">
                </label>
                <label>分类编号<input type="text" id="cCode" required aria-errormessage="categoryValidation" maxlength="20" placeholder="必填"></label>
                <label>分类标题<input type="text" id="cTitle" required aria-errormessage="categoryValidation" maxlength="50" placeholder="必填"></label>
                <div class="mgr-buttons">
                    <button id="btnRefresh">刷新列表</button>
                    <button id="btnAddCategory">添加记录</button>
                    <button id="btnCategorySave" disabled>修改记录</button>
                </div>
            </div>

            <div class="mgr-panel">
                <template id="categoryTableRow">
                    <tr>
                        <td prop="id" class="id-cell"></td>
                        <td prop="icon"><div class="thumb"><img class="category-photo" alt=""></div></td>
                        <td prop="code" class="code-cell"></td>
                        <td prop="title"></td>
                        <td>
                            <div class="row-actions">
                                <button data-act="icon">上传</button>
                                <button data-act="edit">编辑</button>
                                <button data-act="del">删除</button>
                            </div>
                        </td>
                    </tr>
                </template>
                <div class="mgr-list" role="region" aria-label="分类记录">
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
                    <span id="categoryValidation" role="alert"></span>
                    <span id="categoryCount"></span>
                </div>
            </div>
        </section>
    </main>
</div>

<footer class="cover-foot">
    <div>江西财经大学 · 软件与物联网工程学院 · Web服务与RESTful技术</div>
</footer>

<script src="<%=basePath%>/js/exhibition.js?v=shang29"></script>
</body>
</html>
