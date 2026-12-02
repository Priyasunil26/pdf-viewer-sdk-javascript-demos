this.default = function () {
    ej.pdfviewer.PdfViewer.Inject(ej.pdfviewer.Toolbar, ej.pdfviewer.Magnification, ej.pdfviewer.BookmarkView, ej.pdfviewer.ThumbnailView, ej.pdfviewer.TextSelection, ej.pdfviewer.TextSearch, ej.pdfviewer.Print, ej.pdfviewer.Navigation, ej.pdfviewer.LinkAnnotation, ej.pdfviewer.Annotation, ej.pdfviewer.FormFields, ej.pdfviewer.FormDesigner, ej.pdfviewer.PageOrganizer);

    // Render the PDF viewer control
    var viewer = new ej.pdfviewer.PdfViewer({
        documentPath: "https://cdn.syncfusion.com/content/pdf/form-designer.pdf",
        isFormDesignerToolbarVisible: true,
        resourceUrl: 'https://cdn.syncfusion.com/ej2/23.2.6/dist/ej2-pdfviewer-lib',
        toolbarSettings: {
            showTooltip: true,
            toolbarItems: [
                "OpenOption",
                "UndoRedoTool",
                "PageNavigationTool",
                "MagnificationTool",
                "PanTool",
                "SelectionTool",
                "SubmitForm",
                "AnnotationEditTool",
                "FormDesignerEditTool",
                "SearchOption",
                "PrintOption",
                "DownloadOption"
            ]
        }
    });

    viewer.appendTo('#pdfViewer');

    // FormFieldProperties object to track form field state
    function FormFieldProperties() {
        this.fieldType = "Textbox";
        this.fieldName = "Textbox1";
        this.fieldSelected = false;
        this.fieldId = "";
        this.pageNumber = 1;
        this.x = 100;
        this.y = 100;
        this.width = 150;
        this.height = 24;
        this.isRequired = false;
        this.isReadOnly = false;
        this.visibility = "Visible";
        this.tooltip = "";
        this.defaultValue = "";
        this.backgroundColor = "#daeaf7ff";
        this.borderColor = "#000000";
        this.fontFamily = "Helvetica";
        this.fontSize = 12;
        this.fontColor = "#000000";
        this.textAlign = "Left";
        this.isChecked = false;
        this.isSelected = false;
        this.borderWidth = 1;
        this.borderStyle = "Solid";
        this.isSigned = false;
        this.symbology = "PDF417";
        this.valueFormat = "TabDelimited";
        this.barcodeFields = "";
        this.customValue = "";
        this.includeFieldNames = false;
        this.caption = "";
        this.optionsText = "Option 1, Option 2";
        this.buttonCaption = "Submit";
        this.buttonAction = "None";
        this.buttonActionTrigger = "mouseUp";
        this.destinationPage = 1;
        this.actionX = 100;
        this.actionY = 100;
        this.zoomValue = 1;
        this.buttonUri = "";
        this.dateFormat = "m/d/yy";
        this.timeFormat = "HH:MM";
    }

    var originalField = new FormFieldProperties();
    var selectedField = new FormFieldProperties();

    // Event handlers for form field interactions
    function onFormFieldSelected(args) {
        if (args.field) {
            selectedField.fieldSelected = true;
            selectedField.fieldType = normalizeFieldType(args.field);
            selectedField.fieldName = args.field.name;
            selectedField.fieldId = args.field.id;
            selectedField.pageNumber = args.field.pageNumber + 1;
            selectedField.x = args.field.bounds.x;
            selectedField.y = args.field.bounds.y;
            selectedField.width = args.field.bounds.width;
            selectedField.height = args.field.bounds.height;
            selectedField.isRequired = args.field.isRequired;
            selectedField.isReadOnly = args.field.isReadonly;
            selectedField.tooltip = args.field.tooltip;
            selectedField.backgroundColor = args.field.backgroundColor;
            selectedField.borderColor = args.field.borderColor;
            selectedField.fontFamily = args.field.fontFamily;
            selectedField.fontSize = args.field.fontSize;
            selectedField.fontColor = args.field.color;
            selectedField.textAlign = args.field.alignment;
            selectedField.borderWidth = args.field.thickness;
            selectedField.defaultValue = args.field.value;
            selectedField.isSelected = args.field.isSelected;
            selectedField.isSigned = args.field.value ? true : false;
            if (args.field.formFieldAnnotationType === "Checkbox") {
                selectedField.isChecked = args.field.isChecked || false;
            }
            if (args.field.formFieldAnnotationType === "RadioButton") {
                selectedField.isSelected = args.field.isSelected || false;
            }
            if (selectedField.fieldType === "Barcode") {
                selectedField.symbology = args.field.symbology || selectedField.symbology;
                selectedField.valueFormat = args.field.valueFormat || selectedField.valueFormat;
                selectedField.barcodeFields = (args.field.fields || []).join(", ");
                selectedField.customValue = args.field.customValue || "";
                selectedField.includeFieldNames = args.field.includeFieldNames === true;
                selectedField.caption = args.field.caption || "";
            }
            if (selectedField.fieldType === "DropDown" || selectedField.fieldType === "ListBox") {
                selectedField.optionsText = optionsToText(args.field.options);
            }
            if (selectedField.fieldType === "ButtonField") {
                selectedField.buttonCaption = args.field.value || args.field.text || selectedField.buttonCaption;
                readButtonSettings(args.field);
            }
            if (selectedField.fieldType === "DateField" || selectedField.fieldType === "TimeField") {
                var datePattern = readFormatPattern(formatScriptFrom(collectionField(args.field)) || formatScriptFrom(args.field));
                if (selectedField.fieldType === "TimeField") {
                    selectedField.timeFormat = datePattern || "HH:MM";
                } else {
                    selectedField.dateFormat = datePattern || "m/d/yy";
                }
            }
            updateFormFieldPropertiesPanel();
            // Store original values for change detection
            originalField.fieldType = args.field.formFieldAnnotationType;
            originalField.fieldName = args.field.name;
            originalField.pageNumber = args.field.pageNumber + 1;
            originalField.x = args.field.bounds.x;
            originalField.y = args.field.bounds.y;
            originalField.width = args.field.bounds.width;
            originalField.height = args.field.bounds.height;
            originalField.isRequired = args.field.isRequired;
            originalField.isReadOnly = args.field.isReadonly;
            originalField.tooltip = args.field.tooltip;
            originalField.backgroundColor = args.field.backgroundColor;
            originalField.borderColor = args.field.borderColor;
            originalField.fontFamily = args.field.fontFamily;
            originalField.fontSize = args.field.fontSize;
            originalField.fontColor = args.field.color;
            originalField.textAlign = args.field.alignment;
            originalField.borderWidth = args.field.thickness;
            originalField.defaultValue = args.field.value;
            originalField.isSelected = args.field.isSelected;
            originalField.fieldType = selectedField.fieldType;
            originalField.symbology = selectedField.symbology;
            originalField.valueFormat = selectedField.valueFormat;
            originalField.barcodeFields = selectedField.barcodeFields;
            originalField.customValue = selectedField.customValue;
            originalField.includeFieldNames = selectedField.includeFieldNames;
            originalField.caption = selectedField.caption;
            originalField.optionsText = selectedField.optionsText;
            originalField.buttonCaption = selectedField.buttonCaption;
            originalField.buttonAction = selectedField.buttonAction;
            originalField.buttonActionTrigger = selectedField.buttonActionTrigger;
            originalField.destinationPage = selectedField.destinationPage;
            originalField.actionX = selectedField.actionX;
            originalField.actionY = selectedField.actionY;
            originalField.zoomValue = selectedField.zoomValue;
            originalField.dateFormat = selectedField.dateFormat;
            originalField.timeFormat = selectedField.timeFormat;
            originalField.buttonUri = selectedField.buttonUri;
        }
    }

    function formFieldCollectionItems() {
        var collection = viewer.formFieldCollection;
        if (!collection) {
            return [];
        }
        if (Array.isArray(collection)) {
            return collection;
        }
        if (Array.isArray(collection.formFields)) {
            return collection.formFields;
        }
        var items = [];
        for (var key in collection) {
            if (Object.prototype.hasOwnProperty.call(collection, key) && collection[key] && typeof collection[key] === "object") {
                items.push(collection[key]);
            }
        }
        return items;
    }

    function collectionField(field) {
        var collections = formFieldCollectionItems();
        for (var i = 0; i < collections.length; i++) {
            var item = collections[i];
            if (!item) {
                continue;
            }
            if ((field.id && item.id === field.id) || (field.name && item.name === field.name)) {
                return item;
            }
        }
        return null;
    }

    function formatScriptFrom(source) {
        if (!source || !source.actions || !source.actions.format) {
            return "";
        }
        return source.actions.format.script || "";
    }

    function readFormatPattern(script) {
        var match = /FormatEx\("([^"]*)"\)/.exec(script || "");
        return match ? match[1] : "";
    }

    function normalizeFieldType(field) {
        var source = collectionField(field) || {};
        var type = field.formFieldAnnotationType || field.type || source.type || "Textbox";
        var script = formatScriptFrom(source) || formatScriptFrom(field);
        var isDate = source.isDateField === true || field.isDateField === true || script.indexOf("AFDate_FormatEx") === 0 || script.indexOf("AFTime_FormatEx") === 0;
        if ((type === "Textbox" || type === "TextboxField") && isDate) {
            return script.indexOf("AFTime_FormatEx") === 0 ? "TimeField" : "DateField";
        }
        if (type === "Button") {
            return "ButtonField";
        }
        if (type === "Checkbox") {
            return "CheckBox";
        }
        if (type === "Dropdown" || type === "DropDownList" || type === "DropdownList") {
            return "DropDown";
        }
        if (type === "BarcodeField") {
            return "Barcode";
        }
        if (type === "Signature" || type === "SignatureField" || type === "HandWrittenSignature") {
            return "SignatureField";
        }
        if (type === "Initial" || type === "InitialField") {
            return "InitialField";
        }
        if (type === "Listbox" || type === "ListBoxField") {
            return "ListBox";
        }
        if (type === "PasswordField" || type === "Password") {
            return "Password";
        }
        if (type === "Radio") {
            return "RadioButton";
        }
        return type;
    }

    function buttonActionKeys() {
        return ["mouseUp", "mouseDown", "mouseEnter", "mouseLeave", "gotFocus", "lostFocus"];
    }

    function readButtonSettings(field) {
        var source = collectionField(field);
        var actions = (source && source.actions) || field.actions || {};
        var keys = buttonActionKeys();
        var chosen = "mouseUp";
        for (var i = 0; i < keys.length; i++) {
            if (actions[keys[i]] && actions[keys[i]].action) {
                chosen = keys[i];
                break;
            }
        }
        var action = actions[chosen] || {};
        var actionName = action.action ? action.action.toString() : "None";
        selectedField.buttonActionTrigger = chosen;
        selectedField.buttonAction = actionName === "GoTo" ? "GoTo" : "None";
        selectedField.destinationPage = action.destinationPageNumber || 1;
        selectedField.actionX = action.destinationLocation ? action.destinationLocation.x : 100;
        selectedField.actionY = action.destinationLocation ? action.destinationLocation.y : 100;
        selectedField.zoomValue = action.zoomValue || 1;
    }

    function designerFieldType(fieldType) {
        if (fieldType === "DateField" || fieldType === "TimeField") {
            return "Textbox";
        }
        return fieldType;
    }

    function onFormFieldUnSelected(args) {
        selectedField.fieldSelected = false;
        updateFormFieldPropertiesPanel();
    }

    function onFormFieldPropertyChanged(args) {
        updateFormFieldPropertiesPanel();
    }

    function updateButtonStates() {
        if (addFieldButtonObj) {
            var isValid = isAddFieldValid();
            addFieldButtonObj.disabled = !isValid;
        }
        if (updateFieldButtonObj) {
            updateFieldButtonObj.disabled = !selectedField.fieldSelected;
        }
    }

    function isGeneratedFieldName(name) {
        return /^(Textbox|Password|CheckBox|RadioButton|DropDown|ListBox|SignatureField|InitialField|Barcode|ButtonField|DateField|TimeField)\d+$/.test(name || "");
    }

    function nextFieldName(fieldType) {
        var prefix = fieldType || "Field";
        var collections = viewer.formFieldCollections || [];
        var maxIndex = 0;
        for (var i = 0; i < collections.length; i++) {
            var name = collections[i].name || "";
            if (name.indexOf(prefix) === 0) {
                var suffix = parseInt(name.substring(prefix.length), 10);
                if (!isNaN(suffix) && suffix > maxIndex) {
                    maxIndex = suffix;
                }
            }
        }
        var candidate = prefix + (maxIndex + 1);
        var exists = true;
        while (exists) {
            exists = false;
            for (var j = 0; j < collections.length; j++) {
                if (collections[j].name === candidate) {
                    exists = true;
                    maxIndex = maxIndex + 1;
                    candidate = prefix + (maxIndex + 1);
                    break;
                }
            }
        }
        return candidate;
    }

    function syncPageNumberLimit() {
        var pageCount = viewer.pageCount || 1;
        if (pageNumberObj) {
            pageNumberObj.max = pageCount;
        }
        if (destinationPageObj) {
            destinationPageObj.max = pageCount;
        }
        if (selectedField.pageNumber > pageCount) {
            selectedField.pageNumber = pageCount;
            if (pageNumberObj) {
                pageNumberObj.value = pageCount;
            }
        }
    }

    function isAddFieldValid() {
        if (!selectedField.fieldType || selectedField.fieldType === "") return false;
        if (!selectedField.fieldName || selectedField.fieldName.trim() === "") return false;
        if (!selectedField.pageNumber || selectedField.pageNumber <= 0) return false;
        if (selectedField.width <= 0) return false;
        if (selectedField.height <= 0) return false;
        return true;
    }

    function hasFieldChanged() {
        if (selectedField.fieldType !== originalField.fieldType) return true;
        if (selectedField.fieldName !== originalField.fieldName) return true;
        if (selectedField.pageNumber !== originalField.pageNumber) return true;
        if (selectedField.x !== originalField.x) return true;
        if (selectedField.y !== originalField.y) return true;
        if (selectedField.width !== originalField.width) return true;
        if (selectedField.height !== originalField.height) return true;
        if (selectedField.isRequired !== originalField.isRequired) return true;
        if (selectedField.isReadOnly !== originalField.isReadOnly) return true;
        if (selectedField.tooltip !== originalField.tooltip) return true;
        if (selectedField.backgroundColor !== originalField.backgroundColor) return true;
        if (selectedField.borderColor !== originalField.borderColor) return true;
        if (selectedField.fontFamily !== originalField.fontFamily) return true;
        if (selectedField.fontSize !== originalField.fontSize) return true;
        if (selectedField.fontColor !== originalField.fontColor) return true;
        if (selectedField.textAlign !== originalField.textAlign) return true;
        if (selectedField.borderWidth !== originalField.borderWidth) return true;
        if (selectedField.defaultValue !== originalField.defaultValue) return true;
        if (selectedField.isSelected !== originalField.isSelected) return true;
        if (selectedField.isChecked !== originalField.isChecked) return true;
        if (selectedField.symbology !== originalField.symbology) return true;
        if (selectedField.valueFormat !== originalField.valueFormat) return true;
        if (selectedField.barcodeFields !== originalField.barcodeFields) return true;
        if (selectedField.customValue !== originalField.customValue) return true;
        if (selectedField.includeFieldNames !== originalField.includeFieldNames) return true;
        if (selectedField.caption !== originalField.caption) return true;
        if (selectedField.optionsText !== originalField.optionsText) return true;
        if (selectedField.buttonCaption !== originalField.buttonCaption) return true;
        if (selectedField.buttonAction !== originalField.buttonAction) return true;
        if (selectedField.buttonActionTrigger !== originalField.buttonActionTrigger) return true;
        if (selectedField.destinationPage !== originalField.destinationPage) return true;
        if (selectedField.actionX !== originalField.actionX) return true;
        if (selectedField.actionY !== originalField.actionY) return true;
        if (selectedField.zoomValue !== originalField.zoomValue) return true;
        if (selectedField.dateFormat !== originalField.dateFormat) return true;
        if (selectedField.timeFormat !== originalField.timeFormat) return true;
        if (selectedField.buttonUri !== originalField.buttonUri) return true;
        return false;
    }

    function updateFormFieldPropertiesPanel() {
        if (fieldTypeObj) {
            fieldTypeObj.value = null;
            fieldTypeObj.value = selectedField.fieldType;
            fieldTypeObj.dataBind();
        }
        if (fieldNameObj) fieldNameObj.value = selectedField.fieldName;
        if (pageNumberObj) pageNumberObj.value = selectedField.pageNumber;
        if (xPositionObj) xPositionObj.value = selectedField.x;
        if (yPositionObj) yPositionObj.value = selectedField.y;
        if (widthObj) widthObj.value = selectedField.width;
        if (heightObj) heightObj.value = selectedField.height;
        if (isRequiredCheckBoxObj) isRequiredCheckBoxObj.checked = selectedField.isRequired;
        if (isReadOnlyCheckBoxObj) isReadOnlyCheckBoxObj.checked = selectedField.isReadOnly;
        if (tooltipObj) tooltipObj.value = selectedField.tooltip;
        if (defaultValueObj) defaultValueObj.value = selectedField.defaultValue;
        if (bgColorPickerObj) bgColorPickerObj.value = selectedField.backgroundColor;
        if (borderColorPickerObj) borderColorPickerObj.value = selectedField.borderColor;
        if (fontFamilyObj) fontFamilyObj.value = selectedField.fontFamily;
        if (fontSizeObj) fontSizeObj.value = selectedField.fontSize;
        if (fontColorPickerObj) fontColorPickerObj.value = selectedField.fontColor;
        if (textAlignmentObj) textAlignmentObj.value = selectedField.textAlign;
        if (borderWidthObj) borderWidthObj.value = selectedField.borderWidth;
        applyFieldTypeVisibility();
        updateButtonStates();
    }

    function showElement(id, visible) {
        var element = document.getElementById(id);
        if (element) {
            element.style.display = visible ? "block" : "none";
        }
    }

    function applyFieldTypeVisibility() {
        var type = selectedField.fieldType;
        var isCheckBox = type === "CheckBox";
        var isRadio = type === "RadioButton";
        var isSignature = type === "SignatureField" || type === "InitialField";
        var isBarcode = type === "Barcode";
        var isButton = type === "ButtonField";
        var isList = type === "DropDown" || type === "ListBox";
        var showsValue = !isSignature && !isBarcode && !isList && !isButton;
        var showsBehavior = !isBarcode;
        var hidesFont = isCheckBox || type === "Checkbox" || isRadio || isBarcode || isSignature;

        showElement("fieldBehaviorSection", showsBehavior);
        showElement("requiredContainer", showsBehavior);
        showElement("readOnlyContainer", showsBehavior);
        showElement("signedCheckboxContainer", isSignature);
        showElement("checkboxStateContainer", isCheckBox);
        showElement("radioButtonStateContainer", isRadio);
        showElement("valueSection", showsValue);
        showElement("optionsSection", isList);
        showElement("appearanceSection", !isBarcode && !isSignature);
        showElement("fontPropertiesSection", !hidesFont);
        showElement("barcodeSettingsContainer", isBarcode);
        showElement("buttonActionContainer", isButton);
        showElement("dateFormatSection", type === "DateField");
        showElement("timeFormatSection", type === "TimeField");
        if (type === "DateField" && dateFormatObj) {
            dateFormatObj.value = selectedField.dateFormat || "m/d/yy";
        }
        if (type === "TimeField" && timeFormatObj) {
            timeFormatObj.value = selectedField.timeFormat || "HH:MM";
        }

        if (isCheckBox && isCheckedCheckbox) {
            isCheckedCheckbox.checked = selectedField.isChecked;
        }
        if (isRadio && isRadioSelectedCheckbox) {
            isRadioSelectedCheckbox.checked = selectedField.isSelected;
        }
        if (isSignature && isSignedCheckbox) {
            isSignedCheckbox.checked = selectedField.isSigned;
        }
        if (isBarcode) {
            refreshBarcodeFieldList();
            if (barcodeSymbologyObj) barcodeSymbologyObj.value = selectedField.symbology;
            if (barcodeValueFormatObj) barcodeValueFormatObj.value = selectedField.valueFormat;
            if (barcodeCustomValueObj) barcodeCustomValueObj.value = selectedField.customValue;
            if (includeFieldNamesObj) includeFieldNamesObj.checked = selectedField.includeFieldNames;
            if (barcodeCaptionObj) barcodeCaptionObj.value = selectedField.caption;
            updateBarcodeFormatVisibility();
        }
        if (isButton) {
            if (buttonCaptionObj) buttonCaptionObj.value = selectedField.buttonCaption;
            if (buttonActionTriggerObj) buttonActionTriggerObj.value = selectedField.buttonActionTrigger;
            if (buttonActionObj) buttonActionObj.value = selectedField.buttonAction;
            if (destinationPageObj) destinationPageObj.value = selectedField.destinationPage;
            if (actionXObj) actionXObj.value = selectedField.actionX;
            if (actionYObj) actionYObj.value = selectedField.actionY;
            if (zoomValueObj) zoomValueObj.value = selectedField.zoomValue;
            updateButtonActionVisibility();
        }
        if (isList && fieldOptionsObj) {
            fieldOptionsObj.value = selectedField.optionsText;
        }
        var valueInputContainer = document.getElementById("valueInputContainer");
        if (showsValue && valueInputContainer) {
            var valueLabel = "Value";
            if (type === "TimeField") {
                valueLabel = "Time Value";
            } else if (type === "DateField") {
                valueLabel = "Date Value";
            }
            valueInputContainer.querySelector("span").textContent = valueLabel;
        }
    }

    function updateBarcodeFormatVisibility() {
        var isCustom = selectedField.valueFormat === "CustomValue";
        showElement("barcodeFieldsContainer", !isCustom);
        showElement("barcodeCustomValueContainer", isCustom);
        showElement("includeFieldNameContainer", selectedField.valueFormat === "TabDelimited");
    }

    function updateButtonActionVisibility() {
        var destinationContainer = document.getElementById("buttonDestinationContainer");
        if (destinationContainer) {
            destinationContainer.style.display = selectedField.buttonAction === "GoTo" ? "block" : "none";
        }
    }

    // Event handler references
    viewer.formFieldSelect = onFormFieldSelected;
    viewer.formFieldUnselect = onFormFieldUnSelected;
    viewer.formFieldMove = onFormFieldPropertyChanged;
    viewer.formFieldResize = onFormFieldPropertyChanged;

    viewer.documentLoad = function (args) {
        if (args.documentName === 'form-designer.pdf') {
            viewer.formDesignerModule.addFormField("Textbox", { name: "First Name", bounds: { X: 146, Y: 229, Width: 150, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "Middle Name", bounds: { X: 338, Y: 229, Width: 150, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "Last Name", bounds: { X: 530, Y: 229, Width: 150, Height: 24 } });
            viewer.formDesignerModule.addFormField("RadioButton", { bounds: { X: 148, Y: 289, Width: 18, Height: 18 }, name: "Gender", isSelected: false });
            viewer.formDesignerModule.addFormField("RadioButton", { bounds: { X: 292, Y: 289, Width: 18, Height: 18 }, name: "Gender", isSelected: false });
            viewer.formDesignerModule.addFormField("Textbox", { name: "DOB Month", bounds: { X: 146, Y: 320, Width: 35, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "DOB Date", bounds: { X: 193, Y: 320, Width: 35, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "DOB Year", bounds: { X: 242, Y: 320, Width: 35, Height: 24 } });
            viewer.formDesignerModule.addFormField("InitialField", { name: "Agree", bounds: { X: 148, Y: 408, Width: 200, Height: 43 } });
            viewer.formDesignerModule.addFormField("InitialField", { name: "Do Not Agree", bounds: { X: 148, Y: 466, Width: 200, Height: 43 } });
            viewer.formDesignerModule.addFormField("CheckBox", { name: "Text Message", bounds: { X: 56, Y: 664, Width: 20, Height: 20 }, isChecked: false });
            viewer.formDesignerModule.addFormField("CheckBox", { name: "Email", bounds: { X: 242, Y: 664, Width: 20, Height: 20 }, isChecked: false });
            viewer.formDesignerModule.addFormField("CheckBox", { name: "Appointment Reminder", bounds: { X: 56, Y: 740, Width: 20, Height: 20 }, isChecked: false });
            viewer.formDesignerModule.addFormField("CheckBox", { name: "Request for Customerservice", bounds: { X: 56, Y: 778, Width: 20, Height: 20 }, isChecked: false });
            viewer.formDesignerModule.addFormField("CheckBox", { name: "Information Billing", bounds: { X: 290, Y: 740, Width: 20, Height: 20 }, isChecked: false });
            viewer.formDesignerModule.addFormField("Textbox", { name: "My Email", bounds: { X: 146, Y: 850, Width: 200, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "My Phone", bounds: { X: 482, Y: 850, Width: 200, Height: 24 } });
            viewer.formDesignerModule.addFormField("SignatureField", { name: "Sign", bounds: { X: 57, Y: 923, Width: 200, Height: 43 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "DOS Month", bounds: { X: 386, Y: 923, Width: 35, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "DOS Date", bounds: { X: 434, Y: 923, Width: 35, Height: 24 } });
            viewer.formDesignerModule.addFormField("Textbox", { name: "DOS Year", bounds: { X: 482, Y: 923, Width: 35, Height: 24 } });
        }
        syncPageNumberLimit();
        updateButtonStates();
    };
    viewer.enableFormFieldsValidation = true;
    viewer.showNotificationDialog = false;
    viewer.validateFormFields = function (args) {
        var errorMessage = "Required Field(s): ";
        var forms = viewer.formFieldCollections;
        var flag = false;
        var radioGroupName = "";
        for (var i = 0; i < forms.length; i++) {
            var text = "";
            if (forms[i].isRequired == true) {
                if (forms[i].type.toString() == "Checkbox" && forms[i].isChecked == false) {
                    text = forms[i].name;
                }
                else if (forms[i].type == "RadioButton" && flag == false) {
                    radioGroupName = forms[i].name;
                    if (forms[i].isSelected == true)
                        flag = true;
                }
                else if (forms[i].type.toString() != "Checkbox" && forms[i].type != "RadioButton" && forms[i].value == "") {
                    text = forms[i].name;
                }
                if (text != "") {
                    if (errorMessage == "Required Field(s): ") {
                        errorMessage += text;
                    }
                    else {
                        errorMessage += ", " + text;
                    }
                }
            }
        }
        if (!flag && radioGroupName != "") {
            if (errorMessage == "Required Field(s): ")
                errorMessage += radioGroupName;
            else
                errorMessage += ", " + radioGroupName;
        }
        if (errorMessage != "Required Field(s): ") {
            viewer.showNotificationPopup(errorMessage);
        }
    };

    // Property Panel Controls
    var fieldTypeObj = new ej.dropdowns.DropDownList({
        value: selectedField.fieldType,
        change: function (args) {
            selectedField.fieldType = args.value;
            if (!selectedField.fieldSelected || isGeneratedFieldName(selectedField.fieldName)) {
                selectedField.fieldName = nextFieldName(args.value);
            }
            switch (args.value) {
                case "Textbox":
                case "Password":
                    selectedField.width = 150;
                    selectedField.height = 24;
                    break;
                case "Barcode":
                    selectedField.width = 200;
                    selectedField.height = 80;
                    break;
                case "CheckBox":
                case "RadioButton":
                    selectedField.width = 20;
                    selectedField.height = 20;
                    break;
                case "ButtonField":
                    selectedField.width = 120;
                    selectedField.height = 32;
                    selectedField.buttonCaption = selectedField.buttonCaption || "Submit";
                    break;
                case "ListBox":
                    selectedField.width = 200;
                    selectedField.height = 66;
                    break;
                case "SignatureField":
                case "InitialField":
                    selectedField.width = 200;
                    selectedField.height = 63;
                    break;
                case "DateField":
                case "TimeField":
                case "DropDown":
                    selectedField.width = 200;
                    selectedField.height = 24;
                    break;
            }
            updateFormFieldPropertiesPanel();
            updateButtonStates();
        }
    });
    fieldTypeObj.appendTo("#fieldType");

    var fieldNameObj = new ej.inputs.TextBox({
        value: selectedField.fieldName,
        change: function (args) {
            selectedField.fieldName = args.value;
            updateButtonStates();
        }
    });
    fieldNameObj.appendTo("#fieldName");

    var pageNumberObj = new ej.inputs.NumericTextBox({
        min: 1,
        max: 1,
        format: "n0",
        showSpinButton: true,
        value: selectedField.pageNumber,
        change: function (args) {
            var pageCount = viewer.pageCount || 1;
            var pageNumber = args.value;
            if (pageNumber > pageCount) {
                pageNumber = pageCount;
                pageNumberObj.value = pageCount;
            }
            selectedField.pageNumber = pageNumber;
            updateButtonStates();
        }
    });
    pageNumberObj.appendTo("#pageNumber");

    var xPositionObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.x,
        format: "###.##",
        change: function (args) {
            selectedField.x = args.value;
            updateButtonStates();
        }
    });
    xPositionObj.appendTo("#xPosition");

    var yPositionObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.y,
        format: "###.##",
        change: function (args) {
            selectedField.y = args.value;
            updateButtonStates();
        }
    });
    yPositionObj.appendTo("#yPosition");

    var widthObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.width,
        format: "###.##",
        change: function (args) {
            selectedField.width = args.value;
            updateButtonStates();
        }
    });
    widthObj.appendTo("#width");

    var heightObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.height,
        format: "###.##",
        change: function (args) {
            selectedField.height = args.value;
            updateButtonStates();
        }
    });
    heightObj.appendTo("#height");

    var isRequiredCheckBoxObj = new ej.buttons.CheckBox({
        checked: selectedField.isRequired,
        change: function (args) {
            selectedField.isRequired = args.checked;
            updateButtonStates();
        }
    });
    isRequiredCheckBoxObj.appendTo("#isRequired");

    var isReadOnlyCheckBoxObj = new ej.buttons.CheckBox({
        checked: selectedField.isReadOnly,
        change: function (args) {
            selectedField.isReadOnly = args.checked;
            updateButtonStates();
        }
    });
    isReadOnlyCheckBoxObj.appendTo("#isReadOnly");

    var isSignedCheckbox = new ej.buttons.CheckBox({
        checked: selectedField.isSigned,
        disabled: true
    });
    isSignedCheckbox.appendTo("#isSigned");

    var isCheckedCheckbox = new ej.buttons.CheckBox({
        checked: selectedField.isChecked,
        change: function (args) {
            selectedField.isChecked = args.checked;
            updateButtonStates();
        }
    });
    isCheckedCheckbox.appendTo("#isChecked");

    var isRadioSelectedCheckbox = new ej.buttons.CheckBox({
        checked: selectedField.isSelected,
        change: function (args) {
            selectedField.isSelected = args.checked;
            updateButtonStates();
        }
    });
    isRadioSelectedCheckbox.appendTo("#isRadioSelected");

    var barcodeSymbologyObj = new ej.dropdowns.DropDownList({
        value: selectedField.symbology,
        change: function (args) {
            selectedField.symbology = args.value;
            updateButtonStates();
        }
    });
    barcodeSymbologyObj.appendTo("#barcodeSymbology");

    var barcodeValueFormatObj = new ej.dropdowns.DropDownList({
        value: selectedField.valueFormat,
        change: function (args) {
            selectedField.valueFormat = args.value;
            updateBarcodeFormatVisibility();
            updateButtonStates();
        }
    });
    barcodeValueFormatObj.appendTo("#barcodeValueFormat");

    var barcodeFieldsObj = new ej.dropdowns.MultiSelect({
        dataSource: [],
        fields: { text: "text", value: "value" },
        mode: "Box",
        placeholder: "Select fields",
        value: [],
        change: function (args) {
            selectedField.barcodeFields = (args.value || []).join(", ");
            updateButtonStates();
        }
    });
    barcodeFieldsObj.appendTo("#barcodeFields");

    var barcodeCustomValueObj = new ej.inputs.TextBox({
        value: selectedField.customValue,
        placeholder: "Custom barcode value",
        change: function (args) {
            selectedField.customValue = args.value;
            updateButtonStates();
        }
    });
    barcodeCustomValueObj.appendTo("#barcodeCustomValue");

    var includeFieldNamesObj = new ej.buttons.CheckBox({
        checked: selectedField.includeFieldNames,
        change: function (args) {
            selectedField.includeFieldNames = args.checked;
            updateButtonStates();
        }
    });
    includeFieldNamesObj.appendTo("#includeFieldNames");

    var barcodeCaptionObj = new ej.inputs.TextBox({
        value: selectedField.caption,
        placeholder: "Caption",
        change: function (args) {
            selectedField.caption = args.value;
            updateButtonStates();
        }
    });
    barcodeCaptionObj.appendTo("#barcodeCaption");

    var fieldOptionsObj = new ej.inputs.TextBox({
        value: selectedField.optionsText,
        placeholder: "Option 1, Option 2",
        change: function (args) {
            selectedField.optionsText = args.value;
            updateButtonStates();
        }
    });
    fieldOptionsObj.appendTo("#fieldOptions");

    var buttonCaptionObj = new ej.inputs.TextBox({
        value: selectedField.buttonCaption,
        placeholder: "Button caption",
        change: function (args) {
            selectedField.buttonCaption = args.value;
            updateButtonStates();
        }
    });
    buttonCaptionObj.appendTo("#buttonCaption");

    var buttonActionTriggerObj = new ej.dropdowns.DropDownList({
        value: selectedField.buttonActionTrigger,
        change: function (args) {
            selectedField.buttonActionTrigger = args.value;
            updateButtonStates();
        }
    });
    buttonActionTriggerObj.appendTo("#buttonActionTrigger");

    var dateFormatObj = new ej.dropdowns.DropDownList({
        value: selectedField.dateFormat,
        change: function (args) {
            selectedField.dateFormat = args.value;
            updateButtonStates();
        }
    });
    dateFormatObj.appendTo("#dateFormat");

    var timeFormatObj = new ej.dropdowns.DropDownList({
        value: selectedField.timeFormat,
        change: function (args) {
            selectedField.timeFormat = args.value;
            updateButtonStates();
        }
    });
    timeFormatObj.appendTo("#timeFormat");

    var buttonActionObj = new ej.dropdowns.DropDownList({
        value: selectedField.buttonAction,
        change: function (args) {
            selectedField.buttonAction = args.value;
            updateButtonActionVisibility();
            updateButtonStates();
        }
    });
    buttonActionObj.appendTo("#buttonAction");

    var destinationPageObj = new ej.inputs.NumericTextBox({
        min: 1,
        format: "n0",
        showSpinButton: true,
        value: selectedField.destinationPage,
        change: function (args) {
            selectedField.destinationPage = args.value;
            updateButtonStates();
        }
    });
    destinationPageObj.appendTo("#destinationPage");

    var actionXObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.actionX,
        format: "###.##",
        change: function (args) {
            selectedField.actionX = args.value;
            updateButtonStates();
        }
    });
    actionXObj.appendTo("#actionX");

    var actionYObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.actionY,
        format: "###.##",
        change: function (args) {
            selectedField.actionY = args.value;
            updateButtonStates();
        }
    });
    actionYObj.appendTo("#actionY");

    var zoomValueObj = new ej.inputs.NumericTextBox({
        min: 0,
        showSpinButton: false,
        value: selectedField.zoomValue,
        format: "###.##",
        change: function (args) {
            selectedField.zoomValue = args.value;
            updateButtonStates();
        }
    });
    zoomValueObj.appendTo("#zoomValue");

    var tooltipObj = new ej.inputs.TextBox({
        value: selectedField.tooltip,
        placeholder: "Tooltip text",
        change: function (args) {
            selectedField.tooltip = args.value;
            updateButtonStates();
        }
    });
    tooltipObj.appendTo("#tooltip");

    var defaultValueObj = new ej.inputs.TextBox({
        value: selectedField.defaultValue,
        placeholder: "Default value",
        change: function (args) {
            selectedField.defaultValue = args.value;
            updateButtonStates();
        }
    });
    defaultValueObj.appendTo("#defaultValue");

    var bgColorPickerObj = new ej.inputs.ColorPicker({
        mode: 'Palette',
        showButtons: true,
        value: selectedField.backgroundColor,
        change: function (args) {
            selectedField.backgroundColor = args.value;
            updateButtonStates();
        }
    });
    bgColorPickerObj.appendTo("#bgColor");

    var borderColorPickerObj = new ej.inputs.ColorPicker({
        mode: 'Palette',
        showButtons: true,
        value: selectedField.borderColor,
        change: function (args) {
            selectedField.borderColor = args.value;
            updateButtonStates();
        }
    });
    borderColorPickerObj.appendTo("#borderColor");

    var fontFamilyObj = new ej.dropdowns.DropDownList({
        value: selectedField.fontFamily,
        change: function (args) {
            selectedField.fontFamily = args.value;
            updateButtonStates();
        }
    });
    fontFamilyObj.appendTo("#fontFamily");

    var fontSizeObj = new ej.inputs.NumericTextBox({
        min: 8,
        max: 72,
        showSpinButton: false,
        value: selectedField.fontSize,
        format: "###.##",
        change: function (args) {
            selectedField.fontSize = args.value;
            updateButtonStates();
        }
    });
    fontSizeObj.appendTo("#fontSize");

    var fontColorPickerObj = new ej.inputs.ColorPicker({
        mode: 'Palette',
        showButtons: true,
        value: selectedField.fontColor,
        change: function (args) {
            selectedField.fontColor = args.value;
            updateButtonStates();
        }
    });
    fontColorPickerObj.appendTo("#fontColor");

    var textAlignmentObj = new ej.dropdowns.DropDownList({
        value: selectedField.textAlign,
        change: function (args) {
            selectedField.textAlign = args.value;
            updateButtonStates();
        }
    });
    textAlignmentObj.appendTo("#textAlignment");

    var borderWidthObj = new ej.inputs.NumericTextBox({
        min: 0,
        max: 10,
        showSpinButton: false,
        value: selectedField.borderWidth,
        format: "###.##",
        change: function (args) {
            selectedField.borderWidth = args.value;
            updateButtonStates();
        }
    });
    borderWidthObj.appendTo("#borderWidth");

    // Button handlers - Add Field Button
    var addFieldButtonElement = document.getElementById("addFieldButton");
    var addFieldButtonObj;
    if (addFieldButtonElement) {
        addFieldButtonObj = new ej.buttons.Button({ isPrimary: true });
        addFieldButtonObj.appendTo("#addFieldButton");
        addFieldButtonElement.addEventListener('click', function () {
            var fieldConfig = {
                name: selectedField.fieldName,
                bounds: {
                    X: selectedField.x,
                    Y: selectedField.y,
                    Width: selectedField.width,
                    Height: selectedField.height
                },
                isRequired: selectedField.isRequired,
                isReadOnly: selectedField.isReadOnly,
                isReadonly: selectedField.isReadOnly,
                tooltip: selectedField.tooltip,
                backgroundColor: selectedField.backgroundColor,
                borderColor: selectedField.borderColor,
                fontFamily: selectedField.fontFamily,
                fontSize: selectedField.fontSize,
                color: selectedField.fontColor,
                alignment: selectedField.textAlign,
                thickness: selectedField.borderWidth,
                borderWidth: selectedField.borderWidth
            };

            if (selectedField.defaultValue) {
                fieldConfig.value = selectedField.defaultValue;
            }

            applyTypeSpecificConfig(fieldConfig);
            viewer.formDesignerModule.addFormField(designerFieldType(selectedField.fieldType), fieldConfig);
            selectedField.fieldName = nextFieldName(selectedField.fieldType);
            if (fieldNameObj) {
                fieldNameObj.value = selectedField.fieldName;
            }
        });
    }

    // Update Field Button
    var updateFieldButtonElement = document.getElementById("updateFieldButton");
    var updateFieldButtonObj;
    if (updateFieldButtonElement) {
        updateFieldButtonObj = new ej.buttons.Button();
        updateFieldButtonObj.appendTo("#updateFieldButton");
        updateFieldButtonElement.addEventListener('click', function () {
            if (selectedField.fieldId) {
                var fieldConfig = {
                    name: selectedField.fieldName,
                    isRequired: selectedField.isRequired,
                    isReadOnly: selectedField.isReadOnly,
                    isReadonly: selectedField.isReadOnly,
                    tooltip: selectedField.tooltip,
                    backgroundColor: selectedField.backgroundColor,
                    borderColor: selectedField.borderColor,
                    fontFamily: selectedField.fontFamily,
                    fontSize: selectedField.fontSize,
                    color: selectedField.fontColor,
                    alignment: selectedField.textAlign,
                    thickness: selectedField.borderWidth,
                    borderWidth: selectedField.borderWidth
                };

                if (selectedField.defaultValue) {
                    fieldConfig.value = selectedField.defaultValue;
                }

                if (boundsChanged()) {
                    fieldConfig.bounds = {
                        X: selectedField.x,
                        Y: selectedField.y,
                        Width: selectedField.width,
                        Height: selectedField.height
                    };
                }
                applyTypeSpecificConfig(fieldConfig);
                viewer.formDesignerModule.updateFormField(selectedField.fieldId, fieldConfig);
            }
        });
    }

    function applyTypeSpecificConfig(fieldConfig) {
        fieldConfig.pageNumber = selectedField.pageNumber;
        if (selectedField.fieldType === "Checkbox" || selectedField.fieldType === "CheckBox") {
            fieldConfig.isChecked = selectedField.isChecked;
        } else if (selectedField.fieldType === "RadioButton") {
            fieldConfig.isSelected = selectedField.isSelected;
        } else if (selectedField.fieldType === "Barcode") {
            fieldConfig.symbology = selectedField.symbology;
            fieldConfig.valueFormat = selectedField.valueFormat;
            fieldConfig.caption = selectedField.caption;
            if (selectedField.valueFormat === "CustomValue") {
                fieldConfig.customValue = selectedField.customValue;
            } else {
                fieldConfig.fields = splitList(selectedField.barcodeFields);
                if (selectedField.valueFormat === "TabDelimited") {
                    fieldConfig.includeFieldNames = selectedField.includeFieldNames;
                }
            }
        } else if (selectedField.fieldType === "DropDown" || selectedField.fieldType === "ListBox") {
            fieldConfig.options = buildOptionList(selectedField.optionsText);
            delete fieldConfig.value;
        } else if (selectedField.fieldType === "ButtonField") {
            fieldConfig.value = selectedField.buttonCaption || "Submit";
            fieldConfig.text = selectedField.buttonCaption || "Submit";
            fieldConfig.actions = buildButtonActions();
        } else if (selectedField.fieldType === "DateField" || selectedField.fieldType === "TimeField") {
            fieldConfig.isDateField = true;
            fieldConfig.color = selectedField.fontColor;
            fieldConfig.thickness = selectedField.borderWidth;
            fieldConfig.visibility = "visible";
            fieldConfig.isReadOnly = selectedField.isReadOnly;
            fieldConfig.isReadonly = selectedField.isReadOnly;
            fieldConfig.borderWidth = selectedField.borderWidth;
            fieldConfig.isPrint = true;
            var formatPattern = selectedField.fieldType === "TimeField" ? (selectedField.timeFormat || "HH:MM") : (selectedField.dateFormat || "m/d/yy");
            var formatName = selectedField.fieldType === "TimeField" ? "AFTime_FormatEx" : "AFDate_FormatEx";
            fieldConfig.actions = { format: { script: formatName + '("' + formatPattern + '")' } };
        }
    }

    function splitList(value) {
        if (!value) {
            return [];
        }
        var items = value.split(",");
        var result = [];
        for (var i = 0; i < items.length; i++) {
            var item = items[i].trim();
            if (item !== "") {
                result.push(item);
            }
        }
        return result;
    }

    function buildOptionList(value) {
        var items = splitList(value);
        var options = [];
        for (var i = 0; i < items.length; i++) {
            options.push({ itemName: items[i], itemValue: "item" + (i + 1) });
        }
        return options;
    }

    function optionsToText(options) {
        if (!options || !options.length) {
            return "";
        }
        var names = [];
        for (var i = 0; i < options.length; i++) {
            var item = options[i];
            if (!item) {
                continue;
            }
            if (typeof item === "string") {
                names.push(item);
            } else if (item.itemName || item.itemValue) {
                names.push(item.itemName || item.itemValue);
            }
        }
        return names.join(", ");
    }

    function refreshBarcodeFieldList() {
        if (!barcodeFieldsObj || !viewer.formFieldCollections) {
            return;
        }
        var data = [];
        for (var i = 0; i < viewer.formFieldCollections.length; i++) {
            var field = viewer.formFieldCollections[i];
            if (field.type !== "Barcode" && field.name) {
                data.push({ text: field.name, value: field.name });
            }
        }
        barcodeFieldsObj.dataSource = data;
        barcodeFieldsObj.value = splitList(selectedField.barcodeFields);
        barcodeFieldsObj.dataBind();
    }

    function buildButtonActions() {
        if (selectedField.buttonAction !== "GoTo") {
            return {};
        }
        var trigger = selectedField.buttonActionTrigger || "mouseUp";
        var actions = {};
        actions[trigger] = {
            action: ej.pdfviewer.ActionType.GoTo,
            destinationPageNumber: selectedField.destinationPage || 1,
            destinationLocation: {
                x: selectedField.actionX || 0,
                y: selectedField.actionY || 0
            },
            zoomValue: selectedField.zoomValue || 1
        };
        return actions;
    }

    function boundsChanged() {
        return selectedField.x !== originalField.x || selectedField.y !== originalField.y || selectedField.width !== originalField.width || selectedField.height !== originalField.height;
    }

    // Reset Button
    var resetButtonElement = document.getElementById("resetButton");
    if (resetButtonElement) {
        var resetButtonObj = new ej.buttons.Button({ isPrimary: true, cssClass: 'e-outline' });
        resetButtonObj.appendTo("#resetButton");
        resetButtonElement.addEventListener('click', function () {
            selectedField = new FormFieldProperties();
            selectedField.fieldName = nextFieldName(selectedField.fieldType);
            syncPageNumberLimit();
            updateFormFieldPropertiesPanel();
        });
    }
};