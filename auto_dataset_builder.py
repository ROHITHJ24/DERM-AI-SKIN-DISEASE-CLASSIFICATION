import os
import csv
import shutil
from pathlib import Path

from PIL import Image, UnidentifiedImageError

try:
    # Official usage: from bing_image_downloader import downloader
    from bing_image_downloader import downloader as bing_downloader
except ImportError as e:
    bing_downloader = None
    print(
        "[WARN] Failed to import bing_image_downloader.downloader. Install or check it with: "
        "pip install bing-image-downloader pillow"
    )
    print(f"[WARN] Import error details: {e}")


SKIN_CLASSES = [
    "acne",
    "eczema",
    "psoriasis",
    "atopic_dermatitis",
    "contact_dermatitis",
    "seborrheic_dermatitis",
    "rosacea",
    "urticaria",
    "vitiligo",
    "melasma",
    "hyperpigmentation",
    "hypopigmentation",
    "fungal_infection",
    "bacterial_infection",
    "viral_infection",
    "ringworm",
    "impetigo",
    "cellulitis",
    "abscess",
    "folliculitis",
    "scabies",
    "lice_infestation",
    "herpes",
    "warts",
    "molluscum_contagiosum",
    "shingles",
    "tinea_versicolor",
    "candidiasis",
    "tinea_corporis",
    "melanoma",
    "basal_cell_carcinoma",
    "squamous_cell_carcinoma",
    "keratosis",
    "benign_nevus",
    "lipoma",
    "skin_tag",
    "keloid",
    "sunburn",
    "heat_rash",
    "pressure_ulcer",
    "bruising",
    "lichen_planus",
    "lupus_cutaneous",
    "alopecia_areata",
    "nail_fungal_infection",
    "diabetic_skin_disease",
    "dermatitis_unspecified",
]


def download_images_for_class(root: Path, label: str, limit: int = 20):
    """Download images from Bing into dataset/<label> using bing-image-downloader."""
    if bing_downloader is None:
        print(
            f"[WARN] Skipping download for {label} because bing-image-downloader is not available in this Python "
            "environment (it currently fails due to missing 'imghdr' on Python 3.13). You can manually add images "
            "under dataset/ and rerun the cleaning/CSV steps if needed."
        )
        return

    target_dir = root / label
    target_dir.mkdir(parents=True, exist_ok=True)

    print(f"Downloading images for {label}")
    # bing-image-downloader always creates subfolder under output_dir with query name
    bing_downloader.download(
        label.replace("_", " "),  # make query more natural
        limit=limit,
        output_dir=str(root),
        adult_filter_off=True,
        force_replace=False,
        timeout=60,
        verbose=False,
    )

    # Move downloaded files from dataset/<query> to dataset/<label>
    query_folder = root / label.replace("_", " ")
    if query_folder.exists() and query_folder.is_dir():
        for p in query_folder.iterdir():
            if p.is_file():
                dest = target_dir / p.name
                if not dest.exists():
                    shutil.move(str(p), str(dest))
        # Remove the intermediate folder if empty
        try:
            query_folder.rmdir()
        except OSError:
            pass


def clean_and_rename_images(root: Path, label: str):
    """Rename images to img001.jpg, img002.jpg..., remove corrupted, convert PNG to JPG."""
    print(f"Renaming files for {label}...")
    class_dir = root / label
    class_dir.mkdir(parents=True, exist_ok=True)

    # Collect valid image paths
    images = []
    for p in sorted(class_dir.iterdir()):
        if not p.is_file():
            continue
        if p.suffix.lower() not in {".jpg", ".jpeg", ".png", ".bmp", ".webp"}:
            # Remove non-image files
            p.unlink(missing_ok=True)
            continue
        # Verify and optionally convert to JPG
        try:
            with Image.open(p) as img:
                img = img.convert("RGB")
                # We'll save later under new name; just verify now
        except (UnidentifiedImageError, OSError):
            p.unlink(missing_ok=True)
            continue
        images.append(p)

    # Rename sequentially and convert to JPG
    new_paths = []
    for idx, src in enumerate(images, start=1):
        new_name = f"img{idx:03d}.jpg"
        dest = class_dir / new_name
        try:
            with Image.open(src) as img:
                img = img.convert("RGB")
                img.save(dest, format="JPEG", quality=95)
            if src != dest and src.exists():
                src.unlink(missing_ok=True)
            new_paths.append(dest)
        except (UnidentifiedImageError, OSError):
            dest.unlink(missing_ok=True)
            if src.exists():
                src.unlink(missing_ok=True)

    return new_paths


def generate_csv(root: Path, classes, images_per_class: int = 20):
    print("Generating CSV...")
    csv_path = root / "dataset.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["filename", "label"])
        for label in classes:
            class_dir = root / label
            if not class_dir.exists():
                continue
            # Only include up to images_per_class per class
            imgs = sorted(class_dir.glob("img*.jpg"))[:images_per_class]
            for img in imgs:
                rel_path = f"{label}/{img.name}"
                writer.writerow([rel_path, label])
    return csv_path


def main():
    dataset_root = Path("dataset").resolve()
    dataset_root.mkdir(parents=True, exist_ok=True)

    # 1) Download images
    for label in SKIN_CLASSES:
        download_images_for_class(dataset_root, label, limit=20)

    # 2) Clean and rename
    for label in SKIN_CLASSES:
        clean_and_rename_images(dataset_root, label)

    # 3) Generate CSV
    csv_path = generate_csv(dataset_root, SKIN_CLASSES, images_per_class=20)

    print(f"Dataset ready! Root: {dataset_root}")
    print(f"CSV saved to: {csv_path}")


if __name__ == "__main__":
    main()
