// Get all form elements
const studentPhotoInput = document.getElementById('studentPhoto');
const studentIdInput = document.getElementById('studentId');
const studentNameInput = document.getElementById('studentName');
const phoneNumberInput = document.getElementById('phoneNumber');
const ageInput = document.getElementById('age');
const sexInput = document.getElementById('sex');
const gradeInput = document.getElementById('grade');

// Get preview elements
const previewPhoto = document.getElementById('previewPhoto');
const photoPlaceholder = document.getElementById('photoPlaceholder');
const previewId = document.getElementById('previewId');
const previewName = document.getElementById('previewName');
const previewPhone = document.getElementById('previewPhone');
const previewAge = document.getElementById('previewAge');
const previewSex = document.getElementById('previewSex');
const previewGrade = document.getElementById('previewGrade');
const qrCodeContainer = document.getElementById('qrCode');
const downloadBtn = document.getElementById('downloadBtn');

let qrCodeInstance = null;

// Initialize with default values
updatePreview();
generateQRCode();

// Handle photo upload
studentPhotoInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            previewPhoto.src = event.target.result;
            previewPhoto.style.display = 'block';
            photoPlaceholder.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
});

// Update preview in real-time
studentIdInput.addEventListener('input', updatePreview);
studentNameInput.addEventListener('input', updatePreview);
phoneNumberInput.addEventListener('input', updatePreview);
ageInput.addEventListener('input', updatePreview);
sexInput.addEventListener('change', updatePreview);
gradeInput.addEventListener('input', updatePreview);

function updatePreview() {
    // Update ID
    previewId.textContent = studentIdInput.value || '1328';
    
    // Update Name
    previewName.textContent = studentNameInput.value.toUpperCase() || 'NEBYAT LEGESSE NAMARO';
    
    // Update Phone
    previewPhone.textContent = phoneNumberInput.value || '0907663920';
    
    // Update Age
    previewAge.textContent = ageInput.value || '15';
    
    // Update Sex
    previewSex.textContent = sexInput.value || 'M';
    
    // Update Grade
    previewGrade.textContent = gradeInput.value.toUpperCase() || '9D';
    
    // Regenerate QR code
    generateQRCode();
}

function generateQRCode() {
    // Clear existing QR code
    qrCodeContainer.innerHTML = '';
    
    // Create QR code data string
    const qrData = JSON.stringify({
        id: studentIdInput.value || '1328',
        name: studentNameInput.value || 'NEBYAT LEGESSE NAMARO',
        phone: phoneNumberInput.value || '0907663920',
        age: ageInput.value || '15',
        sex: sexInput.value || 'M',
        grade: gradeInput.value || '9D'
    });
    
    // Generate QR code
    if (window.QRCode) {
        qrCodeInstance = new QRCode(qrCodeContainer, {
            text: qrData,
            width: 80,
            height: 80,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
    }
}

// Download ID Card as Image
downloadBtn.addEventListener('click', function() {
    const idCard = document.getElementById('idCard');
    
    // Use html2canvas library if available, otherwise show alert
    if (typeof html2canvas !== 'undefined') {
        html2canvas(idCard, {
            scale: 2,
            backgroundColor: null,
            useCORS: true,
            logging: false
        }).then(function(canvas) {
            // Create download link
            const link = document.createElement('a');
            link.download = `student-id-${studentIdInput.value || 'card'}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    } else {
        // Fallback: use browser's print functionality
        alert('Download feature requires html2canvas library. For now, you can right-click on the card and save the image, or use your browser\'s print functionality.');
        
        // Alternative: open print dialog
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Student ID Card</title>
                    <style>
                        body { margin: 0; padding: 20px; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
                        @media print {
                            body { padding: 0; }
                        }
                    </style>
                </head>
                <body>
                    ${idCard.outerHTML}
                    <script>
                        window.onload = function() {
                            window.print();
                        }
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    }
});

// Try to load html2canvas for better download functionality
const html2canvasScript = document.createElement('script');
html2canvasScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
html2canvasScript.onload = function() {
    console.log('html2canvas loaded successfully');
};
document.head.appendChild(html2canvasScript);

