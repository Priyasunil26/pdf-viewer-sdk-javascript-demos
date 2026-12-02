/* jshint esversion: 8 */ 
/**
 * Primary Toolbar Customization sample.
 *
 * Demonstrates how to take the built-in PDF Viewer primary toolbar apart,
 * pick which built-in items stay visible, and additionally add custom
 * toolbar items (either styled text buttons or icon buttons) that are
 * bound at click-time to ad-hoc viewer APIs (Lock Annotation, Flatten PDF,
 * Add Watermark). Mirrors the React `primary-toolbar-customization-functional`
 * reference implementation translated to legacy JS.
 */
var primaryToolbarViewer;
var defaultSelectedToolbarItems = [
    'OpenOption', 'PageNavigationTool', 'MagnificationTool',
    'AnnotationEditTool', 'SearchOption', 'PrintOption', 'DownloadOption'
];
var apiLabels = {
    lockPdf: 'Lock Annotation',
    flattenPdf: 'Flatten PDF',
    addWatermark: 'Add Watermark'
};
var customToolItems = [];
var customButtonMappings = {};
var availableIcons = [
    'e-export-pdf', 'e-header', 'e-protect-sheet', 'e-paste-text-only',
    'e-show-hide-panel', 'e-filter-clear', 'e-edit', 'e-comment-show',
    'e-print-layout', 'e-link-remove', 'e-break-page', 'e-bookmark',
    'e-password', 'e-timeline-today', 'e-text-alternative', 'e-more-vertical-1'
];
// pendingButton is reset when the user switches the "Select Item Type"
// dropdown to a different option.
var pendingButton = null;
var pendingApi = '';
var pendingItemType = '';
var selectedIcon = 'e-edit';

// EJ2 input instances used by the text dialog. Created once when the dialog
// is opened and re-used for the lifetime of the dialog.
var textTextBox;
var textNumeric;
var textFontColorPicker;
var textBgColorPicker;
var textBorderColorPicker;

// Modal dialog instances.
var textDialogObj;
var iconDialogObj;

var apiMap = {
    lockPdf: function () {
        var viewer = primaryToolbarViewer;
        viewer.annotationSettings = {
            isLock: true,
            allowedInteractions: ['None']
        };
        var annotations = viewer.annotationCollection;
        if (annotations && typeof annotations.forEach === 'function') {
            annotations.forEach(function (annotation) {
                annotation.annotationSettings = { isLock: true };
                if (viewer.annotation && typeof viewer.annotation.editAnnotation === 'function') {
                    viewer.annotation.editAnnotation(annotation);
                }
            });
        }
        if (viewer.formFieldCollections && typeof viewer.formFieldCollections.forEach === 'function') {
            viewer.formFieldCollections.forEach(function (field) {
                if (viewer.formDesignerModule && typeof viewer.formDesignerModule.updateFormField === 'function') {
                    viewer.formDesignerModule.updateFormField(field, { isReadOnly: true });
                }
            });
        }
        viewer.isFormDesignerToolbarVisible = false;
        if (viewer.toolbarModule && typeof viewer.toolbarModule.showAnnotationToolbar === 'function') {
            viewer.toolbarModule.showAnnotationToolbar(false);
        }
    },
    flattenPdf: function () {
        var viewer = primaryToolbarViewer;
        if (!viewer || typeof viewer.saveAsBlob !== 'function') { return; }
        viewer.saveAsBlob().then(function (value) {
            var reader = new FileReader();
            reader.readAsDataURL(value);
            reader.onload = function () {
                var base64data = reader.result;
                var document = new ej.pdf.PdfDocument(base64data.split(',')[1]);
                // Flatten PDF annotations and form fields.
                document.flatten = true;
                var flattened = document.save();
                document.destroy();
                viewer.load(flattened);
            };
        });
    },
    addWatermark: function () {
        var viewer = primaryToolbarViewer;
        if (!viewer || typeof viewer.saveAsBlob !== 'function') { return; }
        viewer.saveAsBlob().then(function (value) {
            var reader = new FileReader();
            reader.readAsDataURL(value);
            reader.onload = function () {
                try {
                    var base64data = reader.result;
                    var loadedDocument = new ej.pdf.PdfDocument(base64data.split(',')[1]);
                    var watermarkLabel = (viewer && viewer.fileName) ? viewer.fileName.replace(/\.pdf$/i, '') : 'CONFIDENTIAL';

                    var firstPage = loadedDocument.getPage(0);
                    if (!firstPage || !firstPage.size) {
                        loadedDocument.destroy();
                        return;
                    }
                    var imageDataUrl = createTileImageDataUrl(watermarkLabel, {
                        width: firstPage.size.width,
                        height: firstPage.size.height
                    });
                    var base64Image = imageDataUrl.split(',')[1];
                    if (!base64Image) {
                        loadedDocument.destroy();
                        return;
                    }
                    var bitmap = new ej.pdf.PdfBitmap(base64Image);
                    for (var i = 0; i < loadedDocument.pageCount; i++) {
                        var page = loadedDocument.getPage(i);
                        var pageGraphics = page.graphics;
                        if (pageGraphics && typeof pageGraphics.setTransparency === 'function') {
                            var state = pageGraphics.save();
                            pageGraphics.setTransparency(0.3);
                            pageGraphics.drawImage(bitmap, {
                                x: 0, y: 0,
                                width: page.size.width, height: page.size.height
                            });
                            pageGraphics.restore(state);
                        }
                    }
                    var watermarked = loadedDocument.save();
                    loadedDocument.destroy();
                    viewer.load(watermarked);
                } catch (err) {
                    // Fail silently if page size/graphics API issues occur
                }
            };
        });
    }
};

