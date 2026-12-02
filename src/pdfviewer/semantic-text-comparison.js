this.default = function () {
    /**
     * Semantic Text Comparison sample
     */
    var DEFAULT_ORIGINAL_DOC = 'https://cdn.syncfusion.com/content/pdf/original-document.pdf';
    var DEFAULT_MODIFIED_DOC = 'https://cdn.syncfusion.com/content/pdf/modified-document.pdf';
    var RESOURCE_URL = 'https://cdn.syncfusion.com/ej2/34.2.4/dist/ej2-pdfviewer-lib';
    var SAMPLE_ROUTE = '/pdfviewer/semantic-text-comparison.html';
    var originalFile = null;
    var modifiedFile = null;
    var originalFilePath = DEFAULT_ORIGINAL_DOC;
    var modifiedFilePath = DEFAULT_MODIFIED_DOC;
    var pdfComparer = null;
    var originalUploader = null;
    var modifiedUploader = null;
    var compareButton = null;
    var originalDropArea = document.getElementById('originalDropArea');
    var modifiedDropArea = document.getElementById('modifiedDropArea');
    var originalFileName = document.getElementById('originalFileName');
    var modifiedFileName = document.getElementById('modifiedFileName');
    var originalRemoveButton = document.getElementById('originalRemoveBtn');
    var modifiedRemoveButton = document.getElementById('modifiedRemoveBtn');
    var compareBtn = document.getElementById('compareBtn');
    var textComparison = document.querySelector('.text-comparison');
    function updateCompareButton() {
        var canCompare = !!(originalFile && modifiedFile);
        compareBtn.disabled = !canCompare;
        if (compareButton) {
            compareButton.disabled = !canCompare;
            compareButton.dataBind();
        }
    }
    function refreshFileRow(isOriginal) {
        var file = isOriginal ? originalFile : modifiedFile;
        var nameElement = isOriginal ? originalFileName : modifiedFileName;
        var removeButton = isOriginal ? originalRemoveButton : modifiedRemoveButton;
        nameElement.textContent = file ? file.name + ' (' + Math.round(file.size / 1024) + ' KB)' : 'Supported document: PDF';
        removeButton.style.display = file ? 'inline-flex' : 'none';
    }
    function handleFileChange(args, isOriginal) {
        var file = args.filesData && args.filesData[0] ? args.filesData[0].rawFile : null;
        if (!file) {
            return;
        }
        if (file.name.toLowerCase().indexOf('.pdf') !== file.name.length - 4) {
            alert('Please select a valid PDF file.');
            (isOriginal ? originalUploader : modifiedUploader).clearAll();
            return;
        }
        var fileUrl = URL.createObjectURL(file);
        if (isOriginal) {
            if (originalFilePath !== DEFAULT_ORIGINAL_DOC) {
                URL.revokeObjectURL(originalFilePath);
            }
            originalFile = file;
            originalFilePath = fileUrl;
        } else {
            if (modifiedFilePath !== DEFAULT_MODIFIED_DOC) {
                URL.revokeObjectURL(modifiedFilePath);
            }
            modifiedFile = file;
            modifiedFilePath = fileUrl;
        }
        refreshFileRow(isOriginal);
        updateCompareButton();
    }
    function setUploadersVisibility(show) {
        textComparison.classList.toggle('mobile-uploaders-open', show);
    }
    function removeFile(isOriginal) {
        if (isOriginal) {
            if (originalFilePath !== DEFAULT_ORIGINAL_DOC) {
                URL.revokeObjectURL(originalFilePath);
            }
            originalFile = null;
            originalFilePath = DEFAULT_ORIGINAL_DOC;
            if (originalUploader) {
                originalUploader.clearAll();
            }
        } else {
            if (modifiedFilePath !== DEFAULT_MODIFIED_DOC) {
                URL.revokeObjectURL(modifiedFilePath);
            }
            modifiedFile = null;
            modifiedFilePath = DEFAULT_MODIFIED_DOC;
            if (modifiedUploader) {
                modifiedUploader.clearAll();
            }
        }
        refreshFileRow(isOriginal);
        updateCompareButton();
    }
    function handleCompare() {
        if (!originalFile || !modifiedFile) {
            alert('Please select both Original and Modified PDF files before comparing.');
            return;
        }
        container.style.height = '100%';
        try {
            setUploadersVisibility(false);
            if (pdfComparer && typeof pdfComparer.compare === 'function') {
                pdfComparer.compare(originalFilePath, modifiedFilePath);
            }
        } catch (error) {
            console.error('Error comparing documents:', error);
            alert('Error comparing the PDF documents. Please try again.');
        }
    }
    function openUploader(uploader) {
        if (!uploader) {
            return;
        }
        var browseButton = null;
        var fileSelectWrap = uploader.element.closest('.e-file-select-wrap');
        if (fileSelectWrap) {
            browseButton = fileSelectWrap.querySelector('button');
        }
        if (browseButton) {
            browseButton.click();
        } else {
            uploader.element.click();
        }
    }
    new ej.buttons.Button({ cssClass: 'e-css' }).appendTo('#originalFileButton');
    new ej.buttons.Button({ cssClass: 'e-css' }).appendTo('#modifiedFileButton');
    new ej.buttons.Button({ cssClass: 'e-css' }).appendTo('#originalRemoveBtn');
    new ej.buttons.Button({ cssClass: 'e-css' }).appendTo('#modifiedRemoveBtn');
    new ej.buttons.Button({ cssClass: 'text-comparison-mobile-upload-btn e-css e-btn', iconCss: 'e-icons e-upload e-icons e-upload-1' }).appendTo('#mobileUploadBtn');
    new ej.buttons.Button({ cssClass: 'text-comparison-mobile-close-btn', iconCss: 'e-icons e-close' }).appendTo('#mobileCloseBtn');
    compareButton = new ej.buttons.Button({ cssClass: 'e-primary', disabled: true });
    compareButton.appendTo('#compareBtn');
    originalUploader = new ej.inputs.Uploader({ multiple: false, allowedExtensions: '.pdf', selected: function (args) { handleFileChange(args, true); } });
    originalUploader.appendTo('#originalFileUploader');
    if (originalDropArea) {
        originalUploader.dropArea = originalDropArea;
        originalUploader.dataBind();
    }
    modifiedUploader = new ej.inputs.Uploader({
        multiple: false,
        allowedExtensions: '.pdf',
        selected: function (args) {
            handleFileChange(args, false);
        }
    });
    modifiedUploader.appendTo('#modifiedFileUploader');
    if (modifiedDropArea) {
        modifiedUploader.dropArea = modifiedDropArea;
        modifiedUploader.dataBind();
    }
    document.getElementById('originalFileButton').addEventListener('click', function () {
        openUploader(originalUploader);
    });
    document.getElementById('modifiedFileButton').addEventListener('click', function () {
        openUploader(modifiedUploader);
    });
    originalRemoveButton.addEventListener('click', function () {
        removeFile(true);
    });
    modifiedRemoveButton.addEventListener('click', function () {
        removeFile(false);
    });
    compareBtn.addEventListener('click', handleCompare);
    document.getElementById('mobileUploadBtn').addEventListener('click', function () {
        setUploadersVisibility(true);
    });
    document.getElementById('mobileCloseBtn').addEventListener('click', function () {
        setUploadersVisibility(false);
    });
    updateCompareButton();
    refreshFileRow(true);
    refreshFileRow(false);
    function initializeComparer() {
        var container = document.getElementById('comparer-container');
        if (!container) {
            return;
        }
        try {
            pdfComparer = new ej.pdfviewer.PdfComparer({
                originalDocumentPath: originalFilePath,
                modifiedDocumentPath: modifiedFilePath,
                resourceUrl: RESOURCE_URL,
                comparisonOptions: { beforeColor: '#FF0000', afterColor: '#00FF00', beforeColorOpacity: 0.4, afterColorOpacity: 0.4, enableHighlights: true },
                enableDifferencePanel: true,
                enableSyncScrolling: true
            });
            pdfComparer.appendTo('#comparer-container');
        } catch (error) {
            console.error('Error initializing PdfComparer:', error);
        }
    }
    initializeComparer();
    function destroyed() {
        if (originalFilePath !== DEFAULT_ORIGINAL_DOC) {
            URL.revokeObjectURL(originalFilePath);
        }
        if (modifiedFilePath !== DEFAULT_MODIFIED_DOC) {
            URL.revokeObjectURL(modifiedFilePath);
        }
        if (pdfComparer) {
            try {
                if (typeof pdfComparer.destroy === 'function') {
                    pdfComparer.destroy();
                }
            } catch (error) {
                console.warn('Error destroying PdfComparer:', error);
            }
            pdfComparer = null;
        }
        if (originalUploader) {
            try {
                originalUploader.destroy();
            } catch (error) {
                /* noop */
            }
            originalUploader = null;
        }
        if (modifiedUploader) {
            try {
                modifiedUploader.destroy();
            } catch (error) {
                /* noop */
            }
            modifiedUploader = null;
        }
        if (compareButton) {
            try {
                compareButton.destroy();
            } catch (error) {
                /* noop */
            }
            compareButton = null;
        }
        window.removeEventListener('beforeunload', onBeforeUnload);
        window.removeEventListener('hashchange', onHashChange);
    }
    function onBeforeUnload() {
        destroyed();
    }
    function onHashChange() {
        if (window.location.hash.indexOf(SAMPLE_ROUTE) === -1) {
            destroyed();
        }
    }
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('hashchange', onHashChange);
};
