// Image Cropper Module
const cropperModal = document.getElementById('cropperModal');
const cropperCanvas = document.getElementById('cropperCanvas');
const cropperCtx = cropperCanvas ? cropperCanvas.getContext('2d') : null;
const zoomSlider = document.getElementById('zoomSlider');
const zoomValue = document.getElementById('zoomValue');
const cropApplyBtn = document.getElementById('cropApplyBtn');
const cropCancelBtn = document.getElementById('cropCancelBtn');

// Get cropper state from global
const cropperState = window.cropperState;

// Photo box dimensions from layout (exact size - DO NOT CHANGE)
// These must match the photo box in the template exactly
const PHOTO_BOX = {
    width: 299,  // Exact width of photo box in template
    height: 335  // Exact height of photo box in template
};

function openCropper(imageFile) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            cropperState.originalImage = img;
            initializeCropper();
            cropperModal.style.display = 'block';
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(imageFile);
}

function initializeCropper() {
    // Set canvas to exact photo box dimensions
    cropperCanvas.width = PHOTO_BOX.width;
    cropperCanvas.height = PHOTO_BOX.height;
    
    // Reset crop state
    cropperState.zoom = 1;
    cropperState.offsetX = 0;
    cropperState.offsetY = 0;
    cropperState.isDragging = false;
    
    zoomSlider.value = 100;
    zoomValue.textContent = '100%';
    
    // Center the image initially
    centerImage();
    renderCropper();
}

function centerImage() {
    const img = cropperState.originalImage;
    const canvasAspect = PHOTO_BOX.width / PHOTO_BOX.height;
    const imgAspect = img.width / img.height;
    
    // Calculate initial zoom to fill the box (like object-fit: cover)
    if (imgAspect > canvasAspect) {
        // Image is wider - fit to height
        cropperState.zoom = PHOTO_BOX.height / img.height;
    } else {
        // Image is taller - fit to width
        cropperState.zoom = PHOTO_BOX.width / img.width;
    }
    
    // Center the image
    const scaledWidth = img.width * cropperState.zoom;
    const scaledHeight = img.height * cropperState.zoom;
    cropperState.offsetX = (PHOTO_BOX.width - scaledWidth) / 2;
    cropperState.offsetY = (PHOTO_BOX.height - scaledHeight) / 2;
    
    // Update zoom slider
    const zoomPercent = Math.round(cropperState.zoom * 100);
    zoomSlider.value = zoomPercent;
    zoomSlider.min = Math.round(cropperState.zoom * 100);
    zoomValue.textContent = zoomPercent + '%';
}

function renderCropper() {
    const img = cropperState.originalImage;
    if (!img) return;
    
    // Clear canvas
    cropperCtx.clearRect(0, 0, cropperCanvas.width, cropperCanvas.height);
    
    // Fill with light background
    cropperCtx.fillStyle = '#f3f4f6';
    cropperCtx.fillRect(0, 0, cropperCanvas.width, cropperCanvas.height);
    
    // Save context for clipping
    cropperCtx.save();
    
    // Clip to canvas bounds (no overflow)
    cropperCtx.beginPath();
    cropperCtx.rect(0, 0, PHOTO_BOX.width, PHOTO_BOX.height);
    cropperCtx.clip();
    
    // Draw image
    const scaledWidth = img.width * cropperState.zoom;
    const scaledHeight = img.height * cropperState.zoom;
    cropperCtx.drawImage(
        img,
        cropperState.offsetX,
        cropperState.offsetY,
        scaledWidth,
        scaledHeight
    );
    
    cropperCtx.restore();
    
    // Draw border overlay
    cropperCtx.strokeStyle = '#7c3aed';
    cropperCtx.lineWidth = 2;
    cropperCtx.strokeRect(0, 0, PHOTO_BOX.width, PHOTO_BOX.height);
}

