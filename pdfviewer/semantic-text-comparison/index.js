ej.base.enableRipple(window.ripple)

    /**
     * Default Semantic Text Comparison sample
     */
    var DEFAULT_ORIGINAL_DOC = 'https://cdn.syncfusion.com/content/pdf/original-document.pdf';
    var DEFAULT_MODIFIED_DOC = 'https://cdn.syncfusion.com/content/pdf/modified-document.pdf';
    var RESOURCE_URL = 'https://cdn.syncfusion.com/ej2/34.2.4/dist/ej2-pdfviewer-lib';

    var state = {
        originalFile: null,
        modifiedFile: null,
        originalFilePath: DEFAULT_ORIGINAL_DOC,
        modifiedFilePath: DEFAULT_MODIFIED_DOC,
        showUploaders: false
    };
    var pdfComparer = null;
    var originalUploader = null;
    var modifiedUploader = null;
    var compareButton = null;

    var originalFileNameEl = document.getElementById('originalFileName');
    var modifiedFileNameEl = document.getElementById('modifiedFileName');
    var originalRemoveBtn = document.getElementById('originalRemoveBtn');
    var modifiedRemoveBtn = document.getElementById('modifiedRemoveBtn');
    var compareBtn = document.getElementById('compareBtn');
    var textComparison = document.querySelector('.text-comparison');
    var uploadersSection = document.querySelector('.text-comparison-uploaders-section');

    function updateCompareButton() {
        var canCompare = !!(state.originalFile && state.modifiedFile);
        compareBtn.disabled = !canCompare;
        if (compareButton) {
            compareButton.disabled = !canCompare;
            compareButton.dataBind();
        }
    }

    function refreshFileRow(isOriginal) {
        var file = isOriginal ? state.originalFile : state.modifiedFile;
        var nameEl = isOriginal ? originalFileNameEl : modifiedFileNameEl;
        var removeBtn = isOriginal ? originalRemoveBtn : modifiedRemoveBtn;
        var dropArea = document.getElementById(isOriginal ? 'originalDropArea' : 'modifiedDropArea');
        if (file) {
            nameEl.textContent = file.name + ' (' + Math.round(file.size / 1024) + ' KB)';
            removeBtn.style.display = 'inline-flex';
            dropArea.classList.add('text-comparison-has-file');
        } else {
            nameEl.textContent = 'Supported document: PDF';
            removeBtn.style.display = 'none';
            dropArea.classList.remove('text-comparison-has-file');
        }
    }

    function handleFileChange(args, isOriginal) {
        var fileData = args.filesData && args.filesData[0];
        var file = fileData ? fileData.rawFile : null;
        if (!file) {
            return;
        }

        // Validate that the file is a PDF
        if (!file.name.toLowerCase().endsWith('.pdf')) {
            alert('Please select a valid PDF file.');
            (isOriginal ? originalUploader : modifiedUploader).clearAll();
            return;
        }

        // Create a file URL for the uploaded file
        var fileUrl = URL.createObjectURL(file);

        if (isOriginal) {
            state.originalFile = file;
            state.originalFilePath = fileUrl;
        } else {
            state.modifiedFile = file;
            state.modifiedFilePath = fileUrl;
        }
        refreshFileRow(isOriginal);
        updateCompareButton();
    }

    function openUploader(uploader) {
        var input = uploader.element.querySelector('input[type="file"]');
        if (input) {
            input.click();
        }
    }

    function handleCompare() {
        if (!state.originalFile || !state.modifiedFile) {
            alert('Please select both Original and Modified PDF files before comparing.');
            return;
        }
        try {
            state.showUploaders = false;
            textComparison.classList.remove('mobile-uploaders-open');
            if (pdfComparer && typeof pdfComparer.compare === 'function') {
                pdfComparer.compare(state.originalFilePath, state.modifiedFilePath);
            }
        } catch (error) {
            console.error('Error comparing documents:', error);
            alert('Error comparing the PDF documents. Please try again.');
        }
    }

    function setUploadersVisibility(show) {
        state.showUploaders = show;
        textComparison.classList.toggle('mobile-uploaders-open', show);
    }

    function removeFile(isOriginal) {
        if (isOriginal) {
            state.originalFile = null;
            state.originalFilePath = DEFAULT_ORIGINAL_DOC;
            if (originalUploader) {
                originalUploader.clearAll();
            }
        } else {
            state.modifiedFile = null;
            state.modifiedFilePath = DEFAULT_MODIFIED_DOC;
            if (modifiedUploader) {
                modifiedUploader.clearAll();
            }
        }
        refreshFileRow(isOriginal);
        updateCompareButton();
    }

    function initializeComparer() {
        var container = document.getElementById('comparer-container');
        if (!container) {
            console.error('Container element not found');
            return;
        }
        try {
            pdfComparer = new ej.pdfviewer.PdfComparer({});
            pdfComparer.originalDocumentPath = state.originalFilePath;
            pdfComparer.modifiedDocumentPath =  state.modifiedFilePath;
            pdfComparer.resourceUrl = RESOURCE_URL;
            pdfComparer.comparisonOptions = {
                    beforeColor: '#FF0000',
                    afterColor: '#00FF00',
                    beforeColorOpacity: 0.4,
                    afterColorOpacity: 0.4,
                    enableHighlights: true
                };
            pdfComparer.enableDifferencePanel = true;
            pdfComparer.enableSyncScrolling = true;
            pdfComparer.resourceUrl = RESOURCE_URL;
            pdfComparer.appendTo('#comparer-container');
        } catch (error) {
            console.error('Error initializing PdfComparer:', error);
        }
    }

    // Initialize "Choose file" buttons - use the Button control
    var originalFileButton = new ej.buttons.Button({});
    originalFileButton.appendTo('#originalFileButton');

    var modifiedFileButton = new ej.buttons.Button({});
    modifiedFileButton.appendTo('#modifiedFileButton');

    // Initialize the remove buttons
    var originalRemoveButton = new ej.buttons.Button({});
    originalRemoveButton.appendTo('#originalRemoveBtn');

    var modifiedRemoveButton = new ej.buttons.Button({});
    modifiedRemoveButton.appendTo('#modifiedRemoveBtn');

    // Initialize the mobile upload controls
    var mobileUploadButton = new ej.buttons.Button({});
    mobileUploadButton.appendTo('#mobileUploadBtn');

    var mobileCloseButton = new ej.buttons.Button({});
    mobileCloseButton.appendTo('#mobileCloseBtn');

    // Initialize the Compare button
    compareButton = new ej.buttons.Button({ isPrimary: true, disabled: true });
    compareButton.appendTo('#compareBtn');

    // Initialize the Uploaders
    originalUploader = new ej.inputs.Uploader({
        dropArea: document.getElementById('originalDropArea'),
        multiple: false,
        allowedExtensions: '.pdf',
        selected: function (args) { handleFileChange(args, true); }
    });
    originalUploader.appendTo('#originalFileUploader');

    modifiedUploader = new ej.inputs.Uploader({
        dropArea: document.getElementById('modifiedDropArea'),
        multiple: false,
        allowedExtensions: '.pdf',
        selected: function (args) { handleFileChange(args, false); }
    });
    modifiedUploader.appendTo('#modifiedFileUploader');

    updateCompareButton();

    // Wire up click handlers
    document.getElementById('originalFileButton').addEventListener('click', function () {
        document.getElementById('originalFileUploader').click();
    });

    document.getElementById('modifiedFileButton').addEventListener('click', function () {
        document.getElementById('modifiedFileUploader').click();
    });
    document.getElementById('originalRemoveBtn').addEventListener('click', function () { removeFile(true); });
    document.getElementById('modifiedRemoveBtn').addEventListener('click', function () { removeFile(false); });
    compareBtn.addEventListener('click', handleCompare);
    document.getElementById('mobileUploadBtn').addEventListener('click', function () { setUploadersVisibility(true); });
    document.getElementById('mobileCloseBtn').addEventListener('click', function () { setUploadersVisibility(false); });

    refreshFileRow(true);
    refreshFileRow(false);
    initializeComparer();