var toolbarItemOptions = [
    { id: 'OpenOption',         text: 'Open' },
    { id: 'PageNavigationTool', text: 'Previous Page / Next Page / Page Number' },
    { id: 'MagnificationTool',  text: 'Zoom In / Zoom Out' },
    { id: 'AnnotationEditTool', text: 'Edit Annotation' },
    { id: 'SearchOption',       text: 'Text Search' },
    { id: 'PrintOption',        text: 'Print' },
    { id: 'DownloadOption',     text: 'Download' }
];

// Item Type dropdown data source.
var itemTypeOptions = [
    { value: 'text', text: 'Add Text Button' },
    { value: 'icon', text: 'Select Icon Button' }
];

// API Action dropdown data source.
var apiActionOptions = [
    { value: 'lockPdf',       text: 'Lock Annotation' },
    { value: 'flattenPdf',    text: 'Flatten PDF' },
    { value: 'addWatermark',  text: 'Add Watermark' }
];

function createTileImageDataUrl(label, pageSize) {
    var canvas = document.createElement('canvas');
    canvas.width = pageSize.width;
    canvas.height = pageSize.height;
    var ctx = canvas.getContext('2d');
    if (!ctx) { return canvas.toDataURL(); }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var text = label || 'CONFIDENTIAL';
    var fontSize = Math.min(canvas.width, canvas.height) * 0.06;
    ctx.font = 'bold ' + fontSize + 'px Arial';
    ctx.fillStyle = 'rgba(255, 0, 0, 1)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.3;
    var textWidth = ctx.measureText(text).width;
    var textHeight = fontSize;
    var padding = Math.min(canvas.width, canvas.height) * 0.1;
    var spacingX = textWidth + padding;
    var spacingY = textHeight + padding;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 4);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);
    for (var y = -canvas.height; y < canvas.height * 2; y += spacingY) {
        for (var x = -canvas.width; x < canvas.width * 2; x += spacingX) {
            ctx.fillText(text, x, y);
        }
    }
    return canvas.toDataURL();
}