// Zoom slider handler
zoomSlider.addEventListener('input', function() {
    const zoomPercent = parseInt(this.value);
    const oldZoom = cropperState.zoom;
    cropperState.zoom = zoomPercent / 100;
    
    // Adjust offset to zoom from center
    const centerX = PHOTO_BOX.width / 2;
    const centerY = PHOTO_BOX.height / 2;
    const zoomRatio = cropperState.zoom / oldZoom;
    
    cropperState.offsetX = centerX - (centerX - cropperState.offsetX) * zoomRatio;
    cropperState.offsetY = centerY - (centerY - cropperState.offsetY) * zoomRatio;
    
    zoomValue.textContent = zoomPercent + '%';
    renderCropper();
});

// Mouse drag handlers
cropperCanvas.addEventListener('mousedown', function(e) {
    cropperState.isDragging = true;
    const rect = cropperCanvas.getBoundingClientRect();
    cropperState.dragStartX = e.clientX - rect.left;
    cropperState.dragStartY = e.clientY - rect.top;
    cropperCanvas.style.cursor = 'grabbing';
});

cropperCanvas.addEventListener('mousemove', function(e) {
    if (!cropperState.isDragging) return;
    
    const rect = cropperCanvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const deltaX = mouseX - cropperState.dragStartX;
    const deltaY = mouseY - cropperState.dragStartY;
    
    cropperState.offsetX += deltaX;
    cropperState.offsetY += deltaY;
    
    cropperState.dragStartX = mouseX;
    cropperState.dragStartY = mouseY;
    
    renderCropper();
});

window.addEventListener('mouseup', function() {
    if (cropperState.isDragging) {
        cropperState.isDragging = false;
        cropperCanvas.style.cursor = 'move';
    }
});

// Apply crop button
if (cropApplyBtn) {
    cropApplyBtn.addEventListener('click', function() {
        if (!cropperState || !cropperState.originalImage) {
            alert('No image loaded');
            return;
        }
        
        // Create a new canvas with exact photo box dimensions
        const resultCanvas = document.createElement('canvas');
        resultCanvas.width = PHOTO_BOX.width;
        resultCanvas.height = PHOTO_BOX.height;
        const resultCtx = resultCanvas.getContext('2d');
        
        // Draw the cropped image (exact fit, no overflow)
        const img = cropperState.originalImage;
        const scaledWidth = img.width * cropperState.zoom;
        const scaledHeight = img.height * cropperState.zoom;
        
        resultCtx.drawImage(
            img,
            cropperState.offsetX,
            cropperState.offsetY,
            scaledWidth,
            scaledHeight
        );
        
        // Convert to image and use it
        const dataURL = resultCanvas.toDataURL('image/png');
        console.log('Cropped image data URL created, length:', dataURL.length);
        
        const croppedImage = new Image();
        croppedImage.crossOrigin = 'anonymous';
        croppedImage.onload = function() {
            window.studentPhoto = croppedImage;  // Set global variable
            console.log(`✅ Photo cropped to exact size: ${PHOTO_BOX.width}x${PHOTO_BOX.height}px`);
            console.log('Photo dimensions:', croppedImage.width, 'x', croppedImage.height);
            console.log('Photo complete:', croppedImage.complete);
            console.log('window.studentPhoto set:', window.studentPhoto);
            
            // Call renderIDCard
            if (window.renderIDCard) {
                setTimeout(() => {
                    window.renderIDCard();
                    console.log('✅ ID Card rendered with photo');
                }, 100);
            }
            
            cropperModal.style.display = 'none';
        };
        croppedImage.onerror = function(err) {
            console.error('❌ Error loading cropped image:', err);
        };
        croppedImage.src = dataURL;
    });
}

// Cancel button
if (cropCancelBtn) {
    cropCancelBtn.addEventListener('click', function() {
        cropperModal.style.display = 'none';
        const studentPhotoInput = document.getElementById('studentPhoto');
        if (studentPhotoInput) studentPhotoInput.value = ''; // Clear the file input
    });
}

// Replace the original photo input handler
const photoInput = document.getElementById('studentPhoto');
if (photoInput) {
    photoInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            openCropper(file);
        }
    });
}

