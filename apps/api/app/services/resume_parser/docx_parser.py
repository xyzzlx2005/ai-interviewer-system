"""Word 文档文本提取器

使用 python-docx 提取 .docx 文件中的文本内容。

注意（P-07）：日志中禁止打印简历文本内容。
"""

from io import BytesIO

from docx import Document


class DOCXParseError(Exception):
    """DOCX 解析异常"""


class DOCXParser:
    """Word 文档文本提取器"""

    @staticmethod
    def extract_text(docx_bytes: bytes) -> str:
        """从 DOCX 字节流中提取文本

        Args:
            docx_bytes: DOCX 文件字节数据

        Returns:
            提取的文本内容

        Raises:
            DOCXParseError: DOCX 文件解析失败
        """
        try:
            doc = Document(BytesIO(docx_bytes))
        except Exception as e:
            raise DOCXParseError(f"DOCX 文件读取失败: {type(e).__name__}") from e

        text_parts: list[str] = []

        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                text_parts.append(paragraph.text)

        for table in doc.tables:
            for row in table.rows:
                row_texts: list[str] = []
                for cell in row.cells:
                    cell_text = cell.text.strip()
                    if cell_text:
                        row_texts.append(cell_text)
                if row_texts:
                    text_parts.append(" | ".join(row_texts))

        full_text = "\n".join(text_parts).strip()

        if not full_text:
            raise DOCXParseError("DOCX 文件内容为空")

        return full_text
