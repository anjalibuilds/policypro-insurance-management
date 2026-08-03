"""
OCR service using pytesseract, for extracting text from uploaded identity /
policy documents (bonus feature: "OCR for extracting details from uploaded
documents"). Gracefully degrades if the tesseract binary isn't installed on
the host machine, so the rest of the app keeps working either way.
"""
import logging

logger = logging.getLogger("insurance_platform.ocr")


def extract_text(image_path):
    try:
        import pytesseract
        from PIL import Image
        text = pytesseract.image_to_string(Image.open(image_path))
        return text.strip() or None
    except Exception as e:
        logger.warning(f"OCR unavailable or failed for {image_path}: {e}")
        return None
