// Get all form elements
const templateImageInput = document.getElementById('templateImage');
const studentPhotoInput = document.getElementById('studentPhoto');
const studentIdInput = document.getElementById('studentId');
const studentNameInput = document.getElementById('studentName');
const phoneNumberInput = document.getElementById('phoneNumber');
const ageInput = document.getElementById('age');
const sexInput = document.getElementById('sex');
const gradeInput = document.getElementById('grade');
const downloadBtn = document.getElementById('downloadBtn');
const regenerateBtn = document.getElementById('regenerateBtn');
const canvas = document.getElementById('idCardCanvas');
const ctx = canvas.getContext('2d');
// Editor controls
const toggleEditBtn = document.getElementById('toggleEditBtn');
const saveLayoutBtn = document.getElementById('saveLayoutBtn');
const resetLayoutBtn = document.getElementById('resetLayoutBtn');
const copyLayoutBtn = document.getElementById('copyLayoutBtn');
const fontIncBtn = document.getElementById('fontIncBtn');
const fontDecBtn = document.getElementById('fontDecBtn');
const selectedInfo = document.getElementById('selectedInfo');
// Photo adjust controls
const photoAdjustBtn = document.getElementById('photoAdjustBtn');
const photoSaveBtn = document.getElementById('photoSaveBtn');
const photoCancelBtn = document.getElementById('photoCancelBtn');
// Photo box (four-point) controls
// CSV elements
const csvInput = document.getElementById('csvInput');
const csvGenerateBtn = document.getElementById('csvGenerateBtn');
const bulkContainer = document.getElementById('bulkContainer');
const boxAdjustBtn = document.getElementById('boxAdjustBtn');
const boxSaveBtn = document.getElementById('boxSaveBtn');
const boxCancelBtn = document.getElementById('boxCancelBtn');

// Set canvas size to match the template image dimensions
canvas.width = 1024;
canvas.height = 560;

// Store uploaded images (make globally accessible for cropper)
let templateImage = null;
window.studentPhoto = null;  // Global so cropper.js can access it
let qrCodeDataURL = null;

// Image cropper state (global for cropper.js)
window.cropperState = {
    originalImage: null,
    offsetX: 0,
    offsetY: 0,
    zoom: 1,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0
};

// On-canvas photo adjustment state
window.photoAdjust = {
    active: false,
    image: null,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    dragging: false,
    startX: 0,
    startY: 0
};
function clampPhotoOffsets() {
    const pa = window.photoAdjust;
    const img = pa.image;
    if (!img) return;
    const { width: bw, height: bh } = layout.photo;
    const drawW = img.width * pa.scale;
    const drawH = img.height * pa.scale;
    if (pa.offsetX > 0) pa.offsetX = 0;
    if (pa.offsetY > 0) pa.offsetY = 0;
    if (pa.offsetX + drawW < bw) pa.offsetX = bw - drawW;
    if (pa.offsetY + drawH < bh) pa.offsetY = bh - drawH;
}

// Photo box adjust state
window.photoBoxAdjust = {
    active: false,
    dragging: false,
    dragHandle: null, // 'tl','tr','bl','br','move'
    startRect: null,
    lastX: 0,
    lastY: 0
};

// Layout (positions and font sizes) - persisted in localStorage
// Bump key to force-refresh new defaults
const STORAGE_KEY = 'temariLayoutV2';
const defaultLayout = {
    photo: { x: 87, y: 185, width: 228, height: 281 },
    qr: { x: 760, y: 358, size: 160 },
    id: { x: 92, y: 473, fontSize: 24 },
    name: { x: 355, y: 208, fontSize: 34 },
    phone: { x: 354, y: 279, fontSize: 32 },
    age: { x: 352, y: 347, fontSize: 32 },
    sex: { x: 357, y: 415, fontSize: 32 },
    grade: { x: 356, y: 481, fontSize: 32 }
};

let layout = loadLayout();

function loadLayout() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return { ...defaultLayout, ...JSON.parse(raw) };
    } catch (e) { console.warn('layout load failed', e); }
    return JSON.parse(JSON.stringify(defaultLayout));
}
function saveLayout() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
}
function resetLayout() {
    layout = JSON.parse(JSON.stringify(defaultLayout));
    saveLayout();
    window.renderIDCard();
}

// Load default template on page load
window.addEventListener('DOMContentLoaded', function() {
    loadDefaultTemplate();
});

function loadDefaultTemplate() {
    const img = new Image();
    img.onload = function() {
        templateImage = img;
        if (window.renderIDCard) {
            window.renderIDCard();
        }
        console.log('✅ Default template loaded successfully');
    };
    img.onerror = function() {
        console.warn('⚠️ Could not load default template. Please upload manually.');
    };
    // Load the default template image
    img.src = 'blank-id-template.png';
}

