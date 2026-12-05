#!/usr/bin/env python3
"""
PC-side Video Factory for VietAlley Food (Nhà bên ăn gì ta?).
Generates 9:16 vertical short videos (1080x1920) locally on your PC using
FFmpeg + Edge-TTS (free Vietnamese neural voice) so Azure 1GB VPS uses 0 RAM for rendering.

Requirements on PC:
  pip install edge-tts
  ffmpeg available in PATH
"""

from __future__ import annotations

import argparse
import asyncio
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
OUTPUT_DIR = ROOT / "automation" / "output"


async def synthesize_voice(text: str, out_mp3: Path, voice: str = "vi-VN-HoaiMyNeural") -> None:
    import edge_tts

    communicate = edge_tts.Communicate(text=text, voice=voice, rate="+4%")
    await communicate.save(str(out_mp3))


def render_vertical_video(images: list[Path], audio_mp3: Path, out_mp4: Path) -> None:
    if not shutil.which("ffmpeg"):
        raise RuntimeError("Khong tim thay ffmpeg trong PATH. Vui long cai ffmpeg truoc khi render.")

    # Probe audio duration
    probe = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_mp3),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    duration = max(8.0, float(probe.stdout.strip()) + 0.6)
    per_image = duration / max(1, len(images))

    concat_file = out_mp4.with_suffix(".txt")
    lines = []
    for img in images:
        safe = str(img.resolve()).replace("\\", "/")
        lines.append(f"file '{safe}'")
        lines.append(f"duration {per_image:.2f}")
    # Repeat last image per ffmpeg concat spec
    last_safe = str(images[-1].resolve()).replace("\\", "/")
    lines.append(f"file '{last_safe}'")
    concat_file.write_text("\n".join(lines), encoding="utf-8")

    vf = (
        "scale=1080:1920:force_original_aspect_ratio=increase,"
        "crop=1080:1920,"
        "zoompan=z='min(zoom+0.0008,1.12)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30,"
        "format=yuv420p"
    )

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_file),
            "-i",
            str(audio_mp3),
            "-vf",
            vf,
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-shortest",
            str(out_mp4),
        ],
        check=True,
    )
    concat_file.unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="Render 9:16 videos from batch JSON")
    parser.add_argument("--batch", required=True, help="Path to batch JSON")
    parser.add_argument("--voice", default="vi-VN-HoaiMyNeural", help="Edge-TTS Vietnamese voice")
    args = parser.parse_args()

    batch_path = Path(args.batch).resolve()
    data = json.loads(batch_path.read_text(encoding="utf-8"))
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    images = sorted(
        [p for p in ASSETS_DIR.glob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png"}]
    )
    if not images:
        print("ERROR: Khong co anh trong thu muc assets/.")
        return 1

    video_posts = [
        (i, p)
        for i, p in enumerate(data.get("posts", []), start=1)
        if p.get("format_type") == "video_9_16"
    ]
    if not video_posts:
        print("Khong co bai video_9_16 trong lo nay.")
        return 0

    for idx, post in video_posts:
        stem = f"{data.get('batch_code', 'batch')}_post{idx}"
        mp3_path = OUTPUT_DIR / f"{stem}.mp3"
        mp4_path = OUTPUT_DIR / f"{stem}.mp4"
        print(f"Rendering {mp4_path.name}...")
        asyncio.run(synthesize_voice(post["body_text"], mp3_path, voice=args.voice))
        render_vertical_video(images, mp3_path, mp4_path)
        print(f"Done: {mp4_path}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
