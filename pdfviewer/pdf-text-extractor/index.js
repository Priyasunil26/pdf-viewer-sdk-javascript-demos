ej.base.enableRipple(window.ripple)
/* jshint esversion: 8 */

    ej.pdfviewer.PdfViewer.Inject( ej.pdfviewer.Toolbar, ej.pdfviewer.Magnification, ej.pdfviewer.Navigation, ej.pdfviewer.LinkAnnotation, ej.pdfviewer.BookmarkView, ej.pdfviewer.ThumbnailView, ej.pdfviewer.Print, ej.pdfviewer.TextSelection, ej.pdfviewer.TextSearch,ej.pdfviewer.Annotation,ej.pdfviewer.FormFields,ej.pdfviewer.FormDesigner,ej.pdfviewer.PageOrganizer );
    var uiStrings = {selectArea: 'Select Area',extractSelectedText: 'Extract selected text',extractText: 'Extract Text',previousPage: 'Previous Page', nextPage: 'Next Page',zoomIn: 'Zoom In', zoomOut: 'Zoom Out',textSelection: 'Text Selection',pan: 'Pan',print: 'Print', cancel: 'Cancel',extract: 'Extract',copy: 'Copy to clipboard', copied: 'Copied!',currentPage: 'Current page',noPage: 'No page',
        allPages: 'All pages', noPageSelected: 'No page selected', noTextSelected: 'No text selected'};
    var pdfviewer = new ej.pdfviewer.PdfViewer({
        documentPath: 'https://cdn.syncfusion.com/content/pdf/pdf-succinctly.pdf',
        resourceUrl: 'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib',
        enableToolbar: false,
        enableNavigationToolbar: false,
        enableAnnotationToolbar: false,
        enableCommentPanel: false,
        contextMenuOption: 'None',
        pageChange: onPageChange,
        zoomChange: onZoomChange,
        rectangleSettings: { author: 'Guest',fillColor: 'transparent',strokeColor: '#0078D4',thickness: 2,opacity: 1},
        annotationAdd: onAnnotationAdd,
        documentLoad: onDocumentLoad
    });
    pdfviewer.appendTo('#container');
    var extractionMode = 'direct';
    function updatePageNavigation() {
        var viewer = pdfviewer;
        if (!viewer) {
            return;
        }
        var previousPageEl = document.getElementById('previous_page');
        var nextPageEl = document.getElementById('next_page');
        var previousPageParent = previousPageEl ? previousPageEl.parentElement : null;
        var nextPageParent = nextPageEl ? nextPageEl.parentElement : null;
        if (!previousPageParent || !nextPageParent) {
            return;
        }
        if (viewer.currentPageNumber === 1) {
            desktopToolbarObj.enableItems(previousPageParent, false);
            desktopToolbarObj.enableItems(nextPageParent, true);
        } else if (viewer.currentPageNumber === viewer.pageCount) {
            desktopToolbarObj.enableItems(previousPageParent, true);
            desktopToolbarObj.enableItems(nextPageParent, false);
        } else {
            desktopToolbarObj.enableItems(previousPageParent, true);
            desktopToolbarObj.enableItems(nextPageParent, true);
        }
    }
    function onPageChange() {
        updatePageNavigation();
        refreshPageOptions();
    }
    function onZoomChange(args) {
        var zoomInEl = document.getElementById('zoom_in');
        var zoomOutEl = document.getElementById('zoom_out');
        if (!zoomInEl || !zoomOutEl || !zoomInEl.parentElement || !zoomOutEl.parentElement) {
            return;
        }
        if (args.zoomValue === 10) {
            desktopToolbarObj.enableItems(zoomInEl.parentElement, true);
            desktopToolbarObj.enableItems(zoomOutEl.parentElement, false);
        } else if (args.zoomValue === 400) {
            desktopToolbarObj.enableItems(zoomInEl.parentElement, false);
            desktopToolbarObj.enableItems(zoomOutEl.parentElement, true);
        } else {
            desktopToolbarObj.enableItems(zoomInEl.parentElement, true);
            desktopToolbarObj.enableItems(zoomOutEl.parentElement, true);
        }
    }
    var pageTexts = [];
    var totalPages = 0;
    var isLoading = false;
    var copySuccess = false;
    var runtimeRectangles = [];
    var selectedArea = null;
    var isMobile = ej.base.Browser.isDevice || window.innerWidth <= 768;
    function getBounds(b) {
        if (!b) return { x: 0, y: 0, width: 0, height: 0 };
        return {
            x: (b.x != null ? b.x : b.X != null ? b.X : b.left != null ? b.left : b.Left) || 0,
            y: (b.y != null ? b.y : b.Y != null ? b.Y : b.top != null ? b.top : b.Top) || 0,
            width: (b.width != null ? b.width : b.Width) || 0,
            height: (b.height != null ? b.height : b.Height) || 0
        };
    }
    function getPageText(result) {
        if (result && result.pageText) return result.pageText;
        if (result && Array.isArray(result.textData)) {
            return result.textData.map(function (item) { return item.text || ''; }).join('\n');
        }
        if (typeof result === 'string') return result;
        return '';
    }
    function buildTextFromBounds(items, spaceItems) {
        if (spaceItems === void 0) { spaceItems = []; }
        var lines = [];
        var currentLine = '';
        var previousY = null;
        var previousHeight = null;
        var previousBounds = null;
        var punctuationRegex = /^[.,;:!?)\]}]/;
        var hasExplicitSpaceBetween = function (previousCharacterBounds, currentCharacterBounds) {
            var previousRight = previousCharacterBounds.x + previousCharacterBounds.width;
            var currentLeft = currentCharacterBounds.x;
            return spaceItems.some(function (spaceItem) {
                var spaceBounds = getBounds(spaceItem.bounds || spaceItem.Bounds);
                var spaceLeft = spaceBounds.x;
                var spaceRight = spaceBounds.x + spaceBounds.width;
                var previousBottom = previousCharacterBounds.y + previousCharacterBounds.height;
                var currentBottom = currentCharacterBounds.y + currentCharacterBounds.height;
                var lineBottom = (previousBottom + currentBottom) / 2;
                var verticalTolerance = Math.max(previousCharacterBounds.height, currentCharacterBounds.height, 4) * 0.5;
                var belongsToSameLine = Math.abs(spaceBounds.y - lineBottom) <= verticalTolerance;
                var liesBetweenCharacters = spaceLeft >= previousRight - 1 && spaceRight <= currentLeft + 1;
                return belongsToSameLine && liesBetweenCharacters;
            });
        };
        items.forEach(function (item) {
            var text = item.text || item.Text || '';
            var itemBounds = getBounds(item.bounds || item.Bounds);
            if (!text.trim()) {
                return;
            }
            var lineTolerance = Math.max(itemBounds.height, previousHeight !== null ? previousHeight : itemBounds.height) * 0.45;
            var isNewLine = previousY !== null && Math.abs(itemBounds.y - previousY) > lineTolerance;
            if (isNewLine) {
                if (currentLine.trim()) {
                    lines.push(currentLine.trim());
                }
                currentLine = '';
                previousBounds = null;
            }
            if (previousBounds && currentLine) {
                var previousRight = previousBounds.x + previousBounds.width;
                var gap = itemBounds.x - previousRight;
                var explicitSpace = hasExplicitSpaceBetween(previousBounds, itemBounds);
                if (explicitSpace && !punctuationRegex.test(text) && !currentLine.endsWith(' ')) {
                    currentLine += ' ';
                }
                else if (!explicitSpace) {
                    var averageHeight = (previousBounds.height + itemBounds.height) / 2;
                    var fallbackWordGap = averageHeight * 0.55;
                    if (gap > fallbackWordGap && !punctuationRegex.test(text) && !currentLine.endsWith(' ')) {
                        currentLine += ' ';
                    }
                }
            }
            currentLine += text.trim();
            previousBounds = itemBounds;
            previousY = itemBounds.y;
            previousHeight = itemBounds.height;
        });
        if (currentLine.trim()) {
            lines.push(currentLine.trim());
        }
        return lines.join('\n').replace(/\s+([.,;:!?])/g, '$1').trim();
    }
    function buildAllPagesText() {
        if (!pageTexts || pageTexts.length === 0) return '';
        return pageTexts
            .map(function (p) { return (p.text || '').trim(); })
            .filter(Boolean)
            .join('\n');
    }
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }
    function selectedValues() {
        return (pageSelectorObj && pageSelectorObj.value) || [];
    }
    var splitItems = [
        { text: uiStrings.extractSelectedText, iconCss: 'e-icons e-extract-page', id: 'extractSelectedText' }
    ];
    function handleSplitSelect(args) {
        var hasRectangleAnnotation = (pdfviewer.annotationCollection || []).some(function (annotation) {
            return annotation.shapeAnnotationType === 'Square' || annotation.shapeAnnotationType === 'Rectangle';
        });
        if (args.item.id === 'extractSelectedText') {
            if (!hasRectangleAnnotation) {
                return;
            }
            onExtractSelectedAreaText();
        }
    }
    function handleSelectArea() {
        pdfviewer.rectangleSettings = { author: 'Guest', fillColor: 'transparent', strokeColor: '#0078D4', thickness: 2, opacity: 1};
        pdfviewer.annotationModule.setAnnotationMode('Rectangle');
    }
    var desktopToolbarObj = new ej.navigations.Toolbar({
        items: [
            { prefixIcon: 'e-icons e-folder', id: 'file_Open', tooltipText: 'Open' },
            { prefixIcon: 'e-icons e-save', tooltipText: 'Save', id: 'save' },
            { prefixIcon: 'e-icons e-chevron-left', id: 'previous_page', tooltipText: uiStrings.previousPage, align: 'Center' },
            { prefixIcon: 'e-icons e-chevron-right', id: 'next_page', tooltipText: uiStrings.nextPage, align: 'Center' },
            { prefixIcon: 'e-icons e-circle-add', id: 'zoom_in', tooltipText: uiStrings.zoomIn, align: 'Center' },
            { prefixIcon: 'e-icons e-circle-remove', id: 'zoom_out', tooltipText: uiStrings.zoomOut, align: 'Center' },
            { type: 'Separator', tooltipText: 'separator', align: 'Center' },
            { prefixIcon: 'e-icons e-mouse-pointer', id: 'text_selection_tool', align: 'Center', tooltipText: uiStrings.textSelection },
            { prefixIcon: 'e-icons e-pan', id: 'pan_tool', align: 'Center', tooltipText: uiStrings.pan },
            { type: 'Separator', tooltipText: 'separator', align: 'Center' },
            { template: '<button id="desktopSelectArea"></button>', align: 'Center', tooltipText: uiStrings.selectArea },
            { id: 'extractText', prefixIcon: 'e-icons e-extract-page', tooltipText: uiStrings.extractText, align: 'Center' },
            { prefixIcon: 'e-icons e-print', tooltipText: uiStrings.print, id: 'print', align: 'Right' }
        ],
        clicked: handleDesktopToolbarClick , cssClass :'e-pv-toolbar'
    });
    desktopToolbarObj.appendTo('#desktopToolbarContainer');
    var mobileToolbarObj = new ej.navigations.Toolbar({
        overflowMode: 'Scrollable',
        items: [
            { prefixIcon: 'e-icons e-chevron-left', id: 'mobilePreviousPage', tooltipText: uiStrings.previousPage, align: 'Center' },
            { prefixIcon: 'e-icons e-chevron-right', id: 'mobileNextPage', tooltipText: uiStrings.nextPage, align: 'Center' },
            { prefixIcon: 'e-icons e-zoom-in', id: 'mobileZoomIn', tooltipText: uiStrings.zoomIn, align: 'Center' },
            { prefixIcon: 'e-icons e-zoom-out', id: 'mobileZoomOut', tooltipText: uiStrings.zoomOut, align: 'Center' },
            { prefixIcon: 'e-icons e-mouse-pointer', id: 'mobileSelection', tooltipText: uiStrings.textSelection, align: 'Center' },
            { prefixIcon: 'e-icons e-pan', id: 'mobilePan', tooltipText: uiStrings.pan, align: 'Center' },
            { template: '<button id="mobileSelectArea"></button>', align: 'Center', tooltipText: uiStrings.selectArea },
            { prefixIcon: 'e-icons e-extract-page', id: 'mobileExtractText', tooltipText: uiStrings.extractText, align: 'Center' },
            { prefixIcon: 'e-icons e-print', id: 'mobilePrint', tooltipText: uiStrings.print, align: 'Center' }
        ],
        clicked: handleMobileToolbarClick , cssClass :'e-pv-toolbar'
    });
    mobileToolbarObj.appendTo('#mobileToolbarContainer');
    var selectAreaSplitBtn = new ej.splitbuttons.SplitButton({
        iconCss: 'e-icons e-frame-custom',
        items: splitItems,
        click: handleSelectArea,
        select: handleSplitSelect
    });
    selectAreaSplitBtn.appendTo('#desktopSelectArea');
    var mobileSelectAreaSplitBtn = new ej.splitbuttons.SplitButton({
        iconCss: 'e-icons e-frame-custom',
        items: splitItems,
        click: handleSelectArea,
        select: handleSplitSelect
    });
    mobileSelectAreaSplitBtn.appendTo('#mobileSelectArea');
    function updateToolbarVisibility() {
        isMobile = ej.base.Browser.isDevice || window.innerWidth <= 768;
        document.getElementById('desktopToolbarContainer').style.display = isMobile ? 'none' : '';
        document.getElementById('mobileToolbarContainer').style.display = isMobile ? '' : 'none';

        var containerDiv = document.getElementById('container');
        if (containerDiv) {
            containerDiv.style.height = isMobile ? '500px' : '640px';
        }
        if (dialogObj) {
            dialogObj.width = isMobile ? '95%' : '560px';
            dialogObj.dataBind();
        }
    }
    updateToolbarVisibility();
    window.addEventListener('resize', updateToolbarVisibility);
    var fileInput = document.getElementById('fileUpload');
    fileInput.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
            runtimeRectangles = [];
            selectedArea = null;
            pdfviewer.documentPath = ev.currentTarget.result;
            pdfviewer.fileName = file.name;
            pdfviewer.downloadFileName = file.name;
        };
        reader.readAsDataURL(file);
    });
    function handleDesktopToolbarClick(args) {
        var itemId = args.item && args.item.id;
        if (!itemId) {
            return;
        }
        switch (itemId) {
            case 'file_Open':
                document.getElementById('fileUpload').click();
                break;
            case 'text_selection_tool':
                var selectTool = document.getElementById('text_selection_tool');
                var panTool = document.getElementById('pan_tool');
                if (selectTool) {
                    selectTool.classList.add('e-pv-tbar-btn', 'e-pv-select');
                }
                if (panTool) {
                    panTool.classList.remove('e-pv-select');
                }
                pdfviewer.interactionMode = 'TextSelection';
                break;
            case 'pan_tool':
                var selectedItem = document.getElementById(args.item && args.item.id ? args.item.id : '');
                var selectToolEl = document.getElementById('text_selection_tool');
                if (selectedItem) {
                    selectedItem.classList.add('e-pv-tbar-btn', 'e-pv-select');
                }
                if (selectToolEl) {
                    selectToolEl.classList.remove('e-pv-select');
                }
                pdfviewer.interactionMode = 'Pan';
                break;
            case 'previous_page':
                pdfviewer.navigation.goToPreviousPage();
                break;
            case 'next_page':
                pdfviewer.navigation.goToNextPage();
                break;
            case 'zoom_in':
                pdfviewer.magnification.zoomIn();
                break;
            case 'zoom_out':
                pdfviewer.magnification.zoomOut();
                break;
            case 'extractText':
                onExtractPageText();
                break;
            case 'save':
                pdfviewer.download();
                break;
            case 'print':
                pdfviewer.print.print();
                break;
        }
    }
    function handleMobileToolbarClick(args) {
        var itemId = args.item && args.item.id;
        if (!itemId) return;
        switch (itemId) {
            case 'mobileSelection':
                pdfviewer.interactionMode = 'TextSelection';
                break;
            case 'mobilePan':
                pdfviewer.interactionMode = 'Pan';
                break;
            case 'mobilePreviousPage':
                pdfviewer.navigation.goToPreviousPage();
                break;
            case 'mobileNextPage':
                pdfviewer.navigation.goToNextPage();
                break;
            case 'mobileZoomIn':
                pdfviewer.magnification.zoomIn();
                break;
            case 'mobileZoomOut':
                pdfviewer.magnification.zoomOut();
                break;
            case 'mobileExtractText':
                onExtractPageText();
                break;
            case 'mobilePrint':
                pdfviewer.print.print();
                break;
            default:
                break;
        }
    }
    function onAnnotationAdd(args) {
        if (args.annotationType === 'Rectangle') {
            runtimeRectangles.push({
                pageIndex: args.pageIndex,
                bounds: args.bounds || args.annotationBound,
                annotation: args.annotation
            });
            if (args.annotationSettings) {
                args.annotationSettings.strokeColor = '#0078D4';
                args.annotationSettings.fillColor = 'transparent';
                args.annotationSettings.thickness = 2;
            }
            if (args.annotation) {
                args.annotation.strokeColor = '#0078D4';
                args.annotation.fillColor = 'transparent';
                args.annotation.thickness = 2;
            }
            // Capture bounds from the freshly drawn rectangle
            var bounds = null;
            if (args.annotationBound) {
                bounds = {
                    x: args.annotationBound.left != null ? args.annotationBound.left : (args.annotationBound.x || 0),
                    y: args.annotationBound.top != null ? args.annotationBound.top : (args.annotationBound.y || 0),
                    width: args.annotationBound.width || 0,
                    height: args.annotationBound.height || 0
                };
            } else if (args.bounds) {
                bounds = {
                    x: args.bounds.x || 0,
                    y: args.bounds.y || 0,
                    width: args.bounds.width || 0,
                    height: args.bounds.height || 0
                };
            }
            if (bounds) {
                selectedArea = bounds;
                pdfviewer.annotationModule.setAnnotationMode('None');
            }
        }
    }
    function onDocumentLoad() {
        updatePageNavigation();
        var selectTool = document.getElementById('text_selection_tool');
        if (selectTool) {
            selectTool.classList.add('e-pv-tbar-btn', 'e-pv-select');
        }
        var panTool = document.getElementById('pan_tool');

        if (panTool) {
            panTool.classList.remove('e-pv-select');
        }
        totalPages = pdfviewer.pageCount || 0;
        refreshPageOptions();
        runtimeRectangles.length = 0;
        selectedArea = null;
    }
    function performExtraction(pagesToExtract) {
        isLoading = true;
        pageTexts = [];
        renderDialogBody();
        var pagesToProcess = Array.from(pagesToExtract).sort(function (a, b) { return a - b; });
        if (pagesToProcess.indexOf(0) !== -1) {
            var seen = new Set();
            seen.add(pdfviewer.currentPageNumber || 1);
            pagesToProcess.forEach(function (p) { if (p !== 0) seen.add(p); });
            pagesToProcess = Array.from(seen).sort(function (a, b) { return a - b; });
        }
        var collected = [];
        (async function () {
            for (var i = 0; i < pagesToProcess.length; i++) {
                var pageNum = pagesToProcess[i];
                var pageIndex = pageNum - 1;
                try {
                    var extractedText = '';
                    var result = await pdfviewer.extractText(pageIndex, pageIndex, ej.pdfviewer.ExtractTextOption.TextOnly);
                    extractedText = getPageText(result);
                    collected.push({ page: pageNum, text: extractedText.trim() || '[No text found]' });
                } catch (e) {
                    collected.push({ page: pageNum, text: '[Error extracting page]' });
                }
                pageTexts = collected.slice();
                renderDialogBody();
            }
            pageTexts = collected;
            renderDialogBody();
        })().finally(function () {
            isLoading = false;
            renderDialogBody();
        });
    }
    function onExtractPageText() {
        extractionMode = 'direct';
        totalPages = pdfviewer.pageCount || 0;
        var pagesSet = new Set([0]);
        performExtraction(pagesSet);
        setTimeout(function () {
            dialogObj.show();
            setTimeout(function () {
                if (pageSelectorObj) {
                    pageSelectorObj.value = ['current'];
                    pageSelectorObj.dataBind();
                }
            }, 100);
        }, 50);
    }
    function onExtractSelectedAreaText() {
        extractionMode = 'bounded';
        isLoading = true;
        renderDialogBody();
        dialogObj.show();

        var rectangles = (pdfviewer.annotationCollection || []).filter(function (annotation) {
            return annotation.shapeAnnotationType === 'Square' || annotation.subject === 'Rectangle';
        });
        if (!rectangles.length) {
            pageTexts = [];
            isLoading = false;
            renderDialogBody();
            return;
        }

        (async function () {
            var collected = [];
            try {
                for (var i = 0; i < rectangles.length; i++) {
                    var rect = rectangles[i];
                    var annotationBounds = rect.bounds || (rect.annotation && rect.annotation.bounds) || (rect.annotation && rect.annotation.wrapper && rect.annotation.wrapper.bounds);
                    var bounds = {
                        x: annotationBounds && annotationBounds.x != null ? annotationBounds.x : annotationBounds && annotationBounds.left != null ? annotationBounds.left : 0,
                        y: annotationBounds && annotationBounds.y != null ? annotationBounds.y : annotationBounds && annotationBounds.top != null ? annotationBounds.top : 0,
                        width: annotationBounds && annotationBounds.width != null ? annotationBounds.width : 0,
                        height: annotationBounds && annotationBounds.height != null ? annotationBounds.height : 0
                    };
                    var pageIndex = typeof rect.pageIndex === 'number' ? rect.pageIndex : typeof rect.pageNumber === 'number' ? rect.pageNumber - 1 : 0;
                    try {
                        var result = await pdfviewer.extractText(rect.pageNumber, rect.pageNumber, ej.pdfviewer.ExtractTextOption.TextAndBounds);
                        var items = (result && result.textData) || [];
                        var bx = bounds.x;
                        var by = bounds.y;
                        var bw = bounds.width;
                        var bh = bounds.height;
                        /* jshint loopfunc:true */
                        var selectedItems = items.filter(function (item) {
                            var text = item.text || item.Text || '';
                            if (text === '\r' || text === '\n' || text === '\r\n') {
                                return false;
                            }
                            var ib = getBounds(item.bounds || item.Bounds);
                            var centerX = ib.x + ib.width / 2;
                            var centerY = ib.y + ib.height / 2;
                            return centerX >= bx && centerX <= bx + bw && centerY >= by && centerY <= by + bh;
                        });
                        var spaceItems = selectedItems.filter(function (item) {
                            var text = item.text || item.Text || '';
                            return text === ' ';
                        });
                        var filteredItems = selectedItems.filter(function (item) {
                            var text = item.text || item.Text || '';
                            return text.trim() !== '';
                        }).sort(function (a, b) {
                            var A = getBounds(a.bounds || a.Bounds);
                            var B = getBounds(b.bounds || b.Bounds);
                            var tolerance = Math.max(A.height, B.height) * 0.45;
                            return Math.abs(A.y - B.y) > tolerance ? A.y - B.y : A.x - B.x;
                        });
                           /* jshint loopfunc:false */
                        var rectangleText = buildTextFromBounds(filteredItems, spaceItems)
                            .replace(/\n/g, ' ')
                            .replace(/\s+/g, ' ')
                            .replace(/[.,]/g, '')
                            .replace(/\s+([.,;:!?])/g, '$1')
                            .trim();
                        if (rectangleText) {
                            collected.push({ page: pageIndex + 1, text: rectangleText });
                        }
                    } catch (e) {
                        console.error('Error extracting rectangle text', e);
                    }
                    pageTexts = collected.slice();
                    renderDialogBody();
                }
                pageTexts = collected;
                renderDialogBody();
            } finally {
                isLoading = false;
                renderDialogBody();
            }
        })();
    }
    var pageOptions = [];
    function refreshPageOptions() {
        var currentPage = pdfviewer.currentPageNumber || 1;
        pageOptions = [{ text: uiStrings.currentPage, value: 'current' }].concat(Array.from({ length: totalPages }, function (_, i) {
            return i + 1;
        }).filter(function (pageNumber) {
            return pageNumber !== currentPage;
        }).map(function (pageNumber) { return { text: String(pageNumber), value: String(pageNumber) }; }));
        if (pageSelectorObj) { pageSelectorObj.dataSource = pageOptions; pageSelectorObj.dataBind(); }
    }
    var pageSelectorObj = new ej.dropdowns.MultiSelect({
        width: '200px',
        popupWidth: '200px',
        popupHeight: '250px',
        mode: 'CheckBox',
        showDropDownIcon: true,
        showSelectAll: true,
        showClearButton: false,
        dataSource: pageOptions,
        value: ['current'],
        fields: { text: 'text', value: 'value' },
        change: handlePageSelection
    });
    pageSelectorObj.appendTo('#pageSelector');
    function handlePageSelection(args) {
        var values = (args.value || []);
        if (values.length === 0) {
            pageTexts = [];
            renderDialogBody();
            return;
        }
        if (values.indexOf('current') !== -1 && values.length === 1) {
            performExtraction(new Set([0]));
            return;
        }
        var selectedSet = new Set();
        values.forEach(function (v) {
            if (v === 'current') { selectedSet.add(0); return; }
            var p = parseInt(v, 10);
            if (!isNaN(p)) selectedSet.add(p);
        });
        if (selectedSet.size === 0) {
            pageTexts = [];
            renderDialogBody();
            return;
        }
        performExtraction(selectedSet);
    }
    var dialogObj = new ej.popups.Dialog({
        buttons: [
            { buttonModel: { content: uiStrings.cancel, cssClass: 'e-outline' }, click: closeDialog },
            { buttonModel: { content: uiStrings.extract, isPrimary: true }, click: handleExtractClick }
        ],
        isModal: true,
        visible: false,
        showCloseIcon: true,
        closeOnEscape: true,
        width: '560px',
        header: uiStrings.extractText
    });
    dialogObj.appendTo('#extractTextDialog');
    function getStatusLine() {
        var sv = selectedValues();
        if (!sv.length) { return 'No page selected'; }
        if (sv.indexOf('current') !== -1 && sv.length === 1) { return 'Current page selected'; }
        var numericPages = sv.filter(function (x) { return x !== 'current'; }).length;
        var selectedPageCount = numericPages + (sv.indexOf('current') !== -1 ? 1 : 0);
        if (selectedPageCount === totalPages) { return 'All pages selected'; }
        return selectedPageCount + ' of ' + totalPages + ' pages selected';
    }
    function renderDialogBody() {
        var headerTitle = document.getElementById('cardHeaderTitle');
        var contentArea = document.getElementById('dialogCardContentArea');
        if (!headerTitle || !contentArea) return;

        if (extractionMode === 'bounded') {
            headerTitle.textContent = uiStrings.selectArea;
        } else if (pageTexts.length === 0) {
            headerTitle.textContent = uiStrings.noPage;
        } else {
            var sv = selectedValues();
            if (sv.indexOf('current') !== -1 && sv.length === 1) {
                headerTitle.textContent = uiStrings.currentPage;
            } else if (pageTexts.length === totalPages) {
                headerTitle.textContent = totalPages + ' ' + uiStrings.allPages;
            } else {
                headerTitle.textContent = pageTexts.length + ' ' + uiStrings.allPages;
            }
        }

        var statusEl = document.getElementById('extractionStatusText');
        if (statusEl && extractionMode === 'direct') statusEl.textContent = getStatusLine();
        var directOptions = document.getElementById('directExtractionOptions');
        if (directOptions) directOptions.style.display = extractionMode === 'direct' ? '' : 'none';

        if (isLoading && pageTexts.length === 0) {
            contentArea.innerHTML = '<span style="color:#aaa;font-style:italic;opacity:0.7;">' + uiStrings.extractText + '…</span>';
        } else if (!isLoading && pageTexts.length === 0) {
            contentArea.innerHTML = '<span style="color:#aaa;font-style:italic;opacity:0.7;">' +
                (extractionMode === 'bounded' ? uiStrings.noTextSelected : uiStrings.noPageSelected) + '</span>';
        } else if (extractionMode === 'direct') {
            contentArea.innerHTML = pageTexts.map(function (pt) {
                return '<div style="margin-bottom:18px;"><div style="font-weight:700;margin-bottom:6px;">Page ' +
                    pt.page + '</div><div>' + escapeHtml(pt.text) + '</div></div>';
            }).join('');
        } else {
            contentArea.textContent = buildAllPagesText();
        }

        // Toggle extract (download) primary button enabled state
        var hasText = pageTexts.some(function (item) { return item.text && item.text.trim().length > 0; });
        var extractBtn = document.querySelector('#extractTextDialog .e-footer-content button:last-child');
        if (extractBtn) {
            if (!hasText || isLoading) {
                extractBtn.classList.add('extract-disabled');
                extractBtn.disabled = true;
            } else {
                extractBtn.classList.remove('extract-disabled');
                extractBtn.disabled = false;
            }
        }
    }
    var observer = new MutationObserver(function () {
        var copyBtn = document.getElementById('dialogClipboardCopyBtn');
        if (copyBtn && !copyBtn.__bound) {
            copyBtn.addEventListener('click', handleCopyClick);
            copyBtn.__bound = true;
        }
    });
    observer.observe(document.getElementById('extractTextDialog'), { childList: true, subtree: true });
    function fallbackCopyToClipboard(text) {
        try {
            var textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.top = '-9999px';
            textArea.style.left = '-9999px';
            textArea.style.opacity = '0';
            textArea.style.pointerEvents = 'none';
            textArea.style.zIndex = '-1';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            setCopySuccess(true);
            setTimeout(function () { setCopySuccess(false); }, 2000);
        } catch (err) {
            // ignore clipboard errors silently
        }
    }
    function copyToClipboard(text) {
        if (!text || !text.trim()) return;
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(function () {
                setCopySuccess(true);
                setTimeout(function () { setCopySuccess(false); }, 2000);
            }).catch(function () {
                fallbackCopyToClipboard(text);
            });
        } else {
            fallbackCopyToClipboard(text);
        }
    }
    function setCopySuccess(flag) {
        copySuccess = flag;
        var btn = document.getElementById('dialogClipboardCopyBtn');
        if (!btn) return;
        btn.title = copySuccess ? uiStrings.copied : uiStrings.copy;
        var icon = btn.querySelector('.e-icons');
        if (icon) {
            if (copySuccess) {
                icon.classList.remove('e-copy');
                icon.classList.add('e-check');
            } else {
                icon.classList.remove('e-check');
                icon.classList.add('e-copy');
            }
        }
    }
    function handleCopyClick() {
        var text = buildAllPagesText();
        if (text && text.trim()) copyToClipboard(text);
    }
    function handleExtractClick() {
        var text = buildAllPagesText();
        if (text && text.trim() && text.indexOf('[No text found]') === -1) {
            try {
                var el = document.createElement('a');
                el.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
                el.download = 'extracted-text-' + Date.now() + '.txt';
                document.body.appendChild(el);
                el.click();
                document.body.removeChild(el);
                URL.revokeObjectURL(el.href);
            } catch (err) {
                // ignore download errors silently
            }
        }
        closeDialog();
    }
    function closeDialog() {
        try { dialogObj.hide(); } catch (e) { /* noop */ }
        pageTexts = [];
        copySuccess = false;
        extractionMode = 'direct';
        if (pageSelectorObj) {
            pageSelectorObj.value = ['current'];
            pageSelectorObj.dataBind();
        }
    }
