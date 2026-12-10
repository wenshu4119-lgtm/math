"""Authenticated Workers AI multimodal chat for a single exam question."""
import base64
import json
import os
import subprocess
import threading
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

DEFAULT_MODEL = "@cf/qwen/qwen3.8-27b"
ENDPOINT = "https://api.cloudflare.com/client/v4/accounts/e790168a5525cfa3180de7a2aea228ab/ai/v1/chat/completions"
_token_lock = threading.Lock()
_token = None
_expires = 0


class QuotaOrAccessError(RuntimeError):
    pass


class TemporaryCapacityError(RuntimeError):
    def __init__(self, message, retry_after=0):
        super().__init__(message)
        self.retry_after=retry_after


def quota_text(message):
    return any(token in message.lower() for token in
               ("4006", "daily limit", "allocation", "quota", "billing", "paid plan", "insufficient credits"))


def temporarily_busy(message):
    return any(token in message.lower() for token in ("3040", "capacity temporarily exceeded","temporarily overloaded","temporarily unavailable"))


def wrangler_cli():
    custom = os.environ.get("WRANGLER_JS") or os.environ.get("MRXU_WRANGLER_JS")
    if custom:
        return custom
    rel = Path("node_modules/wrangler/bin/wrangler.js")
    roots = [Path(__file__).resolve().parents[1]]
    if os.environ.get("APPDATA"):
        roots.append(Path(os.environ["APPDATA"]) / "npm")
    for root in roots:
        candidate = root / rel
        if candidate.is_file():
            return str(candidate)
    return str(roots[0] / rel)


def credential(refresh=False):
    global _token, _expires
    supplied = os.environ.get("CLOUDFLARE_API_TOKEN")
    if supplied:
        return supplied
    with _token_lock:
        if _token and not refresh and time.monotonic() < _expires:
            return _token
        cli = wrangler_cli()
        result = subprocess.run(["node",cli,"auth","token","--json"],capture_output=True,check=False,timeout=55)
        if result.returncode:
            raise QuotaOrAccessError("Wrangler无法提供有效Cloudflare登录凭证")
        try:
            _token = json.loads(result.stdout)["token"]
        except (KeyError, ValueError, TypeError) as exc:
            raise QuotaOrAccessError("Wrangler没有返回可用的Cloudflare凭证") from exc
        _expires = time.monotonic() + 120
        return _token


def chat(model, prompt, fig, answer_fig):
    content = [{"type":"text","text":prompt}]
    for label, image in [("以下为本题原卷题图（含同组图表）",fig),("以下仅为本题官方答案参考作图，作答者在题面看不到",answer_fig)]:
        if image:
            data = base64.b64encode(image.with_suffix(".png").read_bytes()).decode("ascii")
            content.extend([{"type":"text","text":label},{"type":"image_url","image_url":{"url":"data:image/png;base64,"+data}}])
    payload={"model":model,"messages":[{"role":"user","content":content}],"max_completion_tokens":3000,"temperature":0.4,"stream":False}
    if model.startswith("@cf/qwen/qwen3"):
        payload["chat_template_kwargs"]={"enable_thinking":False}
    body=json.dumps(payload,ensure_ascii=False).encode()
    for attempt in range(2):
        headers={"Authorization":"Bearer "+credential(refresh=bool(attempt)),"Content-Type":"application/json","User-Agent":"Mozilla/5.0 (compatible; MRXU-Geo-Bulk/1.0)"}
        request=Request(ENDPOINT,method="POST",headers=headers,data=body)
        try:
            with urlopen(request,timeout=180) as response:
                v=json.load(response)
                ray=response.headers.get("cf-ray")
            break
        except HTTPError as exc:
            text=exc.read(3000).decode("utf8","replace")
            if exc.code==401 and attempt==0 and not os.environ.get("CLOUDFLARE_API_TOKEN"):
                continue
            if temporarily_busy(text) or (exc.code==429 and not quota_text(text)):
                retry_header=exc.headers.get("Retry-After","")
                raise TemporaryCapacityError(f"Workers AI 临时容量不足（HTTP {exc.code}）：{text[:350]}",
                                             min(45,int(retry_header)) if retry_header.isdigit() else 0) from exc
            if exc.code in (401,402,403,429) or quota_text(text):
                raise QuotaOrAccessError(f"Workers AI 额度或权限限制（HTTP {exc.code}）：{text[:650]}") from exc
            raise RuntimeError(f"Workers AI HTTP {exc.code}: {text[:650]}") from exc
    if v.get("error") or v.get("errors"):
        message=str(v.get("error") or v.get("errors"))[:650]
        if temporarily_busy(message):
            raise TemporaryCapacityError("Workers AI 临时容量不足："+message)
        if quota_text(message):
            raise QuotaOrAccessError("Workers AI 额度或权限限制："+message)
        raise RuntimeError("Workers AI 未生成讲评："+message)
    choice=(v.get("choices") or [{}])[0]
    text=choice.get("message",{}).get("content")
    if not isinstance(text,str) or not text.strip():
        raise RuntimeError("Workers AI 没有返回讲评正文")
    if choice.get("finish_reason") in ("content_filter","length"):
        raise RuntimeError("Workers AI 未返回完整讲评，finish_reason="+str(choice.get("finish_reason")))
    return text.strip(),{"model":v.get("model") or model,"response_id":v.get("id"),"cf_ray":ray,"usage":v.get("usage")}
