import os
import torch


def get_device():
    return torch.device("cuda" if torch.cuda.is_available() else "cpu")


def load_classes(path: str):
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]
