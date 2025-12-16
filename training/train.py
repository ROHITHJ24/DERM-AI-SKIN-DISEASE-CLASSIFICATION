import argparse
import os
from typing import Tuple

import torch
import torch.nn as nn
from torch.utils.data import DataLoader
import timm

from training.dataset import SkinDataset
from training.transforms import get_train_transform, get_val_transform


def get_device() -> torch.device:
    return torch.device("cuda" if torch.cuda.is_available() else "cpu")


def build_model(model_name: str, num_classes: int) -> nn.Module:
    # Uses timm like backend.inference
    model = timm.create_model(model_name, pretrained=True, num_classes=num_classes)
    return model


def train_one_epoch(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    optimizer: torch.optim.Optimizer,
    device: torch.device,
) -> Tuple[float, float]:
    model.train()
    running_loss = 0.0
    correct = 0
    total = 0

    for imgs, labels in loader:
        imgs = imgs.to(device)
        labels = labels.to(device)

        optimizer.zero_grad()
        outputs = model(imgs)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        running_loss += loss.item() * imgs.size(0)
        _, preds = outputs.max(1)
        correct += preds.eq(labels).sum().item()
        total += labels.size(0)

    epoch_loss = running_loss / max(1, total)
    epoch_acc = correct / max(1, total)
    return epoch_loss, epoch_acc


def evaluate(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    device: torch.device,
) -> Tuple[float, float]:
    model.eval()
    running_loss = 0.0
    correct = 0
    total = 0

    with torch.no_grad():
        for imgs, labels in loader:
            imgs = imgs.to(device)
            labels = labels.to(device)

            outputs = model(imgs)
            loss = criterion(outputs, labels)

            running_loss += loss.item() * imgs.size(0)
            _, preds = outputs.max(1)
            correct += preds.eq(labels).sum().item()
            total += labels.size(0)

    epoch_loss = running_loss / max(1, total)
    epoch_acc = correct / max(1, total)
    return epoch_loss, epoch_acc


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-root", type=str, default="data", help="root folder with train/ and val/")
    parser.add_argument("--classes-file", type=str, default="data/classes.txt")
    parser.add_argument("--models-dir", type=str, default="models")
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--train-eff", action="store_true", help="train EfficientNet-B3")
    parser.add_argument("--train-swin", action="store_true", help="train Swin-Tiny")
    args = parser.parse_args()

    # Paths
    train_dir = os.path.join(args.data_root, "train")
    val_dir = os.path.join(args.data_root, "val")
    os.makedirs(args.models_dir, exist_ok=True)

    # Datasets / loaders
    train_ds = SkinDataset(train_dir, args.classes_file, transform=get_train_transform())
    val_ds = SkinDataset(val_dir, args.classes_file, transform=get_val_transform())
    num_classes = len(train_ds.classes)

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False, num_workers=2)

    device = get_device()
    print(f"Using device: {device}")

    criterion = nn.CrossEntropyLoss()

    # EfficientNet-B3
    if args.train_eff:
        print("=== Training EfficientNet-B3 ===")
        eff = build_model("efficientnet_b3", num_classes=num_classes).to(device)
        opt_eff = torch.optim.Adam(eff.parameters(), lr=args.lr)

        best_val_acc = 0.0
        eff_path = os.path.join(args.models_dir, "efficientnet_b3.pt")

        for epoch in range(1, args.epochs + 1):
            tr_loss, tr_acc = train_one_epoch(eff, train_loader, criterion, opt_eff, device)
            val_loss, val_acc = evaluate(eff, val_loader, criterion, device)
            print(
                f"[EffB3] Epoch {epoch}/{args.epochs} "
                f"train_loss={tr_loss:.4f} train_acc={tr_acc:.4f} "
                f"val_loss={val_loss:.4f} val_acc={val_acc:.4f}"
            )

            if val_acc > best_val_acc:
                best_val_acc = val_acc
                torch.save(eff.state_dict(), eff_path)
                print(f"Saved best EfficientNet-B3 weights to {eff_path}")

    # Swin-Tiny
    if args.train_swin:
        print("=== Training Swin-Tiny ===")
        swin = build_model("swin_tiny_patch4_window7_224", num_classes=num_classes).to(device)
        opt_swin = torch.optim.Adam(swin.parameters(), lr=args.lr)

        best_val_acc = 0.0
        swin_path = os.path.join(args.models_dir, "swin_transformer_tiny.pt")

        for epoch in range(1, args.epochs + 1):
            tr_loss, tr_acc = train_one_epoch(swin, train_loader, criterion, opt_swin, device)
            val_loss, val_acc = evaluate(swin, val_loader, criterion, device)
            print(
                f"[Swin] Epoch {epoch}/{args.epochs} "
                f"train_loss={tr_loss:.4f} train_acc={tr_acc:.4f} "
                f"val_loss={val_loss:.4f} val_acc={val_acc:.4f}"
            )

            if val_acc > best_val_acc:
                best_val_acc = val_acc
                torch.save(swin.state_dict(), swin_path)
                print(f"Saved best Swin-Tiny weights to {swin_path}")


if __name__ == "__main__":
    main()