this.default = function () {
    ej.pdfviewer.PdfViewer.Inject(
        ej.pdfviewer.Toolbar,
        ej.pdfviewer.Magnification,
        ej.pdfviewer.Navigation,
        ej.pdfviewer.TextSearch,
        ej.pdfviewer.Print,
        ej.pdfviewer.Annotation,
        ej.pdfviewer.TextSelection,
        ej.pdfviewer.LinkAnnotation,
        ej.pdfviewer.BookmarkView,
        ej.pdfviewer.ThumbnailView,
        ej.pdfviewer.FormFields,
        ej.pdfviewer.FormDesigner
    );
    primaryToolbarViewer = new ej.pdfviewer.PdfViewer({
        documentPath: 'https://cdn.syncfusion.com/content/pdf/pdf-succinctly.pdf',
        resourceUrl: 'https://cdn.syncfusion.com/ej2/24.1.41/dist/ej2-pdfviewer-lib',
        showNotificationDialog: false,
        toolbarSettings: {
            showTooltip: true,
            toolbarItems: defaultSelectedToolbarItems.slice()
        }
    });
    primaryToolbarViewer.toolbarClick = function (args) {
        executeMappedApi(args);
    };
    primaryToolbarViewer.appendTo('#pdfViewer');
    initializeSample();

/* EJ2 component instances wired by `initializeSample`. */
var toolbarItemsMultiSelect;
var customItemTypeDropdown;
var apiActionDropdown;
var customizeButton;
var clearFormButton;
var addToolbarButtonObj;
var createTextButtonObj;
var createIconButtonObj;

function initializeSample() {
    buildToolbarItemsMultiSelect();
    buildCustomItemTypeDropdown();
    buildApiActionDropdown();
    buildActionButtons();
    buildTextDialog();
    buildIconDialog();
    document.getElementById('fileUpload').addEventListener('change', onFileChange, false);
}

function buildToolbarItemsMultiSelect() {
    // Register the CheckBox selection mode so the popup renders checkboxes.
    ej.dropdowns.MultiSelect.Inject(ej.dropdowns.CheckBoxSelection);
    toolbarItemsMultiSelect = new ej.dropdowns.MultiSelect({
        dataSource: toolbarItemOptions,
        fields: { text: 'text', value: 'id' },
        value: defaultSelectedToolbarItems.slice(),
        mode: 'CheckBox',
        showSelectAll: true,
        selectAllText: 'Select All',
        unSelectAllText: 'Select All',
        showDropDownIcon: true,
        placeholder: 'Select toolbar items',
        change: handleToolbarItemsChange
    });
    toolbarItemsMultiSelect.appendTo('#toolbarItemsMultiSelect');
}

function handleToolbarItemsChange(args) {
    // IMPORTANT: do NOT push selections to the PDF Viewer toolbar here.
    // Selecting / clearing a checkbox only stages the new set; the actual
    // toolbar rebuild runs from the Customize button click so the user can
    // review the final selection before it is applied to the viewer.
    // The argument is intentionally unused.
    void args;
}

function buildCustomItemTypeDropdown() {
    customItemTypeDropdown = new ej.dropdowns.DropDownList({
        dataSource: itemTypeOptions,
        fields: { text: 'text', value: 'value' },
        placeholder: '-- Select Item Type --',
        change: handleCustomItemTypeChange,
        index: null,
        value: null
    });
    customItemTypeDropdown.appendTo('#customItemType');
}

function handleCustomItemTypeChange(args) {
    var value = (args && args.value !== undefined && args.value !== null) ? String(args.value) : '';
    var textSection = document.getElementById('textSection');
    var iconSection = document.getElementById('iconSection');
    if (textSection) { textSection.style.display = (value === 'text') ? '' : 'none'; }
    if (iconSection) { iconSection.style.display = (value === 'icon') ? '' : 'none'; }
    // Only clear pending selection when the user actually switches from
    // one item type to another. Re-selecting the same option preserves it.
    if (value !== pendingItemType) {
        pendingButton = null;
        pendingItemType = value;
        updateTextSummary();
        updateIconSummary();
    }
    updateCreateTriggerVisibility();
}

function buildApiActionDropdown() {
    apiActionDropdown = new ej.dropdowns.DropDownList({
        dataSource: apiActionOptions,
        fields: { text: 'text', value: 'value' },
        placeholder: '-- Select API Action --',
        change: handleApiActionChange,
        index: null,
        value: null
    });
    apiActionDropdown.appendTo('#apiDropdown');
}

function handleApiActionChange(args) {
    pendingApi = (args && args.value) ? String(args.value) : '';
}

function buildActionButtons() {
    customizeButton = new ej.buttons.Button({
        content: 'Customize',
        isPrimary: true,
        click: updateToolbar
    });
    customizeButton.appendTo('#customizeToolbar');
    // Native fallback for the Customize button as well so the toolbar is
    // rebuilt on a real DOM click even if the EJ2 wrapper re-renders.
    var customizeEl = document.getElementById('customizeToolbar');
    if (customizeEl && !customizeEl.__ptcCustomizeWired) {
        customizeEl.__ptcCustomizeWired = true;
        customizeEl.addEventListener('click', function (e) {
            if (e && e.stopPropagation) { e.stopPropagation(); }
            try { updateToolbar(); } catch (err) { /* no-op */ }
        });
    }

    clearFormButton = new ej.buttons.Button({
        content: 'Clear',
        isPrimary: true,
        click: clearForm
    });
    clearFormButton.appendTo('#clearFormButton');
    // Belt-and-suspenders: EJ2 `isPrimary: true` re-renders can detach the
    // `click` option handler. Attach a native listener so the Clear action
    // is guaranteed to fire from a real DOM click on #clearFormButton.
    var clearFormEl = document.getElementById('clearFormButton');
    if (clearFormEl && !clearFormEl.__ptcClearWired) {
        clearFormEl.__ptcClearWired = true;
        clearFormEl.addEventListener('click', function (e) {
            if (e && e.stopPropagation) { e.stopPropagation(); }
            try { clearForm(); } catch (err) { /* no-op */ }
        });
    }

    addToolbarButtonObj = new ej.buttons.Button({
        content: 'ADD Item',
        isPrimary: true,
        click: addToolbarButton
    });
    addToolbarButtonObj.appendTo('#addToolbarButton');
    // Native fallback so ADD Item reliably fires on a real DOM click even
    // when EJ2's `isPrimary: true` wrapper re-renders and detaches the
    // option-based handler.
    var addToolbarEl = document.getElementById('addToolbarButton');
    if (addToolbarEl && !addToolbarEl.__ptcAddWired) {
        addToolbarEl.__ptcAddWired = true;
        addToolbarEl.addEventListener('click', function (e) {
            if (e && e.stopPropagation) { e.stopPropagation(); }
            try { addToolbarButton(); } catch (err) { /* no-op */ }
        });
    }

    createTextButtonObj = new ej.buttons.Button({
        content: 'Create Text Button',
        isPrimary: true,
        click: openTextModal
    });
    createTextButtonObj.appendTo('#createTextButtonBtn');
    // Native fallback for Create Text Button.
    var createTextEl = document.getElementById('createTextButtonBtn');
    if (createTextEl && !createTextEl.__ptcCreateTextWired) {
        createTextEl.__ptcCreateTextWired = true;
        createTextEl.addEventListener('click', function (e) {
            if (e && e.stopPropagation) { e.stopPropagation(); }
            try { openTextModal(); } catch (err) { /* no-op */ }
        });
    }

    createIconButtonObj = new ej.buttons.Button({
        content: 'Create Icon Button',
        isPrimary: true,
        click: openIconModal
    });
    createIconButtonObj.appendTo('#createIconButtonBtn');
    // Native fallback for Create Icon Button.
    var createIconEl = document.getElementById('createIconButtonBtn');
    if (createIconEl && !createIconEl.__ptcCreateIconWired) {
        createIconEl.__ptcCreateIconWired = true;
        createIconEl.addEventListener('click', function (e) {
            if (e && e.stopPropagation) { e.stopPropagation(); }
            try { openIconModal(); } catch (err) { /* no-op */ }
        });
    }
}

// Show / hide the property-panel Create Text / Create Icon trigger buttons.
// Rules:
//   - If no item type is picked, hide both.
//   - If a pending button was already created for the active section, hide
//     the corresponding trigger (the user has finished creating the button).
//   - Otherwise, show only the trigger that matches the active item type.
function updateCreateTriggerVisibility() {
    var textTrigger = document.getElementById('createTextButtonBtn');
    var iconTrigger = document.getElementById('createIconButtonBtn');
    if (!textTrigger || !iconTrigger) { return; }
    var activeType = pendingItemType || '';
    var textDone = pendingButton && pendingButton.type === 'text';
    var iconDone = pendingButton && pendingButton.type === 'icon';

    textTrigger.classList.toggle('ptc-trigger-hidden', activeType !== 'text' || textDone);
    iconTrigger.classList.toggle('ptc-trigger-hidden', activeType !== 'icon' || iconDone);
}

// Backwards-compatible getter used by `addToolbarButton` and `updateToolbar`.
function getSelectedToolbarItems() {
    if (toolbarItemsMultiSelect && Array.isArray(toolbarItemsMultiSelect.value)) {
        return toolbarItemsMultiSelect.value.slice();
    }
    return defaultSelectedToolbarItems.slice();
}

function updateToolbar() {
    if (!primaryToolbarViewer) { return; }
    var selectedBuiltInItems = getSelectedToolbarItems();
    primaryToolbarViewer.toolbarSettings = {
        showTooltip: true,
        // Custom items sit on the right side of the built-in toolbar; leading
        // built-in items remain in their default order.
        toolbarItems: customToolItems.concat(selectedBuiltInItems)
    };
    try { primaryToolbarViewer.dataBind(); } catch (e) { /* no-op */ }
    // Some viewers need a re-render of the toolbar DOM for changes to be
    // visible. Try the public render hooks before falling back to the
    // private prototype method.
    try {
        if (typeof primaryToolbarViewer.refreshToolbar === 'function') {
            primaryToolbarViewer.refreshToolbar();
        } else if (primaryToolbarViewer.toolbarModule && typeof primaryToolbarViewer.toolbarModule.refreshToolbar === 'function') {
            primaryToolbarViewer.toolbarModule.refreshToolbar();
        } else if (primaryToolbarViewer.toolbar && typeof primaryToolbarViewer.toolbar.refresh === 'function') {
            primaryToolbarViewer.toolbar.refresh();
        }
    } catch (e) { /* no-op */ }
}

function generateUniqueId(prefix) {
    return prefix + '_' + (customToolItems.length + 1) + '_' + Date.now();
}

function injectStyleTag(css) {
    var styleTag = document.createElement('style');
    styleTag.innerHTML = css;
    document.head.appendChild(styleTag);
}

function showNotification(message) {
    if (primaryToolbarViewer && typeof primaryToolbarViewer.showNotificationPopup === 'function') {
        primaryToolbarViewer.showNotificationPopup(message);
    } else {
        alert(message);
    }
}

function addToolbarButton() {
    // Guard against accidental double-invocation when both the EJ2 option
    // click handler and the native fallback listener fire on the same DOM
    // click. The flag releases on the next animation frame so a subsequent
    // legitimate click still works.
    if (addToolbarButton.__ptcBusy) { return; }
    addToolbarButton.__ptcBusy = true;
    var release = function () { addToolbarButton.__ptcBusy = false; };
    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
        window.requestAnimationFrame(release);
    } else {
        setTimeout(release, 50);
    }

    var type = (customItemTypeDropdown && customItemTypeDropdown.value) ?
        String(customItemTypeDropdown.value) : '';
    var apiDropdownValue = pendingApi;

    // Normalize icon selection: if the user picked icon type, default the
    // pending button to the currently selected icon.
    var workingButton = pendingButton;
    if (type === 'icon') {
        // For icon buttons, default the selection to the currently chosen icon
        // whenever the user hasn't explicitly created a pending icon button yet.
        if (!workingButton || workingButton.type !== 'icon') {
            workingButton = { type: 'icon', icon: selectedIcon };
        } else {
            workingButton.icon = selectedIcon;
        }
        pendingButton = workingButton;
    }

    var noButton = !workingButton;
    var noApi = !apiDropdownValue;

    if (noButton && noApi) {
        showNotification('Please complete the following:\n\n\u2022 Create or Select a Button\n\u2022 Select an API Action');
        return;
    }
    if (noButton) {
        showNotification('Please create a button before adding.');
        return;
    }
    if (type === 'icon' && (!workingButton || !workingButton.icon)) {
        showNotification('Please select an icon.');
        return;
    }
    if (type === 'text' && (!workingButton || !workingButton.text)) {
        showNotification('Please create a text button.');
        return;
    }
    if (noApi) {
        showNotification('Please select an API Action.');
        return;
    }

    var button = workingButton;
    var apiLabel = apiLabels[apiDropdownValue] || '';
    var newMappings = {};
    for (var key in customButtonMappings) {
        if (Object.prototype.hasOwnProperty.call(customButtonMappings, key)) {
            newMappings[key] = customButtonMappings[key];
        }
    }
    var newItem;
    var uniqueId = generateUniqueId('customButton');
    if (button.type === 'text') {
        var styles = button.styles || {};
        newItem = {
            id: uniqueId,
            type: 'text',
            text: button.text,
            tooltipText: apiLabel,
            cssClass: uniqueId,
            align: 'right'
        };
        var css = '.' + uniqueId + '{' +
            'background:' + (styles.backgroundColor || '#0d6efd') + ';' +
            'color:' + (styles.fontColor || '#ffffff') + ';' +
            'font-size:' + (styles.fontSize || 14) + 'px;' +
            'border:1px solid ' + (styles.borderColor || '#000000') + ';' +
            '}';
        injectStyleTag(css);
    } else {
        uniqueId = generateUniqueId('iconButton');
        var iconClass = button.icon || '';
        var prefixIcon = iconClass.indexOf('e-icons ') === 0 ? iconClass : 'e-icons ' + iconClass;
        newItem = {
            id: uniqueId,
            prefixIcon: prefixIcon,
            tooltipText: apiLabel,
            align: 'right'
        };
    }

    customToolItems.push(newItem);
    newMappings[newItem.id] = apiDropdownValue;
    customButtonMappings = newMappings;

    pendingButton = null;
    pendingApi = '';
    pendingItemType = '';
    // Use the same reset helper that Clear relies on so the dropdowns go
    // back to a clean placeholder state after ADD Item succeeds.
    resetDropDownCtl(apiActionDropdown, '#apiDropdown');
    resetDropDownCtl(customItemTypeDropdown, '#customItemType');
    var textSection = document.getElementById('textSection');
    var iconSection = document.getElementById('iconSection');
    if (textSection) { textSection.style.display = 'none'; }
    if (iconSection) { iconSection.style.display = 'none'; }
    updateTextSummary();
    updateIconSummary();
    updateCreateTriggerVisibility();

    updateToolbar();
    showNotification('Custom toolbar button added successfully.');
}

