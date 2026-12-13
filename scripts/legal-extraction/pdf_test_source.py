"""Fonte opcional para testes que usam a edi??o arquivada."""
import os
from pathlib import Path

value = os.environ.get("LEGAL_PDF_TEST_SOURCE")
PDF_TEST_SOURCE = Path(value) if value else None
PDF_TEST_SKIP = "Teste opcional com PDF. Defina LEGAL_PDF_TEST_SOURCE."
