# Model weights required for real predictions

Place your trained checkpoints here with the exact filenames:

- efficientnet_b3.pt
- swin_transformer_tiny.pt

Notes
- You may provide either one or both models. If both are present, the backend will ensemble them using ENSEMBLE_W_CNN and ENSEMBLE_W_TR (defaults 0.5/0.5).
- Checkpoints must match the class count/order defined in `data/classes.txt`.
- Files should be standard PyTorch state_dict checkpoints saved during training.

Folder structure example
```
hybrid-skin-disease-classifier/
├─ data/
│  └─ classes.txt
├─ models/
│  ├─ efficientnet_b3.pt
│  └─ swin_transformer_tiny.pt
```

Run backend with real models
1) Ensure no mock mode is set for the process (PowerShell):
```
Remove-Item Env:MOCK_INFERENCE -ErrorAction SilentlyContinue
```
2) Start FastAPI:
```
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
3) Verify:
- Open http://127.0.0.1:8000/ping -> {"status":"ok"}
- Upload an image from the frontend.

Troubleshooting
- If you get: "No model weights found...", ensure the filenames and paths match exactly.
- If class labels look wrong, verify `data/classes.txt` matches the training order.
- GPU is optional; the app runs on CPU if CUDA is unavailable.