// Resets only the form section. Built-in toolbar selection and any already-added
// custom buttons remain, so the user doesn't lose previously applied changes.
function clearForm() {
    // Reset transient form state.
    pendingButton = null;
    pendingApi = '';
    pendingItemType = '';

    // Reset EJ2 dropdowns (both the component value, index, internal state,
    // and the underlying input text so the placeholder is visible again).
    resetDropDownCtl(apiActionDropdown, '#apiDropdown');
    resetDropDownCtl(customItemTypeDropdown, '#customItemType');

    // Hide text / icon picker sections and their summaries.
    var textSection = document.getElementById('textSection');
    var iconSection = document.getElementById('iconSection');
    if (textSection) { textSection.style.display = 'none'; }
    if (iconSection) { iconSection.style.display = 'none'; }
    updateTextSummary();
    updateIconSummary();

    // Reset the icon dialog's pending selection state. `selectedIcon` lives
    // at module scope and is read both by the icon grid renderer and by
    // `addToolbarButton` when populating pending icon payloads, so it must
    // be brought back to its default before the dialog is reopened.
    selectedIcon = 'e-edit';

    // Reset text dialog EJ2 controls so the next open reflects the fresh
    // defaults even if the user has previously customized values.
    if (textTextBox) { try { textTextBox.value = ''; } catch (e) { /* no-op */ } }
    if (textNumeric) { try { textNumeric.value = 14; } catch (e) { /* no-op */ } }
    if (textFontColorPicker) { try { textFontColorPicker.value = '#ffffff'; } catch (e) { /* no-op */ } }
    if (textBgColorPicker) { try { textBgColorPicker.value = '#0d6efd'; } catch (e) { /* no-op */ } }
    if (textBorderColorPicker) { try { textBorderColorPicker.value = '#000000'; } catch (e) { /* no-op */ } }
    // Sync the underlying native color inputs that the EJ2 ColorPicker wraps,
    // otherwise the next time the dialog opens the visible color swatch will
    // still reflect the user's previous pick.
    ['#textColorInput', '#bgColorInput', '#borderColorInput'].forEach(function (sel) {
        var n = document.querySelector(sel);
        if (n && 'value' in n) {
            n.value = sel === '#textColorInput' ? '#ffffff'
                : sel === '#bgColorInput' ? '#0d6efd'
                : '#000000';
        }
    });
    updateColorHex('#textColorInput', '#textColorHex');
    updateColorHex('#bgColorInput', '#bgColorHex');
    updateColorHex('#borderColorInput', '#borderColorHex');
    clearPopupError();
    updateTextPreview();

    // Reset icon dialog inline error + refresh grid selection tile.
    var iconErr = document.getElementById('iconModalError');
    if (iconErr) {
        iconErr.textContent = '';
        iconErr.style.display = 'none';
    }
    populateDialogIconGrid();

    // Hide both dialogs if they happen to be open.
    if (textDialogObj && typeof textDialogObj.hide === 'function' &&
        typeof textDialogObj.visible === 'function' && textDialogObj.visible()) {
        textDialogObj.hide();
    }
    if (iconDialogObj && typeof iconDialogObj.hide === 'function' &&
        typeof iconDialogObj.visible === 'function' && iconDialogObj.visible()) {
        iconDialogObj.hide();
    }

    // Make sure the Create Text / Create Icon trigger buttons match the
    // cleared item type (so they reappear once the user picks an item type
    // again).
    updateCreateTriggerVisibility();
}

