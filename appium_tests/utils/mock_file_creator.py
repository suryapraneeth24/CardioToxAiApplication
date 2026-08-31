import os
import subprocess
from PIL import Image, ImageDraw, ImageFont
from config import MOCK_FILE_DIR, SDK_DIR

# Set up local paths
ADB_PATH = os.path.join(SDK_DIR, "platform-tools", "adb.exe")
if not os.path.exists(ADB_PATH):
    ADB_PATH = "adb" # Fallback to path

def create_mock_image(filename, text_lines):
    """Generates a white PNG image with specific text lines for OCR testing."""
    if not os.path.exists(MOCK_FILE_DIR):
        os.makedirs(MOCK_FILE_DIR)
        
    filepath = os.path.join(MOCK_FILE_DIR, filename)
    
    # Create image canvas
    width, height = 800, 1000
    img = Image.new("RGB", (width, height), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    
    # Draw simple title
    draw.text((50, 50), "CARDIOTOX CLINICAL LAB REPORT", fill=(30, 27, 75))
    draw.line([(50, 80), (750, 80)], fill=(0, 72, 248), width=3)
    
    # Draw clinical values text lines
    y_offset = 120
    for line in text_lines:
        draw.text((50, y_offset), line, fill=(0, 0, 0))
        y_offset += 45
        
    img.save(filepath, "PNG")
    print(f"Generated mock image: {filepath}")
    return filepath

def generate_all_mocks():
    """Generates mock files for each of the 4 report types."""
    reports = {
        "mock_ecg.png": [
            "PATIENT ECG RECORD PROFILE",
            "========================",
            "Heart Rate: 78 bpm",
            "PR Interval: 142 ms",
            "QRS Duration: 95 ms",
            "QT Interval: 410 ms",
            "QTc Bazett: 432 ms",
            "Rhythm: Sinus rhythm with mild tachycardia"
        ],
        "mock_arsenic.png": [
            "TOXICOLOGY BLOOD REPORT",
            "========================",
            "Blood Arsenic: 18.4 ug/L",
            "Urine Arsenic: 42.1 ug/L",
            "Status: Elevated Arsenic exposure detected"
        ],
        "mock_biomarkers.png": [
            "CARDIAC BIOMARKERS ASSESSMENT",
            "=============================",
            "Troponin I: 0.065 ng/mL",
            "CK-MB: 28.5 U/L",
            "BNP: 112 pg/mL",
            "Comments: Elevated troponin indicative of minor myocardial stress"
        ],
        "mock_echo.png": [
            "ECHOCARDIOGRAPHY REPORT",
            "=======================",
            "LVEF: 52 %",
            "Wall Motion: Regional wall motion abnormality",
            "Valve Status: Mild mitral valve regurgitation"
        ]
    }
    
    generated_files = []
    for filename, lines in reports.items():
        fp = create_mock_image(filename, lines)
        generated_files.append((filename, fp))
    return generated_files

def push_mocks_to_device():
    """Pushes generated mock files to Android device Download folder."""
    files = generate_all_mocks()
    print("Pushing files to connected device...")
    
    for filename, local_path in files:
        device_dest = f"/sdcard/Download/{filename}"
        cmd = [ADB_PATH, "push", local_path, device_dest]
        try:
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            if res.returncode == 0:
                print(f"Successfully pushed {filename} -> {device_dest}")
            else:
                print(f"Failed to push {filename}: {res.stderr.strip()}")
        except Exception as e:
            print(f"ADB execution error: {e}")

if __name__ == "__main__":
    # Generate files and attempt device push
    push_mocks_to_device()
