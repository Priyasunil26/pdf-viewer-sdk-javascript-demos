ej.base.enableRipple(window.ripple)
/* jshint esversion: 8 */

    ej.pdfviewer.PdfViewer.Inject(ej.pdfviewer.Toolbar, ej.pdfviewer.Magnification, ej.pdfviewer.Navigation, ej.pdfviewer.LinkAnnotation,
        ej.pdfviewer.BookmarkView, ej.pdfviewer.ThumbnailView, ej.pdfviewer.TextSelection,
        ej.pdfviewer.TextSearch, ej.pdfviewer.FormFields, ej.pdfviewer.Print,
        ej.pdfviewer.Annotation, ej.pdfviewer.FormDesigner, ej.pdfviewer.PageOrganizer);

    var ROLES = [
        { text: 'Ryan Hodson', value: 'Admin' },
        { text: 'Elton Stoneman', value: 'User' },
        { text: 'Cody Lindley', value: 'ReadOnlyUser' }
    ];

    var ROLE_INFO = {
        Admin: {
            badge: 'Admin',
            badgeBg: '#dcfce7',
            badgeColor: '#15803d',
            text: 'Full access to create, view, edit, delete, and manage all annotations across the application.'
        },
        User: {
            badge: 'User',
            badgeBg: '#dbeafe',
            badgeColor: '#1d4ed8',
            text: 'Can create annotations, modify their own annotations, and reply to annotations created by others.'
        },
        ReadOnlyUser: {
            badge: 'Read-Only User',
            badgeBg: '#fef3c7',
            badgeColor: '#b45309',
            text: 'Can view annotations and PDFs but cannot create, edit, delete, or reply.'
        }
    };

    var selectedRole = 'Admin';

    // Apply role-based permissions to the live viewer. Mirrors the flow
    // used in user-restrictions-functional.tsx so both samples stay
    // behaviourally equivalent.
    function applyRolePermissions(role) {
        if (!viewer) {
            return;
        }
        var isAdmin = role === 'Admin';
        var isUser = role === 'User';
        var isReadOnlyUser = role === 'ReadOnlyUser';

        var currentAuthor = '';
        if (userDropdown && userDropdown.text) {
            currentAuthor = userDropdown.text;
        }

        // Configure default annotation settings
        viewer.annotationSettings = {
            author: currentAuthor
        };

        if (isReadOnlyUser) {
            var commentPanel = document.querySelector('.e-pv-comment-panel');
            if (commentPanel && commentPanel.style.display === 'block') {
                viewer.isCommandPanelOpen = true;
                viewer.isCommandPanelOpen = false;
            }
        }

        // Handle existing annotations
        if (viewer.annotationCollection) {
            viewer.annotationCollection.forEach(function (annotation) {
                if (annotation.annotationSettings) {
                    var annotationAuthor = annotation.author || '';

                    if (isAdmin) {
                        annotation.annotationSettings = {
                            author: currentAuthor,
                            isLock: false
                        };
                    } else if (isUser) {
                        // User can only edit own annotations
                        annotation.annotationSettings = {
                            author: currentAuthor,
                            isLock: annotationAuthor !== currentAuthor,
                            allowedInteractions: ['None']
                        };
                    } else {
                        // ReadOnly User
                        annotation.annotationSettings = {
                            isLock: true,
                            allowedInteractions: ['None']
                        };
                    }

                    if (viewer.annotation) {
                        viewer.annotation.editAnnotation(annotation);
                    }
                }
            });
        }

        // Form Field Permissions
        if (viewer.formFieldCollections) {
            viewer.formFieldCollections.forEach(function (field) {
                if (viewer.formDesignerModule) {
                    viewer.formDesignerModule.updateFormField(field, {
                        isReadOnly: !isAdmin
                    });
                }
            });
        }

        // General Permissions
        if (isAdmin || isUser) {
            viewer.enableTextSelection = true;
            viewer.enableDownload = true;
            viewer.enablePageOrganizer = true;
            viewer.contextMenuOption = 'RightClick';
        } else {
            // ReadOnlyUser
            viewer.enableTextSelection = false;
            viewer.enableDownload = false;
            viewer.enablePageOrganizer = false;
            viewer.contextMenuOption = 'None';

            viewer.isFormDesignerToolbarVisible = false;

            if (viewer.toolbarModule) {
                viewer.toolbarModule.showAnnotationToolbar(false);
            }
        }

        // Toolbar Settings
        if (isAdmin || isUser) {
            viewer.toolbarSettings = {
                showTooltip: true,
                toolbarItems: [
                    'OpenOption',
                    'UndoRedoTool',
                    'PageNavigationTool',
                    'MagnificationTool',
                    'PanTool',
                    'SelectionTool',
                    'CommentTool',
                    'SubmitForm',
                    'AnnotationEditTool',
                    'FormDesignerEditTool',
                    'SearchOption',
                    'PrintOption',
                    'DownloadOption'
                ]
            };
        } else {
            viewer.toolbarSettings = {
                showTooltip: true,
                toolbarItems: [
                    'OpenOption',
                    'PageNavigationTool',
                    'MagnificationTool',
                    'PanTool',
                    'PrintOption'
                ]
            };
        }

        viewer.dataBind();
    }

    function updateRoleInfo(role) {
        var roleInfo = ROLE_INFO[role];
        if (!roleInfo) {
            return;
        }
        var badge = document.getElementById('userRestrictionsRoleBadge');
        var text = document.getElementById('userRestrictionsRoleText');
        if (badge) {
            badge.textContent = roleInfo.badge;
            badge.style.background = roleInfo.badgeBg;
            badge.style.color = roleInfo.badgeColor;
        }
        if (text) {
            text.textContent = roleInfo.text;
        }
    }

    function handleDocumentLoad() {
        applyRolePermissions(selectedRole);
    }

    function handleRoleChange(args) {
        selectedRole = args.value;
        updateRoleInfo(selectedRole);
        applyRolePermissions(selectedRole);
    }

    var userDropdown = new ej.dropdowns.DropDownList({
        dataSource: ROLES,
        fields: { text: 'text', value: 'value' },
        value: selectedRole,
        width: '240px',
        popupHeight: '120px',
        change: handleRoleChange
    });
    userDropdown.appendTo('#userRestrictionsUser');

    var viewer = new ej.pdfviewer.PdfViewer({
        documentPath: 'https://cdn.syncfusion.com/content/pdf/pdf-succinctly.pdf',
        resourceUrl: 'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib',
         style:"height:calc(100vh - 230px) width:100%",
        documentLoad: handleDocumentLoad
    });

    viewer.appendTo('#userRestrictionsViewer');
    updateRoleInfo(selectedRole);

    var sampleRoute = '/pdfviewer/user-restrictions.html';
    function destroyed() {
        if (viewer) { viewer.destroy(); viewer = null; }
        if (userDropdown) { userDropdown.destroy(); userDropdown = null; }
    }
    function onHashChange() {
        if (window.location.hash.indexOf(sampleRoute) === -1) { destroyed(); }
    }
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('beforeunload', destroyed, { once: true });

