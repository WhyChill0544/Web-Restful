/* ============================================================
   刻与铸｜商朝文物展 · 页面交互
   普通 JSON 接口复用 main.js 的 request(),
   文件上传用 FormData + $.ajax (processData / contentType 置 false).
   ============================================================ */

$(document).ready(function () {

    var basePath = $("body").data("base") || "";

    // 预览代数: 每次选图或清场均递增, 旧 FileReader 回调据此作废
    var previewSeq = 0;

    var state = {
        categories: [],
        currentCategory: null,   // {id, code, title, icon}
        exhibits: [],
        index: 0,
        view: "cover",           // cover | board | manage
        requestToken: 0          // 丢弃迟到的旧响应
    };

    /**
     * 判断一个异步回调是否仍然对应当前画面.
     * 只在视图、分类和目标都还匹配时才允许更新界面,
     * 避免"操作 A 后立刻切到 B, A 的旧回调把 B 的画面改掉".
     */
    function stillOn(expectView, categoryId, exhibitId) {
        if (state.view !== expectView) return false;
        if (categoryId != null) {
            if (!state.currentCategory) return false;
            if (String(state.currentCategory.id) !== String(categoryId)) return false;
        }
        if (exhibitId != null) {
            var item = currentExhibit();
            if (!item || String(item.id) !== String(exhibitId)) return false;
        }
        return true;
    }

    /* ---------------- 通用工具 ---------------- */

    function api(path) {
        return basePath + "/api" + path;
    }

    // 图片键有三种: builtin:xxx 是随项目发布的默认资源,
    // upload:xxx 是运行时上传到部署目录之外的文件,
    // 其余(如 exhibits/b-001.jpg)是随项目发布的图片.
    // 这样内置图与上传图互不干扰, 已入库的演示记录也能继续用.
    function assetUrl(key) {
        if (!key) return "";
        if (key.indexOf("builtin:") === 0) return basePath + "/images/" + key.substring(8);
        if (key.indexOf("upload:") === 0) return basePath + "/api/image/" + key.substring(7);
        // 兼容早期演示数据里没有前缀的上传键
        if (key.indexOf("categories/") === 0) return basePath + "/api/image/" + key;
        return basePath + "/images/" + key;
    }

    function toast(message, isError) {
        var $t = $("#toast");
        $t.text(message).toggleClass("is-error", !!isError).addClass("show");
        clearTimeout(toast._timer);
        toast._timer = setTimeout(function () {
            $t.removeClass("show");
        }, 2600);
    }

    function failMessage(xhr, fallback) {
        if (!xhr || xhr.status === 0) return "网络请求失败，请确认服务已启动";
        if (xhr.responseJSON && xhr.responseJSON.description) return xhr.responseJSON.description;
        return fallback || ("请求失败（" + xhr.status + "）");
    }

    // 业务码非 0 也按失败处理
    function onResult(response, ok, fail) {
        if (!response) return fail("服务未返回数据");
        if (response.code !== 0) return fail(response.description || "操作失败");
        ok(response);
    }

    function show(view) {
        $("#viewCover, #viewBoard, #viewManage").addClass("hidden");
        $("#" + view).removeClass("hidden");
        state.view = view === "viewBoard" ? "board"
            : (view === "viewManage" ? "manage" : "cover");
    }

    /* ---------------- 左侧功能区 ---------------- */

    // 导航和管理表共用展板的第一张照片，没有照片时显示分类图标。
    function setCategoryPhoto(category, items) {
        if (items) {
            var photo = items.find(function (item) { return item.photo; });
            category.firstPhoto = photo ? photo.photo : "";
        }
        var fallback = assetUrl(category.icon || "builtin:default.svg");
        var src = category.firstPhoto ? assetUrl(category.firstPhoto) : fallback;
        $(".category-photo[data-id='" + category.id + "']").each(function () {
            if ($(this).attr("src") === src) return;
            $(this).off("error").one("error", function () {
                $(this).attr("src", fallback);
            }).attr("src", src);
        });
    }

    // 按顺序加载缩略图，刷新分类后停止旧队列。
    function loadNavPhotos(categories, index) {
        if (categories !== state.categories) return;
        if (index >= categories.length) {
            $("#enterHall").prop("disabled", false);
            return;
        }
        var c = categories[index];
        function next() { loadNavPhotos(categories, index + 1); }
        request("post", api("/exhibit/list"), { categoryId: c.id }, function (res) {
            if (categories === state.categories && res && res.code === 0 && state.currentCategory !== c) {
                setCategoryPhoto(c, res.data || []);
                if (c.firstPhoto) $("#enterHall").prop("disabled", false);
            }
            next();
        }, next, true);
    }

    function renderNav() {
        var $wrap = $("#navCategories").empty();
        $.each(state.categories, function (i, c) {
            var $a = $("<a>").addClass("nav-item").attr("href", "javascript:void(0)")
                .attr("data-id", c.id);
            var $icon = $("<span>").addClass("nav-icon").append(
                $("<img>").addClass("category-photo").attr("data-id", c.id).attr("alt", ""));
            $a.append($icon).append($("<span>").addClass("nav-text").text(c.title));
            $wrap.append($a);
            setCategoryPhoto(c);
        });
        $("#enterHall").prop("disabled", state.categories.length > 0);
        markActiveNav();
    }

    function markActiveNav() {
        var id = state.currentCategory ? state.currentCategory.id : null;
        $(".nav-item").each(function () {
            var $el = $(this);
            var isManage = $el.attr("id") === "navManage";
            $el.toggleClass("active", isManage ? state.view === "manage" : id !== null && String($el.attr("data-id")) === String(id));
        });
    }

    /* ---------------- 分类列表 ---------------- */

    function categoryFeedback(message, error) {
        $("#categoryFeedback").text(message).toggleClass("is-error", !!error);
    }

    function categoryError(message) {
        categoryFeedback(message, true);
        if (state.view !== "manage") toast(message, true);
    }

    // 增删改或上传后自动重查列表，保留本次操作的服务器反馈。
    function loadCategories(actionMessage) {
        categoryFeedback(actionMessage || "正在查询…");
        request("post", api("/category/list"), {}, function (response) {
            onResult(response, function (res) {
                var categories = res.data || [];
                // 只在列表发生变化时重建，等待展品查询时沿用同一分类的首图。
                var unchanged = categories.length === state.categories.length && categories.every(function (c, i) {
                    var old = state.categories[i];
                    return old.id === c.id && old.title === c.title && old.code === c.code && old.icon === c.icon;
                });
                if (unchanged && categories.length) {
                    // 保留已有节点和首图，替换数组以停止上一次的查询队列。
                    state.categories = state.categories.slice();
                } else {
                    $.each(categories, function (i, c) {
                        var old = findCategory(c.id);
                        if (old) c.firstPhoto = old.firstPhoto;
                    });
                    state.categories = categories;
                    renderCategoryTable();
                    renderNav();
                }
                loadNavPhotos(state.categories, 0);
                categoryFeedback(actionMessage || res.description);
            }, categoryError);
        }, function (xhr) {
            categoryError(failMessage(xhr, "读取分类失败"));
        }, true);
    }

    /* ---------------- 展板 ---------------- */

    /**
     * 读取某分类的展品.
     * keepId 给定时, 重新加载后回到这一件(例如换图或改资料后仍停在原展品);
     * 未给定时从头开始(例如刚切换分类).
     */
    function loadExhibits(category, keepId, done) {
        if (typeof keepId === "function") { done = keepId; keepId = null; }
        // 回首页或删除分类后可能已经没有当前分类, 直接返回不请求
        if (!category || category.id == null) {
            if (typeof done === "function") done();
            return;
        }
        var token = ++state.requestToken;
        request("post", api("/exhibit/list"), { categoryId: category.id }, function (response) {
            // 迟到的旧请求不能盖掉新选择
            if (token !== state.requestToken) return;
            onResult(response, function (res) {
                state.exhibits = res.data || [];
                setCategoryPhoto(category, state.exhibits);
                state.index = 0;
                if (keepId) {
                    for (var i = 0; i < state.exhibits.length; i++) {
                        if (String(state.exhibits[i].id) === String(keepId)) {
                            state.index = i;
                            break;
                        }
                    }
                }
                renderBoard();
                if (typeof done === "function") done();
            }, function (msg) {
                toast(msg, true);
            }, true);
        }, function (xhr) {
            if (token !== state.requestToken) return;
            toast(failMessage(xhr, "读取展品失败"), true);
        }, true);
    }

    function currentExhibit() {
        if (!state.exhibits.length) return null;
        if (state.index < 0) state.index = 0;
        if (state.index >= state.exhibits.length) state.index = state.exhibits.length - 1;
        return state.exhibits[state.index];
    }

    // 只从惰性模板读取文本和允许的标签，不把粘贴的节点、样式或事件带入展板。
    function renderDescription(source) {
        var target = document.getElementById("exhibitDesc");
        var template = document.createElement("template");
        template.innerHTML = source;
        var allowed = ["p", "div", "br", "span", "strong", "b", "em", "i", "u", "mark", "sub", "sup", "ul", "ol", "li", "a"];
        var skip = ["script", "style", "noscript", "iframe", "object", "template", "svg", "math"];

        function copyChildren(from, into) {
            from.childNodes.forEach(function (node) {
                if (node.nodeType === Node.TEXT_NODE) {
                    into.appendChild(document.createTextNode(node.data));
                    return;
                }
                if (node.nodeType !== Node.ELEMENT_NODE || skip.includes(node.localName)) return;
                var tag = node.localName;
                var href = (node.getAttribute("href") || "").trim();
                if (!allowed.includes(tag) || (tag === "a" && !/^https?:\/\//i.test(href))) {
                    copyChildren(node, into);
                    return;
                }
                var clean = document.createElement(tag);
                if (tag === "a") {
                    clean.href = href;
                    clean.target = "_blank";
                    clean.rel = "noopener noreferrer";
                }
                copyChildren(node, clean);
                into.appendChild(clean);
            });
        }
        target.replaceChildren();
        copyChildren(template.content, target);
        target.scrollTop = 0;
    }

    function renderBoard() {
        var cat = state.currentCategory;
        var item = currentExhibit();
        var total = state.exhibits.length;

        $("#boardCounter").text(total ? (state.index + 1) + " / " + total : "0 / 0");
        $("#exhibitCategory").text(cat ? cat.title : "—");

        // 每次渲染先复位图片区域, 清掉上一件留下的 src / alt / 内联 display,
        // 再按 空分类 / 有展品无图 / 正常图片 三种状态分别设置
        var $figure = $("#boardFigure");
        var $image = $("#boardImage");
        $figure.removeClass("is-empty no-photo");
        $image.removeAttr("src").removeAttr("alt").css("display", "");

        if (!item) {
            $figure.addClass("is-empty");
            $image.hide();
            $("#exhibitName").text("请先添加数据");
            $("#exhibitId").text("—");
            $("#exhibitCode").text("—");
            $("#exhibitDesc").text("");
        } else {
            var url = item.photo ? assetUrl(item.photo) : "";
            if (url) {
                $image.attr("src", url).attr("alt", item.name);
            } else {
                // 有记录但还没传图: 显示"待上传图片", 不能显示成空分类
                $figure.addClass("no-photo");
                $image.hide();
            }
            $("#exhibitName").text(item.name);
            $("#exhibitId").text(item.id);
            $("#exhibitCode").text(item.code);
            renderDescription(item.description || "");
        }

        // 首尾边界与空状态
        $("#btnPrev").prop("disabled", !item || state.index <= 0);
        $("#btnNext").prop("disabled", !item || state.index >= total - 1);
        $("#btnEdit").prop("disabled", !item);
        $("#btnDelete").prop("disabled", !item);
        $("#btnUpload").prop("disabled", !item);

        hideEditors();
        markActiveNav();
    }

    function openCategory(category) {
        state.currentCategory = category;
        show("viewBoard");
        // 清掉上一类的展品与任何未确认的选图, 避免闪烁旧数据或换错图
        state.exhibits = [];
        state.index = 0;
        hideEditors();
        renderBoard();
        loadExhibits(category);
    }

    /* ---------------- 展品表单 ---------------- */

    // hideEditors 会连同已选文件一起清空:
    // 否则给 A1 选好图后切到 A2 再点上传, 会把 A1 的图传到 A2.
    function hideEditors() {
        $(".board").prop("inert", false);
        $("#exhibitEditor").addClass("hidden");
        resetUploadEditors();
    }

    function resetUploadEditors() {
        $("#uploadEditor").addClass("hidden").removeAttr("data-target-id");
        $("#iconEditor").addClass("hidden").removeAttr("data-icon-id");
        $("#fFile").val("");
        $("#cFile").val("");
        // 递增预览代数, 让在途的 FileReader 回调作废
        previewSeq++;
        $("#exhibitPreview").addClass("hidden").attr("src", "");
        $("#categoryPreview").addClass("hidden").attr("src", "");
    }

    /**
     * 只清掉某一侧的上传面板.
     * 上传 A 的回调不能顺手清掉 B 已经选好的文件,
     * 所以清场动作都按目标 ID 收窄范围.
     */
    function closeUploadIf(selector, targetId) {
        var $panel = $(selector);
        var attr = selector === "#uploadEditor" ? "data-target-id" : "data-icon-id";
        var current = $panel.attr(attr);
        if (current === undefined) return;
        if (String(current) !== String(targetId)) return;

        $panel.addClass("hidden").removeAttr(attr);
        if (selector === "#uploadEditor") {
            $(".board").prop("inert", false);
            $("#fFile").val("");
            $("#exhibitPreview").addClass("hidden").attr("src", "");
        } else {
            $("#cFile").val("");
            $("#categoryPreview").addClass("hidden").attr("src", "");
        }
        previewSeq++;
    }

    /** 在本地预览选中的图片, 不经过服务器 */
    function previewFile(inputSelector, imgSelector) {
        var input = $(inputSelector)[0];
        var $img = $(imgSelector);
        if (!input || !input.files || !input.files.length) {
            $img.addClass("hidden").attr("src", "");
            return;
        }
        var file = input.files[0];
        if (!/^image\//.test(file.type)) {
            toast("请选择图片文件", true);
            $(inputSelector).val("");
            $img.addClass("hidden").attr("src", "");
            return;
        }
        // 每次预览都领一个新号, 旧读取完成时若号已过期就丢弃,
        // 避免先选 A 再选 B 时 A 的慢读取把 B 的预览盖掉
        var seq = ++previewSeq;
        var reader = new FileReader();
        reader.onload = function (e) {
            if (seq !== previewSeq) return;
            $img.attr("src", e.target.result).removeClass("hidden");
        };
        reader.readAsDataURL(file);
    }

    function openAddForm() {
        var cat = state.currentCategory;
        if (!cat) return;
        hideEditors();
        $("#exhibitEditorTitle").text("新增展品");
        $("#fCode").val("");
        $("#fName").val("");
        $("#fDesc").val("");
        $("#fCategory").text(cat.title);
        $("#exhibitEditor").removeAttr("data-edit-id").removeClass("hidden");
        $(".board").prop("inert", true);
        $("#fCode").trigger("focus");
    }

    function openEditForm() {
        var item = currentExhibit();
        if (!item) return;
        hideEditors();
        $("#exhibitEditorTitle").text("修改展品");
        $("#fCode").val(item.code);
        $("#fName").val(item.name);
        $("#fDesc").val(item.description || "");
        $("#fCategory").text(state.currentCategory ? state.currentCategory.title : "");
        $("#exhibitEditor").attr("data-edit-id", item.id).removeClass("hidden");
        $(".board").prop("inert", true);
        $("#fCode").trigger("focus");
    }

    function openUploadForm() {
        var item = currentExhibit();
        if (!item) return;
        hideEditors();
        $(".board").prop("inert", true);
        $("#uploadEditor").removeClass("hidden")
            .attr("data-target-id", item.id)
            .attr("data-target-code", item.code);
        $("#uploadTarget").text("目标展品：" + item.name + "（" + item.code + "）");
        $("#fFile").trigger("focus");
    }

    function saveExhibit() {
        var cat = state.currentCategory;
        if (!cat) return;
        var editId = $("#exhibitEditor").attr("data-edit-id");
        var payload = {
            code: $.trim($("#fCode").val()),
            name: $.trim($("#fName").val()),
            description: $.trim($("#fDesc").val()),
            categoryId: cat.id
        };
        if (!payload.code) { toast("请填写展品编号", true); return; }
        if (!payload.name) { toast("请填写展品名称", true); return; }

        var isEdit = !!editId;
        if (isEdit) payload.id = Number(editId);

        request("post", api(isEdit ? "/exhibit/update" : "/exhibit/add"), payload, function (response) {
            onResult(response, function (res) {
                // 保存期间若已切到别的分类，只提示不回写界面
                toast(res.description);
                if (!stillOn("board", cat.id)) return;
                // 保存后停在刚保存的那一件
                var savedId = res.data && res.data.id;
                loadExhibits(cat, savedId);
            }, function (msg) { toast(msg, true); }, true);
        }, function (xhr) {
            toast(failMessage(xhr, "保存失败"), true);
        }, true);
    }

    function deleteExhibit() {
        var item = currentExhibit();
        var cat = state.currentCategory;
        if (!item || !cat) return;
        if (!window.confirm("确认删除展品「" + item.name + "」？此操作不可撤销。")) return;

        var keepIndex = state.index;
        var deletingId = item.id;
        request("post", api("/exhibit/delete"), { id: deletingId, categoryId: cat.id }, function (response) {
            onResult(response, function (res) {
                toast(res.description);
                if (!stillOn("board", cat.id)) return;
                // 删除后由 loadExhibits 从头加载, 再按原位置收敛到相邻记录
                loadExhibits(cat, null, function () {
                    if (state.exhibits.length) {
                        state.index = Math.min(keepIndex, state.exhibits.length - 1);
                        renderBoard();
                    }
                });
            }, function (msg) { toast(msg, true); }, true);
        }, function (xhr) {
            toast(failMessage(xhr, "删除失败"), true);
        }, true);
    }

    /* ---------------- 展品图片上传 ---------------- */

    function uploadExhibitPhoto() {
        // 目标在打开上传面板时就锁定, 不随切换展品而改变,
        // 避免把一件展品的图传到另一件.
        var targetId = $("#uploadEditor").attr("data-target-id");
        var cat = state.currentCategory;
        if (!targetId || !cat) { toast("请先选择要换图的展品", true); return false; }

        var input = $("#fFile")[0];
        if (!input.files || !input.files.length) { toast("请选择图片文件", true); return false; }

        var fd = new FormData();
        fd.append("id", targetId);
        fd.append("categoryId", cat.id);
        fd.append("file", input.files[0]);

        $.ajax({
            url: api("/upload/exhibit"),
            method: "POST",
            data: fd,
            processData: false,
            contentType: false,
            success: function (response) {
                // 回调只在仍停在这个分类、这件展品时才刷新界面
                if (!stillOn("board", cat.id, targetId)) return;
                onResult(response, function (res) {
                    toast(res.description);
                    // 只关掉这件展品的面板, 不碰别的选择
                    closeUploadIf("#uploadEditor", targetId);
                    loadExhibits(cat, targetId);
                }, function (msg) { toast(msg, true); });
            },
            error: function (xhr) {
                if (!stillOn("board", cat.id, targetId)) return;
                toast(failMessage(xhr, "上传失败"), true);
            }
        });
        return false;
    }

    /* ---------------- 分类管理 ---------------- */

    function renderCategoryTable() {
        var $body = $("#categoryBody").empty();
        $("#categoryCount").text("共 " + state.categories.length + " 个分类");
        if (!state.categories.length) {
            $body.append($("<tr>").append(
                $("<td>").attr("colspan", 5).text("尚无分类，请在上方填写编号和标题后添加记录。")
            ));
            return;
        }
        $.each(state.categories, function (i, c) {
            var $tr = $($("#categoryTableRow").html()).attr("data-id", c.id)
                .toggleClass("editing", $("#cId").val() === String(c.id));
            $tr.find("[prop='id']").text(c.id);
            $tr.find("[prop='code']").text(c.code);
            $tr.find("[prop='title']").text(c.title);
            $tr.find("[prop='icon'] img").attr("data-id", c.id).attr("alt", c.title);
            $body.append($tr);
        });
    }

    function findCategory(id) {
        for (var i = 0; i < state.categories.length; i++) {
            if (String(state.categories[i].id) === String(id)) return state.categories[i];
        }
        return null;
    }

    function editCategory(cat) {
        $("#cId").val(cat ? cat.id : "");
        $("#cCode").val(cat ? cat.code : "");
        $("#cTitle").val(cat ? cat.title : "");
        $("#btnCategorySave").prop("disabled", !cat);
        $("#btnAddCategory").text(cat ? "取消编辑" : "添加记录");
        $("#categoryBody tr").removeClass("editing");
        if (cat) {
            resetUploadEditors();
            $("#categoryBody tr[data-id='" + cat.id + "']").addClass("editing");
            $("#cCode").trigger("focus");
        }
    }

    function saveCategory() {
        var editId = $("#cId").val();
        var payload = {
            code: $.trim($("#cCode").val()),
            title: $.trim($("#cTitle").val())
        };
        if (!payload.code) { $("#cCode").trigger("focus"); toast("请填写分类编号", true); return; }
        if (!payload.title) { $("#cTitle").trigger("focus"); toast("请填写分类标题", true); return; }
        if (editId) payload.id = Number(editId);

        request("post", api(editId ? "/category/update" : "/category/add"), payload, function (response) {
            onResult(response, function (res) {
                editCategory(null);
                loadCategories(res.description);
            }, categoryError);
        }, function (xhr) {
            categoryError(failMessage(xhr, "保存失败"));
        }, true);
    }

    function deleteCategory(id) {
        var cat = findCategory(id);
        if (!cat) return;
        if (!window.confirm("确认删除分类「" + cat.title + "」？\n若该分类下仍有展品，系统将拒绝删除。")) return;

        request("post", api("/category/delete"), { id: cat.id }, function (response) {
            onResult(response, function (res) {
                if ($("#cId").val() === String(cat.id)) editCategory(null);
                closeUploadIf("#iconEditor", cat.id);
                loadCategories(res.description);
            }, categoryError);
        }, function (xhr) {
            categoryError(failMessage(xhr, "删除失败"));
        }, true);
    }

    function uploadCategoryIcon() {
        // 目标在打开面板时就锁定
        var targetId = $("#iconEditor").attr("data-icon-id");
        if (!targetId) { toast("请先选择要换图的分类", true); return; }
        var input = $("#cFile")[0];
        if (!input.files || !input.files.length) { toast("请选择图标文件", true); return; }

        var fd = new FormData();
        fd.append("id", targetId);
        fd.append("file", input.files[0]);

        $.ajax({
            url: api("/upload/category"),
            method: "POST",
            data: fd,
            processData: false,
            contentType: false,
            success: function (response) {
                onResult(response, function (res) {
                    closeUploadIf("#iconEditor", targetId);
                    loadCategories(res.description);
                }, categoryError);
            },
            error: function (xhr) {
                categoryError(failMessage(xhr, "上传失败"));
            }
        });
    }

    /* ---------------- 事件绑定 ---------------- */

    $("#enterHall").on("click", function () {
        var first = state.categories.find(function (cat) { return cat.firstPhoto; });
        if (state.categories.length) openCategory(first || state.categories[0]);
        else $("#navManage").trigger("click");
    });

    $("#brandHome, #backHome").on("click", function () {
        state.requestToken++;
        hideEditors();
        state.currentCategory = null;
        state.exhibits = [];
        state.index = 0;
        show("viewCover");
        markActiveNav();
    });

    $("#navManage").on("click", function () {
        state.requestToken++;
        hideEditors();
        show("viewManage");
        state.currentCategory = null;
        editCategory(null);
        markActiveNav();
        loadCategories();
    });

    $("#navCategories").on("click", ".nav-item", function () {
        var id = $(this).attr("data-id");
        var cat = findCategory(id);
        if (cat) openCategory(cat);
    });

    $("#btnPrev").on("click", function () {
        if (state.index > 0) { state.index--; renderBoard(); }
    });

    $("#btnNext").on("click", function () {
        if (state.index < state.exhibits.length - 1) { state.index++; renderBoard(); }
    });

    $("#btnAdd").on("click", openAddForm);
    $("#btnEdit").on("click", openEditForm);
    $("#btnDelete").on("click", deleteExhibit);
    $("#btnUpload").on("click", openUploadForm);

    $("#btnSave").on("click", saveExhibit);
    $("#btnCancel").on("click", hideEditors);
    $("#btnUploadSave").on("click", uploadExhibitPhoto);
    // 取消上传: 清掉已选文件并收起面板, 原图保持不变
    $("#btnUploadCancel").on("click", hideEditors);
    $("#fFile").on("change", function () {
        previewFile("#fFile", "#exhibitPreview");
    });

    $("#btnRefresh").on("click", function () {
        resetUploadEditors();
        editCategory(null);
        loadCategories();
    });
    $("#btnAddCategory").on("click", function () {
        if ($("#cId").val()) editCategory(null);
        else saveCategory();
    });
    $("#btnCategorySave").on("click", saveCategory);
    $("#btnIconSave").on("click", uploadCategoryIcon);
    $("#btnIconCancel").on("click", function () {
        resetUploadEditors();
    });
    $("#cFile").on("change", function () {
        previewFile("#cFile", "#categoryPreview");
        $("#iconFilename").text(this.files.length ? this.files[0].name : "未选择文件");
    });

    $("#categoryBody").on("click", "button", function () {
        var act = $(this).attr("data-act");
        var id = $(this).closest("tr").attr("data-id");
        if (act === "edit") editCategory(findCategory(id));
        if (act === "del") deleteCategory(id);
        if (act === "icon") {
            // 每次打开都先清空旧文件和预览, 避免沿用上一次选择的图
            hideEditors();
            $("#iconEditor").attr("data-icon-id", id).removeClass("hidden");
            $("#iconTarget").text(id);
            $("#iconTitle").text(findCategory(id).title);
            $("#iconFilename").text("未选择文件 · JPG、PNG 或 GIF，最大 5 MB");
            $("#cFile").trigger("focus");
        }
    });

    /* ---------------- 启动 ---------------- */

    show("viewCover");
    loadCategories();
});
