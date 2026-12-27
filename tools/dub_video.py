"""Dubs a video into an Indian language with the Dubbing API of Sarvam Content Studio.

usage: python tools/dub_video.py video.mp4 ta-IN out.mp4 [job-id]
Needs SARVAM_API_KEY. Sarvam charges per minute of video for each language.
Give the job id to pick up a job that was already started.
"""
import os
import sys
import time
from pathlib import Path

import httpx
from pydantic import ValidationError
from sarvamai import SarvamAI

API = "https://api.sarvam.ai/dubbing"


def start(video: Path, language: str, key: str) -> str:
    client = SarvamAI(api_subscription_key=key)
    job = client.dubbing.create(source_language_code="en-IN", target_language_codes=[language],
                                export_options=["video"], num_speakers=1, job_name=video.stem[:60]).data
    print("job", job.job_id, flush=True)
    client.dubbing.upload(job.upload_url, str(video))
    try:
        client.dubbing.start(job_id=job.job_id)
    except ValidationError:
        pass  # sarvamai 0.1.52 cannot read the reply, although the job has started
    return job.job_id


def fetch(job_id: str, key: str, out: Path) -> None:
    with httpx.Client(headers={"api-subscription-key": key}, timeout=60) as api:
        deadline = time.time() + 3600
        while time.time() < deadline:
            state = api.get(f"{API}/jobs/{job_id}/live-status").raise_for_status().json()["data"]
            print(state["status"], state.get("progress"), state.get("current_step_label"), flush=True)
            if state["status"] in ("failed", "deleted"):
                raise RuntimeError(state.get("error_message") or state["status"])
            exports = api.get(f"{API}/jobs/{job_id}/export-status?limit=100").raise_for_status().json()["data"]["exports"]
            for e in exports:
                if e["export_type"] == "video" and e["status"] == "completed" and e.get("download_url"):
                    out.write_bytes(httpx.get(e["download_url"], timeout=300, follow_redirects=True).content)
                    print("saved", out)
                    return
            if any(e["status"] == "failed" for e in exports):
                raise RuntimeError("The export failed")
            time.sleep(15)
    raise TimeoutError(f"Still not ready. Run again with the job id {job_id}")


if __name__ == "__main__":
    source, language, target = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
    key = os.environ["SARVAM_API_KEY"]
    fetch(sys.argv[4] if len(sys.argv) > 4 else start(source, language, key), key, target)