// Load template image
templateImageInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                templateImage = img;
                if (window.renderIDCard) {
                    window.renderIDCard();
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// Simple photo loader with cover-crop into the photo box (no modal, no buttons)
if (studentPhotoInput) {
    studentPhotoInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            const img = new Image();
            img.onload = function() {
                const { width: bw, height: bh } = defaultLayout.photo;
                const off = document.createElement('canvas');
                off.width = bw; off.height = bh;
                const octx = off.getContext('2d');
                // cover logic
                const imgAspect = img.width / img.height;
                const boxAspect = bw / bh;
                let drawW, drawH, dx, dy;
                if (imgAspect > boxAspect) {
                    drawH = bh; drawW = img.width * (bh / img.height);
                    dx = (bw - drawW) / 2; dy = 0;
                } else {
                    drawW = bw; drawH = img.height * (bw / img.width);
                    dx = 0; dy = (bh - drawH) / 2;
                }
                octx.drawImage(img, dx, dy, drawW, drawH);
                const url = off.toDataURL('image/png');
                const outImg = new Image();
                outImg.onload = function() {
                    window.studentPhoto = outImg;
                    window.photoAdjust.image = outImg; // replace current adjustment image
                    initPhotoAdjustDefaults(outImg); // reset offsets/scale to fit
                    clampPhotoOffsets();
                    window.photoAdjust.active = false; // not dragging by default
                    window.renderIDCard();
                };
                outImg.src = url;
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// Update on input changes
studentIdInput.addEventListener('input', () => window.renderIDCard());
studentNameInput.addEventListener('input', () => window.renderIDCard());
phoneNumberInput.addEventListener('input', () => window.renderIDCard());
ageInput.addEventListener('input', () => window.renderIDCard());
sexInput.addEventListener('change', () => window.renderIDCard());
gradeInput.addEventListener('input', () => window.renderIDCard());

// Regenerate button (if it exists)
if (regenerateBtn) {
    regenerateBtn.addEventListener('click', function(e) {
        e.preventDefault();
        window.renderIDCard();
    });
}

// Generate QR Code
function generateQRCodeDataURL() {
    return new Promise((resolve) => {
        const qrData = JSON.stringify({
            id: studentIdInput.value || '1328',
            name: studentNameInput.value || 'NEBYAT LEGESSE NAMARO',
            phone: phoneNumberInput.value || '0907663920',
            age: ageInput.value || '15',
            sex: sexInput.value || 'M',
            grade: gradeInput.value || '9D'
        });
        
        // Create temporary container for QR code
        const tempDiv = document.createElement('div');
        tempDiv.style.display = 'none';
        document.body.appendChild(tempDiv);
        
        // Generate QR code
        const qr = new QRCode(tempDiv, {
            text: qrData,
            width: 256,
            height: 256,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
        
        // Wait a bit for QR code to generate
        setTimeout(() => {
            const qrCanvas = tempDiv.querySelector('canvas');
            if (qrCanvas) {
                const dataURL = qrCanvas.toDataURL('image/png');
                document.body.removeChild(tempDiv);
                resolve(dataURL);
            } else {
                document.body.removeChild(tempDiv);
                resolve(null);
            }
        }, 100);
    });
}

function getSafePhotoRect() {
    // If saved layout has invalid coordinates (e.g., y below canvas), correct it
    const def = defaultLayout.photo;
    const saved = layout.photo || {};
    let x = Number.isFinite(saved.x) ? saved.x : def.x;
    let y = Number.isFinite(saved.y) ? saved.y : def.y;
    const width = Number.isFinite(saved.width) ? saved.width : def.width;
    const height = Number.isFinite(saved.height) ? saved.height : def.height;

    // Clamp inside canvas
    const maxX = Math.max(0, canvas.width - width);
    const maxY = Math.max(0, canvas.height - height);
    if (x < 0 || x > maxX) x = def.x;
    if (y < 0 || y > maxY) y = def.y;

    // Persist correction if changed
    if (x !== saved.x || y !== saved.y || width !== saved.width || height !== saved.height) {
        layout.photo = { x, y, width, height };
        saveLayout();
        console.log('ℹ️ Corrected photo box to safe rect:', layout.photo);
    }
    return { x, y, width, height };
}

// Render ID Card (make global so cropper can call it)
window.renderIDCard = async function renderIDCard() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // If template image exists, draw it as base
    if (templateImage) {
        ctx.drawImage(templateImage, 0, 0, canvas.width, canvas.height);
        
        // Draw student photo using adjustment state if available
        const { x: photoX, y: photoY, width: photoWidth, height: photoHeight } = getSafePhotoRect();
        if (window.photoAdjust.image) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(photoX, photoY, photoWidth, photoHeight);
            ctx.clip();
            const img = window.photoAdjust.image;
            const drawW = img.width * window.photoAdjust.scale;
            const drawH = img.height * window.photoAdjust.scale;
            ctx.drawImage(img, photoX + window.photoAdjust.offsetX, photoY + window.photoAdjust.offsetY, drawW, drawH);
            ctx.restore();
        } else if (window.studentPhoto) {
            try {
                ctx.drawImage(window.studentPhoto, photoX, photoY, photoWidth, photoHeight);
            } catch (err) {
                console.error('❌ Error drawing photo:', err);
            }
        }
        
        // Generate and draw QR code
        if (!qrCodeDataURL) {
            qrCodeDataURL = await generateQRCodeDataURL();
        } else {
            // Regenerate if data changed
            qrCodeDataURL = await generateQRCodeDataURL();
        }
        
        if (qrCodeDataURL) {
            const qrImg = new Image();
            qrImg.onload = function() {
                // QR code position (fit within 560 height)
                const { x: qrX, y: qrY, size: qrSize } = layout.qr;
                ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
            };
            qrImg.src = qrCodeDataURL;
        }
        
        // Set text properties
        ctx.textBaseline = 'top';
        
        // Draw Student ID (white text on purple bar below photo)
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        
        // Draw "STUDENT ID:" label and number together
        const labelFont = `bold ${layout.id.fontSize}px Inter, Arial, sans-serif`;
        ctx.font = labelFont;
        const labelText = 'STUDENT ID: ';
        const idValue = studentIdInput.value || '1328';
        const labelWidth = ctx.measureText(labelText).width;
        
        // Draw label at the configured ID position
        ctx.fillText(labelText, layout.id.x, layout.id.y);
        
        // Draw ID number right after the label
        ctx.fillText(idValue, layout.id.x + labelWidth, layout.id.y);
        
        // Draw Student Name (purple bold text)
        ctx.fillStyle = '#7c3aed';
        ctx.font = `bold ${layout.name.fontSize}px Inter, Arial, sans-serif`;
        ctx.textAlign = 'left';
        const nameText = (studentNameInput.value || 'NEBYAT LEGESSE NAMARO').toUpperCase();
        ctx.fillText(nameText, layout.name.x, layout.name.y);
        
        // Draw Phone Number
        ctx.fillStyle = '#7c3aed';
        ctx.font = `bold ${layout.phone.fontSize}px Inter, Arial, sans-serif`;
        const phoneText = phoneNumberInput.value || '0907663920';
        ctx.fillText(phoneText, layout.phone.x, layout.phone.y);
        
        // Draw Age
        ctx.fillStyle = '#7c3aed';
        ctx.font = `bold ${layout.age.fontSize}px Inter, Arial, sans-serif`;
        const ageText = ageInput.value || '15';
        ctx.fillText(ageText, layout.age.x, layout.age.y);
        
        // Draw Sex
        ctx.fillStyle = '#7c3aed';
        ctx.font = `bold ${layout.sex.fontSize}px Inter, Arial, sans-serif`;
        const sexText = (sexInput.value || 'M').toUpperCase();
        ctx.fillText(sexText, layout.sex.x, layout.sex.y);
        
        // Draw Grade
        ctx.fillStyle = '#7c3aed';
        ctx.font = `bold ${layout.grade.fontSize}px Inter, Arial, sans-serif`;
        const gradeText = (gradeInput.value || '9D').toUpperCase();
        ctx.fillText(gradeText, layout.grade.x, layout.grade.y);
        
    } else {
        // Show placeholder message
        ctx.fillStyle = '#9ca3af';
        ctx.font = '24px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Please upload the template image to begin', canvas.width / 2, canvas.height / 2);
    }
}; // End of renderIDCard function

// Helper function to draw image covering an area (like CSS object-fit: cover)
function drawImageCover(ctx, img, x, y, w, h) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    
    let drawWidth, drawHeight, offsetX, offsetY;
    
    if (imgRatio > boxRatio) {
        // Image is wider than box
        drawHeight = h;
        drawWidth = img.width * (h / img.height);
        offsetX = (w - drawWidth) / 2;
        offsetY = 0;
    } else {
        // Image is taller than box
        drawWidth = w;
        drawHeight = img.height * (w / img.width);
        offsetX = 0;
        offsetY = (h - drawHeight) / 2;
    }
    
    // Save context state
    ctx.save();
    
    // Create clipping region
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    
    // Draw image
    ctx.drawImage(img, x + offsetX, y + offsetY, drawWidth, drawHeight);
    
    // Restore context state
    ctx.restore();
}

// Download ID Card
if (downloadBtn) {
    downloadBtn.addEventListener('click', function() {
        const link = document.createElement('a');
        const studentName = studentIdInput.value || 'student';
        link.download = `id-card-${studentName}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    });
}

// Note: Template loads automatically on page load (see loadDefaultTemplate function above)

// -----------------
// Layout editor logic
// -----------------
let editMode = false;
let draggingKey = null;
let dragOffset = { x: 0, y: 0 };
let selectedKey = null;
let isDragging = false;
let dragStartPos = { x: 0, y: 0 };

// Create overlay canvas for smooth dragging
const overlayCanvas = document.createElement('canvas');
overlayCanvas.width = canvas.width;
overlayCanvas.height = canvas.height;
overlayCanvas.style.position = 'absolute';
overlayCanvas.style.top = '0';
overlayCanvas.style.left = '0';
overlayCanvas.style.pointerEvents = 'none';
overlayCanvas.style.display = 'none';
const overlayCtx = overlayCanvas.getContext('2d');

// Insert overlay after main canvas
canvas.parentElement.style.position = 'relative';
canvas.parentElement.appendChild(overlayCanvas);

const draggableItems = ['name','phone','age','sex','grade','id','photo','qr'];

function setSelected(key) {
    selectedKey = key;
    if (selectedInfo) selectedInfo.textContent = `Selected: ${key ?? 'none'}`;
}

// Setup button handlers after DOM is loaded
function setupEditorButtons() {
    console.log('Setting up editor buttons...');
    
    if (toggleEditBtn) {
        toggleEditBtn.onclick = function(e) {
            e.preventDefault();
            editMode = !editMode;
            toggleEditBtn.textContent = editMode ? 'Disable Edit' : 'Enable Edit';
            canvas.style.cursor = editMode ? 'move' : 'default';
            console.log('Edit mode:', editMode);
            window.renderIDCard();
        };
        console.log('toggleEditBtn attached');
    }
    
    if (saveLayoutBtn) {
        saveLayoutBtn.onclick = function(e) {
            e.preventDefault();
            saveLayout();
            alert('Layout saved to localStorage');
            console.log('Saved layout:', layout);
        };
        console.log('saveLayoutBtn attached');
    }
    
    if (resetLayoutBtn) {
        resetLayoutBtn.onclick = function(e) {
            e.preventDefault();
            resetLayout();
            setSelected(null);
            alert('Layout reset to defaults');
        };
        console.log('resetLayoutBtn attached');
    }
    
    if (copyLayoutBtn) {
        copyLayoutBtn.onclick = async function(e) {
            e.preventDefault();
            try {
                await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
                alert('Layout JSON copied to clipboard');
            } catch (err) {
                console.log('Layout:', layout);
                alert('Layout logged to console (clipboard not available)');
            }
        };
        console.log('copyLayoutBtn attached');
    }
    
    if (fontIncBtn) {
        fontIncBtn.onclick = function(e) {
            e.preventDefault();
            adjustFontSize(2);
        };
        console.log('fontIncBtn attached');
    }
    
    if (fontDecBtn) {
        fontDecBtn.onclick = function(e) {
            e.preventDefault();
            adjustFontSize(-2);
        };
        console.log('fontDecBtn attached');
    }

    if (photoAdjustBtn) {
        photoAdjustBtn.onclick = function(e) {
            e.preventDefault();
            startPhotoAdjustMode();
        };
    }
    if (photoSaveBtn) {
        photoSaveBtn.onclick = function(e) {
            e.preventDefault();
            savePhotoAdjustment();
        };
    }
    if (photoCancelBtn) {
        photoCancelBtn.onclick = function(e) {
            e.preventDefault();
            cancelPhotoAdjustment();
        };
    }
    // Box controls
    if (boxAdjustBtn) {
        boxAdjustBtn.onclick = function(e) {
            e.preventDefault();
            startPhotoBoxAdjustMode();
        };
    }
    if (boxSaveBtn) {
        boxSaveBtn.onclick = function(e) {
            e.preventDefault();
            savePhotoBoxAdjustment();
        };
    }
    if (boxCancelBtn) {
        boxCancelBtn.onclick = function(e) {
            e.preventDefault();
            cancelPhotoBoxAdjustment();
        };
    }
}

// Call setup after a short delay to ensure DOM is ready
setTimeout(setupEditorButtons, 100);

function adjustFontSize(delta) {
    if (!selectedKey) return;
    const t = layout[selectedKey];
    if (!t || (selectedKey === 'photo' || selectedKey === 'qr')) return;
    t.fontSize = Math.max(8, Math.min(96, (t.fontSize || 24) + delta));
    window.renderIDCard();
}

function pointInRect(x, y, rect) {
    return x >= rect.x && y >= rect.y && x <= rect.x + rect.w && y <= rect.y + rect.h;
}

function measureItemRect(key) {
    // approximate rect for hit testing
    if (key === 'photo') {
        const { x, y, width, height } = layout.photo; return { x, y, w: width, h: height };
    }
    if (key === 'qr') {
        const { x, y, size } = layout.qr; return { x, y, w: size, h: size };
    }
    if (key === 'id') {
        // Measure both "STUDENT ID:" label and number together
        ctx.font = `bold ${layout.id.fontSize}px Inter, Arial, sans-serif`;
        const labelText = 'STUDENT ID: ';
        const idValue = studentIdInput.value || '1328';
        const fullText = labelText + idValue;
        const w = ctx.measureText(fullText).width;
        return { x: layout.id.x, y: layout.id.y - layout.id.fontSize, w, h: layout.id.fontSize * 1.4 };
    }
    const obj = layout[key];
    const sample = {
        name: (studentNameInput.value || 'NEBYAT LEGESSE NAMARO').toUpperCase(),
        phone: (phoneNumberInput.value || '0907663920'),
        age: (ageInput.value || '15'),
        sex: (sexInput.value || 'M').toUpperCase(),
        grade: (gradeInput.value || '9D').toUpperCase()
    }[key];
    ctx.font = `bold ${obj ? obj && layout[key].fontSize : 24}px Inter, Arial, sans-serif`;
    const w = ctx.measureText(sample || 'TEXT').width;
    return { x: obj ? layout[key].x : 0, y: (obj ? layout[key].y : 0) - layout[key].fontSize, w, h: layout[key].fontSize * 1.4 };
}

canvas.addEventListener('mousedown', (e) => {
    // Photo box adjust mode
    if (window.photoBoxAdjust.active) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left; const my = e.clientY - rect.top;
        const r = layout.photo;
        const handles = getBoxHandles(r);
        let hit = hitTestHandle(mx, my, handles);
        if (!hit) {
            // if inside rect, enable move
            if (mx >= r.x && mx <= r.x + r.width && my >= r.y && my <= r.y + r.height) {
                hit = 'move';
            }
        }
        if (hit) {
            window.photoBoxAdjust.dragging = true;
            window.photoBoxAdjust.dragHandle = hit;
            window.photoBoxAdjust.startRect = { ...r };
            window.photoBoxAdjust.lastX = mx;
            window.photoBoxAdjust.lastY = my;
            overlayCanvas.style.display = 'block';
            canvas.style.cursor = 'grabbing';
        }
        return;
    }
    // Auto-activate photo adjust when clicking inside photo box
    {
        const pb = getSafePhotoRect();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left; const my = e.clientY - rect.top;
        if ((window.studentPhoto || window.photoAdjust.image) && mx >= pb.x && mx <= pb.x + pb.width && my >= pb.y && my <= pb.y + pb.height) {
            if (!window.photoAdjust.image && window.studentPhoto) {
                window.photoAdjust.image = window.studentPhoto;
                initPhotoAdjustDefaults(window.photoAdjust.image);
            }
            window.photoAdjust.active = true;
            window.photoAdjust.dragging = true;
            window.photoAdjust.startX = mx;
            window.photoAdjust.startY = my;
            canvas.style.cursor = 'grabbing';
            return;
        }
    }
    if (!editMode) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // iterate in reverse order for topmost selection
    for (let i = draggableItems.length - 1; i >= 0; i--) {
        const key = draggableItems[i];
        const r = measureItemRect(key);
        if (pointInRect(x, y, r)) {
            draggingKey = key;
            isDragging = true;
            setSelected(key);
            const currentX = key === 'photo' ? layout.photo.x : key === 'qr' ? layout.qr.x : layout[key].x;
            const currentY = key === 'photo' ? layout.photo.y : key === 'qr' ? layout.qr.y : layout[key].y;
            dragOffset.x = x - currentX;
            dragOffset.y = y - currentY;
            dragStartPos.x = currentX;
            dragStartPos.y = currentY;
            canvas.style.cursor = 'grabbing';
            overlayCanvas.style.display = 'block';
            break;
        }
    }
});

function updateDragPosition(mouseX, mouseY) {
    if (!isDragging || !draggingKey) return;
    
    const newX = mouseX - dragOffset.x;
    const newY = mouseY - dragOffset.y;
    
    // Update layout immediately
    if (draggingKey === 'photo') {
        layout.photo.x = newX;
        layout.photo.y = newY;
    } else if (draggingKey === 'qr') {
        layout.qr.x = newX;
        layout.qr.y = newY;
    } else if (draggingKey === 'id') {
        layout.id.x = newX;
        layout.id.y = newY;
    } else {
        layout[draggingKey].x = newX;
        layout[draggingKey].y = newY;
    }
    
    // Render directly on overlay - no throttling
    renderDragOverlay();
}

function renderDragOverlay() {
    // Clear overlay
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    
    // Draw semi-transparent guide
    overlayCtx.strokeStyle = '#7c3aed';
    overlayCtx.lineWidth = 2;
    overlayCtx.setLineDash([5, 5]);
    
    if (draggingKey === 'photo') {
        overlayCtx.strokeRect(layout.photo.x, layout.photo.y, layout.photo.width, layout.photo.height);
    } else if (draggingKey === 'qr') {
        overlayCtx.strokeRect(layout.qr.x, layout.qr.y, layout.qr.size, layout.qr.size);
    } else if (window.photoBoxAdjust.active) {
        const r = layout.photo;
        overlayCtx.strokeRect(r.x, r.y, r.width, r.height);
        drawBoxHandles(r);
    } else {
        const r = measureItemRect(draggingKey);
        overlayCtx.strokeRect(r.x, r.y, r.w, r.h);
    }
    
    // Show crosshair at mouse position
    overlayCtx.setLineDash([]);
    const centerX = draggingKey === 'photo' ? layout.photo.x + layout.photo.width/2 : 
                    draggingKey === 'qr' ? layout.qr.x + layout.qr.size/2 : layout[draggingKey].x;
    const centerY = draggingKey === 'photo' ? layout.photo.y + layout.photo.height/2 : 
                    draggingKey === 'qr' ? layout.qr.y + layout.qr.size/2 : layout[draggingKey].y;
    
    overlayCtx.strokeStyle = '#7c3aed';
    overlayCtx.beginPath();
    overlayCtx.moveTo(centerX, 0);
    overlayCtx.lineTo(centerX, canvas.height);
    overlayCtx.moveTo(0, centerY);
    overlayCtx.lineTo(canvas.width, centerY);
    overlayCtx.stroke();
}

function drawBoxHandles(rect) {
    const radius = 8;
    const points = [
        { x: rect.x, y: rect.y }, // tl
        { x: rect.x + rect.width, y: rect.y }, // tr
        { x: rect.x, y: rect.y + rect.height }, // bl
        { x: rect.x + rect.width, y: rect.y + rect.height } // br
    ];
    overlayCtx.setLineDash([]);
    overlayCtx.fillStyle = '#7c3aed';
    for (const p of points) {
        overlayCtx.beginPath();
        overlayCtx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        overlayCtx.fill();
    }
}

canvas.addEventListener('mousemove', (e) => {
    if (window.photoBoxAdjust.active) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left; const my = e.clientY - rect.top;
        if (window.photoBoxAdjust.dragging) {
            if (window.photoBoxAdjust.dragHandle === 'move') {
                const dx = mx - window.photoBoxAdjust.lastX;
                const dy = my - window.photoBoxAdjust.lastY;
                const r = layout.photo;
                r.x = Math.max(0, Math.min(canvas.width - r.width, r.x + dx));
                r.y = Math.max(0, Math.min(canvas.height - r.height, r.y + dy));
                window.photoBoxAdjust.lastX = mx;
                window.photoBoxAdjust.lastY = my;
            } else {
                updateBoxByHandle(mx, my);
            }
            renderDragOverlay();
            window.renderIDCard();
        } else {
            canvas.style.cursor = 'crosshair';
        }
        return;
    }
    if (window.photoAdjust.active) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        if (window.photoAdjust.dragging) {
            window.photoAdjust.offsetX += mx - window.photoAdjust.startX;
            window.photoAdjust.offsetY += my - window.photoAdjust.startY;
            window.photoAdjust.startX = mx;
            window.photoAdjust.startY = my;
            clampPhotoOffsets();
            window.renderIDCard();
        } else {
            canvas.style.cursor = 'grab';
        }
        return;
    }
    if (!editMode) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    if (isDragging && draggingKey) {
        // Smooth real-time update with no throttling
        updateDragPosition(mouseX, mouseY);
        window.renderIDCard();
    } else {
        // Show cursor feedback when hovering
        let hovering = false;
        for (let i = draggableItems.length - 1; i >= 0; i--) {
            const r = measureItemRect(draggableItems[i]);
            if (pointInRect(mouseX, mouseY, r)) {
                hovering = true;
                break;
            }
        }
        canvas.style.cursor = hovering ? 'grab' : 'move';
    }
});

window.addEventListener('mouseup', () => {
    if (window.photoBoxAdjust.active) {
        window.photoBoxAdjust.dragging = false;
        overlayCanvas.style.display = 'none';
        canvas.style.cursor = 'default';
        return;
    }
    if (window.photoAdjust.active) {
        window.photoAdjust.dragging = false;
        canvas.style.cursor = 'move';
        return;
    }
    if (!editMode || !draggingKey) return;
    
    isDragging = false;
    canvas.style.cursor = editMode ? 'move' : 'default';
    overlayCanvas.style.display = 'none';
    
    if (draggingKey) {
        // Final render on main canvas
        window.renderIDCard();
        draggingKey = null;
        saveLayout();
        console.log('Saved layout:', layout);
    }
});

// Keyboard fine-tune
document.addEventListener('keydown', (e) => {
    if (window.photoAdjust.active) {
        if (e.key === '+' || e.key === '=') { window.photoAdjust.scale = Math.min(5, window.photoAdjust.scale + 0.05); window.renderIDCard(); e.preventDefault(); }
        if (e.key === '-') { window.photoAdjust.scale = Math.max(0.2, window.photoAdjust.scale - 0.05); window.renderIDCard(); e.preventDefault(); }
        return;
    }
    if (window.photoBoxAdjust.active) {
        const step = e.shiftKey ? 10 : 2;
        if (e.key === 'Escape') { cancelPhotoBoxAdjustment(); }
        const r = layout.photo;
        if (e.key === 'ArrowLeft') r.x -= step;
        else if (e.key === 'ArrowRight') r.x += step;
        else if (e.key === 'ArrowUp') r.y -= step;
        else if (e.key === 'ArrowDown') r.y += step;
        else return;
        e.preventDefault();
        renderDragOverlay();
        window.renderIDCard();
        return;
    }
    if (!editMode || !selectedKey) return;
    const step = e.shiftKey ? 10 : 1;
    const target = selectedKey === 'photo' ? layout.photo : selectedKey === 'qr' ? layout.qr : layout[selectedKey];
    if (!target) return;
    if (e.key === 'ArrowLeft') target.x -= step;
    else if (e.key === 'ArrowRight') target.x += step;
    else if (e.key === 'ArrowUp') target.y -= step;
    else if (e.key === 'ArrowDown') target.y += step;
    else if ((e.key === '+' || e.key === '=') && selectedKey !== 'photo' && selectedKey !== 'qr') target.fontSize = Math.min(96, (target.fontSize || 24) + 1);
    else if (e.key === '-' && selectedKey !== 'photo' && selectedKey !== 'qr') target.fontSize = Math.max(8, (target.fontSize || 24) - 1);
    else return;
    e.preventDefault();
    saveLayout();
    window.renderIDCard();
});


// Photo adjust helpers
function initPhotoAdjustDefaults(baseImage) {
    const { width, height } = baseImage;
    const { width: bw, height: bh } = layout.photo;
    const boxAspect = bw / bh;
    const imgAspect = width / height;
    if (imgAspect > boxAspect) {
        window.photoAdjust.scale = bh / height;
    } else {
        window.photoAdjust.scale = bw / width;
    }
    const drawW = width * window.photoAdjust.scale;
    const drawH = height * window.photoAdjust.scale;
    window.photoAdjust.offsetX = (bw - drawW) / 2;
    window.photoAdjust.offsetY = (bh - drawH) / 2;
}

function startPhotoAdjustMode() {
    if (!window.studentPhoto && !(window.cropperState && window.cropperState.originalImage)) {
        alert('Upload a photo first');
        return;
    }
    const base = (window.cropperState && window.cropperState.originalImage) ? window.cropperState.originalImage : window.studentPhoto;
    window.photoAdjust.image = base;
    initPhotoAdjustDefaults(base);
    window.photoAdjust.active = true;
    editMode = false;
    if (toggleEditBtn) toggleEditBtn.textContent = 'Enable Edit';
    if (photoSaveBtn) photoSaveBtn.style.display = '';
    if (photoCancelBtn) photoCancelBtn.style.display = '';
    canvas.style.cursor = 'grab';
    window.renderIDCard();
}

function savePhotoAdjustment() {
    const { x: px, y: py, width: bw, height: bh } = getSafePhotoRect();
    const off = document.createElement('canvas');
    off.width = bw; off.height = bh;
    const octx = off.getContext('2d');
    const img = window.photoAdjust.image;
    const drawW = img.width * window.photoAdjust.scale;
    const drawH = img.height * window.photoAdjust.scale;
    octx.drawImage(img, window.photoAdjust.offsetX, window.photoAdjust.offsetY, drawW, drawH);
    const url = off.toDataURL('image/png');
    const outImg = new Image();
    outImg.onload = function() {
        window.studentPhoto = outImg;
        window.photoAdjust.active = false;
        if (photoSaveBtn) photoSaveBtn.style.display = 'none';
        if (photoCancelBtn) photoCancelBtn.style.display = 'none';
        window.renderIDCard();
    };
    outImg.src = url;
}

function cancelPhotoAdjustment() {
    window.photoAdjust.active = false;
    if (photoSaveBtn) photoSaveBtn.style.display = 'none';
    if (photoCancelBtn) photoCancelBtn.style.display = 'none';
    canvas.style.cursor = 'default';
    window.renderIDCard();
}

// Mouse wheel zoom during photo adjust
canvas.addEventListener('wheel', (e) => {
    // Allow zoom whenever mouse over photo box and photo exists
    const pb = getSafePhotoRect();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left; const my = e.clientY - rect.top;
    if (!(window.photoAdjust.image || window.studentPhoto)) return;
    if (!(mx >= pb.x && mx <= pb.x + pb.width && my >= pb.y && my <= pb.y + pb.height)) return;
    if (!window.photoAdjust.image && window.studentPhoto) {
        window.photoAdjust.image = window.studentPhoto;
        initPhotoAdjustDefaults(window.photoAdjust.image);
    }
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    const before = window.photoAdjust.scale;
    window.photoAdjust.scale = Math.max(0.2, Math.min(5, window.photoAdjust.scale + delta));
    clampPhotoOffsets();
    if (before !== window.photoAdjust.scale) window.renderIDCard();
}, { passive: false });

// Photo box utilities
function getBoxHandles(r) {
    const radius = 10;
    return {
        tl: { x: r.x, y: r.y, r: radius },
        tr: { x: r.x + r.width, y: r.y, r: radius },
        bl: { x: r.x, y: r.y + r.height, r: radius },
        br: { x: r.x + r.width, y: r.y + r.height, r: radius }
    };
}
function hitTestHandle(mx, my, handles) {
    for (const key of ['tl','tr','bl','br']) {
        const h = handles[key];
        const dx = mx - h.x; const dy = my - h.y;
        if (dx*dx + dy*dy <= h.r*h.r) return key;
    }
    return null;
}
function startPhotoBoxAdjustMode() {
    window.photoBoxAdjust.active = true;
    window.photoBoxAdjust.dragging = false;
    window.photoBoxAdjust.dragHandle = null;
    window.photoBoxAdjust.startRect = { ...layout.photo };
    if (boxSaveBtn) boxSaveBtn.style.display = '';
    if (boxCancelBtn) boxCancelBtn.style.display = '';
    editMode = false;
    if (toggleEditBtn) toggleEditBtn.textContent = 'Enable Edit';
    overlayCanvas.style.display = 'block';
    renderDragOverlay();
}
function savePhotoBoxAdjustment() {
    window.photoBoxAdjust.active = false;
    if (boxSaveBtn) boxSaveBtn.style.display = 'none';
    if (boxCancelBtn) boxCancelBtn.style.display = 'none';
    saveLayout();
    window.renderIDCard();
}
function cancelPhotoBoxAdjustment() {
    if (window.photoBoxAdjust.startRect) layout.photo = { ...window.photoBoxAdjust.startRect };
    window.photoBoxAdjust.active = false;
    if (boxSaveBtn) boxSaveBtn.style.display = 'none';
    if (boxCancelBtn) boxCancelBtn.style.display = 'none';
    window.renderIDCard();
}
function updateBoxByHandle(mx, my) {
    const r = layout.photo;
    const minW = 60, minH = 60;
    const handle = window.photoBoxAdjust.dragHandle;
    if (!handle) return;
    if (handle === 'tl') {
        const newX = Math.min(r.x + r.width - minW, Math.max(0, mx));
        const newY = Math.min(r.y + r.height - minH, Math.max(0, my));
        r.width = r.x + r.width - newX; r.height = r.y + r.height - newY; r.x = newX; r.y = newY;
    } else if (handle === 'tr') {
        const newX2 = Math.max(r.x + minW, Math.min(canvas.width, mx));
        const newY = Math.min(r.y + r.height - minH, Math.max(0, my));
        r.width = newX2 - r.x; r.height = r.y + r.height - newY; r.y = newY;
    } else if (handle === 'bl') {
        const newX = Math.min(r.x + r.width - minW, Math.max(0, mx));
        const newY2 = Math.max(r.y + minH, Math.min(canvas.height, my));
        r.width = r.x + r.width - newX; r.height = newY2 - r.y; r.x = newX;
    } else if (handle === 'br') {
        const newX2 = Math.max(r.x + minW, Math.min(canvas.width, mx));
        const newY2 = Math.max(r.y + minH, Math.min(canvas.height, my));
        r.width = newX2 - r.x; r.height = newY2 - r.y;
    }
}

// -----------------
// CSV BULK GENERATION
// -----------------
function parseCSV(text) {
    const rows = [];
    let i = 0, field = '', row = [], inQuotes = false;
    function pushField() { row.push(field); field = ''; }
    function pushRow() { rows.push(row); row = []; }
    while (i < text.length) {
        const c = text[i++];
        if (inQuotes) {
            if (c === '"') {
                if (text[i] === '"') { field += '"'; i++; }
                else { inQuotes = false; }
            } else field += c;
        } else {
            if (c === '"') inQuotes = true;
            else if (c === ',') pushField();
            else if (c === '\n') { pushField(); pushRow(); }
            else if (c === '\r') { /* ignore */ }
            else field += c;
        }
    }
    if (field.length || row.length) { pushField(); pushRow(); }
    // Trim trailing empty rows
    while (rows.length && rows[rows.length-1].every(v => v.trim() === '')) rows.pop();
    if (!rows.length) return [];
    const header = rows[0].map(h => h.trim().toLowerCase());
    const data = rows.slice(1).map(r => {
        const obj = {};
        header.forEach((h, idx) => obj[h] = (r[idx] || '').trim());
        return obj;
    });
    return data;
}

function getCsvValue(obj, keys) {
    for (const k of keys) {
        if (k in obj && obj[k] !== '') return obj[k];
    }
    return '';
}

async function generateQRCodeDataURLFor(data) {
    return new Promise((resolve) => {
        const qrData = JSON.stringify({
            id: data.id || 'ID',
            name: data.name || 'NAME',
            phone: data.phone || '',
            age: data.age || '',
            sex: data.sex || '',
            grade: data.grade || ''
        });
        const tempDiv = document.createElement('div');
        tempDiv.style.display = 'none';
        document.body.appendChild(tempDiv);
        const qr = new QRCode(tempDiv, { text: qrData, width: 256, height: 256, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
        setTimeout(() => {
            const qrCanvas = tempDiv.querySelector('canvas');
            if (qrCanvas) {
                const dataURL = qrCanvas.toDataURL('image/png');
                document.body.removeChild(tempDiv);
                resolve(dataURL);
            } else { document.body.removeChild(tempDiv); resolve(null); }
        }, 80);
    });
}

async function renderCardToCanvas(canvasEl, data, photoImg) {
    const ctx2 = canvasEl.getContext('2d');
    ctx2.clearRect(0,0,canvasEl.width, canvasEl.height);
    if (!templateImage) return;
    ctx2.drawImage(templateImage, 0, 0, canvasEl.width, canvasEl.height);
    // photo
    const pb = { ...layout.photo, x: defaultLayout.photo.x, y: defaultLayout.photo.y, width: defaultLayout.photo.width, height: defaultLayout.photo.height };
    if (photoImg) {
        ctx2.save();
        ctx2.beginPath(); ctx2.rect(pb.x, pb.y, pb.width, pb.height); ctx2.clip();
        // cover-fit
        const imgAspect = photoImg.width / photoImg.height;
        const boxAspect = pb.width / pb.height;
        let drawW, drawH, dx, dy;
        if (imgAspect > boxAspect) { drawH = pb.height; drawW = photoImg.width * (pb.height / photoImg.height); dx = pb.x + (pb.width - drawW) / 2; dy = pb.y; }
        else { drawW = pb.width; drawH = photoImg.height * (pb.width / photoImg.width); dx = pb.x; dy = pb.y + (pb.height - drawH) / 2; }
        ctx2.drawImage(photoImg, dx, dy, drawW, drawH);
        ctx2.restore();
    }
    // qr
    const qrUrl = await generateQRCodeDataURLFor(data);
    if (qrUrl) { const q = new Image(); await new Promise(res=>{ q.onload = res; q.src = qrUrl; }); ctx2.drawImage(q, layout.qr.x, layout.qr.y, layout.qr.size, layout.qr.size); }
    // texts
    ctx2.textBaseline = 'top';
    ctx2.fillStyle = '#ffffff'; ctx2.textAlign = 'left'; ctx2.font = `bold ${layout.id.fontSize}px Inter, Arial, sans-serif`;
    ctx2.fillText('STUDENT ID: ', layout.id.x, layout.id.y);
    const idLabelWidth = ctx2.measureText('STUDENT ID: ').width;
    ctx2.fillText(data.id || '', layout.id.x + idLabelWidth, layout.id.y);
    ctx2.fillStyle = '#7c3aed'; ctx2.font = `bold ${layout.name.fontSize}px Inter, Arial, sans-serif`;
    ctx2.fillText((data.name || '').toUpperCase(), layout.name.x, layout.name.y);
    ctx2.font = `bold ${layout.phone.fontSize}px Inter, Arial, sans-serif`;
    ctx2.fillText(data.phone || '', layout.phone.x, layout.phone.y);
    ctx2.font = `bold ${layout.age.fontSize}px Inter, Arial, sans-serif`;
    ctx2.fillText(data.age || '', layout.age.x, layout.age.y);
    ctx2.font = `bold ${layout.sex.fontSize}px Inter, Arial, sans-serif`;
    ctx2.fillText((data.sex || '').toUpperCase(), layout.sex.x, layout.sex.y);
    ctx2.font = `bold ${layout.grade.fontSize}px Inter, Arial, sans-serif`;
    ctx2.fillText((data.grade || '').toUpperCase(), layout.grade.x, layout.grade.y);
}

async function generateFromCsvFile(file) {
    const text = await file.text();
    const rows = parseCSV(text);
    if (!rows.length) { alert('CSV appears empty.'); return; }
    if (bulkContainer) bulkContainer.innerHTML = '';
    for (let idx = 0; idx < rows.length; idx++) {
        const r = rows[idx];
        const fullName = getCsvValue(r, ['name','student name','fullname','full name']);
        const first = getCsvValue(r, ['first name','firstname','first']);
        const middle = getCsvValue(r, ['middle name','middlename','middle']);
        const last = getCsvValue(r, ['last name','lastname','last']);
        const gender = getCsvValue(r, ['gender','sex']);
        const mobile = getCsvValue(r, ['mobile number','mobile','phone','phone number']);
        const idnum = getCsvValue(r, ['id number','id','student id','student id number']);
        const grade = getCsvValue(r, ['grade']);
        const age = getCsvValue(r, ['age']);
        const studentName = (fullName && fullName.length ? fullName : [first, middle, last].filter(Boolean).join(' '));

        const block = document.createElement('div');
        block.style.border = '1px solid #e5e7eb';
        block.style.borderRadius = '10px';
        block.style.padding = '16px';
        block.style.background = '#fff';
        block.style.boxShadow = '0 1px 3px rgba(0,0,0,0.06)';

        const form = document.createElement('div');
        form.style.display = 'grid'; form.style.gridTemplateColumns = 'repeat(auto-fit, minmax(180px, 1fr))'; form.style.gap = '10px';
        const makeInput = (label, value, id) => {
            const w = document.createElement('div');
            const l = document.createElement('label'); l.textContent = label; l.style.fontSize='12px'; l.style.color='#6b7280'; l.style.display='block';
            const i = document.createElement('input'); i.type='text'; i.value = value || ''; i.style.padding='10px'; i.style.border='1px solid #e5e7eb'; i.style.borderRadius='6px'; i.dataset.field = id;
            w.appendChild(l); w.appendChild(i); return { wrap:w, input:i };
        };
        const fields = {
            name: makeInput('Student Name', studentName, 'name'),
            phone: makeInput('Phone Number', mobile, 'phone'),
            age: makeInput('Age', age, 'age'),
            sex: makeInput('Sex', (gender||'').toUpperCase().startsWith('F')?'F':'M', 'sex'),
            grade: makeInput('Grade', grade, 'grade'),
            id: makeInput('Student ID', idnum, 'id')
        };
        Object.values(fields).forEach(f => form.appendChild(f.wrap));
        const photoWrap = document.createElement('div');
        const lph = document.createElement('label'); lph.textContent = 'Photo'; lph.style.fontSize='12px'; lph.style.color='#6b7280'; lph.style.display='block';
        const photoInput = document.createElement('input'); photoInput.type='file'; photoInput.accept='image/*'; photoWrap.appendChild(lph); photoWrap.appendChild(photoInput);
        form.appendChild(photoWrap);

        const canvasRow = document.createElement('canvas'); canvasRow.width = canvas.width; canvasRow.height = canvas.height; canvasRow.style.display='block'; canvasRow.style.marginTop='10px'; canvasRow.style.borderRadius='12px'; canvasRow.style.boxShadow='0 2px 8px rgba(0,0,0,0.08)';
        const rowBtnBar = document.createElement('div'); rowBtnBar.style.display='flex'; rowBtnBar.style.justifyContent='flex-end'; rowBtnBar.style.gap='8px'; rowBtnBar.style.marginTop='8px';
        const rowDownloadBtn = document.createElement('button'); rowDownloadBtn.className='download-btn'; rowDownloadBtn.textContent='Download'; rowDownloadBtn.style.padding='8px 16px'; rowDownloadBtn.style.fontSize='14px';

        rowBtnBar.appendChild(rowDownloadBtn);
        block.appendChild(form); block.appendChild(canvasRow); block.appendChild(rowBtnBar); bulkContainer.appendChild(block);

        const data = { name: fields.name.input.value, phone: fields.phone.input.value, age: fields.age.input.value, sex: fields.sex.input.value, grade: fields.grade.input.value, id: fields.id.input.value };
        let localPhoto = null;

        const reRender = () => renderCardToCanvas(canvasRow, { ...data }, localPhoto);
        Object.values(fields).forEach(({input}) => input.addEventListener('input', () => { data[input.dataset.field] = input.value; reRender(); }));
        photoInput.addEventListener('change', e => {
            const fileP = e.target.files && e.target.files[0]; if (!fileP) return;
            const r2 = new FileReader(); r2.onload = ev => { const im = new Image(); im.onload = ()=>{ localPhoto = im; reRender(); }; im.src = ev.target.result; }; r2.readAsDataURL(fileP);
        });
        rowDownloadBtn.addEventListener('click', () => {
            const nameSafe = (data.id || data.name || `card_${idx+1}`).replace(/[^a-z0-9_-]+/gi,'_');
            canvasRow.toBlob(blob => {
                const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `id-${nameSafe}.png`; document.body.appendChild(a); a.click(); a.remove();
            }, 'image/png');
        });

        await reRender();
    }
    // Bottom Download All button
    if (bulkContainer) {
        const oldBar = document.getElementById('bulkDownloadBar'); if (oldBar) oldBar.remove();
        const bar = document.createElement('div'); bar.id='bulkDownloadBar'; bar.style.display='flex'; bar.style.justifyContent='center'; bar.style.margin='20px 0';
        const allBtn = document.createElement('button'); allBtn.className='download-btn'; allBtn.textContent='Download All';
        allBtn.addEventListener('click', async () => {
            const canvases = bulkContainer.querySelectorAll('canvas');
            let i = 0;
            for (const c of canvases) {
                await new Promise(res => {
                    c.toBlob(blob => { const a = document.createElement('a'); const name = `id-${i+1}.png`; a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(res, 50); }, 'image/png');
                });
                i++;
            }
        });
        bar.appendChild(allBtn); bulkContainer.appendChild(bar);
    }
}

if (csvGenerateBtn) {
    csvGenerateBtn.addEventListener('click', () => {
        if (!csvInput || !csvInput.files || !csvInput.files[0]) { alert('Please choose a CSV file first.'); return; }
        generateFromCsvFile(csvInput.files[0]);
    });
}
