# How to Create a Blank Template

## The Problem You're Experiencing

If you see overlapping text, it means you uploaded a template that **already has student information** on it. The app then draws new text on top, creating the overlap effect.

## What You Need

A **BLANK template** that includes:

### ✅ KEEP in the template:
- Purple header banner with "HAYOOLE EDUCATION PROJECT FURA MODEL ACADEMY"
- Left and right logos in the header
- Purple border around the card
- Background design elements (waves, watermarks)
- Labels like:
  - "Student Name:"
  - "Phone Number:"
  - "Age:"
  - "Sex:"
  - "Grade:"
- Photo frame (empty area for photo)
- Area for QR code
- Purple bar at bottom of photo that says "STUDENT ID: " (but no number)

### ❌ REMOVE from the template:
- The student's photo
- The student's name (NEBYAT LEGESSE NAMARO)
- The phone number (0907663920)
- The age (15)
- The sex (M)
- The grade (9D)
- The ID number (1328)
- The QR code data

## How to Create a Blank Template

### Option 1: Edit in Photoshop/GIMP
1. Open your filled ID card example in an image editor
2. Use the selection tool to select all text fields with student data
3. Delete or cover with background color
4. Keep only the design, labels, and structure
5. Save as PNG

### Option 2: Use the Original Design File
If you have the original design file (PSD, AI, etc.):
1. Open it in your design software
2. Make sure all text layers for student data are empty or hidden
3. Keep only the static elements visible
4. Export as PNG (recommended: 1280x740 pixels)

### Option 3: Recreate Using the Current CSS Design
Since we already built the design with CSS, you could:
1. Take a screenshot of the empty card from the old version
2. Use image editing software to clean up any remaining text
3. Use that as your template

## Testing Your Blank Template

After creating your blank template:

1. Upload it to the app
2. You should see:
   - Empty spaces where student info goes
   - Only the labels and design elements
   - No overlapping text

3. Then upload a student photo and enter information
4. The new information should appear cleanly without overlap

## Alternative: Using Position Adjustment

If you can't create a blank template, you can:

1. Open `template-script.js`
2. Move the text positions to empty areas of your card
3. Adjust X and Y coordinates until they don't overlap

Current positions in the code (around line 154-190):
```javascript
// Student ID: X=253, Y=635
// Student Name: X=420, Y=300
// Phone: X=420, Y=375
// Age: X=420, Y=450
// Sex: X=420, Y=525
// Grade: X=420, Y=600
```

## Need Help?

If you're stuck, you can:
1. Share your template image and I can help edit it
2. Use a graphic design tool like Canva to create a clean template
3. Hire a designer to create a professional blank template








