import os
import time
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

class ExcelReporter:
    def __init__(self, filename="test_execution_report.xlsx"):
        self.filename = filename
        self.wb = Workbook()
        
        # Color Palette - Premium Navy and Slate
        self.NAVY_HEADER = "1E1B4B"
        self.NAVY_LIGHT = "F1F5F9"
        self.PASS_BG = "D1FAE5"
        self.PASS_TXT = "065F46"
        self.FAIL_BG = "FEE2E2"
        self.FAIL_TXT = "991B1B"
        self.BORDER_COLOR = "CBD5E1"
        
        # Initialize Sheets
        self.summary_sheet = self.wb.active
        self.summary_sheet.title = "Dashboard Summary"
        self.details_sheet = self.wb.create_sheet("Detailed Test Results")
        
        # Enable grid lines explicitly
        self.summary_sheet.views.sheetView[0].showGridLines = True
        self.details_sheet.views.sheetView[0].showGridLines = True

    def generate_report(self, test_results, metadata=None):
        """
        Generates the formatted Excel workbook.
        
        test_results: List of dicts:
            {
                "id": "TC_001",
                "module": "Authentication",
                "name": "Verify Doctor Login",
                "status": "PASS"/"FAIL",
                "duration": 5.4,
                "error": "Error message",
                "screenshot": "path/to/screenshot.png"
            }
        metadata: Dict of execution metadata (device name, OS version, app details, etc.)
        """
        if metadata is None:
            metadata = {
                "Platform": "Android",
                "OS Version": "14.0 (API 34)",
                "Device Name": "Pixel 7 Emulator",
                "App Version": "1.0.0-Debug (com.simats.cardiotoxai)",
                "Execution Date": time.strftime("%Y-%m-%d %H:%M:%S"),
                "Appium Version": "2.x (UiAutomator2)",
            }

        self._build_summary_sheet(test_results, metadata)
        self._build_details_sheet(test_results)
        
        # Make sure directory exists
        dir_name = os.path.dirname(self.filename)
        if dir_name and not os.path.exists(dir_name):
            os.makedirs(dir_name)
            
        self.wb.save(self.filename)
        print(f"Excel Report generated: {os.path.abspath(self.filename)}")

    def _build_summary_sheet(self, results, metadata):
        ws = self.summary_sheet
        
        # Set column widths
        ws.column_dimensions['A'].width = 3
        ws.column_dimensions['B'].width = 25
        ws.column_dimensions['C'].width = 25
        ws.column_dimensions['D'].width = 5
        ws.column_dimensions['E'].width = 20
        ws.column_dimensions['F'].width = 20
        
        # Title Banner
        ws.merge_cells("B2:F3")
        title_cell = ws["B2"]
        title_cell.value = "CardioTox AI — E2E Test Execution Summary"
        title_cell.font = Font(name="Segoe UI", size=16, bold=True, color="FFFFFF")
        title_cell.fill = PatternFill(start_color=self.NAVY_HEADER, end_color=self.NAVY_HEADER, fill_type="solid")
        title_cell.alignment = Alignment(horizontal="center", vertical="center")
        
        # Border styles
        thin_side = Side(border_style="thin", color=self.BORDER_COLOR)
        box_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)
        
        # Meta Data Title
        ws["B5"].value = "Execution Environment"
        ws["B5"].font = Font(name="Segoe UI", size=12, bold=True, color=self.NAVY_HEADER)
        
        # Metadata values
        row = 6
        for k, v in metadata.items():
            ws.cell(row=row, column=2, value=k).font = Font(name="Segoe UI", size=10, bold=True)
            ws.cell(row=row, column=2).fill = PatternFill(start_color=self.NAVY_LIGHT, end_color=self.NAVY_LIGHT, fill_type="solid")
            ws.cell(row=row, column=2).border = box_border
            
            ws.cell(row=row, column=3, value=v).font = Font(name="Segoe UI", size=10)
            ws.cell(row=row, column=3).border = box_border
            row += 1
            
        # Calculation Metrics
        total_tests = len(results)
        passed_tests = sum(1 for r in results if r["status"] == "PASS")
        failed_tests = total_tests - passed_tests
        pass_rate = (passed_tests / total_tests) if total_tests > 0 else 0.0
        
        # Metrics Header
        ws["E5"].value = "Overall Metrics"
        ws["E5"].font = Font(name="Segoe UI", size=12, bold=True, color=self.NAVY_HEADER)
        
        metrics = [
            ("Total Tests Run", total_tests, "FFFFFF"),
            ("Passed", passed_tests, self.PASS_BG),
            ("Failed", failed_tests, self.FAIL_BG),
            ("Pass Rate", f"{pass_rate:.1%}", "E0F2FE") # Light blue
        ]
        
        row = 6
        for label, val, bg_color in metrics:
            # Label
            ws.cell(row=row, column=5, value=label).font = Font(name="Segoe UI", size=10, bold=True)
            ws.cell(row=row, column=5).border = box_border
            ws.cell(row=row, column=5).fill = PatternFill(start_color=self.NAVY_LIGHT, end_color=self.NAVY_LIGHT, fill_type="solid")
            
            # Value
            val_cell = ws.cell(row=row, column=6, value=val)
            val_cell.font = Font(name="Segoe UI", size=10, bold=True)
            val_cell.border = box_border
            val_cell.fill = PatternFill(start_color=bg_color, end_color=bg_color, fill_type="solid")
            val_cell.alignment = Alignment(horizontal="right")
            
            # Highlight Failed count text in red if > 0
            if label == "Failed" and failed_tests > 0:
                val_cell.font = Font(name="Segoe UI", size=10, bold=True, color=self.FAIL_TXT)
            elif label == "Passed" and passed_tests > 0:
                val_cell.font = Font(name="Segoe UI", size=10, bold=True, color=self.PASS_TXT)
                
            row += 1

        # Summary Note / Instructions
        ws["B13"].value = "Note: Detailed logs, stack traces, and failure screenshots can be found in the second sheet: 'Detailed Test Results'."
        ws["B13"].font = Font(name="Segoe UI", size=9, italic=True, color="64748B")

    def _build_details_sheet(self, results):
        ws = self.details_sheet
        
        # Set column widths
        ws.column_dimensions['A'].width = 12  # ID
        ws.column_dimensions['B'].width = 20  # Module
        ws.column_dimensions['C'].width = 35  # Test Name
        ws.column_dimensions['D'].width = 10  # Status
        ws.column_dimensions['E'].width = 12  # Duration
        ws.column_dimensions['F'].width = 45  # Error Message
        ws.column_dimensions['G'].width = 20  # Screenshot
        
        # Write headers
        headers = ["Test ID", "Module", "Test Case Name", "Status", "Duration (s)", "Details / Error Message", "Screenshot"]
        for col_idx, text in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col_idx, value=text)
            cell.font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color=self.NAVY_HEADER, end_color=self.NAVY_HEADER, fill_type="solid")
            cell.alignment = Alignment(horizontal="center", vertical="center")
            
        thin_side = Side(border_style="thin", color=self.BORDER_COLOR)
        row_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)
        
        # Write test details rows
        for row_idx, result in enumerate(results, 2):
            ws.cell(row=row_idx, column=1, value=result.get("id", f"TC_{row_idx-1:03d}")).font = Font(name="Segoe UI", size=10, bold=True)
            ws.cell(row=row_idx, column=2, value=result.get("module", "General")).font = Font(name="Segoe UI", size=10)
            ws.cell(row=row_idx, column=3, value=result.get("name", "")).font = Font(name="Segoe UI", size=10)
            
            # Status Cell Formatting
            status = result.get("status", "PASS")
            status_cell = ws.cell(row=row_idx, column=4, value=status)
            status_cell.font = Font(name="Segoe UI", size=10, bold=True)
            status_cell.alignment = Alignment(horizontal="center")
            if status == "PASS":
                status_cell.fill = PatternFill(start_color=self.PASS_BG, end_color=self.PASS_BG, fill_type="solid")
                status_cell.font = Font(name="Segoe UI", size=10, bold=True, color=self.PASS_TXT)
            else:
                status_cell.fill = PatternFill(start_color=self.FAIL_BG, end_color=self.FAIL_BG, fill_type="solid")
                status_cell.font = Font(name="Segoe UI", size=10, bold=True, color=self.FAIL_TXT)
                
            # Duration Cell
            dur_cell = ws.cell(row=row_idx, column=5, value=result.get("duration", 0.0))
            dur_cell.font = Font(name="Segoe UI", size=10)
            dur_cell.alignment = Alignment(horizontal="right")
            dur_cell.number_format = "0.00"
            
            # Error Message
            ws.cell(row=row_idx, column=6, value=result.get("error", "")).font = Font(name="Segoe UI", size=9, color="475569")
            
            # Screenshot Link
            screenshot_path = result.get("screenshot", "")
            sc_cell = ws.cell(row=row_idx, column=7)
            if screenshot_path:
                sc_cell.value = "View Screenshot"
                sc_cell.hyperlink = screenshot_path
                sc_cell.font = Font(name="Segoe UI", size=10, color="0048F8", underline="single")
            else:
                sc_cell.value = "N/A"
                sc_cell.font = Font(name="Segoe UI", size=10, color="94A3B8")
            sc_cell.alignment = Alignment(horizontal="center")
            
            # Apply borders and zebra striping to non-status cells
            for col_idx in range(1, 8):
                c = ws.cell(row=row_idx, column=col_idx)
                c.border = row_border
                if status == "PASS" and col_idx != 4 and row_idx % 2 == 0:
                    c.fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
                elif status == "FAIL" and col_idx != 4:
                    # Light background alert tint for failed rows
                    c.fill = PatternFill(start_color="FFF5F5", end_color="FFF5F5", fill_type="solid")

        # Auto-adjust column widths where needed (soft margin)
        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = get_column_letter(col[0].column)
            # Cap width to keep layout clean
            ws.column_dimensions[col_letter].width = min(max(max_len + 3, ws.column_dimensions[col_letter].width), 55)

