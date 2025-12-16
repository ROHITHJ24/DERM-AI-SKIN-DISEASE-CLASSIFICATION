from pathlib import Path
import csv

DATA_ROOT = Path("data/skin_images").resolve()
IMAGES_ROOT = DATA_ROOT / "images" / "DATA"
SPLITS = ["train", "testing"]

def main():
    rows = []

    for split in SPLITS:
        split_dir = IMAGES_ROOT / split
        if not split_dir.exists():
            continue

        for class_dir in sorted(split_dir.iterdir()):
            if not class_dir.is_dir():
                continue

            label = class_dir.name  # Acne, Actinic Keratosis, Basal Cell Carcinoma, Eczemaa, Rosacea

            for img_path in sorted(class_dir.iterdir()):
                if not img_path.is_file():
                    continue
                if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".png"}:
                    continue

                rel_path = img_path.relative_to(DATA_ROOT).as_posix()
                rows.append((rel_path, label))

    labels_csv = DATA_ROOT / "labels.csv"
    with labels_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["filename", "label"])
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {labels_csv}")

if __name__ == "__main__":
    main()