import os
from typing import Callable, List, Tuple
from PIL import Image
from torch.utils.data import Dataset


class SkinDataset(Dataset):
    """
    Expects folder structure:

        data/
          train/
            class0/
              img1.jpg
              ...
            class1/
              ...
          val/
            class0/
            class1/
        data/classes.txt  # one class name per line, same order as training
    """

    def __init__(self, root_dir: str, classes_file: str, transform: Callable | None = None):
        self.root_dir = root_dir
        self.transform = transform

        with open(classes_file, "r", encoding="utf-8") as f:
            self.classes: List[str] = [line.strip() for line in f if line.strip()]

        self.class_to_idx = {c: i for i, c in enumerate(self.classes)}

        self.samples: List[Tuple[str, int]] = []
        for class_name in self.classes:
            class_dir = os.path.join(root_dir, class_name)
            if not os.path.isdir(class_dir):
                continue
            for fname in os.listdir(class_dir):
                path = os.path.join(class_dir, fname)
                if not os.path.isfile(path):
                    continue
                if fname.lower().endswith((".png", ".jpg", ".jpeg", ".bmp", ".gif")):
                    self.samples.append((path, self.class_to_idx[class_name]))

        if not self.samples:
            raise RuntimeError(f"No images found in {root_dir}. Check folder structure.")

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int):
        path, label = self.samples[idx]
        img = Image.open(path).convert("RGB")
        if self.transform is not None:
            img = self.transform(img)
        return img, label