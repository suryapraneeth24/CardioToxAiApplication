package com.simats.cardiotoxai.ocr

import com.simats.cardiotoxai.data.models.OcrExtractedValues
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Test

class OcrExtractorTest {

    @Test
    fun testParseEcgReport() {
        val rawText = """
Patient ID
Patient Name
CardioCare
DIAGNOSTICS
Age / Gender
Precise Diagnosis. Better Care.
Date of Birth
aVR
Height / Weight
aVL
Referring Doctor
Indication
aVF
Dr. Anjali Verma
:
MD (Pathology)
Mr. John Smith
CCD/25/05/001256
Reg. No.: PTH/2012/5123
52 Years / Male
15 Mar 1973
172 cm / 78 kg
Dr. Rajesh Sharma, MD (Cardiology)
Chest pain, Shortness of breath
12 LEAD ECG REPORT
Recording Date
Recording Time
Report Time
Equipment
Technician
Dr. Vikram Malhotra
12 May 2025
MD (Cardiology)
08:20 AM
08:25 AM
COMMENTS: Please correlate clinically. Suggest serial ECG and further evaluation if symptoms persist.
GE MAC 5500 HD
Ramesh Kumar, ECG Tech
V1
V3|
Reg. No.: DMC/2008/3956
*** End of Report ***
ECG INTERPRETATION
• Sinus tachycardia
• ST-T changes suggestive of ischemia i
anterolateral leads
• Clinical correlation recommended
Paper Speed: 25 mm/s Gain: 10 mm/mV
Lab Incharge
Ramesh Kumar
B.Sc. (MLT)
Reg. No.: MLT/2016/2487
CARE YOU CAN TRUST
123, HealthCare Avenue,
Medical District, New Delhi - 110016
Ph: 011-45678900
Email: ecg@cardiocarediagnostics.com
Website: www.cardiocarediagnostics.com
Heart Rate
P Duration
PR Interval
Filter: 0.05 - 150 Hz
QRS Duration
QT Interval
MEASUREMENTS
QTc (Bazett)
PAxis
QRS Axis
TAxis
AC Filter: 50 Hz
NABL ACCREDITED
ISO 15189:2012
MC-6823
112 bpm
98 ms
160 ms
102 ms
320 ms
437 ms
58°
679
88°
Muscle Filter: On
ICMR
RECOGNIZED
LABORATORY
        """.trimIndent()

        val horizontalText = """
CardioCare CARE YOU CAN TRUST
12 LEAD ECG REPORT 123, HealthCare Avenue,
DIAGNOSTICS Medical District, New Delhi - 110016 Ph: 011-45678900
Precise Diagnosis. Better Care. Email: ecg@cardiocarediagnostics.com Website: www.cardiocarediagnostics.com
Patient Name Mr. John Smith Recording Date 12 May 2025 ECG INTERPRETATION MEASUREMENTS
Patient ID Age / Gender CCD/25/05/001256 52 Years / Male Recording Time 08:20 AM Heart Rate P Duration 112 bpm 98 ms
Date of Birth 15 Mar 1973 Report Time 08:25 AM • Sinus tachycardia • ST-T changes suggestive of ischemia i QRS Duration PR Interval 160 ms 102 ms
Height / Weight 172 cm / 78 kg Equipment GE MAC 5500 HD anterolateral leads QT Interval 320 ms
Referring Doctor : Dr. Rajesh Sharma, MD (Cardiology) Technician Ramesh Kumar, ECG Tech • Clinical correlation recommended QTc (Bazett) PAxis 437 ms 58°
TAxis 88°
Paper Speed: 25 mm/s Gain: 10 mm/mV Filter: 0.05 - 150 Hz AC Filter: 50 Hz Muscle Filter: On
        """.trimIndent()

        val values = OcrExtractedValues()
        OcrParser.parseText(rawText, horizontalText, values)

        // Verify ECG properties
        assertEquals(112f, values.heartRate ?: 0f, 0.01f)
        assertEquals(160f, values.prInterval ?: 0f, 0.01f)
        assertEquals(102f, values.qrsDuration ?: 0f, 0.01f)
        assertEquals(320f, values.qtInterval ?: 0f, 0.01f)
        assertEquals(437f, values.qtc ?: 0f, 0.01f)
        assertEquals("Sinus tachycardia", values.rhythm)
    }