// Reset a single EJ2 DropDownList / MultiSelect to its empty placeholder
// state. EJ2's `value = null` only clears the internal model; the visible
// input text + popup highlight still need to be reset on the wrapping
// element so the user sees the placeholder again.
function resetDropDownCtl(ctl, selector) {
    if (!ctl) { return; }
    try {
        if ('value' in ctl) { ctl.value = null; }
        ctl.index = null;
        if (typeof ctl.dataBind === 'function') { ctl.dataBind(); }
        if (typeof ctl.refresh === 'function') {
            try { ctl.refresh(); } catch (e) { /* no-op */ }
        }
    } catch (e) { /* no-op */ }
    var native = document.querySelector(selector);
    if (native) {
        try { native.value = ''; } catch (e) { /* no-op */ }
        // The EJ2 wrapper renders a sibling fake input that holds the visible
        // text. Clear those as well so the placeholder comes back.
        var wrap = native.parentNode;
        if (wrap) {
            var visible = wrap.querySelector('input.e-dropdownlist, input.e-multiselect');
            if (visible && visible !== native) { try { visible.value = ''; } catch (e) { /* no-op */ } }
        }
    }
}

function executeMappedApi(args) {
    if (!args || !args.item || !args.item.id) { return; }
    var mapped = customButtonMappings[args.item.id];
    if (mapped && typeof apiMap[mapped] === 'function') {
        try {
            apiMap[mapped]();
        } catch (err) {
            // Silently fail to prevent unmapped items from breaking the viewer
        }
    }
}

