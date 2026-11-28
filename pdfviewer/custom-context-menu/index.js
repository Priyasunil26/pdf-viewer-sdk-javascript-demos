ej.base.enableRipple(window.ripple)
/* jshint esversion: 8 */

    var viewer = new ej.pdfviewer.PdfViewer({
        documentPath: 'https://cdn.syncfusion.com/content/pdf/pdf-succinctly.pdf',
        resourceUrl: 'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib'
    });
    ej.pdfviewer.PdfViewer.Inject(ej.pdfviewer.Toolbar, ej.pdfviewer.Magnification, ej.pdfviewer.Navigation, ej.pdfviewer.LinkAnnotation, ej.pdfviewer.BookmarkView, ej.pdfviewer.ThumbnailView, ej.pdfviewer.Print, ej.pdfviewer.TextSelection, ej.pdfviewer.TextSearch, ej.pdfviewer.Annotation, ej.pdfviewer.FormFields, ej.pdfviewer.FormDesigner, ej.pdfviewer.PageOrganizer);

    var menuItems = [
        {
            text: 'Search In Google',
            id: 'search_in_google',
            iconCss: 'e-icons e-de-ctnr-find'
        },
        {
            text: 'Lock Annotation',
            iconCss: 'e-icons e-lock',
            id: 'lock_annotation'
        },
        {
            text: 'Unlock Annotation',
            iconCss: 'e-icons e-unlock',
            id: 'unlock_annotation'
        },
        {
            text: 'Add Rectangle',
            id: 'add_rectangle',
            iconCss: 'e-icons e-rectangle'
        }
    ];

    ej.dropdowns.MultiSelect.Inject(ej.dropdowns.CheckBoxSelection);

    var annotationSelectedIds = ['lock_annotation', 'unlock_annotation'];
    var textSelectionSelectedIds = ['search_in_google', 'add_rectangle'];
    var formFieldsSelectedIds = ['read_only_true', 'read_only_false'];
    var selectedMenuIds = annotationSelectedIds.concat(textSelectionSelectedIds).concat(formFieldsSelectedIds);
    var lastTextSelectionBounds = [];
    var lastTextSelectionPageNumber = 1;

    var annotationData = [
        { id: 'lock_annotation', text: 'Lock Annotation' },
        { id: 'unlock_annotation', text: 'Unlock Annotation' }
    ];
    var textSelectionData = [
        { id: 'search_in_google', text: 'Search In Google' },
        { id: 'add_rectangle', text: 'Add Rectangle' }
    ];
    var formFieldsData = [
        { id: 'read_only_true', text: 'Set Read Only' },
        { id: 'read_only_false', text: 'Remove Read Only' }
    ];

    viewer.appendTo('#pdfViewer');

    var isInitialRender = true;
    viewer.documentLoad = function () {
        if (!isInitialRender) {
            return;
        }
        isInitialRender = false;
        viewer.contextMenuOption = 'RightClick';
        if (positionCheckBoxObj.checked) {
            var initialIds = selectedMenuIds.concat(formFieldsSelectedIds);
            applyMenuConfiguration(initialIds, defaultCheckBoxObj.checked, true);
        }
    };

    viewer.customContextMenuSelect = function (args) {
        switch (args.id) {
            case 'search_in_google':
                var textSelectionModule = viewer.textSelectionModule;
                if (!(textSelectionModule && textSelectionModule.isTextSelection && textSelectionModule.selectionRangeArray)) {
                    break;
                }
                var ranges = textSelectionModule.selectionRangeArray || [];
                var selectedText = '';
                for (var i = 0; i < ranges.length; i++) {
                    var piece = ranges[i] && ranges[i].textContent ? ranges[i].textContent : '';
                    if (/\S/.test(piece)) {
                        selectedText += (selectedText ? ' ' : '') + piece;
                    }
                }
                selectedText = selectedText.trim();
                if (selectedText) {
                    window.open('https://www.google.com/search?q=' + encodeURIComponent(selectedText), '_blank', 'noopener,noreferrer');
                }
                break;
            case 'add_rectangle':
                addRectangleFromSelection();
                break;
            case 'lock_annotation':
                lockAnnotations(args);
                break;
            case 'unlock_annotation':
                unlockAnnotations(args);
                break;
            case 'read_only_true':
                setReadOnlyTrue(args);
                break;
            case 'read_only_false':
                setReadOnlyFalse(args);
                break;
            case 'formfield properties':
                break;
            default:
                break;
        }
    };

    viewer.customContextMenuBeforeOpen = function (args) {
        var hideDefaultChecked = defaultCheckBoxObj.checked;
        var showCustomBottomChecked = positionCheckBoxObj.checked;
        var customMenuOptions = document.getElementById('custom-menu-options');
        if (customMenuOptions) {
            customMenuOptions.style.display = showCustomBottomChecked ? '' : 'none';
        }

        if (!hideDefaultChecked && !showCustomBottomChecked) {
            for (var i = 0; i < args.ids.length; i++) {
                var searchNoCustom = document.getElementById(args.ids[i]);
                if (searchNoCustom) {
                    searchNoCustom.style.display = 'none';
                }
            }
            return;
        }

        if (hideDefaultChecked && !showCustomBottomChecked) {
            viewer.contextMenuOption = 'None';
            args.cancel = true;
            return;
        }

        selectedMenuIds = getSelectedMenuIds();

        var isTextSelected = !!(viewer.textSelectionModule && viewer.textSelectionModule.isTextSelection);
        var hasAnnotations = !!(viewer.selectedItems && viewer.selectedItems.annotations && viewer.selectedItems.annotations.length > 0);
        var hasFormFields = !!(viewer.selectedItems && viewer.selectedItems.formFields && viewer.selectedItems.formFields.length > 0);

        for (var j = 0; j < args.ids.length; j++) {
            var id = args.ids[j];
            var search = document.getElementById(id);
            if (!search) {
                continue;
            }
            search.style.display = 'none';

            var shown = false;

            if (isTextSelected) {
                if (id === 'search_in_google' && textSelectionSelectedIds.indexOf('search_in_google') !== -1) {
                    shown = true;
                } else if (id === 'add_rectangle' && textSelectionSelectedIds.indexOf('add_rectangle') !== -1 && lastTextSelectionBounds.length > 0) {
                    shown = true;
                }
            } else if (hasAnnotations) {
                if ((id === 'lock_annotation' || id === 'unlock_annotation') && annotationSelectedIds.indexOf(id) !== -1 && shouldShowAnnotationAction(id)) {
                    shown = true;
                }
            } else if (hasFormFields) {
                if ((id === 'read_only_true' || id === 'read_only_false') && formFieldsSelectedIds.indexOf(id) !== -1 && shouldShowReadOnlyAction(id)) {
                    shown = true;
                } else if (id === 'formfield properties') {
                    shown = true;
                }
            }

            if (shown) {
                search.style.display = 'block';
            }
        }
    };

    function shouldShowAnnotationAction(id) {
        var isLockOption = id === 'lock_annotation';
        var signatureTypes = {
            HandWrittenSignature: true,
            SignatureText: true,
            SignatureImage: true
        };
        var annotations = viewer.selectedItems && viewer.selectedItems.annotations ? viewer.selectedItems.annotations : [];
        if (!annotations.length) {
            return false;
        }
        for (var i = 0; i < annotations.length; i++) {
            var annotation = annotations[i];
            if (!annotation || !annotation.annotationSettings) {
                continue;
            }
            if (isLockOption && signatureTypes[annotation.shapeAnnotationType]) {
                continue;
            }
            var isLocked = !!annotation.annotationSettings.isLock;
            if ((isLockOption && !isLocked) || (!isLockOption && isLocked)) {
                return true;
            }
        }
        return false;
    }

    function shouldShowReadOnlyAction(id) {
        var setReadOnly = id === 'read_only_true';
        var fields = viewer.selectedItems && viewer.selectedItems.formFields ? viewer.selectedItems.formFields : [];
        if (!fields.length) {
            return false;
        }
        for (var i = 0; i < fields.length; i++) {
            var field = fields[i];
            if (!field) {
                continue;
            }
            var isReadonly = !!(field.isReadonly !== undefined ? field.isReadonly : field.isReadOnly);
            if ((setReadOnly && !isReadonly) || (!setReadOnly && isReadonly)) {
                return true;
            }
        }
        return false;
    }

    function setAnnotationLock(isLocked, args) {
        var annotations = viewer.selectedItems && viewer.selectedItems.annotations ? viewer.selectedItems.annotations : [];
        var selectedKeys = {};
        for (var a = 0; a < annotations.length; a++) {
            var sel = annotations[a];
            if (!sel) {
                continue;
            }
            var key = sel.id || sel.uniqueKey;
            if (key !== undefined && key !== null && key !== '') {
                selectedKeys[String(key)] = true;
            }
        }
        if (!Object.keys(selectedKeys).length) {
            args.cancel = false;
            return;
        }

        var collection = viewer.annotationCollection || [];
        for (var i = 0; i < collection.length; i++) {
            var item = collection[i];
            if (!item) {
                continue;
            }
            var itemId = String(item.id !== undefined && item.id !== null ? item.id : item.uniqueKey);
            if (!selectedKeys[itemId]) {
                continue;
            }
            item.annotationSettings = item.annotationSettings || {};
            item.annotationSettings.isLock = isLocked;
            item.isCommentLock = isLocked;
            viewer.annotation.editAnnotation(item);
        }
        args.cancel = false;
    }

    function lockAnnotations(args) {
        setAnnotationLock(true, args);
    }

    function unlockAnnotations(args) {
        setAnnotationLock(false, args);
    }

    function setReadOnlyTrue(args) {
        var selectedFormFields = viewer.selectedItems.formFields;
        for (var i = 0; i < selectedFormFields.length; i++) {
            var selectedFormField = selectedFormFields[i];
            if (selectedFormField) {
                viewer.formDesignerModule.updateFormField(selectedFormField, {
                    isReadOnly: true
                });
            }
        }
        args.cancel = false;
    }

    function setReadOnlyFalse(args) {
        var selectedFormFields = viewer.selectedItems.formFields;
        for (var i = 0; i < selectedFormFields.length; i++) {
            var selectedFormField = selectedFormFields[i];
            if (selectedFormField) {
                viewer.formDesignerModule.updateFormField(selectedFormField, {
                    isReadOnly: false
                });
            }
        }
        args.cancel = false;
    }

    function getCustomItems(ids) {
        return ids.filter(function (id) {
            return id === 'read_only_true' || id === 'read_only_false';
        }).map(function (id) {
            return {
                text: id === 'read_only_true' ? 'Set Read Only' : 'Remove Read Only',
                id: id,
                iconCss: id === 'read_only_true' ? 'e-icons e-lock' : 'e-icons e-unlock'
            };
        });
    }

    function getSelectedMenuIds() {
        return (annotationSelectObj ? annotationSelectObj.value : annotationSelectedIds)
            .concat(textSelectionSelectObj ? textSelectionSelectObj.value : textSelectionSelectedIds)
            .concat(formFieldsSelectObj ? formFieldsSelectObj.value : formFieldsSelectedIds);
    }

    function applyMenuConfiguration(ids, hideDefault, showBottom) {
        if (!viewer) {
            return;
        }
        var baseItems = menuItems.filter(function (item) {
            return ids.indexOf(item.id) !== -1;
        });
        viewer.addCustomMenu(baseItems.concat(getCustomItems(ids)), hideDefault, showBottom);
    }

    var defaultCheckBoxObj = new ej.buttons.CheckBox({
        change: contextmenuHelper,
        cssClass: 'multiline'
    });
    defaultCheckBoxObj.appendTo('#hide-default-context-menu');

    var positionCheckBoxObj = new ej.buttons.CheckBox({
        change: contextmenuHelper,
        cssClass: 'multiline'
    });
    positionCheckBoxObj.appendTo('#show-custom-menu-bottom');

    var annotationSelectObj = new ej.dropdowns.MultiSelect({
        dataSource: annotationData,
        fields: { text: 'text', value: 'id' },
        value: annotationSelectedIds,
        mode: 'CheckBox',
        showSelectAll: false,
        showDropDownIcon: true,
        placeholder: 'Select annotation options',
        change: handleCategoryChange
    });
    annotationSelectObj.appendTo('#annotation-menu-select');

    var textSelectionSelectObj = new ej.dropdowns.MultiSelect({
        dataSource: textSelectionData,
        fields: { text: 'text', value: 'id' },
        value: textSelectionSelectedIds,
        mode: 'CheckBox',
        showSelectAll: false,
        showDropDownIcon: true,
        placeholder: 'Select text selection options',
        change: handleCategoryChange
    });
    textSelectionSelectObj.appendTo('#text-selection-menu-select');

    var formFieldsSelectObj = new ej.dropdowns.MultiSelect({
        dataSource: formFieldsData,
        fields: { text: 'text', value: 'id' },
        value: formFieldsSelectedIds,
        mode: 'CheckBox',
        showSelectAll: false,
        showDropDownIcon: true,
        placeholder: 'Select form fields options',
        change: handleCategoryChange
    });
    formFieldsSelectObj.appendTo('#form-fields-menu-select');

    var applyMenuBtn = new ej.buttons.Button({
        content: 'Customize',
        isPrimary: true,
        cssClass: 'e-block'
    });
    applyMenuBtn.appendTo('#apply-menu-btn');
    applyMenuBtn.element.addEventListener('click', applyContextMenu);

    function handleCategoryChange() {
        annotationSelectedIds = annotationSelectObj.value;
        textSelectionSelectedIds = textSelectionSelectObj.value;
        formFieldsSelectedIds = formFieldsSelectObj.value;
    }

    viewer.textSelectionEnd = function (args) {
        lastTextSelectionPageNumber = args.pageNumber;
        lastTextSelectionBounds = args.textBounds || [];
    };

    function addRectangleFromSelection() {
        if (!lastTextSelectionBounds.length) {
            return;
        }
        var firstBound = lastTextSelectionBounds[0];
        var lastBound = lastTextSelectionBounds[lastTextSelectionBounds.length - 1];

        var left = Number(firstBound.left !== undefined ? firstBound.left : firstBound.x) || 0;
        var top = Number(firstBound.top !== undefined ? firstBound.top : firstBound.y) || 0;
        var lastRight = lastBound.right;
        if (lastRight === undefined) {
            var lastX = Number(lastBound.left !== undefined ? lastBound.left : lastBound.x) || 0;
            var lastW = Number(lastBound.width) || 0;
            lastRight = lastX + lastW;
        }
        var lastBottom = lastBound.bottom;
        if (lastBottom === undefined) {
            var lastY = Number(lastBound.top !== undefined ? lastBound.top : lastBound.y) || 0;
            var lastH = Number(lastBound.height) || 0;
            lastBottom = lastY + lastH;
        }
        var right = Number(lastRight) || 0;
        var bottom = Number(lastBottom) || 0;

        viewer.annotation.addAnnotation('Rectangle', {
            offset: { x: left, y: top },
            pageNumber: lastTextSelectionPageNumber || viewer.currentPageNumber,
            width: Math.max(1, right - left),
            height: Math.max(1, bottom - top)
        });
    }

    function applyContextMenu() {
        handleCategoryChange();
        if (!positionCheckBoxObj.checked) {
            viewer.addCustomMenu([], defaultCheckBoxObj.checked, false);
            viewer.contextMenuOption = defaultCheckBoxObj.checked ? 'None' : 'RightClick';
            selectedMenuIds = [];
            return;
        }
        viewer.contextMenuOption = 'RightClick';
        selectedMenuIds = getSelectedMenuIds();
        applyMenuConfiguration(selectedMenuIds, defaultCheckBoxObj.checked, true);
    }

    function contextmenuHelper() {
        var showCustomBottomChecked = positionCheckBoxObj.checked;
        var hideDefaultChecked = defaultCheckBoxObj.checked;
        var customMenuOptions = document.getElementById('custom-menu-options');
        if (customMenuOptions) {
            customMenuOptions.style.display = showCustomBottomChecked ? '' : 'none';
        }
        if (!showCustomBottomChecked) {
            selectedMenuIds = [];
            viewer.addCustomMenu([], hideDefaultChecked, false);
            viewer.contextMenuOption = hideDefaultChecked ? 'None' : 'RightClick';
            return;
        }
        viewer.contextMenuOption = 'RightClick';
        selectedMenuIds = getSelectedMenuIds();
        applyMenuConfiguration(selectedMenuIds, hideDefaultChecked, true);
    }
