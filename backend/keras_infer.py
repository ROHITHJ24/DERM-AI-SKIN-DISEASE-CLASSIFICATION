import io
import os
from typing import Optional, Dict, Any
from PIL import Image

# Import keras/tensorflow lazily inside functions to avoid hard dependency at server start

def _load_tf_keras():
    try:
        import tensorflow as tf  # noqa: F401
        from tensorflow import keras
        from tensorflow.keras import layers
        from keras.applications.efficientnet import EfficientNetB3, preprocess_input
        return keras, EfficientNetB3, preprocess_input
    except Exception as e:
        raise RuntimeError(
            "TensorFlow/Keras not available. Install tensorflow>=2.12 and keras>=3, or disable USE_KERAS_EFF."
        ) from e


def load_keras_efficientnet_b3(num_classes: int, weights_path: Optional[str] = None) -> Dict[str, Any]:
    keras, EfficientNetB3, preprocess_input = _load_tf_keras()
    # Keras EfficientNetB3 default input size is 300x300
    input_shape = (300, 300, 3)
    include_top = True
    weights = None

    # Allow special value 'imagenet' to use built-in weights
    if weights_path and weights_path.strip().lower() == 'imagenet':
        weights = 'imagenet'
        weights_path = None

    model = EfficientNetB3(
        include_top=include_top,
        weights=weights,
        input_tensor=None,
        input_shape=input_shape,
        pooling=None,
        classes=num_classes,
        classifier_activation='softmax',
        name='efficientnetb3',
    )
    if weights_path:
        # Expect a Keras-compatible weights file (e.g., .h5 or SavedModel). If it's a .pt/.pth this will fail.
        model.load_weights(weights_path)

    return {
        'backend': 'keras',
        'keras_model': model,
        'preprocess_input': preprocess_input,
        'input_size': input_shape[:2],
        'classes': num_classes,
    }


def predict_image_keras(image_bytes: bytes, model_bundle: Dict[str, Any], class_names: list[str]):
    import numpy as np
    keras_model = model_bundle['keras_model']
    preprocess_input = model_bundle['preprocess_input']
    h, w = model_bundle['input_size']

    img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    img = img.resize((w, h))
    x = np.array(img, dtype=np.float32)
    x = preprocess_input(x)
    x = np.expand_dims(x, axis=0)  # [1, H, W, 3]

    probs = keras_model.predict(x, verbose=0)[0]  # [C]
    probs = probs.astype(float)
    idx = int(np.argmax(probs))
    conf = float(probs[idx])
    label = class_names[idx] if class_names and idx < len(class_names) else 'unknown'
    return {
        'label': label,
        'confidence': conf,
        'logits': [float(v) for v in probs.tolist()],
    }
