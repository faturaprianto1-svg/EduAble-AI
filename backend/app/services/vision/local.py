import os
from functools import lru_cache


@lru_cache(maxsize=1)
def components():
    from transformers import AutoModelForImageTextToText, AutoProcessor

    name = os.getenv("VISION_MODEL", "HuggingFaceTB/SmolVLM-256M-Instruct")
    return AutoProcessor.from_pretrained(
        name
    ), AutoModelForImageTextToText.from_pretrained(name).eval()


def caption(path):
    import torch
    from PIL import Image

    processor, model = components()
    messages = [
        {
            "role": "user",
            "content": [
                {"type": "image"},
                {
                    "type": "text",
                    "text": "Tuliskan deskripsi singkat berbahasa Indonesia untuk pembaca layar. Jelaskan objek, arah, dan tulisan yang terlihat. Jangan menebak identitas orang.",
                },
            ],
        }
    ]
    prompt = processor.apply_chat_template(messages, add_generation_prompt=True)
    with Image.open(path) as source:
        source.thumbnail((1024, 1024))
        inputs = processor(
            text=prompt, images=[source.convert("RGB")], return_tensors="pt"
        )
    with torch.inference_mode():
        output = model.generate(**inputs, max_new_tokens=120, do_sample=False)
    return processor.batch_decode(
        output[:, inputs["input_ids"].shape[1] :], skip_special_tokens=True
    )[0].strip()