function onFileChange(args) {
    var uploadedFiles = args.target.files;
    if (uploadedFiles && uploadedFiles[0]) {
        var uploadedFile = uploadedFiles[0];
        var reader = new FileReader();
        reader.readAsDataURL(uploadedFile);
        reader.onload = function (e) {
            primaryToolbarViewer.load(e.currentTarget.result, null);
            primaryToolbarViewer.downloadFileName = uploadedFile.name;
        };
    }
}

// --- Text dialog --------------------------------------------------------

function buildTextDialog() {
    var body = document.createElement('div');
    body.className = 'ptc-modal-body';
    body.innerHTML = '' +
        '<div id="textModalError" class="modal-error-message" style="display:none;"></div>' +
        '<div class="ptc-modal-preview">' +
            '<button id="textPreviewBtn" type="button" class="ptc-preview-btn"' +
                ' style="padding:10px 22px; font-weight:600; cursor:default;' +
                    ' font-size:14px; color:#ffffff; background-color:#0d6efd;' +
                    ' border:2px solid #000000; border-radius:4px;">' +
                'Button' +
            '</button>' +
        '</div>' +
        '<div class="ptc-row two-col">' +
            '<div class="ptc-col">' +
                '<label class="dropdown-label" for="buttonNameInput">' +
                    'Button Name <span style="color:#dc2626;">*</span>' +
                '</label>' +
                '<input id="buttonNameInput" type="text" />' +
            '</div>' +
            '<div class="ptc-col">' +
                '<label class="dropdown-label" for="fontSizeInput">Font Size</label>' +
                '<input id="fontSizeInput" type="text" />' +
            '</div>' +
        '</div>' +
        '<div class="ptc-properties-header">Properties</div>' +
        '<div class="ptc-row three-col">' +
            '<div class="ptc-col">' +
                '<div class="ptc-color-cell">' +
                    '<label class="dropdown-label" for="textColorInput">Text Color</label>' +
                    '<input id="textColorInput" type="color" value="#ffffff" />' +
                    '<span id="textColorHex" class="ptc-color-hex">#FFFFFF</span>' +
                '</div>' +
            '</div>' +
            '<div class="ptc-col">' +
                '<div class="ptc-color-cell">' +
                    '<label class="dropdown-label" for="bgColorInput">Background Color</label>' +
                    '<input id="bgColorInput" type="color" value="#0d6efd" />' +
                    '<span id="bgColorHex" class="ptc-color-hex">#0D6EFD</span>' +
                '</div>' +
            '</div>' +
            '<div class="ptc-col">' +
                '<div class="ptc-color-cell">' +
                    '<label class="dropdown-label" for="borderColorInput">Border Color</label>' +
                    '<input id="borderColorInput" type="color" value="#000000" />' +
                    '<span id="borderColorHex" class="ptc-color-hex">#000000</span>' +
                '</div>' +
            '</div>' +
        '</div>';

    textDialogObj = new ej.popups.Dialog({
        header: 'Create Text Button',
        showCloseIcon: true,
        isModal: true,
        width: '440px',
        cssClass: 'ptc-text-dialog',
        closeOnEscape: true,
        visible: false,
        animationSettings: { effect: 'Fade', duration: 200, delay: 0 },
        content: body,
        buttons: [
            {
                click: function () {
                    createPendingTextButton();
                },
                buttonModel: { content: 'Create', isPrimary: true, cssClass: 'e-primary' }
            },
            {
                click: function () {
                    textDialogObj.hide();
                },
                buttonModel: { content: 'Cancel', cssClass: 'e-flat' }
            }
        ]
    });
    textDialogObj.appendTo('#textButtonModal');

    // Wire input + EJ2 controls after the dialog body is in the DOM.
    textTextBox = new ej.inputs.TextBox({ placeholder: 'eg: Export' });
    textTextBox.appendTo('#buttonNameInput');

    textNumeric = new ej.inputs.NumericTextBox({
        value: 14,
        min: 8,
        max: 32,
        format: 'n0',
        change: function (e) {
            // Numeric can briefly emit empty/null while the user is clearing it.
            // Read the next valid value lazily inside the preview updater.
            updateTextPreview();
        }
    });
    textNumeric.appendTo('#fontSizeInput');

    textFontColorPicker = new ej.inputs.ColorPicker({
        value: '#ffffff',
        mode: 'Palette',
        change: function (e) {
            updateColorHex('#textColorInput', '#textColorHex');
            updateTextPreview();
        }
    });
    textFontColorPicker.appendTo('#textColorInput');

    textBgColorPicker = new ej.inputs.ColorPicker({
        value: '#0d6efd',
        mode: 'Palette',
        change: function (e) {
            updateColorHex('#bgColorInput', '#bgColorHex');
            updateTextPreview();
        }
    });
    textBgColorPicker.appendTo('#bgColorInput');

    textBorderColorPicker = new ej.inputs.ColorPicker({
        value: '#000000',
        mode: 'Palette',
        change: function (e) {
            updateColorHex('#borderColorInput', '#borderColorHex');
            updateTextPreview();
        }
    });
    textBorderColorPicker.appendTo('#borderColorInput');

    // Sync built-in <input type="color"> change events (they don't always
    // route through EJ2's ColorPicker when the palette mode hides the swatch).
    ['#textColorInput', '#bgColorInput', '#borderColorInput'].forEach(function (selector) {
        var native = document.querySelector(selector);
        if (native) {
            native.addEventListener('input', function () {
                if (selector === '#textColorInput') { updateColorHex('#textColorInput', '#textColorHex'); }
                if (selector === '#bgColorInput') { updateColorHex('#bgColorInput', '#bgColorHex'); }
                if (selector === '#borderColorInput') { updateColorHex('#borderColorInput', '#borderColorHex'); }
                updateTextPreview();
            });
        }
    });

    // Live preview update on every keystroke.
    var nameInput = document.getElementById('buttonNameInput');
    if (nameInput) {
        nameInput.addEventListener('input', function () {
            updateTextPreview();
            clearPopupError();
        });
    }

    document.getElementById('createTextButtonBtn').addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openTextModal();
    });
}

