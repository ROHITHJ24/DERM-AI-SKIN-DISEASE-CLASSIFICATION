class EnsembleModel:
    def __init__(self, cnn=None, transformer=None, w_cnn=0.5, w_tr=0.5):
        self.cnn = cnn
        self.transformer = transformer
        self.w_cnn = w_cnn
        self.w_tr = w_tr

    def forward(self, x):
        y1 = self.cnn(x) if self.cnn is not None else None
        y2 = self.transformer(x) if self.transformer is not None else None
        if y1 is None and y2 is None:
            raise ValueError("Both sub-models are None")
        if y1 is None:
            return y2
        if y2 is None:
            return y1
        return self.w_cnn * y1 + self.w_tr * y2