if __name__ == "__main__":
    # Test execution script to check report design
    test_data = [
        {
            "id": "TC_001",
            "module": "Authentication",
            "name": "Verify Doctor Registration Flow",
            "status": "PASS",
            "duration": 4.12,
            "error": "",
            "screenshot": ""
        },
        {
            "id": "TC_002",
            "module": "Authentication",
            "name": "Verify Doctor Login & Token Session",
            "status": "PASS",
            "duration": 2.85,
            "error": "",
            "screenshot": ""
        },
        {
            "id": "TC_003",
            "module": "Patient Management",
            "name": "Verify Register New Patient Profile",
            "status": "PASS",
            "duration": 5.76,
            "error": "",
            "screenshot": ""
        },
        {
            "id": "TC_004",
            "module": "Clinical Analysis",
            "name": "Verify Uploading 4 ECG & Blood Reports",
            "status": "FAIL",
            "duration": 8.33,
            "error": "TimeoutException: Expected element 'Continue to OCR Processing' not found within 15 seconds.",
            "screenshot": "reports/screenshots/failing_upload_check.png"
        },
        {
            "id": "TC_005",
            "module": "Clinical Analysis",
            "name": "Verify OCR Engine Text Value Parsing",
            "status": "PASS",
            "duration": 3.45,
            "error": "",
            "screenshot": ""
        }
    ]
    reporter = ExcelReporter("demo_test_report.xlsx")
    reporter.generate_report(test_data)
