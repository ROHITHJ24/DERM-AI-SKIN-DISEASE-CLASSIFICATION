import io
import os
import json
import torch
import torch.nn.functional as F
from PIL import Image
import timm
import torchvision.transforms as T
from backend.utils import get_device, load_classes


def load_models():
    model_dir = os.getenv("MODEL_DIR", os.path.join(os.path.dirname(__file__), "..", "models"))
    classes_file = os.getenv("CLASSES_FILE", os.path.join(os.path.dirname(__file__), "..", "data", "classes.txt"))
    classes = load_classes(classes_file)
    device = get_device()

    mock = os.getenv("MOCK_INFERENCE", "0") == "1"

    # Preprocessing pipeline (ImageNet normalization)
    transform = T.Compose([
        T.Resize(256, interpolation=T.InterpolationMode.BILINEAR),
        T.CenterCrop(224),
        T.ToTensor(),
        T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    num_classes = max(1, len(classes))

    eff = None
    swin = None
    loaded_eff = False
    loaded_swin = False
    use_keras_eff = os.getenv('USE_KERAS_EFF', '0') == '1'
    if not mock:
        # Avoid attempting to download weights; rely on local checkpoints if available
        # Only create torch EfficientNet if not using Keras EfficientNet
        eff = None if use_keras_eff else timm.create_model('efficientnet_b3', pretrained=False, num_classes=num_classes)
        swin = timm.create_model('swin_tiny_patch4_window7_224', pretrained=False, num_classes=num_classes)

    # Resolve weight paths: allow override via env, support .pt/.pth
    eff_path_env = os.getenv('EFF_WEIGHTS', '').strip()
    swin_path_env = os.getenv('SWIN_WEIGHTS', '').strip()
    eff_default_pt = os.path.join(model_dir, 'efficientnet_b3.pt')
    eff_default_pth = os.path.join(model_dir, 'efficientnet_b3.pth')
    swin_default_pt = os.path.join(model_dir, 'swin_transformer_tiny.pt')
    swin_default_pth = os.path.join(model_dir, 'swin_transformer_tiny.pth')

    def _pick_path(explicit: str, a: str, b: str):
        # choose explicit if provided; else prefer .pt then .pth
        if explicit:
            return explicit
        return a if os.path.exists(a) else b

    eff_path = _pick_path(eff_path_env, eff_default_pt, eff_default_pth)
    swin_path = _pick_path(swin_path_env, swin_default_pt, swin_default_pth)

    if eff is not None and eff_path and os.path.exists(eff_path):
        try:
            state = torch.load(eff_path, map_location='cpu')
            eff.load_state_dict(state, strict=False)
            loaded_eff = True
            print(f"[inference] Loaded EfficientNet-B3 weights from: {eff_path}")
        except Exception as e:
            print(f"[inference] Failed to load EfficientNet-B3 weights from {eff_path}: {e}")
    else:
        if eff is not None:
            print(f"[inference] EfficientNet-B3 weights not found. Looked at: {eff_path}")

    if swin is not None and swin_path and os.path.exists(swin_path):
        try:
            state = torch.load(swin_path, map_location='cpu')
            swin.load_state_dict(state, strict=False)
            loaded_swin = True
            print(f"[inference] Loaded Swin-Tiny weights from: {swin_path}")
        except Exception as e:
            print(f"[inference] Failed to load Swin-Tiny weights from {swin_path}: {e}")
    else:
        if swin is not None:
            print(f"[inference] Swin-Tiny weights not found. Looked at: {swin_path}")

    if eff is not None and loaded_eff:
        eff.to(device).eval()
    if swin is not None and loaded_swin:
        swin.to(device).eval()

    # Optionally load Keras EfficientNet-B3 if requested
    keras_bundle = None
    if not mock and use_keras_eff:
        try:
            from backend.keras_infer import load_keras_efficientnet_b3  # lazy import
            keras_weights = os.getenv('EFF_KERAS_WEIGHTS', '').strip() or None
            keras_bundle = load_keras_efficientnet_b3(num_classes=num_classes, weights_path=keras_weights)
            print(f"[inference] Loaded Keras EfficientNet-B3 (weights={keras_weights or 'imagenet' if keras_weights == 'imagenet' else 'custom/none'})")
        except Exception as e:
            print(f"[inference] Failed to initialize Keras EfficientNet-B3: {e}")

    # If not mock, require at least one set of weights
    if not mock and not (loaded_eff or loaded_swin or (keras_bundle is not None)):
        raise RuntimeError(
            "No model weights loaded. Set EFF_WEIGHTS/SWIN_WEIGHTS env vars or place 'efficientnet_b3.pt/.pth' and/or 'swin_transformer_tiny.pt/.pth' in the models/ folder, or set MOCK_INFERENCE=1 for mock predictions."
        )

    w_cnn = float(os.getenv('ENSEMBLE_W_CNN', '0.5'))
    w_tr = float(os.getenv('ENSEMBLE_W_TR', '0.5'))
    total = max(1e-6, w_cnn + w_tr)
    w_cnn /= total
    w_tr /= total

    return {
        "device": device,
        "classes": classes,
        "mock": mock,
        "transform": transform,
        "eff": eff,
        "swin": swin,
        "w_cnn": w_cnn,
        "w_tr": w_tr,
        "loaded_eff": loaded_eff,
        "loaded_swin": loaded_swin,
        "keras_eff": keras_bundle,
    }


def _preprocess(image: Image.Image, transform: T.Compose):
    image = image.convert("RGB")
    t = transform(image)
    return t.unsqueeze(0)


def predict_image(image_bytes: bytes, models):
    classes = models["classes"]
    # If mock, return random logits (deterministic seed for repeatability)
    if models.get("mock", False):
        device = models["device"]
        with torch.no_grad():
            torch.manual_seed(42)
            logits = torch.randn(1, max(1, len(classes)), device=device)
            probs = F.softmax(logits, dim=1).squeeze(0)
            conf, idx = torch.max(probs, dim=0)
            label = classes[idx.item()] if classes and idx.item() < len(classes) else "unknown"
            return {
                "label": label,
                "confidence": float(conf.item()),
                "logits": [float(v) for v in probs.tolist()],
            }

    # Prefer torch path when available. If only Swin is torch and Keras Eff is present, ensemble at probability level.
    if models.get("loaded_eff") or models.get("loaded_swin"):
        image = Image.open(io.BytesIO(image_bytes))
        x = _preprocess(image, models["transform"]).to(models["device"])  # [1,3,224,224]

        # Torch logits/probs
        probs_torch = None
        with torch.no_grad():
            y_eff = None
            y_swin = None
            if models.get("loaded_eff"):
                y_eff = models["eff"](x)
            if models.get("loaded_swin"):
                y_swin = models["swin"](x)

            if y_eff is not None and y_swin is not None:
                logits = models["w_cnn"] * y_eff + models["w_tr"] * y_swin
                probs_torch = F.softmax(logits, dim=1).squeeze(0)
            elif y_eff is not None:
                probs_torch = F.softmax(y_eff, dim=1).squeeze(0)
            elif y_swin is not None:
                probs_torch = F.softmax(y_swin, dim=1).squeeze(0)

        # If we have Keras Eff and only Swin on torch side, ensemble at probability level
        if models.get("keras_eff") is not None and models.get("loaded_eff") is False and models.get("loaded_swin"):
            from backend.keras_infer import predict_image_keras
            kres = predict_image_keras(image_bytes, models["keras_eff"], classes)
            import numpy as np
            k_probs = np.array(kres["logits"], dtype=float)
            t_probs = probs_torch.cpu().numpy()
            # Normalize to avoid any numerical issues
            k_probs = k_probs / max(1e-9, k_probs.sum())
            t_probs = t_probs / max(1e-9, t_probs.sum())
            w_cnn = float(models.get("w_cnn", 0.5))
            w_tr = float(models.get("w_tr", 0.5))
            probs = w_cnn * k_probs + w_tr * t_probs
            idx = int(probs.argmax())
            conf = float(probs[idx])
            label = classes[idx] if classes and idx < len(classes) else "unknown"
            return {
                "label": label,
                "confidence": conf,
                "logits": [float(v) for v in probs.tolist()],
            }

        # Otherwise, return torch-only result
        if probs_torch is not None:
            conf, idx = torch.max(probs_torch, dim=0)
            label = classes[idx.item()] if classes and idx.item() < len(classes) else "unknown"
            return {
                "label": label,
                "confidence": float(conf.item()),
                "logits": [float(v) for v in probs_torch.tolist()],
            }

    # Torch models not available — attempt Keras EfficientNet-B3 path
    if models.get("keras_eff") is not None:
        from backend.keras_infer import predict_image_keras
        return predict_image_keras(image_bytes, models["keras_eff"], classes)

    raise RuntimeError("No available model for prediction.")