function openTextModal() {
    // Reset the modal inputs to their defaults each time it opens.
    if (textTextBox) { textTextBox.value = ''; }
    if (textNumeric) { textNumeric.value = 14; }
    if (textFontColorPicker) { textFontColorPicker.value = '#ffffff'; }
    if (textBgColorPicker) { textBgColorPicker.value = '#0d6efd'; }
    if (textBorderColorPicker) { textBorderColorPicker.value = '#000000'; }
    updateColorHex('#textColorInput', '#textColorHex');
    updateColorHex('#bgColorInput', '#bgColorHex');
    updateColorHex('#borderColorInput', '#borderColorHex');
    clearPopupError();
    updateTextPreview();
    if (textDialogObj) { textDialogObj.show(); }
}

function updateTextPreview() {
    var preview = document.getElementById('textPreviewBtn');
    if (!preview) { return; }
    var label = '';
    if (textTextBox && typeof textTextBox.value === 'string' && textTextBox.value) {
        label = textTextBox.value;
    } else {
        var nameInput = document.getElementById('buttonNameInput');
        label = (nameInput && nameInput.value) ? nameInput.value : 'Button';
    }

    var fontSize = 14;
    if (textNumeric && textNumeric.value !== undefined && textNumeric.value !== null) {
        fontSize = Math.max(8, Number(textNumeric.value) || 14);
    }
    var fontColor = readColorValue('#textColorInput', textFontColorPicker, '#ffffff');
    var bgColor = readColorValue('#bgColorInput', textBgColorPicker, '#0d6efd');
    var borderColor = readColorValue('#borderColorInput', textBorderColorPicker, '#000000');

    preview.textContent = label || 'Button';
    preview.style.fontSize = fontSize + 'px';
    preview.style.color = fontColor;
    preview.style.backgroundColor = bgColor;
    preview.style.border = '2px solid ' + borderColor;
    preview.style.borderRadius = '4px';
}

function readColorValue(selector, picker, fallback) {
    var native = document.querySelector(selector);
    if (native && native.value) {
        return native.value;
    }
    if (picker && picker.value) {
        return picker.value;
    }
    return fallback;
}

function updateColorHex(inputSelector, hexSelector) {
    var input = document.querySelector(inputSelector);
    var hex = document.querySelector(hexSelector);
    if (input && hex) {
        hex.textContent = (input.value || '').toUpperCase();
    }
}

function showPopupError(message) {
    var err = document.getElementById('textModalError');
    if (!err) { return; }
    err.textContent = '\u26a0\ufe0f ' + message;
    err.style.display = 'block';
}

function clearPopupError() {
    var err = document.getElementById('textModalError');
    if (!err) { return; }
    err.textContent = '';
    err.style.display = 'none';
}

function createPendingTextButton() {
    var liveInput = document.getElementById('buttonNameInput');
    var liveLabel = ((liveInput && liveInput.value) || (textTextBox ? textTextBox.value : '') || '').trim();
    if (!liveLabel) {
        showPopupError('Please enter Button Name.');
        return;
    }
    var fontSize = 14;
    if (textNumeric && textNumeric.value !== undefined && textNumeric.value !== null) {
        fontSize = Math.max(8, Number(textNumeric.value) || 14);
    }
    var fontColor = readColorValue('#textColorInput', textFontColorPicker, '#ffffff');
    var bgColor = readColorValue('#bgColorInput', textBgColorPicker, '#0d6efd');
    var borderColor = readColorValue('#borderColorInput', textBorderColorPicker, '#000000');

    pendingButton = {
        type: 'text',
        text: liveLabel,
        styles: {
            fontSize: fontSize,
            fontColor: fontColor,
            backgroundColor: bgColor,
            borderColor: borderColor
        }
    };
    updateTextSummary();
    if (textDialogObj) { textDialogObj.hide(); }
}

