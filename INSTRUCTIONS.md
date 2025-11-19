# Quick Start Instructions

## How to Use the ID Card Generator

### Method 1: Using Your Template Image

1. **Save your template image**: Right-click on your ID card template and save it to your computer
2. **Open the app**: Go to http://localhost:8000
3. **Upload template**: Click on "Step 1: Upload Template Image" and select your saved template
4. **Upload student photo**: Click "Student Photo" and select the student's photo
5. **Fill in details**: Enter all student information (Name, ID, Phone, Age, Sex, Grade)
6. **Download**: Click "Download ID Card" to save the final card

### Method 2: Creating a Blank Template

If you need to create a template from scratch:

1. Open your design software (Photoshop, Canva, etc.)
2. Create the ID card design with all fixed elements (logos, borders, labels)
3. Leave blank spaces for:
   - Student photo area
   - Student ID number
   - Student name
   - Phone number
   - Age
   - Sex
   - Grade
   - QR code
4. Export as PNG or JPG (recommended: 1280x740 pixels)
5. Use this as your template in the app

## Adjusting Text Positions

If the text doesn't align properly with your template:

1. Open `template-script.js` in a text editor
2. Find the section starting with `// Draw Student ID` (around line 76)
3. Adjust the X and Y coordinates for each field:
   ```javascript
   ctx.fillText(text, X_POSITION, Y_POSITION);
   ```
4. Save the file and refresh your browser

### Position Guide

- **X coordinate**: Horizontal position (left to right)
- **Y coordinate**: Vertical position (top to bottom)
- Increase X to move text right, decrease to move left
- Increase Y to move text down, decrease to move up

## Tips for Best Results

✅ **DO:**
- Use high-resolution photos (at least 500x500 pixels)
- Ensure template and photos are well-lit
- Use clear, readable fonts in your template
- Test with sample data first

❌ **DON'T:**
- Use very low-resolution images
- Overcrowd the template with too much information
- Use extremely small font sizes (they won't be readable)

## Troubleshooting

**Problem**: Text appears in wrong position
- **Solution**: Adjust coordinates in `template-script.js`

**Problem**: Photo doesn't appear
- **Solution**: Ensure photo file is JPG or PNG format

**Problem**: QR code not generating
- **Solution**: Check browser console for errors, ensure QR library is loaded

**Problem**: Download doesn't work
- **Solution**: Try a different browser (Chrome, Firefox recommended)

## Support

For issues or questions, check the README.md file for technical details.








