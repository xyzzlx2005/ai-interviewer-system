"""PDF 简历文本提取器

使用 PyPDF2 提取 PDF 文件中的文本内容。

注意（P-07）：日志中禁止打印简历文本内容。
"""

from io import BytesIO

from PyPDF2 import PdfReader


class PDFParseError(Exception):
    """PDF 解析异常基类"""


class PDFNoTextLayerError(PDFParseError):
    """PDF 无文本层异常（扫描件）"""


class PDFParser:
    """PDF 文本提取器"""

    @staticmethod
    def extract_text(pdf_bytes: bytes) -> str:
        """从 PDF 字节流中提取文本

        Args:
            pdf_bytes: PDF 文件字节数据

        Returns:
            提取的文本内容

        Raises:
            PDFNoTextLayerError: PDF 为扫描件，无可提取文本层
            PDFParseError: PDF 文件解析失败
        """
        try:
            reader = PdfReader(BytesIO(pdf_bytes))
        except Exception as e:
            raise PDFParseError(f"PDF 文件读取失败: {type(e).__name__}") from e

        text_parts: list[str] = []
        for page in reader.pages:
            try:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)
            except Exception:
                continue

        full_text = "\n".join(text_parts).strip()

        if not full_text:
            raise PDFNoTextLayerError("PDF 无文本层，可能为扫描件，请使用 OCR 或提供可编辑的 PDF")

        return full_text
