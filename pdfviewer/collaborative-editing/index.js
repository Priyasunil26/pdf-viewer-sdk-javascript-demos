ej.base.enableRipple(window.ripple)
/* jshint esversion: 8 */

    var locationHash = window.location.hash || '';
    var hashQueryIndex = locationHash.indexOf('?');
    var hashPath = hashQueryIndex > -1 ? locationHash.substring(0, hashQueryIndex) : locationHash;
    var hashQuery = new URLSearchParams(hashQueryIndex > -1 ? locationHash.substring(hashQueryIndex + 1) : '');
    var pageQuery = new URLSearchParams(window.location.search);

    // Resolution order:
    //   1. A room id already stored for this tab.
    //   2. Explicit `id`/`sessionId`/`room` in the URL or page query.
    //   3. A freshly generated id when neither of the above is available.
    //
    // The tab-local sessionStorage value is used as a guard so that a copied
    // or duplicated tab keeps its own room id stable even if another tab
    // navigates and the shared sample shell re-runs initialization logic.
    var sessionStorageKey = 'PdfViewerAdapter.activeSessionRoomId';
    var storedSessionId = '';
    try {
        storedSessionId = window.sessionStorage.getItem(sessionStorageKey) || '';
    } catch (storageError) {
        storedSessionId = '';
    }
    var urlProvidedId = hashQuery.get('id') || hashQuery.get('sessionId') || hashQuery.get('room') ||
        pageQuery.get('id') || pageQuery.get('sessionId') || pageQuery.get('room');
    var sessionId = storedSessionId || urlProvidedId || createSessionId();

    hashQuery.delete('sessionId');
    hashQuery.delete('room');
    hashQuery.set('id', sessionId);

    try {
        window.sessionStorage.setItem(sessionStorageKey, sessionId);
    } catch (storageError) {
        // sessionStorage unavailable (private mode, sandboxed iframes); ignore.
    }

    var normalizedHash = hashPath + '?' + hashQuery.toString();
    if (window.location.search || locationHash !== normalizedHash) {
        window.history.replaceState({}, '', window.location.pathname + normalizedHash);
    }

    var sessionUrl = new URL(window.location.origin + window.location.pathname + normalizedHash);

    var collaborativeEditingData = {
        serviceUrl: 'https://newapp-278444-d4gpg4hsgeg3gzas.centralindia-01.azurewebsites.net/',
        userList: ['Bryan', 'Louis', 'Grace', 'Alvin'],
        userImages: {
            Bryan: 'https://ej2.syncfusion.com/demos/src/avatar/images/pic01.png',
            Grace: 'https://ej2.syncfusion.com/demos/src/avatar/images/pic03.png',
            Louis: 'https://ej2.syncfusion.com/demos/src/avatar/images/pic02.png',
            Alvin: 'https://ej2.syncfusion.com/demos/src/avatar/images/pic04.png'
        }
    };

    var currentUser = collaborativeEditingData.userList[Math.floor(Math.random() * collaborativeEditingData.userList.length)];
    var isDocumentLoaded = false;

    var viewer = new ej.pdfviewer.PdfViewer({
        documentPath: 'https://cdn.syncfusion.com/content/pdf/pdf-succinctly.pdf',
        resourceUrl: 'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib',
        enableCollaborativeEditing: true,
        enableToolbar: true,
        toolbarSettings: {
            showTooltip: true,
            toolbarItems: ['OpenOption', 'UndoRedoTool', 'PageNavigationTool', 'MagnificationTool', 'PanTool', 'SelectionTool', 'CommentTool', 'SubmitForm', 'AnnotationEditTool', 'RedactionEditTool', 'FormDesignerEditTool', 'SearchOption', 'PrintOption', 'DownloadOption']
        },
        pageOrganizerSettings: {
            showImageZoomingSlider: true
        },
        height: 'calc(100vh - 230px)'
    });

    ej.pdfviewer.PdfViewer.Inject(ej.pdfviewer.Toolbar, ej.pdfviewer.Magnification, ej.pdfviewer.BookmarkView, ej.pdfviewer.ThumbnailView, ej.pdfviewer.TextSelection, ej.pdfviewer.TextSearch, ej.pdfviewer.Print, ej.pdfviewer.Navigation, ej.pdfviewer.LinkAnnotation, ej.pdfviewer.Annotation, ej.pdfviewer.FormFields, ej.pdfviewer.FormDesigner, ej.pdfviewer.PageOrganizer);

    function PdfViewerAdapter(viewerInstance, serviceUrlValue, currentUserValue, userImagesValue) {
        this.viewer = viewerInstance;
        this.serviceUrl = serviceUrlValue;
        this.currentUser = currentUserValue;
        this.userImages = userImagesValue;
        this.pendingOperations = [];
        this.currentRoomName = '';
        var CollaborativeEditingHandler = ej.pdfviewer && ej.pdfviewer.CollaborativeEditingHandler;
        this.collaborativeEditingHandler = CollaborativeEditingHandler ? new CollaborativeEditingHandler(viewerInstance, currentUserValue) : null;
    }

    PdfViewerAdapter.prototype.loadFromServer = async function (fileName) {
        var roomName = this.getRoomName();
        this.currentRoomName = roomName;

        var response = await fetch(this.serviceUrl + 'api/CollaborativeEditing/ImportFile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                roomName: roomName,
                fileName: fileName || 'PDF Succinctly.pdf',
                currentUser: this.currentUser
            })
        });

        if (!response.ok) {
            throw new Error('Failed to join collaboration room: ' + response.statusText);
        }

        await this.open(await response.text(), roomName);
        return roomName;
    };

    PdfViewerAdapter.prototype.open = async function (responseText, roomName) {
        var data = JSON.parse(responseText);
        var version = data.version || data.currentVersion || 0;
        this.pendingOperations = data.operations || [];

        if (this.collaborativeEditingHandler) {
            this.collaborativeEditingHandler.updateRoomInfo(roomName, version, this.serviceUrl + 'api/CollaborativeEditing/');
        }
    };

    PdfViewerAdapter.prototype.updatePendingOperations = function () {
        if (!this.collaborativeEditingHandler) {
            this.pendingOperations = [];
            return;
        }

        this.pendingOperations.forEach(function (operation) {
            this.collaborativeEditingHandler.applyRemoteAction(operation.type, operation);
        }, this);
        this.pendingOperations = [];
    };

    PdfViewerAdapter.prototype.sendActionToServer = async function (operations) {
        if (operations && operations.length > 0 && this.collaborativeEditingHandler) {
            await this.collaborativeEditingHandler.sendActionToServer(operations);
        }
    };

    PdfViewerAdapter.prototype.applyRemoteAction = function (action, data) {
        if (!this.collaborativeEditingHandler) {
            return;
        }

        var payload = data && data.payload ? data.payload : data;
        if (action === 'addUser') {
            var users = Array.isArray(payload) ? payload : [payload];
            users.filter(Boolean).forEach(function (user) {
                user.image = this.userImages[user.currentUser] || '';
            }, this);
        } else if (action === 'connectionId') {
            data.payload = { payload: payload, image: this.userImages[this.currentUser] || '' };
        }
        this.collaborativeEditingHandler.applyRemoteAction(action, data && data.payload ? data.payload : data);
    };

    PdfViewerAdapter.prototype.getRoomName = function () {
        var hash = window.location.hash;
        var queryIndex = hash.indexOf('?');
        var hashParams = new URLSearchParams(queryIndex > -1 ? hash.substring(queryIndex + 1) : '');
        var queryParams = new URLSearchParams(window.location.search);
        var roomId = '';

        try {
            roomId = window.sessionStorage.getItem('PdfViewerAdapter.activeSessionRoomId') || '';
        } catch (storageError) {
            roomId = '';
        }

        var urlRoomId = hashParams.get('id') || hashParams.get('sessionId') || hashParams.get('room') ||
            queryParams.get('id') || queryParams.get('sessionId') || queryParams.get('room') || '';

        if (!roomId) {
            roomId = urlRoomId;
        }

        if (!roomId) {
            roomId = createSessionId();
        }

        hashParams.delete('sessionId');
        hashParams.delete('room');
        hashParams.set('id', roomId);

        var route = queryIndex > -1 ? hash.substring(0, queryIndex) : hash;
        var normalizedRoomHash = route + '?' + hashParams.toString();
        if (window.location.hash !== normalizedRoomHash) {
            window.history.replaceState({}, '', normalizedRoomHash);
        }

        try {
            window.sessionStorage.setItem('PdfViewerAdapter.activeSessionRoomId', roomId);
        } catch (storageError) {
            // sessionStorage unavailable (private mode, sandboxed iframes); ignore.
        }

        return roomId;
    };

    var adapter = new PdfViewerAdapter(viewer, collaborativeEditingData.serviceUrl, currentUser, collaborativeEditingData.userImages);

    var collaborationNamespace = window.ej2Collaborator ||
        (window.ej && window.ej.collaborator) || {};
    var CollaborationClient = collaborationNamespace.CollaborationClient;
    var client = null;
    if (CollaborationClient) {
        client = new CollaborationClient(adapter, {
            serviceUrl: collaborativeEditingData.serviceUrl,
            connectionType: 'websocket',
            currentUser: currentUser,
            onUserJoined: function (user) {
                console.log('User Joined', user);
            },
            onUserLeft: function (user) {
                console.log('User Left', user);
            }
        });
    }

    viewer.resourcesLoaded = async function () {
        if (isDocumentLoaded) {
            return;
        }
        isDocumentLoaded = true;

        try {
            var roomName = await adapter.loadFromServer('PDF Succinctly.pdf');
            if (client) {
                await client.joinRoomAsync(roomName);
            }

            var response = await fetch(collaborativeEditingData.serviceUrl + 'api/CollaborativeEditing/GetPDFDocument?roomName=' + encodeURIComponent(roomName));
            var result = await response.json();
            if (!response.ok || !result.success) {
                throw new Error(result && result.error ? result.error : response.status + ' ' + response.statusText);
            }

            var binaryString = atob(result.content);
            var bytes = new Uint8Array(binaryString.length);
            for (var index = 0; index < binaryString.length; index++) {
                bytes[index] = binaryString.charCodeAt(index);
            }
            viewer.load(bytes, '');
        } catch (error) {
            console.error('[CollaborativeEditing] Error during collaboration initialization:', error);
        }
    };

    viewer.documentLoad = function () {
        adapter.updatePendingOperations();
    };

    viewer.documentChanged = function (args) {
        var operations = [];
        if ('annotationId' in args) {
            operations = args.action ? [{ action: args.action, annotation: args.annotationId, type: 'annotation', isRedacted: args.isRedacted }] : [{ type: 'removeUser', client: client }];
        } else if ('formField' in args) {
            operations = [{ action: args.action, formField: args.formField, type: 'formField' }];
        } else if ('fieldName' in args) {
            operations = [{ action: 'formFieldUpdate', data: args, type: 'formField' }];
        } else if ('organizePageActions' in args) {
            var actionDetails = typeof args.organizePageActions === 'string' ? JSON.parse(args.organizePageActions) : args.organizePageActions;
            var action = Array.isArray(actionDetails) ? actionDetails[0] && actionDetails[0].action : actionDetails && actionDetails.action;
            if (args.savedDocument === null && action === 'applyCancelled') {
                operations = [{ type: 'removeUser', client: client, currentUser: currentUser }];
            } else if (args.savedDocument !== null && action && action !== 'applyCancelled') {
                operations = [{ action: 'pageOrganizerUpdate', data: args.organizePageActions, type: 'pageOrganizer' }];
            }
        }

        if (operations.length > 0) {
            adapter.sendActionToServer(operations).catch(function (error) {
                console.error('[CollaborativeEditing] Error sending operation:', error);
            });
        }
    };

    var copyFeedback = document.getElementById('copyFeedback');
    var copyUrl = async function () {
        var shareUrl = sessionUrl.toString();
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
        } else {
            var textArea = document.createElement('textarea');
            textArea.value = shareUrl;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
        }

        showFeedback('URL copied to clipboard');
    };

    document.getElementById('copyUrl').addEventListener('click', async function () {
        try {
            await copyUrl();
        } catch (error) {
            console.error('[CollaborativeEditing] Copy failed:', error);
            showFeedback('Unable to copy URL');
        }
    });

    document.getElementById('shareWithFriend').addEventListener('click', async function () {
        try {
            var shareUrl = sessionUrl.toString();
            if (navigator.share) {
                await navigator.share({
                    title: document.title || 'Collaborative PDF Editing',
                    text: 'Join my collaborative PDF session',
                    url: shareUrl
                });
            } else {
                await copyUrl();
            }
        } catch (error) {
            console.error('[CollaborativeEditing] Share failed:', error);
            showFeedback('Unable to share URL');
        }
    });

    function createSessionId() {
        var timePart = Date.now().toString(36).slice(-6);
        var randomPart = Math.random().toString(36).slice(2, 7);
        return (timePart + randomPart).slice(0, 11);
    }

    function showFeedback(message) {
        if (!copyFeedback) {
            return;
        }
        copyFeedback.textContent = message;
        setTimeout(function () {
            copyFeedback.textContent = '';
        }, 3000);
    }

    viewer.appendTo('#pdfViewer');

