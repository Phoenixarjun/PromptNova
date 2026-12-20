import json
import re
from typing import Any, Dict, Type, TypeVar

from langchain_core.prompts import PromptTemplate
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)


def parse_json_model(raw_content: Any, schema_cls: Type[T]) -> T:
    raw_text = getattr(raw_content, "content", str(raw_content)).strip()
    cleaned = re.sub(r"```json\s*|```", "", raw_text).strip()
    json_match = re.search(r"\{[\s\S]*\}", cleaned)
    if not json_match:
        raise ValueError("No JSON object found in model output.")
    data = json.loads(json_match.group(0))
    return schema_cls(**data)


def invoke_structured_with_fallback(
    llm: Any,
    structured_llm: Any,
    prompt_template: PromptTemplate,
    variables: Dict[str, Any],
    schema_cls: Type[T],
) -> T:
    try:
        result = (prompt_template | structured_llm).invoke(variables)
        if isinstance(result, schema_cls):
            return result
        if isinstance(result, dict):
            return schema_cls(**result)
    except Exception:
        pass
    raw_response = (prompt_template | llm).invoke(variables)
    return parse_json_model(raw_response, schema_cls)


async def ainvoke_structured_with_fallback(
    llm: Any,
    structured_llm: Any,
    prompt_template: PromptTemplate,
    variables: Dict[str, Any],
    schema_cls: Type[T],
    prefer_structured: bool = True,
) -> T:
    if prefer_structured:
        try:
            result = await (prompt_template | structured_llm).ainvoke(variables)
            if isinstance(result, schema_cls):
                return result
            if isinstance(result, dict):
                return schema_cls(**result)
        except Exception:
            pass
    raw_response = await (prompt_template | llm).ainvoke(variables)
    return parse_json_model(raw_response, schema_cls)