    @Test
    fun testParseArsenicReport() {
        val rawText = """
Patient ID
Patient Name
CityCare
DIAGNOSTICS
Age / Gender
TEST
Accurate Results. Better Care.
Referred By
Sample Type
Interpretation:
TEST
ARSENIc (TOTAL) IN BLOOD
Interpretation:
Mr, John Smith
The level of Arsenic in blood is elevated.
CCD/25/05/001256
Reference:
52 Years / Male
Dr. Rajesh Sharma, MD
ARSENIC (TOTAL) IN URINE
Blood (EDTA) & Urine (Spot)
The level of Arsenic in urine is elevated.
This suggests significant recent exposure to arsenic.
Verified By
Dr. Anjali Verma
MD (Pathology)
ARSENIC TEST REPORT
Sample ID
Sample Collected
Reg. No.: PTH/2012/5123
Sample Received
This may indicate significant exposure to arsenic through ingestion, inhalation or environmental contact.
Correlation with clinical findings and exposure history is recommended.
CityCare Diagnostics Pvt. Ltd.
RESULT
LABORATORY REPORT
38.50
Correlation with clinical findings and exposure history is recommended.
WHO Guideline for Drinking-water Quality: Arsenic < 10 ug/L
123, HealthCare Avenue, Medical District, New Delhi - 110016
Methodology: Inductively Coupled Plasma - Mass Spectrometry (ICP-MS)
RESULT
216.40
Report Generated: 12 May 2025 12:15 PM
BIS: IS 10500:2012 - Acceptable limit for Arsenic in drinking water: < 10 pg/L
BLOOD ARSENIC (TOTAL)
: SB25051288 / SU25051289
: 12 May 2025
: 12 May 2025
URINE ARSENIC (TOTAL)
Authorized By
Dr. Vikram Malhotra
MD (Pathology)
UNIT
Hg/L
Reg. No.: PTH/2008/3956
Ph: 011-45678900 | Email: info@citycarediagnostics.com | www.citycarediagnostics.com
UNIT
08:20 AM
Hg/L
Note: Results are applicable to the samples tested only. This report should be interpreted in conjunction with clinical findings.
08:45 AM
*** End of Report ***
Barcode No.
Lab No.
Report Status
Page No.
REFERENCE RANGE
10.00
REFERENCE RANGE
< 35.00
Ramesh Kumar
B.Sc. (MLT)
Lab Technologist
NABL ACCREDITED
ISO 15189:2012
MC-6823
: L25051288 / L25051289
:
B25051288 / B25051289
: Final Report
Reg. No.: MLT/2016/2487
Scan to Verify
1 of 1
METHOD
ICP-MS
METHOD
ICP-MS
ICMR
RECOGNZED
LABORATORY
        """.trimIndent()

        val horizontalText = """
CityCare ARSENIC TEST REPORT
DIAGNOSTICS
Accurate Results. Better Care. LABORATORY REPORT Scan to Verify
Patient Name Mr, John Smith Sample ID : SB25051288 / SU25051289 Barcode No. B25051288 / B25051289
Patient ID CCD/25/05/001256 Sample Collected : 12 May 2025 08:20 AM Lab No. : L25051288 / L25051289
Age / Gender 52 Years / Male
Referred By Dr. Rajesh Sharma, MD Sample Received : 12 May 2025 08:45 AM Report Status : Final Report
Sample Type Blood (EDTA) & Urine (Spot) Report Generated: 12 May 2025 12:15 PM Page No. : 1 of 1
BLOOD ARSENIC (TOTAL)
TEST RESULT UNIT REFERENCE RANGE METHOD
ARSENIc (TOTAL) IN BLOOD 38.50 Hg/L 10.00 ICP-MS
Interpretation:
The level of Arsenic in blood is elevated.
This may indicate significant exposure to arsenic through ingestion, inhalation or environmental contact.
Correlation with clinical findings and exposure history is recommended.
URINE ARSENIC (TOTAL)
TEST RESULT UNIT REFERENCE RANGE METHOD
ARSENIC (TOTAL) IN URINE 216.40 Hg/L < 35.00 ICP-MS
Interpretation:
The level of Arsenic in urine is elevated.
This suggests significant recent exposure to arsenic.
Correlation with clinical findings and exposure history is recommended.
Methodology: Inductively Coupled Plasma - Mass Spectrometry (ICP-MS)
Reference:
WHO Guideline for Drinking-water Quality: Arsenic < 10 ug/L
BIS: IS 10500:2012 - Acceptable limit for Arsenic in drinking water: < 10 pg/L
Note: Results are applicable to the samples tested only. This report should be interpreted in conjunction with clinical findings.
Verified By Authorized By Lab Technologist
Dr. Anjali Verma Dr. Vikram Malhotra Ramesh Kumar
MD (Pathology) MD (Pathology) B.Sc. (MLT)
Reg. No.: PTH/2012/5123 Reg. No.: PTH/2008/3956 Reg. No.: MLT/2016/2487
*** End of Report ***
CityCare Diagnostics Pvt. Ltd. NABL ACCREDITED ICMR
123, HealthCare Avenue, Medical District, New Delhi - 110016 ISO 15189:2012 RECOGNZED
Ph: 011-45678900 | Email: info@citycarediagnostics.com | www.citycarediagnostics.com MC-6823 LABORATORY
        """.trimIndent()

        val values = OcrExtractedValues()
        OcrParser.parseText(rawText, horizontalText, values)

        // Verify Arsenic properties
        assertEquals(38.50f, values.bloodArsenic ?: 0f, 0.01f)
        assertEquals(216.40f, values.urineArsenic ?: 0f, 0.01f)
    }
}
