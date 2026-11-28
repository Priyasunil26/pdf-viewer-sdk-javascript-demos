ej.base.enableRipple(window.ripple)

    // Render the PDF viewer control
    var viewer = new ej.pdfviewer.PdfViewer ({
    documentPath: "https://cdn.syncfusion.com/content/pdf/restricted-formfield.pdf",
    resourceUrl:'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib',
    toolbarSettings: { showTooltip : true, toolbarItems: ['OpenOption', 'PageNavigationTool', 'MagnificationTool', 'PanTool', 'PrintOption']}
});
    ej.pdfviewer.PdfViewer.Inject(ej.pdfviewer.Toolbar, ej.pdfviewer.Magnification, ej.pdfviewer.BookmarkView, ej.pdfviewer.ThumbnailView, ej.pdfviewer.TextSelection, ej.pdfviewer.TextSearch, ej.pdfviewer.Print, ej.pdfviewer.Navigation,ej.pdfviewer.FormFields,ej.pdfviewer.Annotation, ej.pdfviewer.FormDesigner);

    viewer.enablePageOrganizer = false;
    viewer.enableAnnotationToolbar = false;
    viewer.enableDownload = false;
    viewer.appendTo('#pdfViewer');
    viewer.enableStickyNotesAnnotation=false;
    viewer.annotationSettings = {  
        isLock:true,       
    };

    viewer.contextMenuOption = 'None';
        viewer.documentLoad = documentLoaded;
    function documentLoaded() {
        var viewer = document.getElementById('pdfViewer').ej2_instances[0];
        var formField = viewer.retrieveFormFields();
        for (var x = 0; x < formField.length; x++) {
            viewer.formDesignerModule.updateFormField(viewer.formFieldCollections[x], {
                isReadOnly: true,
            });
        }
    }
