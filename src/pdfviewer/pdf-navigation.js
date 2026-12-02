/* jshint esversion: 8 */
this.default = function () {
    ej.pdfviewer.PdfViewer.Inject(
        ej.pdfviewer.Toolbar,
        ej.pdfviewer.Magnification,
        ej.pdfviewer.Navigation,
        ej.pdfviewer.LinkAnnotation,
        ej.pdfviewer.BookmarkView,
        ej.pdfviewer.ThumbnailView,
        ej.pdfviewer.Print,
        ej.pdfviewer.TextSelection,
        ej.pdfviewer.TextSearch,
        ej.pdfviewer.Annotation,
        ej.pdfviewer.FormFields,
        ej.pdfviewer.FormDesigner
    );

    var bookmarks = [];
    var currentPageNumber = '1';
    var totalPageCount = 0;
    var matchCase = false;
    var isTextSearchBoxOpen = false;
    var searchActive = false;
    var bookmarkScrollPosition = 0;
    var pageHandlerAttached = false;
    var viewer = null;
    var toolbar = null;
    var textSearchPopup;

    // Normalize bookmark results from different API response formats
    function normalizeBookmarkResult(result) {
        if (!result) return [];
        var typedResult = result;
        var bookmarkRoot = typedResult.bookmarks || typedResult.Bookmarks;
        var roots =
            (bookmarkRoot && (bookmarkRoot.bookMark || bookmarkRoot.bookmark || bookmarkRoot.BookMark)) ||
            bookmarkRoot ||
            (Array.isArray(result) ? result : []);
        var destinationRoot =
            typedResult.bookmarksDestination || typedResult.BookmarksDestination || {};
        var destinations =
            destinationRoot.bookMarkDestination ||
            destinationRoot.bookmarkDestination ||
            destinationRoot.BookMarkDestination ||
            destinationRoot;
        var flattened = [];

        var visit = function (nodes, depth) {
            if (depth === void 0) { depth = 0; }
            if (!Array.isArray(nodes)) return;
            nodes.forEach(function (node, index) {
                var typedNode = node;
                var id = typedNode.Id || typedNode.id || typedNode.BookmarkId || index;
                var destination =
                    (destinations && (destinations[Number(id)] || destinations[id])) ||
                    typedNode.destination ||
                    typedNode.Destination ||
                    {};
                var destinationTyped = destination;
                var pageIndex =
                    destinationTyped.PageIndex ||
                    destinationTyped.pageIndex ||
                    typedNode.PageIndex ||
                    typedNode.pageIndex;
                var y =
                    destinationTyped.Y ||
                    destinationTyped.y ||
                    typedNode.Y ||
                    typedNode.y ||
                    0;
                flattened.push({
                    id: depth + '-' + id + '-' + flattened.length,
                    title:
                        typedNode.Title ||
                        typedNode.title ||
                        typedNode.Text ||
                        typedNode.text ||
                        'Bookmark ' + (flattened.length + 1),
                    pageIndex: Number(pageIndex),
                    y: Number(y),
                    depth: depth
                });
                visit(
                    typedNode.Child || typedNode.child || typedNode.Children || typedNode.children,
                    depth + 1
                );
            });
        };
        visit(roots);
        return flattened.filter(function (bookmark) { return Number.isFinite(bookmark.pageIndex); });
    }

    // Create bookmark template element
    function bookmarkTemplate(data) {
        var div = document.createElement('div');
        div.className = 'bookmarks-list-item';
        div.style.paddingLeft = (data.depth * 16) + 'px';

        var header = document.createElement('div');
        header.className = 'e-list-item-header';
        header.textContent = 'Page ' + (data.pageIndex + 1);

        var content = document.createElement('div');
        content.className = 'e-list-content';
        content.textContent = data.title;

        div.appendChild(header);
        div.appendChild(content);
        return div;
    }

    // Retrieve bookmarks from PDF
    function retrieveBookmarks() {
        if (!viewer) return;
        try {
            var result = viewer.bookmark && viewer.bookmark.getBookmarks();
            bookmarks = normalizeBookmarkResult(result);
            renderBookmarks();
        } catch (error) {
            console.error('Error retrieving bookmarks:', error);
            bookmarks = [];
            renderBookmarks();
        }
    }

    // Handle bookmark selection
    function handleBookmarkSelect(index) {
        if (!viewer) return;
        var bookmarkContainer = document.querySelector('#bookmark_content_area');
        if (bookmarkContainer) {
            bookmarkScrollPosition = bookmarkContainer.scrollTop;
        }
        var selected = bookmarks[index];
        if (viewer.bookmark) {
            viewer.bookmark.goToBookmark(selected.pageIndex, selected.y);
        }
        setTimeout(function () {
            var bookmarkContainer = document.querySelector('#bookmark_content_area');
            if (bookmarkContainer) {
                bookmarkContainer.scrollTop = bookmarkScrollPosition;
            }
        }, 100);
    }

    // Render bookmarks in sidebar
    function renderBookmarks() {
        var contentArea = document.getElementById('bookmark_content_area');
        if (!contentArea) return;

        contentArea.innerHTML = '';

        if (bookmarks.length > 0) {
            var statsDiv = document.createElement('div');
            statsDiv.style.cssText = 'font-size: 13px; font-weight: 600; color: #333; margin-bottom: 12px; padding: 8px 0; flex-shrink: 0;';
            statsDiv.innerHTML = 'Total Bookmarks: <strong>' + bookmarks.length + '</strong>';
            contentArea.appendChild(statsDiv);

            var listContainer = document.createElement('div');
            listContainer.style.cssText = 'flex: 1; overflow: auto; min-height: 0;';
            listContainer.className = 'bookmarks-listview';

            var listDiv = document.createElement('div');
            listDiv.id = 'bookmark_listview';
            listDiv.style.cssText = 'padding: 0; margin: 0;';

            bookmarks.forEach(function (bookmark, index) {
                var itemDiv = document.createElement('div');
                itemDiv.className = 'e-list-item';
                itemDiv.appendChild(bookmarkTemplate(bookmark));
                itemDiv.onclick = function () { handleBookmarkSelect(index); };
                listDiv.appendChild(itemDiv);
            });

            listContainer.appendChild(listDiv);
            contentArea.appendChild(listContainer);
        } else {
            var emptyDiv = document.createElement('div');
            emptyDiv.style.cssText = 'text-align: center; color: #666; padding: 24px 12px; font-size: 13px;';
            emptyDiv.innerHTML =
                '<p style="margin: 0 0 8px 0;">No bookmarks found</p>' +
                '<p style="margin: 0; color: #999; font-size: 12px;">This PDF does not contain any navigable bookmarks.</p>';
            contentArea.appendChild(emptyDiv);
        }
    }

    // Handle toolbar clicks
    function attachBookmarkKeyboardSupport() {
        var contentArea = document.getElementById('bookmark_content_area');
        if (!contentArea || contentArea.dataset.keyboardAttached === 'true') {
            return;
        }

        contentArea.setAttribute('tabindex', '0');
        contentArea.setAttribute('role', 'region');
        contentArea.setAttribute('aria-label', 'Bookmarks panel');
        contentArea.dataset.keyboardAttached = 'true';

        contentArea.addEventListener('keydown', function (event) {
            var scrollStep = 48;
            switch (event.key) {
                case 'ArrowDown':
                    event.preventDefault();
                    contentArea.scrollTop += scrollStep;
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    contentArea.scrollTop -= scrollStep;
                    break;
                case 'PageDown':
                    event.preventDefault();
                    contentArea.scrollTop += contentArea.clientHeight;
                    break;
                case 'PageUp':
                    event.preventDefault();
                    contentArea.scrollTop -= contentArea.clientHeight;
                    break;
                case 'Home':
                    event.preventDefault();
                    contentArea.scrollTop = 0;
                    break;
                case 'End':
                    event.preventDefault();
                    contentArea.scrollTop = contentArea.scrollHeight;
                    break;
                default:
                    return;
            }
        });
    }

    function handleToolbarClick(args) {
        if (!viewer) return;
        var itemId = args.item && args.item.id;
        switch (itemId) {
            case 'first_page':
                viewer.navigation.goToFirstPage();
                break;
            case 'previous_page':
                viewer.navigation.goToPreviousPage();
                break;
            case 'next_page':
                viewer.navigation.goToNextPage();
                break;
            case 'last_page':
                viewer.navigation.goToLastPage();
                break;
            case 'open_option': {
                var fileUpload = document.getElementById('fileUpload');
                if (!fileUpload) {
                    var input = document.createElement('input');
                    input.id = 'fileUpload';
                    input.type = 'file';
                    input.accept = '.pdf';
                    input.setAttribute('aria-label', 'Open PDF document');
                    input.style.display = 'none';
                    input.onchange = function (e) {
                        var files = e.target.files;
                        if (files && files[0]) {
                            var file = files[0];
                            var reader = new FileReader();
                            reader.onload = function (event) {
                                if (event.target && event.target.result) {
                                    viewer.documentPath = event.target.result;
                                }
                            };
                            reader.readAsDataURL(file);
                        }
                    };
                    document.body.appendChild(input);
                    fileUpload = input;
                }
                if (fileUpload) {
                    fileUpload.click();
                }
                break;
            }
            case 'pan_tool': {
                var panSelectedItem = document.getElementById(args.item && args.item.id || '');
                var selectTool = document.getElementById('selection_tool');
                if (panSelectedItem) {
                    panSelectedItem.classList.add('e-pv-tbar-btn', 'e-pv-select');
                }
                if (selectTool) {
                    selectTool.classList.remove('e-pv-select');
                }
                viewer.interactionMode = 'Pan';
                break;
            }
            case 'selection_tool': {
                var selectionSelectedItem = document.getElementById(args.item && args.item.id || '');
                var panTool = document.getElementById('pan_tool');
                if (selectionSelectedItem) {
                    selectionSelectedItem.classList.add('e-pv-tbar-btn', 'e-pv-select');
                }
                if (panTool) {
                    panTool.classList.remove('e-pv-select');
                }
                viewer.interactionMode = 'TextSelection';
                break;
            }
            case 'zoom_in':
                viewer.magnification.zoomIn();
                break;
            case 'zoom_out':
                viewer.magnification.zoomOut();
                break;
            case 'fit_page':
                viewer.magnification.fitToPage();
                break;
        }
    }

    // Update page navigation buttons state
    function updatePageNavigation() {
        if (!viewer || !toolbar) {
            return;
        }
        var currentPage = viewer.currentPageNumber;
        var totalPages = viewer.pageCount;
        var firstPageEl = document.getElementById('first_page');
        var previousPageEl = document.getElementById('previous_page');
        var nextPageEl = document.getElementById('next_page');
        var lastPageEl = document.getElementById('last_page');

        if (currentPage === 1) {
            toolbar.enableItems(firstPageEl && firstPageEl.parentElement, false);
            toolbar.enableItems(previousPageEl && previousPageEl.parentElement, false);
            toolbar.enableItems(nextPageEl && nextPageEl.parentElement, true);
            toolbar.enableItems(lastPageEl && lastPageEl.parentElement, true);
        } else if (currentPage === totalPages) {
            toolbar.enableItems(firstPageEl && firstPageEl.parentElement, true);
            toolbar.enableItems(previousPageEl && previousPageEl.parentElement, true);
            toolbar.enableItems(nextPageEl && nextPageEl.parentElement, false);
            toolbar.enableItems(lastPageEl && lastPageEl.parentElement, false);
        } else {
            toolbar.enableItems(firstPageEl && firstPageEl.parentElement, true);
            toolbar.enableItems(previousPageEl && previousPageEl.parentElement, true);
            toolbar.enableItems(nextPageEl && nextPageEl.parentElement, true);
            toolbar.enableItems(lastPageEl && lastPageEl.parentElement, true);
        }
    }

    // Handle zoom change
    function onZoomChange(args) {
        var zoomInEl = document.getElementById('zoom_in');
        var zoomOutEl = document.getElementById('zoom_out');
        if (!zoomInEl || !zoomOutEl || !zoomInEl.parentElement || !zoomOutEl.parentElement) {
            return;
        }
        if (args.zoomValue === 10) {
            toolbar.enableItems(zoomInEl.parentElement, true);
            toolbar.enableItems(zoomOutEl.parentElement, false);
        } else if (args.zoomValue === 400) {
            toolbar.enableItems(zoomInEl.parentElement, false);
            toolbar.enableItems(zoomOutEl.parentElement, true);
        } else {
            toolbar.enableItems(zoomInEl.parentElement, true);
            toolbar.enableItems(zoomOutEl.parentElement, true);
        }
    }

    // Handle document load
    function onDocumentLoad() {
        if (!viewer) return;
        attachBookmarkKeyboardSupport();
        retrieveBookmarks();
        var selectTool = document.getElementById('selection_tool');
        if (selectTool) {
            selectTool.classList.add('e-pv-tbar-btn', 'e-pv-select');
        }
        var panTool = document.getElementById('pan_tool');
        if (panTool) {
            panTool.classList.remove('e-pv-select');
        }
        totalPageCount = viewer.pageCount;
        var total = document.getElementById('totalPage');
        if (total) {
            total.textContent = 'of ' + viewer.pageCount;
        }
        var input = document.getElementById('currentPage');
        if (input) {
            input.value = '1';
        }
        if (input && !pageHandlerAttached) {
            pageHandlerAttached = true;
            input.addEventListener('keypress', function (e) {
                if (e.key === 'Enter' && input && viewer) {
                    var pageNumber = parseInt(input.value, 10);
                    if (
                        !isNaN(pageNumber) &&
                        pageNumber > 0 &&
                        pageNumber <= viewer.pageCount
                    ) {
                        viewer.navigation.goToPage(pageNumber);
                    } else {
                        input.value = viewer.currentPageNumber.toString();
                    }
                }
            });
        }
        updatePageNavigation();
    }

    // Handle page change
    function onPageChange() {
        if (!viewer) return;
        currentPageNumber = viewer.currentPageNumber.toString();
        var input = document.getElementById('currentPage');
        if (input) {
            input.value = currentPageNumber;
        }
        updatePageNavigation();
    }

    // Create toolbar
    toolbar = new ej.navigations.Toolbar({
        clicked: handleToolbarClick,
        items: [
            { id: 'open_option', prefixIcon: 'e-icons e-folder', tooltipText: 'Open', align: 'Left' },
            { type: 'Separator', align: 'Left' },
            { id: 'first_page', prefixIcon: 'e-icons e-first-page', tooltipText: 'First Page', align: 'Left' },
            { id: 'previous_page', prefixIcon: 'e-icons e-chevron-left', tooltipText: 'Previous Page', align: 'Left' },
            { id: 'next_page', prefixIcon: 'e-icons e-chevron-right', tooltipText: 'Next Page', align: 'Left' },
            { id: 'last_page', prefixIcon: 'e-icons e-last-page', tooltipText: 'Last Page', align: 'Left' },
            { type: 'Separator', align: 'Left' },
            { template: '<input type="text" id="currentPage" class="e-pv-current-page-number" aria-label="Current page number" inputmode="numeric" />', tooltipText: 'Page Number', type: 'Input', align: 'Left' },
            { template: '<div style="margin: 0px 6px; font-size: 13px; color: var(--color-sf-content-text-color, inherit);"><span id="totalPage">of 0</span></div>', align: 'Left', tooltipText: 'Page Number' },
            { type: 'Separator', align: 'Left' },
            { id: 'zoom_out', prefixIcon: 'e-icons e-circle-remove', tooltipText: 'Zoom Out', align: 'Left' },
            { id: 'zoom_in', prefixIcon: 'e-icons e-circle-add', tooltipText: 'Zoom In', align: 'Left' },
            { id: 'fit_page', prefixIcon: 'e-icons e-pv-fit-page-icon', tooltipText: 'Fit Page', align: 'Left' },
            { type: 'Separator', align: 'Left' },
            { id: 'selection_tool', prefixIcon: 'e-icons e-mouse-pointer', tooltipText: 'Selection', align: 'Left' },
            { id: 'pan_tool', prefixIcon: 'e-icons e-pan', tooltipText: 'Pan', align: 'Left' },
            { id: 'text_search', prefixIcon: 'e-icons e-search', tooltipText: 'Text Search', align: 'Right', click: searchClicked }
        ],
        cssClass: 'e-pv-toolbar'
    }, '#toolbar');

    window.addEventListener('resize', function () {
        if (!toolbar) { return; }
        toolbar.refreshOverflow();
    });
    attachBookmarkKeyboardSupport();

    // Create PDF Viewer
    viewer = new ej.pdfviewer.PdfViewer({
        documentPath: 'https://cdn.syncfusion.com/content/pdf/pdf-succinctly.pdf',
        resourceUrl: 'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib',
        enablePageOrganizer: false,
        enableNavigationToolbar: false,
        enableAnnotationToolbar: false,
        enableCommentPanel: false,
        enableToolbar: false,
        documentLoad: onDocumentLoad,
        pageChange: onPageChange,
        zoomChange: onZoomChange
    });
    viewer.appendTo('#pdfviewer_container');

    // Build the text search popup (mirrors custom-toolbar pattern)
    textSearchPopup = new ej.popups.Dialog({
        showCloseIcon: false, closeOnEscape: false, isModal: false, target: viewer.element,
        visible: false,
        buttons: [{
            buttonModel: {},
        }], position: { X: 'right', Y: 'top' }, cssClass: 'e-text-search-popup'
    });
    textSearchPopup.appendTo('#textSearchBox');
    var previousSearch = new ej.buttons.Button({ iconCss: 'e-icons e-chevron-left' });
    previousSearch.appendTo('#previousSearch');
    var nextSearch = new ej.buttons.Button({ iconCss: 'e-icons e-chevron-right' });
    nextSearch.appendTo('#nextSearch');
    var matchCaseCheck = new ej.buttons.CheckBox({ label: 'Match case', change: checkBoxChanged });
    matchCaseCheck.appendTo('#matchCase');

    var searchInput = document.getElementById('searchInput');
    var searchButton = document.getElementById('searchBtn');
    document.addEventListener('click', checkSearchActive);
    searchInput.addEventListener('focus', function () { searchInput.parentElement.classList.add('e-input-focus'); });
    searchInput.addEventListener('blur', function () { searchInput.parentElement.classList.remove('e-input-focus'); });
    searchInput.addEventListener('keypress', searchInputKeypressed);
    searchInput.addEventListener('input', inputChange);
    document.getElementById('previousSearch').addEventListener('click', previousSearchClicked);
    document.getElementById('nextSearch').addEventListener('click', nextSearchClicked);
    searchButton.addEventListener('click', searchClickHandler);
    textSearchPopup.hide();
    enableNextButton(false);
    enablePrevButton(false);

    // Text search popup handlers
    function searchClicked() {
        if (!isTextSearchBoxOpen) {
            textSearchPopup.show();
        }
        else {
            updateSearchInputIcon(true);
            searchInput.value = '';
            viewer.textSearch.cancelTextSearch();
            textSearchPopup.hide();
        }
        isTextSearchBoxOpen = !isTextSearchBoxOpen;
    }

    function checkSearchActive(args) {
        if (!searchActive) {
            viewer.viewerBase.clearAllTextSearchOccurrences();
        }
    }

    function inputChange(args) {
        viewer.viewerBase.clearAllTextSearchOccurrences();
        searchActive = false;
        enablePrevButton(false);
        enableNextButton(false);
        if (searchInput.value === '') {
            updateSearchInputIcon(true);
        }
    }

    function searchInputKeypressed(event) {
        var searchString = searchInput.value;
        if (searchString) {
            enablePrevButton(true);
            enableNextButton(true);
        } else {
            enablePrevButton(false);
            enableNextButton(false);
        }
        if (event.which === 13 && searchString) {
            if (searchActive) {
                viewer.textSearch.searchNext();
            }
            else {
                searchActive = true;
                initiateTextSearch();
            }
            updateSearchInputIcon(false);
        }
    }

    function searchClickHandler() {
        var searchString = searchInput.value;
        if (searchButton.classList.contains('e-pv-search-icon')) {
            if (searchString) {
                searchActive = true;
                viewer.textSearch.cancelTextSearch();
                updateSearchInputIcon(false);
                initiateTextSearch();
                enablePrevButton(true);
                enableNextButton(true);
            }
        }
        else if (searchButton.classList.contains('e-pv-search-close')) {
            searchInput.value = '';
            searchInput.focus();
            updateSearchInputIcon(true);
            viewer.textSearch.cancelTextSearch();
            searchActive = false;
            enablePrevButton(false);
            enableNextButton(false);
        }
    }

    function initiateTextSearch() {
        var searchString = searchInput.value;
        viewer.textSearch.searchText(searchString, matchCase);
    }

    function previousSearchClicked() {
        var searchString = searchInput.value;
        if (searchString) {
            viewer.textSearch.searchPrevious();
        }
    }

    function nextSearchClicked() {
        searchActive = true;
        var searchString = searchInput.value;
        if (searchString) {
            viewer.textSearch.searchNext();
        }
    }

    function checkBoxChanged(args) {
        if (args.checked) {
            matchCase = true;
        }
        else {
            matchCase = false;
        }
        initiateTextSearch();
    }

    function enablePrevButton(isEnable) {
        var previousSearchButton = document.getElementById('previousSearch');
        if (isEnable) {
            previousSearchButton.removeAttribute('disabled');
        }
        else {
            previousSearchButton.disabled = true;
        }
    }

    function enableNextButton(isEnable) {
        var nextSearchButton = document.getElementById('nextSearch');
        if (isEnable) {
            nextSearchButton.removeAttribute('disabled');
        }
        else {
            nextSearchButton.disabled = true;
        }
    }

    function updateSearchInputIcon(isEnable) {
        if (isEnable) {
            searchButton.classList.remove('e-pv-search-close');
            searchButton.classList.add('e-pv-search-icon');
        }
        else {
            searchButton.classList.remove('e-pv-search-icon');
            searchButton.classList.add('e-pv-search-close');
        }
    }
};