function updateTextSummary() {
    var wrap = document.getElementById('textSelectedSummary');
    var name = document.getElementById('textSelectedName');
    if (pendingButton && pendingButton.type === 'text') {
        name.textContent = pendingButton.text;
        var styles = pendingButton.styles || {};
        // Mirror the live styles the user just picked so the summary visually
        // matches the toolbar button that will be created.
        name.style.fontSize = ((styles.fontSize || 14)) + 'px';
        name.style.color = styles.fontColor || '#0d6efd';
        name.style.backgroundColor = styles.backgroundColor || '#ffffff';
        name.style.border = '1px solid ' + (styles.borderColor || '#c8d3e0');
        name.style.padding = '6px 12px';
        name.style.borderRadius = '4px';
        wrap.style.display = '';
    } else {
        // Reset to baseline pill styles so a previously styled summary
        // doesn't leak into subsequent selections.
        name.removeAttribute('style');
        wrap.style.display = 'none';
        name.textContent = '';
    }
    updateCreateTriggerVisibility();
}

// --- Icon dialog --------------------------------------------------------

function buildIconDialog() {
    var body = document.createElement('div');
    body.className = 'ptc-modal-body';
    body.innerHTML = '' +
        '<div id="iconModalError" class="modal-error-message" style="display:none;"></div>' +
        '<div class="ptc-modal-preview ptc-icon-preview">' +
            '<span id="iconPreviewGlyph" class="e-icons ' + selectedIcon + '"></span>' +
        '</div>' +
        '<div class="ptc-icon-section-label">Select Icon</div>' +
        '<div class="ptc-icon-grid-wrap">' +
            '<div id="iconDialogGrid" class="ptc-icon-grid"></div>' +
        '</div>';

    iconDialogObj = new ej.popups.Dialog({
        header: 'Create Icon Button',
        showCloseIcon: true,
        isModal: true,
        width: '440px',
        cssClass: 'ptc-text-dialog ptc-icon-dialog',
        closeOnEscape: true,
        visible: false,
        animationSettings: { effect: 'Fade', duration: 200, delay: 0 },
        content: body,
        buttons: [
            {
                click: function () {
                    createPendingIconButton();
                },
                buttonModel: { content: 'Create', isPrimary: true, cssClass: 'e-primary' }
            },
            {
                click: function () {
                    iconDialogObj.hide();
                },
                buttonModel: { content: 'Cancel', cssClass: 'e-flat' }
            }
        ]
    });
    iconDialogObj.appendTo('#iconButtonModal');

    populateDialogIconGrid();

    document.getElementById('createIconButtonBtn').addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openIconModal();
    });
}

function populateDialogIconGrid() {
    var grid = document.getElementById('iconDialogGrid');
    if (!grid) { return; }
    grid.innerHTML = '';
    // Attach a single delegated click listener (once) instead of per-tile
    // closures created inside the loop, so each tile resolves its icon at
    // click time from its own data-icon attribute.
    if (!grid.__ptcIconGridWired) {
        grid.__ptcIconGridWired = true;
        grid.addEventListener('click', function (e) {
            var tile = e.target;
            while (tile && tile !== grid && !tile.hasAttribute('data-icon')) {
                tile = tile.parentNode;
            }
            if (tile && tile !== grid && tile.hasAttribute('data-icon')) {
                handleIconSelection(tile.getAttribute('data-icon'));
            }
        });
    }
    for (var i = 0; i < availableIcons.length; i++) {
        var iconClass = availableIcons[i];
        var tile = document.createElement('div');
        tile.className = 'ptc-icon-grid-item' + (iconClass === selectedIcon ? ' selected' : '');
        tile.setAttribute('data-icon', iconClass);
        tile.title = iconClass;
        tile.innerHTML = '<span class="e-icons ' + iconClass + '" style="pointer-events:none;"></span>';
        grid.appendChild(tile);
    }
    refreshIconDialogPreview();
}

function openIconModal() {
    var err = document.getElementById('iconModalError');
    if (err) { err.style.display = 'none'; }
    populateDialogIconGrid();
    if (iconDialogObj) { iconDialogObj.show(); }
}

function handleIconSelection(iconClass) {
    selectedIcon = iconClass;
    populateDialogIconGrid();
}

function refreshIconDialogPreview() {
    var preview = document.getElementById('iconPreviewGlyph');
    if (preview) {
        preview.className = 'e-icons ' + selectedIcon;
    }
}

function createPendingIconButton() {
    if (!selectedIcon) {
        var err = document.getElementById('iconModalError');
        if (err) {
            err.textContent = '\u26a0\ufe0f Please select an icon.';
            err.style.display = 'block';
        }
        return;
    }
    pendingButton = { type: 'icon', icon: selectedIcon };
    updateIconSummary();
    if (iconDialogObj) { iconDialogObj.hide(); }
}

function updateIconSummary() {
    var wrap = document.getElementById('iconSelectedSummary');
    var display = document.getElementById('selectedIconDisplay');
    if (pendingButton && pendingButton.type === 'icon' && pendingButton.icon) {
        if (display) {
            // Render the icon the user actually picked in the dialog so it
            // visually matches the toolbar button that will be created.
            display.innerHTML = '<span class="e-icons ' + pendingButton.icon + '"></span>';
        }
        if (wrap) { wrap.style.display = ''; }
    } else {
        if (wrap) { wrap.style.display = 'none'; }
        if (display) { display.innerHTML = ''; }
    }
    // Keep the Create Text / Create Icon triggers in sync with the icon's
    // completion state (the function is a no-op for text-type items).
    updateCreateTriggerVisibility();
}

window.refreshPrimaryToolbarSample = function () {
    customToolItems = [];
    customButtonMappings = {};
    pendingButton = null;
    pendingApi = '';
    pendingItemType = '';
    updateTextSummary();
    updateIconSummary();
    updateToolbar();
};
};